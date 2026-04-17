import React, { useState, useEffect } from 'react'
import { brand } from '../theme/colors'
import { GPEntryMasterApi } from '../services/Api'
import { GPEntryMasterM } from '../types/GPEntryMasterM '

// ─── Internal Types ───────────────────────────────────────────────────────────

interface MaterialItem {
  id: string; materialCode: string; materialDescription: string; qty: string; uom: string
}
interface Challan {
  id: string; challanNo: string; challanDate: string; materials: MaterialItem[]
}
interface POEntry {
  id: string; poNo: string; poDate: string; challans: Challan[]
}
interface GPJsonData {
  pos?: POEntry[]; status?: string
  loading?: Record<string, any>; unloading?: Record<string, any>
  exit?: Record<string, any>; forceExit?: Record<string, any>
}
interface GatePassRow {
  id: string; vehicleNo: string; driverName: string; transporter: string
  gatepassNo: string; processType: string; createdBy: string; status: string
  pos: POEntry[]; rawRecord: GPEntryMasterM
}

// ─── Constants ────────────────────────────────────────────────────────────────

const PROCESS_TYPES = [
  { value: 'inbound',  label: 'Inbound',  icon: 'fa-arrow-down',    color: '#16a34a', bg: '#dcfce7' },
  { value: 'outbound', label: 'Outbound', icon: 'fa-arrow-up',      color: '#0284c7', bg: '#dbeafe' },
  { value: 'internal', label: 'Internal', icon: 'fa-arrows-rotate', color: '#d97706', bg: '#fef3c7' },
  { value: 'scrap',    label: 'Scrap',    icon: 'fa-trash-can',     color: '#dc2626', bg: '#fee2e2' },
]

const STATUS_MAP: Record<string, { label: string; color: string; bg: string }> = {
  C:  { label: 'Created',      color: '#16a34a', bg: '#dcfce7' },
  U:  { label: 'Updated',      color: '#0284c7', bg: '#dbeafe' },
  L:  { label: 'Loaded',       color: '#0284c7', bg: '#dbeafe' },
  UL: { label: 'Unloaded',     color: '#7c3aed', bg: '#ede9fe' },
  E:  { label: 'Exited',       color: '#d97706', bg: '#fef3c7' },
  FE: { label: 'Force Exited', color: '#dc2626', bg: '#fee2e2' },
}

const STATUS_TABS = [
  { key: 'ALL', label: 'All' },
  { key: 'C',   label: 'Created' },
  { key: 'L',   label: 'Loaded' },
  { key: 'UL',  label: 'Unloaded' },
  { key: 'E',   label: 'Exited' },
  { key: 'FE',  label: 'Force Exited' },
]

// ─── Helpers ──────────────────────────────────────────────────────────────────

const genId = () => Math.random().toString(36).slice(2, 9)

const sf = (obj: any, ...keys: string[]): any => {
  for (const k of keys) { if (obj?.[k] !== undefined && obj?.[k] !== null) return obj[k] }
  return undefined
}

const getProcessType = (val: string) =>
  PROCESS_TYPES.find(p => p.value === (val ?? '').toLowerCase())

const emptyMaterial = (): MaterialItem => ({ id: genId(), materialCode: '', materialDescription: '', qty: '', uom: '' })
const emptyChallan  = (): Challan      => ({ id: genId(), challanNo: '', challanDate: '', materials: [emptyMaterial()] })
const emptyPO       = (): POEntry      => ({ id: genId(), poNo: '', poDate: '', challans: [emptyChallan()] })

const parseRecord = (rec: any): GatePassRow => {
  let pos: POEntry[] = [emptyPO()]
  const rawJson = sf(rec, 'jsonData', 'JsonData')
  try {
    if (rawJson) {
      const parsed: GPJsonData = JSON.parse(rawJson)
      if (Array.isArray(parsed?.pos) && parsed.pos.length > 0) {
        pos = parsed.pos.map((po: any) => ({
          id: po.id ?? genId(), poNo: sf(po, 'poNo', 'PoNo') ?? '', poDate: sf(po, 'poDate', 'PoDate') ?? '',
          challans: (po.challans ?? []).map((ch: any) => ({
            id: ch.id ?? genId(), challanNo: sf(ch, 'challanNo', 'ChallanNo') ?? '',
            challanDate: sf(ch, 'challanDate', 'ChallanDate') ?? '',
            materials: (ch.materials ?? []).map((m: any) => ({
              id: m.id ?? genId(), materialCode: sf(m, 'materialCode', 'MaterialCode') ?? '',
              materialDescription: sf(m, 'materialDescription', 'MaterialDescription') ?? '',
              qty: String(sf(m, 'qty', 'Qty') ?? ''), uom: sf(m, 'uom', 'Uom', 'UOM') ?? '',
            })),
          })),
        }))
      }
    }
  } catch (_) {}
  return {
    id: String(sf(rec, 'id', 'Id') ?? ''),
    vehicleNo:   String(sf(rec, 'vehicleNo',   'VehicleNo')   ?? ''),
    driverName:  String(sf(rec, 'driverName',  'DriverName')  ?? ''),
    transporter: String(sf(rec, 'transporter', 'Transporter') ?? ''),
    gatepassNo:  String(sf(rec, 'gatepassNo',  'GatepassNo', 'gatePassNo', 'GatePassNo') ?? ''),
    processType: String(sf(rec, 'processType', 'ProcessType') ?? '').replace(/\u0000/g, '').trim(),
    createdBy:   String(sf(rec, 'createdBy',   'CreatedBy')   ?? ''),
    status:      String(sf(rec, 'status',      'Status')      ?? 'C'),
    pos, rawRecord: rec as GPEntryMasterM,
  }
}

const fmtDt = (dt?: string) => {
  if (!dt) return '—'
  try { return new Date(dt).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) }
  catch { return dt }
}

// ─── Timeline Modal ───────────────────────────────────────────────────────────

function GPTimelineModal({ row, onClose }: { row: GatePassRow; onClose: () => void }) {
  const raw = row.rawRecord
  let json: GPJsonData = {}
  try { json = JSON.parse(sf(raw, 'jsonData', 'JsonData') || '{}') } catch (_) {}

  const processType   = (row.processType || '').toLowerCase().trim()
  const isInbound     = processType === 'inbound'
  const isOutbound    = processType === 'outbound'
  const rawStatus     = (row.status || '').toUpperCase().trim()
  const processStatus = (json.status || '').toUpperCase().trim()
  const weightStatus  = sf(raw, 'weightStatus', 'WeightStatus') as string | null | undefined

  const pt = getProcessType(processType)

  const w1Done         = weightStatus === 'W1' || weightStatus === 'W2'
  const w2Done         = weightStatus === 'W2'
  const loadUnloadDone = isOutbound
    ? (processStatus === 'L'  || !!json.loading)
    : isInbound ? (processStatus === 'UL' || !!json.unloading) : false
  const exitDone    = rawStatus === 'E' || rawStatus === 'FE' || !!json.exit || !!json.forceExit
  const isForceExit = rawStatus === 'FE' || !!json.forceExit

  type StepState = 'done' | 'active' | 'pending'
  const s1: StepState = 'done'
  const s2: StepState = w1Done ? 'done' : 'active'
  const s3: StepState = loadUnloadDone ? 'done' : w1Done ? 'active' : 'pending'
  const s4: StepState = w2Done ? 'done' : (loadUnloadDone && !w2Done) ? 'active' : 'pending'
  const s5: StepState = exitDone ? 'done' : (w2Done && loadUnloadDone) ? 'active' : 'pending'

  const exitData     = json.exit || json.forceExit || {}
  const loadData     = isOutbound ? json.loading : json.unloading
  const weightLabel1 = isInbound ? 'Tare Weight'  : 'Gross Weight'
  const weightLabel2 = isInbound ? 'Gross Weight' : 'Tare Weight'
  const luLabel      = isOutbound ? 'Loading'     : 'Unloading'
  const luIcon       = isOutbound ? 'fa-arrow-up' : 'fa-arrow-down'
  const luColor      = isOutbound ? '#0284c7'      : '#7c3aed'

  const doneSteps  = [s1, s2, s3, s4, s5].filter(s => s === 'done').length
  const progressPct = Math.round((doneSteps / 5) * 100)

  type Step = {
    key: string; label: string; subLabel: string; icon: string; color: string; state: StepState
    details?: React.ReactNode; actionMsg?: string; actionIcon?: string; actionColor?: string
  }

  const steps: Step[] = [
    {
      key: 'gateEntry', label: 'Gate Entry Created', subLabel: 'Vehicle registered at gate',
      icon: 'fa-door-open', color: '#16a34a', state: s1,
      details: (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px 16px', fontSize: 12 }}>
          {[
            { k: 'GP No',        v: row.gatepassNo,               icon: 'fa-ticket' },
            { k: 'Vehicle',      v: row.vehicleNo,                icon: 'fa-truck' },
            { k: 'Driver',       v: row.driverName,               icon: 'fa-id-card' },
            { k: 'Transporter',  v: row.transporter,              icon: 'fa-building-columns' },
            { k: 'Process Type', v: pt?.label || row.processType, icon: pt?.icon || 'fa-layer-group' },
            { k: 'Created By',   v: raw.createdBy,                icon: 'fa-user' },
          ].filter(x => x.v).map(({ k, v, icon }) => (
            <div key={k} style={{ display: 'flex', alignItems: 'flex-start', gap: 6, color: '#64748b' }}>
              <i className={`fa-solid ${icon}`} style={{ marginTop: 2, fontSize: 10, color: '#16a34a', flexShrink: 0 }} />
              <div>
                <div style={{ fontSize: 10, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.04em' }}>{k}</div>
                <div style={{ fontWeight: 600, color: '#1e293b', fontSize: 12 }}>{v || '—'}</div>
              </div>
            </div>
          ))}
        </div>
      ),
    },
    {
      key: 'weight1', label: `1st Weighing — ${weightLabel1}`,
      subLabel: isInbound ? 'Empty vehicle weight recorded' : 'Loaded vehicle weight recorded',
      icon: 'fa-weight-scale', color: '#0369a1', state: s2,
      details: (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12 }}>
          <div style={{ width: 32, height: 32, borderRadius: '50%', background: '#e0f2fe', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <i className="fa-solid fa-check" style={{ color: '#0369a1', fontSize: 13 }} />
          </div>
          <div>
            <div style={{ fontWeight: 700, color: '#0369a1', fontSize: 13 }}>{weightLabel1} Recorded</div>
            <div style={{ color: '#64748b', fontSize: 11 }}>Weight status updated to W1</div>
          </div>
        </div>
      ),
      actionMsg: `Vehicle has arrived — Go for ${weightLabel1} at Weigh Bridge`,
      actionIcon: 'fa-weight-scale', actionColor: '#0369a1',
    },
    {
      key: 'loadunload', label: luLabel,
      subLabel: isOutbound ? 'Materials loaded onto vehicle' : 'Materials unloaded from vehicle',
      icon: luIcon, color: luColor, state: s3,
      details: loadData ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12 }}>
          {loadData.datetime && (
            <div style={{ display: 'flex', gap: 6, alignItems: 'center', color: '#64748b' }}>
              <i className="fa-regular fa-clock" style={{ color: luColor, fontSize: 11 }} />
              <span style={{ color: '#1e293b', fontWeight: 600 }}>{fmtDt(loadData.datetime)}</span>
            </div>
          )}
          {loadData.sendBy && (
            <div style={{ display: 'flex', gap: 6, alignItems: 'center', color: '#64748b' }}>
              <i className="fa-solid fa-user" style={{ color: luColor, fontSize: 11 }} />
              <span style={{ color: '#1e293b' }}>{loadData.sendBy}</span>
            </div>
          )}
          {loadData.remark && (
            <div style={{ display: 'flex', gap: 6, alignItems: 'flex-start', color: '#64748b' }}>
              <i className="fa-solid fa-comment-dots" style={{ color: luColor, fontSize: 11, marginTop: 2 }} />
              <span style={{ color: '#475569', fontStyle: 'italic' }}>{loadData.remark}</span>
            </div>
          )}
        </div>
      ) : (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12 }}>
          <div style={{ width: 32, height: 32, borderRadius: '50%', background: luColor + '18', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <i className="fa-solid fa-check" style={{ color: luColor, fontSize: 13 }} />
          </div>
          <div>
            <div style={{ fontWeight: 700, color: luColor, fontSize: 13 }}>{luLabel} Completed</div>
            <div style={{ color: '#64748b', fontSize: 11 }}>Process status updated to {isOutbound ? 'L' : 'UL'}</div>
          </div>
        </div>
      ),
      actionMsg: `${weightLabel1} done — Proceed to ${luLabel}`,
      actionIcon: luIcon, actionColor: luColor,
    },
    {
      key: 'weight2', label: `2nd Weighing — ${weightLabel2}`,
      subLabel: isInbound ? 'Loaded vehicle weight recorded' : 'Empty vehicle weight recorded',
      icon: 'fa-scale-balanced', color: '#0891b2', state: s4,
      details: (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12 }}>
          <div style={{ width: 32, height: 32, borderRadius: '50%', background: '#cffafe', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <i className="fa-solid fa-check" style={{ color: '#0891b2', fontSize: 13 }} />
          </div>
          <div>
            <div style={{ fontWeight: 700, color: '#0891b2', fontSize: 13 }}>{weightLabel2} Recorded</div>
            <div style={{ color: '#64748b', fontSize: 11 }}>Weight status updated to W2 — Net weight calculated</div>
          </div>
        </div>
      ),
      actionMsg: `${luLabel} complete — Go for ${weightLabel2} at Weigh Bridge`,
      actionIcon: 'fa-scale-balanced', actionColor: '#0891b2',
    },
    {
      key: 'exit',
      label: exitDone ? (isForceExit ? 'Force Exit — Completed' : 'Exit — Process Complete') : (isForceExit ? 'Force Exit' : 'Exit'),
      subLabel: isForceExit ? 'Vehicle force-exited from gate' : 'Vehicle exited from gate',
      icon: isForceExit ? 'fa-person-running' : 'fa-right-from-bracket',
      color: isForceExit ? '#dc2626' : '#d97706', state: s5,
      details: (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12 }}>
          {exitData.datetime && (
            <div style={{ display: 'flex', gap: 6, alignItems: 'center', color: '#64748b' }}>
              <i className="fa-regular fa-clock" style={{ color: isForceExit ? '#dc2626' : '#d97706', fontSize: 11 }} />
              <span style={{ color: '#1e293b', fontWeight: 600 }}>{fmtDt(exitData.datetime)}</span>
            </div>
          )}
          {exitData.sendBy && (
            <div style={{ display: 'flex', gap: 6, alignItems: 'center', color: '#64748b' }}>
              <i className="fa-solid fa-user" style={{ color: isForceExit ? '#dc2626' : '#d97706', fontSize: 11 }} />
              <span style={{ color: '#1e293b' }}>{exitData.sendBy}</span>
            </div>
          )}
          {exitData.challanNo && (
            <div style={{ display: 'flex', gap: 6, alignItems: 'center', color: '#64748b' }}>
              <i className="fa-solid fa-file-invoice" style={{ color: isForceExit ? '#dc2626' : '#d97706', fontSize: 11 }} />
              <span style={{ color: '#1e293b', fontWeight: 700 }}>{exitData.challanNo}</span>
              {exitData.challanDate && <span style={{ color: '#94a3b8' }}>({exitData.challanDate})</span>}
            </div>
          )}
          {exitData.remark && (
            <div style={{ display: 'flex', gap: 6, alignItems: 'flex-start', color: '#64748b' }}>
              <i className="fa-solid fa-comment-dots" style={{ color: isForceExit ? '#dc2626' : '#d97706', fontSize: 11, marginTop: 2 }} />
              <span style={{ color: '#475569', fontStyle: 'italic' }}>{exitData.remark}</span>
            </div>
          )}
        </div>
      ),
      actionMsg: `${weightLabel2} done — Vehicle ready for ${isForceExit ? 'Force Exit' : 'Exit'}`,
      actionIcon: isForceExit ? 'fa-person-running' : 'fa-right-from-bracket',
      actionColor: isForceExit ? '#dc2626' : '#d97706',
    },
  ]

  const statusMap: Record<string, { label: string; color: string; bg: string }> = {
    C:  { label: 'Created',      color: '#16a34a', bg: '#dcfce7' },
    L:  { label: 'Loaded',       color: '#0284c7', bg: '#dbeafe' },
    UL: { label: 'Unloaded',     color: '#7c3aed', bg: '#ede9fe' },
    E:  { label: 'Exited',       color: '#d97706', bg: '#fef3c7' },
    FE: { label: 'Force Exited', color: '#dc2626', bg: '#fee2e2' },
  }
  const statusInfo  = statusMap[rawStatus] || { label: rawStatus || 'Unknown', color: '#64748b', bg: '#f1f5f9' }
  const wsMap: Record<string, { label: string; color: string; bg: string }> = {
    W1: { label: 'W1 — 1st Weigh Done',    color: '#0369a1', bg: '#e0f2fe' },
    W2: { label: 'W2 — Both Weights Done', color: '#0891b2', bg: '#cffafe' },
  }
  const wsInfo      = weightStatus ? wsMap[weightStatus] : null
  const activeStep  = steps.find(s => s.state === 'active')

  return (
    <>
      <style>{`
        @keyframes tlPulse {
          0%,100% { box-shadow: 0 0 0 0 rgba(30,58,95,0.45); }
          50% { box-shadow: 0 0 0 8px rgba(30,58,95,0); }
        }
        @keyframes tlActivePulse {
          0%,100% { opacity: 1; }
          50% { opacity: 0.6; }
        }
      `}</style>
      <div
        style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.6)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}
        onClick={e => { if (e.target === e.currentTarget) onClose() }}
      >
        <div style={{ background: '#fff', borderRadius: 20, width: '100%', maxWidth: 560, boxShadow: '0 24px 80px rgba(0,0,0,0.35)', overflow: 'hidden', maxHeight: '92vh', display: 'flex', flexDirection: 'column' }}>

          {/* Header */}
          <div style={{ background: 'linear-gradient(135deg, #1e3a5f 0%, #162d4a 55%, #132840 100%)', padding: '20px 24px 0', flexShrink: 0 }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{ width: 44, height: 44, borderRadius: 12, background: 'rgba(255,255,255,0.18)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <i className="fa-solid fa-timeline" style={{ color: '#fff', fontSize: 20 }} />
                </div>
                <div>
                  <div style={{ color: '#fff', fontWeight: 800, fontSize: 16, letterSpacing: '-0.01em' }}>Process Timeline</div>
                  <div style={{ color: 'rgba(255,255,255,0.7)', fontSize: 12, marginTop: 2, display: 'flex', alignItems: 'center', gap: 8 }}>
                    <i className="fa-solid fa-ticket" style={{ fontSize: 10 }} />{row.gatepassNo || '—'}
                    <span style={{ opacity: 0.5 }}>·</span>
                    <i className="fa-solid fa-truck" style={{ fontSize: 10 }} />{row.vehicleNo || '—'}
                    {pt && (<><span style={{ opacity: 0.5 }}>·</span><i className={`fa-solid ${pt.icon}`} style={{ fontSize: 10 }} />{pt.label}</>)}
                  </div>
                </div>
              </div>
              <button onClick={onClose} style={{ background: 'rgba(255,255,255,0.15)', border: 'none', borderRadius: 10, color: '#fff', width: 34, height: 34, cursor: 'pointer', fontSize: 18, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>×</button>
            </div>

            {/* Progress bar */}
            <div style={{ marginBottom: 0, paddingBottom: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.7)', fontWeight: 600 }}>{doneSteps} of 5 steps completed</span>
                <span style={{ fontSize: 12, color: '#fff', fontWeight: 800 }}>{progressPct}%</span>
              </div>
              <div style={{ height: 6, background: 'rgba(255,255,255,0.2)', borderRadius: 10, overflow: 'hidden' }}>
                <div style={{ height: '100%', width: `${progressPct}%`, background: progressPct === 100 ? '#4ade80' : '#a5f3fc', borderRadius: 10, transition: 'width 0.6s ease' }} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6 }}>
                {steps.map((s, i) => (
                  <div key={s.key} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3 }}>
                    <div style={{ width: 8, height: 8, borderRadius: '50%', background: s.state === 'done' ? '#4ade80' : s.state === 'active' ? '#fbbf24' : 'rgba(255,255,255,0.25)', transition: 'background 0.3s' }} />
                    <span style={{ fontSize: 9, color: 'rgba(255,255,255,0.55)', fontWeight: 600 }}>{i + 1}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Next Action Banner */}
          {activeStep && !exitDone && (
            <div style={{ background: `${activeStep.color}0f`, borderBottom: `1.5px solid ${activeStep.color}30`, padding: '10px 20px', display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
              <div style={{ width: 32, height: 32, borderRadius: 8, background: `${activeStep.color}18`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, animation: 'tlActivePulse 2s ease infinite' }}>
                <i className={`fa-solid ${activeStep.actionIcon || activeStep.icon}`} style={{ color: activeStep.actionColor || activeStep.color, fontSize: 13 }} />
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Next Action</div>
                <div style={{ fontSize: 13, fontWeight: 700, color: activeStep.actionColor || activeStep.color }}>{activeStep.actionMsg}</div>
              </div>
              <i className="fa-solid fa-arrow-right" style={{ color: activeStep.color, fontSize: 14, opacity: 0.6 }} />
            </div>
          )}
          {exitDone && (
            <div style={{ background: '#f0fdf4', borderBottom: '1.5px solid #bbf7d0', padding: '10px 20px', display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
              <i className="fa-solid fa-circle-check" style={{ color: '#16a34a', fontSize: 18 }} />
              <div style={{ fontSize: 13, fontWeight: 700, color: '#15803d' }}>
                {isForceExit ? 'Force Exit complete — Gate pass fully processed.' : 'All steps complete — Gate pass fully processed.'}
              </div>
            </div>
          )}

          {/* Timeline body */}
          <div style={{ padding: '20px 24px 4px', overflowY: 'auto', flex: 1 }}>
            {steps.map((step, i) => {
              const isDone    = step.state === 'done'
              const isActive  = step.state === 'active'
              const isPending = step.state === 'pending'
              return (
                <div key={step.key} style={{ display: 'flex', gap: 0 }}>
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flexShrink: 0, marginRight: 16 }}>
                    <div style={{
                      width: 44, height: 44, borderRadius: '50%',
                      background: isDone ? step.color : isActive ? '#fff' : '#f1f5f9',
                      border: isDone ? `3px solid ${step.color}` : isActive ? `3px solid ${step.color}` : '3px solid #e2e8f0',
                      color:  isDone ? '#fff' : isActive ? step.color : '#cbd5e1',
                      display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 15, flexShrink: 0,
                      boxShadow: isDone ? `0 4px 14px ${step.color}40` : isActive ? `0 0 0 4px ${step.color}20` : 'none',
                      transition: 'all 0.25s',
                      animation: isActive ? 'tlPulse 2s ease infinite' : 'none',
                    }}>
                      {isDone ? <i className="fa-solid fa-check" style={{ fontSize: 16 }} /> : <i className={`fa-solid ${step.icon}`} />}
                    </div>
                    {i < steps.length - 1 && (
                      <div style={{ width: 2, flex: 1, minHeight: 20, background: isDone ? `linear-gradient(to bottom, ${step.color}80, ${steps[i + 1].color}40)` : '#e2e8f0', margin: '5px 0', borderRadius: 2 }} />
                    )}
                  </div>

                  <div style={{ flex: 1, paddingBottom: 20 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6, minHeight: 44 }}>
                      <div style={{ flex: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
                          <span style={{ fontWeight: 800, fontSize: 13.5, color: isDone ? '#1e293b' : isActive ? step.color : '#94a3b8' }}>
                            {step.label}
                          </span>
                          {isDone    && <span style={{ fontSize: 10, background: `${step.color}15`, color: step.color, borderRadius: 20, padding: '2px 9px', fontWeight: 800, border: `1px solid ${step.color}30` }}>✓ Done</span>}
                          {isActive  && <span style={{ fontSize: 10, background: '#fef9c3', color: '#ca8a04', borderRadius: 20, padding: '2px 9px', fontWeight: 800, border: '1px solid #fde047', animation: 'tlActivePulse 1.5s ease infinite' }}>● Active</span>}
                          {isPending && <span style={{ fontSize: 10, background: '#f1f5f9', color: '#94a3b8', borderRadius: 20, padding: '2px 9px', fontWeight: 700 }}>Pending</span>}
                        </div>
                        <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 1 }}>{step.subLabel}</div>
                      </div>
                    </div>
                    {isDone && step.details && (
                      <div style={{ background: `${step.color}07`, border: `1.5px solid ${step.color}20`, borderRadius: 12, padding: '12px 14px', marginBottom: 4 }}>
                        {step.details}
                      </div>
                    )}
                    {isActive && (
                      <div style={{ background: `${step.color}0a`, border: `1.5px dashed ${step.color}50`, borderRadius: 12, padding: '10px 14px', display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
                        <i className={`fa-solid ${step.actionIcon || step.icon}`} style={{ color: step.actionColor || step.color, fontSize: 15 }} />
                        <span style={{ fontSize: 12, fontWeight: 700, color: step.actionColor || step.color }}>{step.actionMsg}</span>
                      </div>
                    )}
                    {isPending && (
                      <div style={{ fontSize: 11, color: '#cbd5e1', display: 'flex', alignItems: 'center', gap: 6, paddingLeft: 2 }}>
                        <i className="fa-solid fa-clock" style={{ fontSize: 10 }} />
                        Waiting for previous steps to complete
                      </div>
                    )}
                  </div>
                </div>
              )
            })}
          </div>

          {/* Footer */}
          <div style={{ padding: '12px 24px 18px', borderTop: '1px solid #f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0, flexWrap: 'wrap', gap: 8 }}>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <span style={{ fontSize: 12, fontWeight: 700, background: statusInfo.bg, color: statusInfo.color, borderRadius: 20, padding: '4px 12px', border: `1px solid ${statusInfo.color}30` }}>
                <i className="fa-solid fa-circle-dot" style={{ marginRight: 5, fontSize: 9 }} />Status: {statusInfo.label}
              </span>
              {wsInfo && (
                <span style={{ fontSize: 12, fontWeight: 700, background: wsInfo.bg, color: wsInfo.color, borderRadius: 20, padding: '4px 12px', border: `1px solid ${wsInfo.color}30` }}>
                  <i className="fa-solid fa-weight-scale" style={{ marginRight: 5, fontSize: 9 }} />{wsInfo.label}
                </span>
              )}
            </div>
            <button onClick={onClose} style={{ padding: '7px 18px', border: '1.5px solid #e2e8f0', borderRadius: 10, background: '#fff', cursor: 'pointer', fontSize: 13, color: '#64748b', fontWeight: 600 }}>
              <i className="fa-solid fa-xmark" style={{ marginRight: 6 }} />Close
            </button>
          </div>
        </div>
      </div>
    </>
  )
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function GPTimeline() {
  const [rows, setRows]             = useState<GatePassRow[]>([])
  const [loading, setLoading]       = useState(true)
  const [apiError, setApiError]     = useState<string | null>(null)
  const [search, setSearch]         = useState('')
  const [statusTab, setStatusTab]   = useState('ALL')
  const [timelineRow, setTimelineRow] = useState<GatePassRow | null>(null)

  const fetchAll = async () => {
    setLoading(true)
    setApiError(null)
    try {
      const data = await GPEntryMasterApi.getAll()
      setRows(Array.isArray(data) && data.length > 0 ? data.map(parseRecord) : [])
    } catch (err) {
      console.error('GPTimeline fetch error:', err)
      setApiError('Failed to load gate pass records. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchAll() }, [])

  const filtered = rows.filter(r => {
    const matchStatus = statusTab === 'ALL' || r.status === statusTab
    const q = search.toLowerCase()
    const matchSearch = !q ||
      r.gatepassNo.toLowerCase().includes(q) ||
      r.vehicleNo.toLowerCase().includes(q) ||
      r.driverName.toLowerCase().includes(q) ||
      r.transporter.toLowerCase().includes(q) ||
      r.processType.toLowerCase().includes(q)
    return matchStatus && matchSearch
  })

  const statusCounts: Record<string, number> = { ALL: rows.length }
  rows.forEach(r => { statusCounts[r.status] = (statusCounts[r.status] ?? 0) + 1 })

  const totalChallans = rows.reduce((a, r) => a + r.pos.reduce((b, p) => b + p.challans.length, 0), 0)

  return (
    <div style={{ padding: 24 }}>

      {/* Page Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: brand.primary, display: 'flex', alignItems: 'center', gap: 10 }}>
            <i className="fa-solid fa-timeline" style={{ fontSize: 20 }} /> GP Timeline
          </h2>
          <p style={{ margin: '4px 0 0', fontSize: 14, color: '#64748b' }}>View process timeline for all gate passes</p>
        </div>
        <button
          onClick={fetchAll}
          style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '10px 20px', backgroundColor: brand.primary, color: '#fff', border: 'none', borderRadius: 8, fontSize: 14, fontWeight: 600, cursor: 'pointer', boxShadow: '0 2px 8px rgba(3,82,131,0.3)' }}
        >
          <i className={`fa-solid fa-rotate-right ${loading ? 'fa-spin' : ''}`} /> Refresh
        </button>
      </div>

      {/* Error Banner */}
      {apiError && (
        <div style={{ background: '#fff5f5', border: '1.5px solid #fca5a5', borderRadius: 9, padding: '12px 16px', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 10 }}>
          <i className="fa-solid fa-triangle-exclamation" style={{ color: '#e53935', fontSize: 16 }} />
          <span style={{ fontSize: 13, color: '#b91c1c', flex: 1 }}>{apiError}</span>
          <button onClick={() => setApiError(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#94a3b8' }}>
            <i className="fa-solid fa-xmark" />
          </button>
        </div>
      )}

      {/* Stats Row */}
      <div style={{ display: 'flex', gap: 14, marginBottom: 20, flexWrap: 'wrap' }}>
        {[
          { label: 'Total Gate Passes', value: rows.length,                         icon: 'fa-ticket',       color: brand.primary },
          { label: 'Total Challans',    value: totalChallans,                       icon: 'fa-file-invoice', color: '#6a1b9a' },
          { label: 'Completed',         value: rows.filter(r => r.status === 'E' || r.status === 'FE').length,  icon: 'fa-circle-check',  color: '#16a34a' },
          { label: 'In Progress',       value: rows.filter(r => r.status !== 'E' && r.status !== 'FE').length, icon: 'fa-hourglass-half', color: '#d97706' },
        ].map(s => (
          <div key={s.label} style={{ flex: '1 1 150px', background: '#fff', borderRadius: 10, padding: '14px 18px', boxShadow: '0 2px 8px rgba(0,0,0,0.07)', display: 'flex', alignItems: 'center', gap: 14, borderLeft: `4px solid ${s.color}` }}>
            <div style={{ width: 40, height: 40, borderRadius: 8, backgroundColor: s.color + '18', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <i className={`fa-solid ${s.icon}`} style={{ color: s.color, fontSize: 16 }} />
            </div>
            <div>
              <div style={{ fontSize: 22, fontWeight: 800, color: '#1e293b' }}>{s.value}</div>
              <div style={{ fontSize: 12, color: '#64748b' }}>{s.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Table Card */}
      <div style={{ backgroundColor: '#fff', borderRadius: 10, boxShadow: '0 2px 10px rgba(0,0,0,0.08)', overflow: 'hidden' }}>

        {/* Status tabs + search */}
        <div style={{ padding: '12px 16px', borderBottom: '1px solid #f0f0f0' }}>
          {/* Status filter */}
          <div style={{ display: 'flex', gap: 6, marginBottom: 10, flexWrap: 'wrap' }}>
            {STATUS_TABS.map(tab => {
              const count   = statusCounts[tab.key] ?? 0
              const isActive = statusTab === tab.key
              const info    = STATUS_MAP[tab.key]
              return (
                <button
                  key={tab.key}
                  onClick={() => setStatusTab(tab.key)}
                  style={{
                    padding: '5px 12px', borderRadius: 20, fontSize: 12, fontWeight: 600, cursor: 'pointer',
                    border: isActive ? `1.5px solid ${info?.color ?? brand.primary}` : '1.5px solid #e2e8f0',
                    background: isActive ? (info?.bg ?? brand.primary + '15') : '#fff',
                    color: isActive ? (info?.color ?? brand.primary) : '#64748b',
                    transition: 'all 0.15s',
                  }}
                >
                  {tab.label}
                  {count > 0 && (
                    <span style={{ marginLeft: 5, background: isActive ? (info?.color ?? brand.primary) : '#e2e8f0', color: isActive ? '#fff' : '#64748b', borderRadius: 10, padding: '1px 6px', fontSize: 11 }}>
                      {count}
                    </span>
                  )}
                </button>
              )
            })}
          </div>

          {/* Search + refresh */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <i className="fa-solid fa-magnifying-glass" style={{ color: '#64748b', fontSize: 14 }} />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search by Gate Pass No., Vehicle, Driver, Transporter or Process…"
              style={{ border: 'none', outline: 'none', fontSize: 14, color: '#1e293b', background: 'transparent', flex: 1 }}
            />
            {search && (
              <button onClick={() => setSearch('')} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}>
                <i className="fa-solid fa-xmark" />
              </button>
            )}
            <button
              onClick={fetchAll}
              style={{ background: 'none', border: '1px solid #e2e8f0', borderRadius: 6, padding: '5px 10px', cursor: 'pointer', color: '#64748b', fontSize: 13, display: 'flex', alignItems: 'center', gap: 5 }}
            >
              <i className={`fa-solid fa-rotate-right ${loading ? 'fa-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Table Body */}
        {loading ? (
          <div style={{ padding: 60, textAlign: 'center', color: '#64748b' }}>
            <i className="fa-solid fa-circle-notch fa-spin" style={{ fontSize: 36, marginBottom: 14, display: 'block', color: brand.primary }} />
            <div style={{ fontWeight: 600, fontSize: 14 }}>Loading gate passes…</div>
          </div>
        ) : rows.length === 0 ? (
          <div style={{ padding: 60, textAlign: 'center', color: '#64748b' }}>
            <i className="fa-solid fa-timeline" style={{ fontSize: 40, marginBottom: 14, display: 'block', opacity: 0.3 }} />
            <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 6, color: '#1e293b' }}>No gate passes found</div>
          </div>
        ) : filtered.length === 0 ? (
          <div style={{ padding: 48, textAlign: 'center', color: '#64748b', fontSize: 14 }}>
            <i className="fa-solid fa-filter-circle-xmark" style={{ fontSize: 30, marginBottom: 10, display: 'block' }} />
            No results for "<strong>{search || statusTab}</strong>"
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ backgroundColor: brand.primary }}>
                  {['#', 'Gate Pass No.', 'Vehicle No.', 'Driver', 'Transporter', 'Process Type', 'Status', 'POs', 'Challans', 'Timeline'].map(h => (
                    <th key={h} style={{ padding: '12px 14px', textAlign: h === 'Timeline' ? 'center' : 'left', color: '#fff', fontWeight: 600, fontSize: 12, whiteSpace: 'nowrap' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((row, index) => {
                  const challanCount = row.pos.reduce((a, p) => a + p.challans.length, 0)
                  const pt           = getProcessType(row.processType)
                  const statusInfo   = STATUS_MAP[row.status] || { label: row.status, color: '#64748b', bg: '#f1f5f9' }
                  return (
                    <tr
                      key={row.id || index}
                      style={{ backgroundColor: index % 2 === 0 ? '#fff' : '#f9fbff' }}
                      onMouseEnter={e => (e.currentTarget.style.backgroundColor = '#eef5ff')}
                      onMouseLeave={e => (e.currentTarget.style.backgroundColor = index % 2 === 0 ? '#fff' : '#f9fbff')}
                    >
                      <td style={tdSt}>{index + 1}</td>
                      <td style={{ ...tdSt, fontWeight: 700, color: brand.primary }}>
                        {row.gatepassNo || <span style={{ color: '#94a3b8', fontWeight: 400, fontStyle: 'italic' }}>Pending</span>}
                      </td>
                      <td style={{ ...tdSt, fontWeight: 600 }}>{row.vehicleNo || '—'}</td>
                      <td style={tdSt}>{row.driverName || '—'}</td>
                      <td style={tdSt}>{row.transporter || '—'}</td>
                      <td style={tdSt}>
                        {pt
                          ? <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '3px 10px', borderRadius: 20, background: pt.bg, color: pt.color, fontWeight: 600, fontSize: 11 }}>
                              <i className={`fa-solid ${pt.icon}`} style={{ fontSize: 9 }} />{pt.label}
                            </span>
                          : <span style={{ color: '#94a3b8' }}>{row.processType || '—'}</span>
                        }
                      </td>
                      <td style={tdSt}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '3px 10px', borderRadius: 20, background: statusInfo.bg, color: statusInfo.color, fontWeight: 700, fontSize: 11, border: `1px solid ${statusInfo.color}30` }}>
                          <i className="fa-solid fa-circle-dot" style={{ fontSize: 8 }} />{statusInfo.label}
                        </span>
                      </td>
                      <td style={tdSt}>
                        <span style={{ display: 'inline-block', padding: '2px 9px', borderRadius: 20, background: '#dbeafe', color: '#1d4ed8', fontSize: 12, fontWeight: 600 }}>{row.pos.length}</span>
                      </td>
                      <td style={tdSt}>
                        <span style={{ display: 'inline-block', padding: '2px 9px', borderRadius: 20, background: '#ede9fe', color: '#7c3aed', fontSize: 12, fontWeight: 600 }}>{challanCount}</span>
                      </td>
                      <td style={{ ...tdSt, textAlign: 'center' }}>
                        <button
                          onClick={() => setTimelineRow(row)}
                          title="View Timeline"
                          style={{ width: 32, height: 32, background: brand.primary + '15', border: `1px solid ${brand.primary}35`, borderRadius: 7, color: brand.primary, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 13 }}
                        >
                          <i className="fa-solid fa-timeline" />
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>

            <div style={{ padding: '10px 16px', borderTop: '1px solid #f0f0f0', fontSize: 12, color: '#64748b', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span>Showing <strong>{filtered.length}</strong> of <strong>{rows.length}</strong> gate passes</span>
              <button onClick={fetchAll} style={{ background: 'none', border: 'none', cursor: 'pointer', color: brand.primary, fontSize: 12, fontWeight: 600 }}>
                <i className="fa-solid fa-rotate-right" style={{ marginRight: 4 }} />Refresh
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Timeline Modal */}
      {timelineRow && (
        <GPTimelineModal row={timelineRow} onClose={() => setTimelineRow(null)} />
      )}
    </div>
  )
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const tdSt: React.CSSProperties = { padding: '11px 14px', fontSize: 13, color: '#1e293b', borderBottom: '1px solid #eee' }
