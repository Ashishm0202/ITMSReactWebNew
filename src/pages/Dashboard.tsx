import React, { useState, useEffect, useCallback, useRef } from 'react'
import { GPEntryMasterApi } from '../services/Api'
import { brand } from '../theme/colors'

const REFRESH_SEC = 20
const TODAY_STR   = new Date().toISOString().split('T')[0]

// ─── Types ────────────────────────────────────────────────────────────────────

type PipelineStage =
  | 'pending1stWeight'
  | 'pendingLoadUnload'
  | 'pending2ndWeight'
  | 'pendingExit'
  | 'exited'
  | 'forceExited'
  | 'other'

type DateFilter = 'today' | 'all'
type PtFilter   = 'all' | 'inbound' | 'outbound' | 'internal' | 'scrap'

interface DashRecord {
  id: string
  gatepassNo: string
  vehicleNo: string
  driverName: string
  transporter: string
  processType: string
  status: string
  weightStatus: string | null
  processStatus: string
  loadUnloadDone: boolean
  createdBy: string
  createdOn: string | null
  createdDate: string | null
  isExited: boolean
  isForceExited: boolean
  isInside: boolean
  isToday: boolean
  pipeline: PipelineStage
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

const sf = (obj: any, ...keys: string[]): any => {
  for (const k of keys) {
    if (obj?.[k] !== undefined && obj?.[k] !== null) return obj[k]
  }
  return undefined
}

const extractDate = (rec: any): string | null =>
  sf(rec,
    'createdAt','CreatedAt','createdDate','CreatedDate',
    'insertDate','InsertDate','entryDate','EntryDate',
    'createdOn','CreatedOn','addedOn','AddedOn',
    'dateCreated','DateCreated','timestamp','Timestamp',
  ) ?? null

const toDateStr = (raw: string | null): string | null => {
  if (!raw) return null
  try { const d = new Date(raw); if (isNaN(d.getTime())) return null; return d.toISOString().split('T')[0] }
  catch { return null }
}

const fmtDate = (raw: string | null): string => {
  if (!raw) return '—'
  try { const d = new Date(raw); if (isNaN(d.getTime())) return raw; return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) }
  catch { return raw }
}

const fmtTime = (d: Date) =>
  d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })

const parseRec = (rec: any): DashRecord => {
  let jsonData: any = {}
  let processStatus = ''
  try {
    const raw = sf(rec, 'jsonData', 'JsonData')
    if (raw) { jsonData = JSON.parse(raw); processStatus = (jsonData.status || '').toUpperCase() }
  } catch {}

  const status = (sf(rec, 'status', 'Status') || '').toUpperCase().trim()
  const ws     = sf(rec, 'weightStatus', 'WeightStatus') || null
  const pt     = (sf(rec, 'processType', 'ProcessType') || '').toLowerCase().trim().replace(/\u0000/g, '')

  const loadUnloadDone =
    pt === 'outbound' ? (processStatus === 'L'  || !!jsonData.loading)   :
    pt === 'inbound'  ? (processStatus === 'UL' || !!jsonData.unloading) : false

  const isExited      = status === 'E' || status === 'FE'
  const isForceExited = status === 'FE'

  let pipeline: PipelineStage
  if      (isForceExited)                   pipeline = 'forceExited'
  else if (isExited)                        pipeline = 'exited'
  else if (!ws)                             pipeline = 'pending1stWeight'
  else if (ws === 'W1' && !loadUnloadDone)  pipeline = 'pendingLoadUnload'
  else if (ws === 'W1' && loadUnloadDone)   pipeline = 'pending2ndWeight'
  else if (ws === 'W2')                     pipeline = 'pendingExit'
  else                                      pipeline = 'other'

  const createdOn   = extractDate(rec)
  const createdDate = toDateStr(createdOn)

  return {
    id:            String(sf(rec, 'id', 'Id') ?? ''),
    gatepassNo:    String(sf(rec, 'gatepassNo', 'GatepassNo', 'gatePassNo', 'GatePassNo') ?? ''),
    vehicleNo:     String(sf(rec, 'vehicleNo', 'VehicleNo') ?? ''),
    driverName:    String(sf(rec, 'driverName', 'DriverName') ?? ''),
    transporter:   String(sf(rec, 'transporter', 'Transporter') ?? ''),
    processType:   pt,
    status,
    weightStatus:  ws,
    processStatus,
    loadUnloadDone,
    createdBy:     String(sf(rec, 'createdBy', 'CreatedBy') ?? ''),
    createdOn,
    createdDate,
    isExited,
    isForceExited,
    isInside:      !isExited,
    isToday:       createdDate === TODAY_STR,
    pipeline,
  }
}

// CSV export
const exportCSV = (rows: DashRecord[]) => {
  const headers = ['Gate Pass No','Vehicle','Process','Status','Weight Status','Stage','Created On','Created By','Transporter']
  const stageLbl: Record<PipelineStage, string> = {
    pending1stWeight:'1st Weight',pendingLoadUnload:'Load/Unload',
    pending2ndWeight:'2nd Weight',pendingExit:'Pending Exit',
    exited:'Exited',forceExited:'Force Exited',other:'—',
  }
  const lines = [
    headers.join(','),
    ...rows.map(r => [
      r.gatepassNo, r.vehicleNo, r.processType, r.status,
      r.weightStatus || 'No weight', stageLbl[r.pipeline],
      fmtDate(r.createdOn), r.createdBy, r.transporter,
    ].map(v => `"${(v || '').replace(/"/g, '""')}"`).join(',')),
  ].join('\n')
  const blob = new Blob([lines], { type: 'text/csv' })
  const url  = URL.createObjectURL(blob)
  const a    = document.createElement('a')
  a.href = url; a.download = `gate-passes-${TODAY_STR}.csv`; a.click()
  URL.revokeObjectURL(url)
}

// ─── SVG Donut Chart ──────────────────────────────────────────────────────────

function DonutChart({ data, size = 160, centerLabel = 'Total' }: {
  data: { label: string; value: number; color: string }[]
  size?: number; centerLabel?: string
}) {
  const total  = data.reduce((s, d) => s + d.value, 0)
  const cx = size / 2, cy = size / 2, outerR = size / 2 - 8, innerR = outerR - 30

  const polarXY = (deg: number, r: number) => ({
    x: cx + r * Math.cos((deg - 90) * Math.PI / 180),
    y: cy + r * Math.sin((deg - 90) * Math.PI / 180),
  })

  if (total === 0) return (
    <svg width={size} height={size} style={{ display: 'block', flexShrink: 0 }}>
      <circle cx={cx} cy={cy} r={outerR} fill="#f1f5f9" />
      <circle cx={cx} cy={cy} r={innerR} fill="#fff" />
      <text x={cx} y={cy} textAnchor="middle" dominantBaseline="middle" fontSize={11} fill="#94a3b8">No data</text>
    </svg>
  )

  let angle = 0
  const slices = data.filter(d => d.value > 0).map(d => {
    const sweep = (d.value / total) * 360
    const s = angle, e = angle + sweep - 0.5; angle += sweep
    const p1 = polarXY(s, outerR), p2 = polarXY(e, outerR)
    const p3 = polarXY(e, innerR), p4 = polarXY(s, innerR)
    const lg = sweep > 180 ? 1 : 0
    return { ...d, path: `M${p1.x} ${p1.y} A${outerR} ${outerR} 0 ${lg} 1 ${p2.x} ${p2.y} L${p3.x} ${p3.y} A${innerR} ${innerR} 0 ${lg} 0 ${p4.x} ${p4.y}Z` }
  })

  return (
    <svg width={size} height={size} style={{ display: 'block', flexShrink: 0 }}>
      {slices.map((sl, i) => <path key={i} d={sl.path} fill={sl.color} />)}
      <circle cx={cx} cy={cy} r={innerR - 2} fill="#fff" />
      <text x={cx} y={cy - 9}  textAnchor="middle" fontSize={20} fontWeight="800" fill="#1e293b">{total}</text>
      <text x={cx} y={cy + 10} textAnchor="middle" fontSize={10} fill="#94a3b8">{centerLabel}</text>
    </svg>
  )
}

// ─── SVG Mini Ring ────────────────────────────────────────────────────────────

function MiniRing({ pct, color, size = 56 }: { pct: number; color: string; size?: number }) {
  const r = (size - 8) / 2, cx = size / 2, cy = size / 2
  const circ = 2 * Math.PI * r
  return (
    <svg width={size} height={size} style={{ display: 'block', flexShrink: 0 }}>
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="#f1f5f9" strokeWidth="5" />
      <circle cx={cx} cy={cy} r={r} fill="none" stroke={color} strokeWidth="5"
        strokeDasharray={circ} strokeDashoffset={circ * (1 - pct / 100)}
        strokeLinecap="round" style={{ transform: 'rotate(-90deg)', transformOrigin: '50% 50%', transition: 'stroke-dashoffset 0.7s ease' }} />
      <text x={cx} y={cy} textAnchor="middle" dominantBaseline="middle" fontSize={11} fontWeight="800" fill={color}>{pct}%</text>
    </svg>
  )
}

// ─── Horizontal Bar Chart ─────────────────────────────────────────────────────

function HorizBar({ data }: { data: { label: string; value: number; color: string; sub?: string }[] }) {
  const max = Math.max(...data.map(d => d.value), 1)
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {data.map(d => (
        <div key={d.label}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 5 }}>
            <div>
              <span style={{ fontSize: 12, fontWeight: 700, color: '#1e293b' }}>{d.label}</span>
              {d.sub && <span style={{ fontSize: 10, color: '#94a3b8', marginLeft: 6 }}>{d.sub}</span>}
            </div>
            <span style={{ fontSize: 15, fontWeight: 900, color: d.color }}>{d.value}</span>
          </div>
          <div style={{ height: 9, background: '#f1f5f9', borderRadius: 6, overflow: 'hidden' }}>
            <div style={{ height: '100%', width: `${(d.value / max) * 100}%`, background: `linear-gradient(90deg,${d.color}bb,${d.color})`, borderRadius: 6, minWidth: d.value > 0 ? 8 : 0, transition: 'width 0.8s cubic-bezier(.4,0,.2,1)' }} />
          </div>
        </div>
      ))}
    </div>
  )
}

// ─── Today Progress Bar (inside KPI card) ─────────────────────────────────────

function TodayBar({ todayVal, totalVal, color }: { todayVal: number; totalVal: number; color: string }) {
  const pct = totalVal > 0 ? Math.round((todayVal / totalVal) * 100) : 0
  return (
    <div>
      <div style={{ height: 5, background: '#f1f5f9', borderRadius: 4, overflow: 'hidden', marginTop: 6 }}>
        <div style={{ height: '100%', width: `${pct}%`, background: color, borderRadius: 4, minWidth: todayVal > 0 ? 6 : 0, transition: 'width 0.6s ease' }} />
      </div>
      <div style={{ fontSize: 10, color: '#94a3b8', marginTop: 3 }}>{todayVal} today of {totalVal}</div>
    </div>
  )
}

// ─── KPI Card ─────────────────────────────────────────────────────────────────

function KpiCard({ icon, label, value, todayValue, color, bg, sub }: {
  icon: string; label: string; value: number; todayValue: number; color: string; bg: string; sub: string
}) {
  return (
    <div style={{ background: '#fff', borderRadius: 14, padding: '18px 20px', boxShadow: '0 2px 14px rgba(0,0,0,0.07)', borderTop: `4px solid ${color}`, display: 'flex', flexDirection: 'column', gap: 4, flex: '1 1 150px', minWidth: 130 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 2 }}>
        <span style={{ fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{label}</span>
        <div style={{ width: 34, height: 34, borderRadius: 9, background: bg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          <i className={`fa-solid ${icon}`} style={{ color, fontSize: 14 }} />
        </div>
      </div>
      <div style={{ fontSize: 34, fontWeight: 900, color: '#1e293b', lineHeight: 1 }}>{value}</div>
      <div style={{ fontSize: 11, color: '#94a3b8' }}>{sub}</div>
      <TodayBar todayVal={todayValue} totalVal={value} color={color} />
    </div>
  )
}

// ─── Insight Card (completion rate etc.) ─────────────────────────────────────

function InsightCard({ icon, label, pct, num, den, color, bg, sub }: {
  icon: string; label: string; pct: number; num: number; den: number; color: string; bg: string; sub: string
}) {
  return (
    <div style={{ background: '#fff', borderRadius: 14, padding: '16px 18px', boxShadow: '0 2px 14px rgba(0,0,0,0.07)', borderTop: `4px solid ${color}`, display: 'flex', alignItems: 'center', gap: 14, flex: '1 1 150px', minWidth: 130 }}>
      <MiniRing pct={pct} color={color} size={56} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 2 }}>{label}</div>
        <div style={{ fontSize: 22, fontWeight: 900, color, lineHeight: 1 }}>{pct}<span style={{ fontSize: 13 }}>%</span></div>
        <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 2 }}>{num} of {den} — {sub}</div>
      </div>
    </div>
  )
}

// ─── Regular Pipeline Stage Card ─────────────────────────────────────────────

function StageCard({ step, label, icon, color, bg, total, inCount, outCount, todayCount }: {
  step: number; label: string; icon: string; color: string; bg: string
  total: number; inCount: number; outCount: number; todayCount: number
}) {
  return (
    <div style={{ background: '#fff', borderRadius: 12, padding: '14px 15px', boxShadow: total > 0 ? `0 4px 18px ${color}22` : '0 2px 8px rgba(0,0,0,0.05)', border: total > 0 ? `2px solid ${color}55` : '2px solid #f1f5f9', flex: '1 1 0', minWidth: 108, position: 'relative' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 10 }}>
        <div style={{ width: 26, height: 26, borderRadius: 7, background: bg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          <i className={`fa-solid ${icon}`} style={{ color, fontSize: 11 }} />
        </div>
        <span style={{ fontSize: 10, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em', lineHeight: 1.3 }}>{label}</span>
      </div>
      <div style={{ fontSize: 28, fontWeight: 900, color: total > 0 ? color : '#cbd5e1', lineHeight: 1, marginBottom: 6 }}>{total}</div>
      <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginBottom: todayCount > 0 ? 5 : 0 }}>
        {inCount  > 0 && <span style={{ fontSize: 10, background: '#dcfce7', color: '#16a34a', borderRadius: 20, padding: '2px 7px', fontWeight: 700 }}>↓ {inCount} In</span>}
        {outCount > 0 && <span style={{ fontSize: 10, background: '#dbeafe', color: '#0284c7', borderRadius: 20, padding: '2px 7px', fontWeight: 700 }}>↑ {outCount} Out</span>}
        {total === 0  && <span style={{ fontSize: 10, color: '#cbd5e1' }}>None</span>}
      </div>
      {todayCount > 0 && <div style={{ fontSize: 10, color, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 3 }}><i className="fa-solid fa-calendar-day" style={{ fontSize: 9 }} />{todayCount} today</div>}
      <div style={{ position: 'absolute', top: -9, right: -9, width: 20, height: 20, borderRadius: '50%', background: total > 0 ? color : '#e2e8f0', color: total > 0 ? '#fff' : '#94a3b8', fontSize: 10, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: total > 0 ? `0 2px 6px ${color}50` : 'none' }}>{step}</div>
    </div>
  )
}

// ─── Load / Unload Split Card (step 2) ───────────────────────────────────────

function LoadUnloadCard({ step, unloadCount, loadCount, todayCount }: {
  step: number; unloadCount: number; loadCount: number; todayCount: number
}) {
  const total = unloadCount + loadCount
  const color = '#7c3aed', bg = '#ede9fe'
  return (
    <div style={{ background: '#fff', borderRadius: 12, padding: '14px 15px', boxShadow: total > 0 ? `0 4px 18px ${color}22` : '0 2px 8px rgba(0,0,0,0.05)', border: total > 0 ? `2px solid ${color}55` : '2px solid #f1f5f9', flex: '1 1 0', minWidth: 140, position: 'relative' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 8 }}>
        <div style={{ width: 26, height: 26, borderRadius: 7, background: bg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          <i className="fa-solid fa-boxes-stacked" style={{ color, fontSize: 11 }} />
        </div>
        <div>
          <div style={{ fontSize: 10, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em', lineHeight: 1.2 }}>Load / Unload</div>
          <div style={{ fontSize: 9, color: '#94a3b8' }}>Pending at stage 2</div>
        </div>
      </div>

      {/* Big total */}
      <div style={{ fontSize: 26, fontWeight: 900, color: total > 0 ? color : '#cbd5e1', lineHeight: 1, marginBottom: 8 }}>{total}</div>

      {/* Split left/right counts */}
      <div style={{ display: 'flex', borderRadius: 9, overflow: 'hidden', border: '1.5px solid #f1f5f9' }}>
        <div style={{ flex: 1, padding: '8px 10px', background: '#f0fdf4', textAlign: 'center', borderRight: '1.5px solid #f1f5f9' }}>
          <div style={{ fontSize: 20, fontWeight: 900, color: '#16a34a', lineHeight: 1 }}>{unloadCount}</div>
          <div style={{ fontSize: 9, fontWeight: 800, color: '#16a34a', marginTop: 2 }}>↓ UNLOADING</div>
          <div style={{ fontSize: 9, color: '#94a3b8', marginTop: 1 }}>Inbound</div>
        </div>
        <div style={{ flex: 1, padding: '8px 10px', background: '#eff6ff', textAlign: 'center' }}>
          <div style={{ fontSize: 20, fontWeight: 900, color: '#0284c7', lineHeight: 1 }}>{loadCount}</div>
          <div style={{ fontSize: 9, fontWeight: 800, color: '#0284c7', marginTop: 2 }}>↑ LOADING</div>
          <div style={{ fontSize: 9, color: '#94a3b8', marginTop: 1 }}>Outbound</div>
        </div>
      </div>

      {todayCount > 0 && (
        <div style={{ fontSize: 10, color, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 3, marginTop: 6 }}>
          <i className="fa-solid fa-calendar-day" style={{ fontSize: 9 }} />{todayCount} today
        </div>
      )}
      <div style={{ position: 'absolute', top: -9, right: -9, width: 20, height: 20, borderRadius: '50%', background: total > 0 ? color : '#e2e8f0', color: total > 0 ? '#fff' : '#94a3b8', fontSize: 10, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: total > 0 ? `0 2px 6px ${color}50` : 'none' }}>{step}</div>
    </div>
  )
}

// ─── Meta maps ────────────────────────────────────────────────────────────────

const PT_META: Record<string, { label: string; icon: string; color: string; bg: string }> = {
  inbound:  { label: 'Inbound',  icon: 'fa-arrow-down',    color: '#16a34a', bg: '#dcfce7' },
  outbound: { label: 'Outbound', icon: 'fa-arrow-up',      color: '#0284c7', bg: '#dbeafe' },
  internal: { label: 'Internal', icon: 'fa-arrows-rotate', color: '#d97706', bg: '#fef3c7' },
  scrap:    { label: 'Scrap',    icon: 'fa-trash-can',     color: '#dc2626', bg: '#fee2e2' },
}
const STATUS_META: Record<string, { label: string; color: string; bg: string }> = {
  C:  { label: 'Active',     color: '#16a34a', bg: '#dcfce7' },
  E:  { label: 'Exited',     color: '#d97706', bg: '#fef3c7' },
  FE: { label: 'Force Exit', color: '#dc2626', bg: '#fee2e2' },
}
const WS_META: Record<string, { label: string; color: string; bg: string }> = {
  W1: { label: 'W1', color: '#0369a1', bg: '#e0f2fe' },
  W2: { label: 'W2', color: '#0891b2', bg: '#cffafe' },
}
const STAGE_LABEL: Record<PipelineStage, string> = {
  pending1stWeight:'1st Weight', pendingLoadUnload:'Load/Unload',
  pending2ndWeight:'2nd Weight', pendingExit:'Pending Exit',
  exited:'Exited', forceExited:'Force Exited', other:'—',
}
const STAGE_COLOR: Record<PipelineStage, string> = {
  pending1stWeight:'#0369a1', pendingLoadUnload:'#7c3aed',
  pending2ndWeight:'#0891b2', pendingExit:'#d97706',
  exited:'#16a34a', forceExited:'#dc2626', other:'#64748b',
}

const Pill = ({ bg, color, children }: { bg: string; color: string; children: React.ReactNode }) => (
  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, padding: '2px 9px', borderRadius: 20, background: bg, color, fontWeight: 700, fontSize: 11, whiteSpace: 'nowrap' }}>
    {children}
  </span>
)

const SectionHdr = ({ icon, title, sub, iconBg, iconColor, right }: { icon: string; title: string; sub: string; iconBg: string; iconColor: string; right?: React.ReactNode }) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
    <div style={{ width: 32, height: 32, borderRadius: 8, background: iconBg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
      <i className={`fa-solid ${icon}`} style={{ color: iconColor, fontSize: 13 }} />
    </div>
    <div style={{ flex: 1 }}>
      <div style={{ fontWeight: 800, fontSize: 14, color: '#1e293b' }}>{title}</div>
      <div style={{ fontSize: 11, color: brand.textSecondary }}>{sub}</div>
    </div>
    {right}
  </div>
)

// ─── Top Transporters ────────────────────────────────────────────────────────

function TopTransporters({ records }: { records: DashRecord[] }) {
  const active = records.filter(r => r.isInside && r.transporter)
  const map: Record<string, { total: number; inbound: number; outbound: number }> = {}
  active.forEach(r => {
    const k = r.transporter
    if (!map[k]) map[k] = { total: 0, inbound: 0, outbound: 0 }
    map[k].total++
    if (r.processType === 'inbound')  map[k].inbound++
    if (r.processType === 'outbound') map[k].outbound++
  })
  const sorted = Object.entries(map).sort((a, b) => b[1].total - a[1].total).slice(0, 6)
  const maxVal = sorted[0]?.[1].total || 1

  if (sorted.length === 0) return (
    <div style={{ textAlign: 'center', padding: '20px 0', color: '#94a3b8', fontSize: 13 }}>
      <i className="fa-solid fa-building-columns" style={{ display: 'block', fontSize: 24, marginBottom: 6, opacity: 0.3 }} />
      No active transporters
    </div>
  )

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
      {sorted.map(([name, c], i) => (
        <div key={name}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
            <div style={{ width: 20, height: 20, borderRadius: '50%', background: brand.primaryLight, color: brand.primary, fontSize: 10, fontWeight: 900, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{i + 1}</div>
            <span style={{ fontSize: 12, fontWeight: 700, color: '#1e293b', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={name}>{name}</span>
            <div style={{ display: 'flex', gap: 4 }}>
              {c.inbound  > 0 && <span style={{ fontSize: 10, background: '#dcfce7', color: '#16a34a', borderRadius: 20, padding: '1px 6px', fontWeight: 700 }}>↓{c.inbound}</span>}
              {c.outbound > 0 && <span style={{ fontSize: 10, background: '#dbeafe', color: '#0284c7', borderRadius: 20, padding: '1px 6px', fontWeight: 700 }}>↑{c.outbound}</span>}
              <span style={{ fontSize: 12, fontWeight: 900, color: brand.primary, minWidth: 18, textAlign: 'right' }}>{c.total}</span>
            </div>
          </div>
          <div style={{ height: 5, background: '#f1f5f9', borderRadius: 3, overflow: 'hidden' }}>
            <div style={{ height: '100%', width: `${(c.total / maxVal) * 100}%`, background: `linear-gradient(90deg,${brand.primary}88,${brand.primary})`, borderRadius: 3, transition: 'width 0.7s ease' }} />
          </div>
        </div>
      ))}
    </div>
  )
}

// ─── Process Type Breakdown Cards ─────────────────────────────────────────────

function ProcessTypeCards({ records }: { records: DashRecord[] }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8 }}>
      {(['inbound','outbound','internal','scrap'] as const).map(pt => {
        const meta  = PT_META[pt]
        const total = records.filter(r => r.processType === pt).length
        const active = records.filter(r => r.processType === pt && r.isInside).length
        const exited = records.filter(r => r.processType === pt && r.isExited).length
        return (
          <div key={pt} style={{ background: meta.bg, borderRadius: 10, padding: '10px 12px', border: `1.5px solid ${meta.color}20` }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
              <i className={`fa-solid ${meta.icon}`} style={{ color: meta.color, fontSize: 12 }} />
              <span style={{ fontSize: 11, fontWeight: 800, color: meta.color, textTransform: 'uppercase', letterSpacing: '0.04em' }}>{meta.label}</span>
            </div>
            <div style={{ fontSize: 24, fontWeight: 900, color: meta.color, lineHeight: 1, marginBottom: 4 }}>{total}</div>
            <div style={{ display: 'flex', gap: 6 }}>
              <span style={{ fontSize: 10, color: '#16a34a', fontWeight: 700 }}>{active} active</span>
              <span style={{ fontSize: 10, color: '#94a3b8' }}>·</span>
              <span style={{ fontSize: 10, color: '#d97706', fontWeight: 700 }}>{exited} exited</span>
            </div>
          </div>
        )
      })}
    </div>
  )
}

// ─── Main Dashboard ───────────────────────────────────────────────────────────

export default function Dashboard() {
  const [allRecords, setAllRecords] = useState<DashRecord[]>([])
  const [loading, setLoading]       = useState(true)
  const [lastRefresh, setLastRefresh] = useState(new Date())
  const [countdown, setCountdown]   = useState(REFRESH_SEC)
  const [error, setError]           = useState<string | null>(null)
  const [dateFilter, setDateFilter] = useState<DateFilter>('all')
  const [tableSearch, setTableSearch] = useState('')
  const [tablePtFilter, setTablePtFilter] = useState<PtFilter>('all')
  const autoRef  = useRef<ReturnType<typeof setInterval> | null>(null)
  const cdRef    = useRef<ReturnType<typeof setInterval> | null>(null)
  const startRef = useRef(Date.now())

  const fetchData = useCallback(async () => {
    setLoading(true); setError(null)
    try {
      const data = await GPEntryMasterApi.getAll()
      if (Array.isArray(data)) setAllRecords(data.map(parseRec))
    } catch { setError('Failed to load data — will retry automatically.') }
    finally { setLoading(false); setLastRefresh(new Date()); startRef.current = Date.now() }
  }, [])

  useEffect(() => {
    fetchData()
    autoRef.current = setInterval(fetchData, REFRESH_SEC * 1000)
    cdRef.current   = setInterval(() => {
      const elapsed = Math.floor((Date.now() - startRef.current) / 1000)
      setCountdown(Math.max(0, REFRESH_SEC - elapsed))
    }, 500)
    return () => { if (autoRef.current) clearInterval(autoRef.current); if (cdRef.current) clearInterval(cdRef.current) }
  }, [fetchData])

  // ── Date-filtered set ───────────────────────────────────────────────────────
  const records   = dateFilter === 'today' ? allRecords.filter(r => r.isToday) : allRecords
  const todayRecs = allRecords.filter(r => r.isToday)
  const hasDates  = allRecords.some(r => r.createdDate !== null)

  // ── Core metrics ────────────────────────────────────────────────────────────
  const total       = records.length
  const inside      = records.filter(r => r.isInside).length
  const exitedTotal = records.filter(r => r.isExited).length
  const feTotal     = records.filter(r => r.isForceExited).length

  const tTotal  = todayRecs.length
  const tInside = todayRecs.filter(r => r.isInside).length
  const tExited = todayRecs.filter(r => r.isExited).length
  const tFE     = todayRecs.filter(r => r.isForceExited).length

  const bp = (s: PipelineStage) => records.filter(r => r.pipeline === s)
  const p1 = bp('pending1stWeight'), p2 = bp('pendingLoadUnload')
  const p3 = bp('pending2ndWeight'), p4 = bp('pendingExit')

  const cnt      = (s: PipelineStage, pt: string) => records.filter(r => r.pipeline === s && r.processType === pt).length
  const cntToday = (s: PipelineStage) => records.filter(r => r.pipeline === s && r.isToday).length

  const noWeight   = records.filter(r => !r.weightStatus && !r.isExited).length
  const w1Count    = records.filter(r => r.weightStatus === 'W1').length
  const w2Count    = records.filter(r => r.weightStatus === 'W2').length
  const w1Inbound  = records.filter(r => r.weightStatus === 'W1' && r.processType === 'inbound').length
  const w1Outbound = records.filter(r => r.weightStatus === 'W1' && r.processType === 'outbound').length
  const w2Inbound  = records.filter(r => r.weightStatus === 'W2' && r.processType === 'inbound').length
  const w2Outbound = records.filter(r => r.weightStatus === 'W2' && r.processType === 'outbound').length

  // Load/Unload split counts
  const unloadPending = cnt('pendingLoadUnload', 'inbound')
  const loadPending   = cnt('pendingLoadUnload', 'outbound')

  // Insight metrics
  const completionPct  = total > 0 ? Math.round((exitedTotal / total) * 100) : 0
  const forceExitRate  = exitedTotal > 0 ? Math.round((feTotal / exitedTotal) * 100) : 0
  const w2ReadyPct     = inside > 0 ? Math.round((p4.length / Math.max(inside, 1)) * 100) : 0

  // Table data with search + filter
  const tableData = records
    .filter(r => tablePtFilter === 'all' || r.processType === tablePtFilter)
    .filter(r => {
      const q = tableSearch.toLowerCase()
      return !q || r.gatepassNo.toLowerCase().includes(q) || r.vehicleNo.toLowerCase().includes(q) || r.driverName.toLowerCase().includes(q) || r.transporter.toLowerCase().includes(q)
    })
    .sort((a, b) => {
      if (a.isExited !== b.isExited) return a.isExited ? 1 : -1
      if (a.createdDate && b.createdDate) return b.createdDate.localeCompare(a.createdDate)
      return b.gatepassNo.localeCompare(a.gatepassNo)
    })

  const progPct = Math.round((countdown / REFRESH_SEC) * 100)

  const tabBtn = (active: boolean, color: string): React.CSSProperties => ({
    padding: '7px 16px', borderRadius: 8, fontWeight: 700, fontSize: 12, cursor: 'pointer', border: 'none',
    background: active ? color : '#f1f5f9', color: active ? '#fff' : '#64748b', transition: 'all 0.15s',
  })

  const card: React.CSSProperties = {
    background: '#fff', borderRadius: 14, padding: '18px 22px',
    boxShadow: '0 2px 12px rgba(0,0,0,0.07)', marginBottom: 18,
  }

  return (
    <div style={{ padding: 22, background: brand.background, minHeight: '100vh' }}>

      {/* ── Page Header ── */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div style={{ width: 48, height: 48, borderRadius: 13, background: `linear-gradient(135deg,${brand.primary},${brand.primaryDark})`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: `0 4px 16px ${brand.primary}50` }}>
            <i className="fa-solid fa-gauge-high" style={{ color: '#fff', fontSize: 21 }} />
          </div>
          <div>
            <h1 style={{ margin: 0, fontSize: 21, fontWeight: 900, color: brand.primary, letterSpacing: '-0.02em' }}>Live Gate Dashboard</h1>
            <p style={{ margin: '2px 0 0', fontSize: 13, color: brand.textSecondary }}>Real-time vehicle & gate pass monitoring — status · weight · pipeline</p>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          {/* Countdown ring */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 9, background: '#fff', borderRadius: 10, padding: '7px 14px', boxShadow: '0 2px 8px rgba(0,0,0,0.07)', fontSize: 12 }}>
            <div style={{ position: 'relative', width: 28, height: 28, flexShrink: 0 }}>
              <svg width="28" height="28" viewBox="0 0 28 28" style={{ transform: 'rotate(-90deg)' }}>
                <circle cx="14" cy="14" r="11" fill="none" stroke="#e2e8f0" strokeWidth="3" />
                <circle cx="14" cy="14" r="11" fill="none" stroke={brand.primary} strokeWidth="3"
                  strokeDasharray={`${2 * Math.PI * 11}`}
                  strokeDashoffset={`${2 * Math.PI * 11 * (1 - progPct / 100)}`}
                  strokeLinecap="round" style={{ transition: 'stroke-dashoffset 0.5s linear' }} />
              </svg>
              <span style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 8, fontWeight: 900, color: brand.primary }}>{countdown}</span>
            </div>
            <span style={{ color: brand.textSecondary, fontWeight: 600 }}>Refresh in <strong style={{ color: brand.primary }}>{countdown}s</strong></span>
          </div>
          <div style={{ fontSize: 12, color: brand.textSecondary, background: '#fff', padding: '7px 12px', borderRadius: 10, boxShadow: '0 2px 8px rgba(0,0,0,0.07)', whiteSpace: 'nowrap' }}>
            <i className="fa-regular fa-clock" style={{ marginRight: 5, color: brand.primary }} />
            <strong>{fmtTime(lastRefresh)}</strong>
          </div>
          <button onClick={fetchData} style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '8px 16px', border: `1.5px solid ${brand.primary}`, borderRadius: 10, background: '#fff', color: brand.primary, fontSize: 13, fontWeight: 700, cursor: 'pointer' }}>
            <i className={`fa-solid fa-rotate-right ${loading ? 'fa-spin' : ''}`} /> Refresh
          </button>
        </div>
      </div>

      {error && (
        <div style={{ background: '#fff5f5', border: '1.5px solid #fca5a5', borderRadius: 10, padding: '11px 16px', marginBottom: 16, fontSize: 13, color: '#b91c1c', display: 'flex', gap: 8 }}>
          <i className="fa-solid fa-triangle-exclamation" /> {error}
        </div>
      )}

      {/* ── Date Filter Bar ── */}
      <div style={{ ...card, padding: '12px 18px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, marginBottom: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <i className="fa-solid fa-calendar-days" style={{ color: brand.primary, fontSize: 13 }} />
          <span style={{ fontWeight: 700, fontSize: 13, color: '#1e293b' }}>Date Range</span>
          <span style={{ fontSize: 12, color: brand.textSecondary }}>
            — <strong style={{ color: brand.primary }}>{total}</strong> passes shown
            {dateFilter === 'today' && <span style={{ color: '#16a34a' }}> (today)</span>}
          </span>
        </div>
        <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
          {hasDates ? (
            <>
              <button onClick={() => setDateFilter('today')} style={tabBtn(dateFilter === 'today', '#16a34a')}>
                <i className="fa-solid fa-calendar-day" style={{ marginRight: 5 }} />Today ({tTotal})
              </button>
              <button onClick={() => setDateFilter('all')} style={tabBtn(dateFilter === 'all', brand.primary)}>
                <i className="fa-solid fa-calendar" style={{ marginRight: 5 }} />All Time ({allRecords.length})
              </button>
            </>
          ) : (
            <span style={{ fontSize: 11, color: '#94a3b8', fontStyle: 'italic' }}>
              <i className="fa-solid fa-circle-info" style={{ marginRight: 4 }} />Date filter unavailable — no date field in API
            </span>
          )}
          <span style={{ fontSize: 11, background: '#dcfce7', color: '#16a34a', padding: '3px 10px', borderRadius: 20, fontWeight: 700 }}>↓ Inbound = Unloading</span>
          <span style={{ fontSize: 11, background: '#dbeafe', color: '#0284c7', padding: '3px 10px', borderRadius: 20, fontWeight: 700 }}>↑ Outbound = Loading</span>
        </div>
      </div>

      {/* ── KPI Cards ── */}
      <div style={{ display: 'flex', gap: 14, marginBottom: 18, flexWrap: 'wrap' }}>
        <KpiCard icon="fa-ticket"              label="Total Gate Passes" value={total}       todayValue={dateFilter === 'all' ? tTotal  : total}      color={brand.primary} bg={brand.primaryLight} sub="All records in scope" />
        <KpiCard icon="fa-truck"               label="Vehicles Inside"   value={inside}      todayValue={dateFilter === 'all' ? tInside : inside}      color="#16a34a"       bg="#dcfce7"            sub="Status: C (not exited)" />
        <KpiCard icon="fa-right-from-bracket"  label="Total Exited"      value={exitedTotal} todayValue={dateFilter === 'all' ? tExited : exitedTotal} color="#d97706"       bg="#fef3c7"            sub="Status: E + FE" />
        <KpiCard icon="fa-person-running-fast" label="Force Exited"      value={feTotal}     todayValue={dateFilter === 'all' ? tFE     : feTotal}     color="#dc2626"       bg="#fee2e2"            sub="Status: FE" />
      </div>

      {/* ── Insight / Rate Cards ── */}
      <div style={{ display: 'flex', gap: 14, marginBottom: 18, flexWrap: 'wrap' }}>
        <InsightCard icon="fa-circle-check"         label="Completion Rate"   pct={completionPct} num={exitedTotal} den={total}       color="#16a34a" bg="#dcfce7" sub="vehicles exited successfully" />
        <InsightCard icon="fa-person-running-fast"  label="Force Exit Rate"   pct={forceExitRate} num={feTotal}     den={exitedTotal}  color="#dc2626" bg="#fee2e2" sub="of all exits were forced" />
        <InsightCard icon="fa-right-from-bracket"   label="Exit Ready (W2)"  pct={w2ReadyPct}    num={p4.length}   den={Math.max(inside,1)} color="#d97706" bg="#fef3c7" sub="active vehicles ready to exit" />
        <InsightCard icon="fa-weight-scale"         label="W1 Coverage"      pct={total > 0 ? Math.round(((w1Count + w2Count) / total) * 100) : 0} num={w1Count + w2Count} den={total} color="#0369a1" bg="#e0f2fe" sub="gate passes with at least 1 weight" />
      </div>

      {/* ── Pipeline Flow ── */}
      <div style={card}>
        <SectionHdr icon="fa-arrow-right-long" title="Gate Pass Pipeline" sub="Vehicles pending at each process stage — today count in teal if any" iconBg={brand.primaryLight} iconColor={brand.primary} />
        <div style={{ display: 'flex', gap: 8, alignItems: 'stretch', flexWrap: 'wrap' }}>
          <StageCard    step={1} label="Pending 1st Weight"  icon="fa-weight-scale"       color="#0369a1" bg="#e0f2fe" total={p1.length}    inCount={cnt('pending1stWeight','inbound')}  outCount={cnt('pending1stWeight','outbound')}  todayCount={cntToday('pending1stWeight')} />
          <div style={{ display: 'flex', alignItems: 'center', color: '#cbd5e1', flexShrink: 0 }}><i className="fa-solid fa-chevron-right" /></div>
          <LoadUnloadCard step={2} unloadCount={unloadPending} loadCount={loadPending}    todayCount={cntToday('pendingLoadUnload')} />
          <div style={{ display: 'flex', alignItems: 'center', color: '#cbd5e1', flexShrink: 0 }}><i className="fa-solid fa-chevron-right" /></div>
          <StageCard    step={3} label="Pending 2nd Weight"  icon="fa-scale-balanced"     color="#0891b2" bg="#cffafe" total={p3.length}    inCount={cnt('pending2ndWeight','inbound')}  outCount={cnt('pending2ndWeight','outbound')}  todayCount={cntToday('pending2ndWeight')} />
          <div style={{ display: 'flex', alignItems: 'center', color: '#cbd5e1', flexShrink: 0 }}><i className="fa-solid fa-chevron-right" /></div>
          <StageCard    step={4} label="Pending Exit"        icon="fa-right-from-bracket" color="#d97706" bg="#fef3c7" total={p4.length}    inCount={cnt('pendingExit','inbound')}       outCount={cnt('pendingExit','outbound')}       todayCount={cntToday('pendingExit')} />
          <div style={{ display: 'flex', alignItems: 'center', color: '#cbd5e1', flexShrink: 0 }}><i className="fa-solid fa-chevron-right" /></div>
          <StageCard    step={5} label="Exited"              icon="fa-circle-check"       color="#16a34a" bg="#dcfce7" total={exitedTotal}  inCount={records.filter(r => r.isExited && r.processType === 'inbound').length} outCount={records.filter(r => r.isExited && r.processType === 'outbound').length} todayCount={records.filter(r => r.isExited && r.isToday).length} />
        </div>
      </div>

      {/* ── Charts Row ── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16, marginBottom: 18 }}>

        {/* Status Donut */}
        <div style={{ background: '#fff', borderRadius: 14, padding: '18px 20px', boxShadow: '0 2px 12px rgba(0,0,0,0.07)' }}>
          <div style={{ fontWeight: 800, fontSize: 13, color: '#1e293b', marginBottom: 2 }}>Status Breakdown</div>
          <div style={{ fontSize: 11, color: brand.textSecondary, marginBottom: 14 }}>Active (C) · Exited (E) · Force Exit (FE)</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <DonutChart size={148} centerLabel="Gate Passes" data={[
              { label: 'Active (C)',       value: records.filter(r => r.status === 'C').length,  color: '#16a34a' },
              { label: 'Exited (E)',       value: records.filter(r => r.status === 'E').length,  color: '#d97706' },
              { label: 'Force Exit (FE)', value: records.filter(r => r.status === 'FE').length, color: '#dc2626' },
            ]} />
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 10 }}>
              {[
                { label: 'Active (C)',       value: records.filter(r => r.status === 'C').length,  color: '#16a34a', today: todayRecs.filter(r => r.status === 'C').length },
                { label: 'Exited (E)',       value: records.filter(r => r.status === 'E').length,  color: '#d97706', today: todayRecs.filter(r => r.status === 'E').length },
                { label: 'Force Exit (FE)', value: records.filter(r => r.status === 'FE').length, color: '#dc2626', today: todayRecs.filter(r => r.status === 'FE').length },
              ].map(sl => (
                <div key={sl.label}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                    <div style={{ width: 9, height: 9, borderRadius: '50%', background: sl.color, flexShrink: 0 }} />
                    <span style={{ fontSize: 12, color: '#475569', flex: 1 }}>{sl.label}</span>
                    <span style={{ fontSize: 14, fontWeight: 900, color: sl.color }}>{sl.value}</span>
                  </div>
                  {hasDates && <div style={{ fontSize: 10, color: '#94a3b8', paddingLeft: 16, marginTop: 1 }}>{sl.today} today</div>}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Pipeline Bar */}
        <div style={{ background: '#fff', borderRadius: 14, padding: '18px 20px', boxShadow: '0 2px 12px rgba(0,0,0,0.07)' }}>
          <div style={{ fontWeight: 800, fontSize: 13, color: '#1e293b', marginBottom: 2 }}>Pipeline Pending</div>
          <div style={{ fontSize: 11, color: brand.textSecondary, marginBottom: 16 }}>Vehicles awaiting action at each stage</div>
          <HorizBar data={[
            { label: 'Pending 1st Weight',  value: p1.length,   color: '#0369a1', sub: 'Tare / Gross' },
            { label: 'Pending Unloading',   value: unloadPending, color: '#16a34a', sub: 'Inbound W1' },
            { label: 'Pending Loading',     value: loadPending,   color: '#0284c7', sub: 'Outbound W1' },
            { label: 'Pending 2nd Weight',  value: p3.length,   color: '#0891b2', sub: 'Gross / Tare' },
            { label: 'Pending Exit',        value: p4.length,   color: '#d97706', sub: 'W2 done' },
          ]} />
        </div>

        {/* Process Type + Top Transporters */}
        <div style={{ background: '#fff', borderRadius: 14, padding: '18px 20px', boxShadow: '0 2px 12px rgba(0,0,0,0.07)' }}>
          <div style={{ fontWeight: 800, fontSize: 13, color: '#1e293b', marginBottom: 2 }}>Process Type</div>
          <div style={{ fontSize: 11, color: brand.textSecondary, marginBottom: 14 }}>Breakdown by category</div>
          <ProcessTypeCards records={records} />
        </div>
      </div>

      {/* ── Weight + Top Transporters Row ── */}
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 16, marginBottom: 18 }}>

        {/* Weight Status */}
        <div style={card}>
          <SectionHdr icon="fa-weight-scale" title="Weigh Bridge Status" sub="W1 = 1st weight (Tare or Gross) · W2 = 2nd weight (Gross or Tare)" iconBg="#e0f2fe" iconColor="#0369a1" />
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 10 }}>
            {/* No Weight */}
            <div style={{ background: '#f8fafc', borderRadius: 10, padding: '14px', border: '1.5px solid #e2e8f0' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                <i className="fa-solid fa-circle-exclamation" style={{ color: '#64748b', fontSize: 14 }} />
                <span style={{ fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>No Weight</span>
              </div>
              <div style={{ fontSize: 28, fontWeight: 900, color: '#64748b', lineHeight: 1, marginBottom: 8 }}>{noWeight}</div>
              <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                <Pill bg="#dcfce7" color="#16a34a">↓ {records.filter(r => !r.weightStatus && !r.isExited && r.processType === 'inbound').length} Tare due</Pill>
                <Pill bg="#dbeafe" color="#0284c7">↑ {records.filter(r => !r.weightStatus && !r.isExited && r.processType === 'outbound').length} Gross due</Pill>
              </div>
            </div>
            {/* W1 */}
            <div style={{ background: '#eff8ff', borderRadius: 10, padding: '14px', border: '1.5px solid #bae6fd' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                <i className="fa-solid fa-weight-scale" style={{ color: '#0369a1', fontSize: 14 }} />
                <span style={{ fontSize: 11, fontWeight: 700, color: '#0369a1', textTransform: 'uppercase' }}>W1 — 1st Done</span>
              </div>
              <div style={{ fontSize: 28, fontWeight: 900, color: '#0369a1', lineHeight: 1, marginBottom: 8 }}>{w1Count}</div>
              <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                <Pill bg="#dcfce7" color="#16a34a">↓ {w1Inbound} Inbound</Pill>
                <Pill bg="#dbeafe" color="#0284c7">↑ {w1Outbound} Outbound</Pill>
              </div>
            </div>
            {/* W2 */}
            <div style={{ background: '#ecfeff', borderRadius: 10, padding: '14px', border: '1.5px solid #a5f3fc' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                <i className="fa-solid fa-scale-balanced" style={{ color: '#0891b2', fontSize: 14 }} />
                <span style={{ fontSize: 11, fontWeight: 700, color: '#0891b2', textTransform: 'uppercase' }}>W2 — Both Done</span>
              </div>
              <div style={{ fontSize: 28, fontWeight: 900, color: '#0891b2', lineHeight: 1, marginBottom: 8 }}>{w2Count}</div>
              <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                <Pill bg="#dcfce7" color="#16a34a">↓ {w2Inbound} Inbound</Pill>
                <Pill bg="#dbeafe" color="#0284c7">↑ {w2Outbound} Outbound</Pill>
              </div>
            </div>
            {/* Inside vs Exited */}
            <div style={{ background: '#f0fdf4', borderRadius: 10, padding: '14px', border: '1.5px solid #bbf7d0' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                <i className="fa-solid fa-truck" style={{ color: '#16a34a', fontSize: 14 }} />
                <span style={{ fontSize: 11, fontWeight: 700, color: '#16a34a', textTransform: 'uppercase' }}>Gate Status</span>
              </div>
              <div style={{ display: 'flex', gap: 16, alignItems: 'flex-end', marginBottom: 6 }}>
                <div>
                  <div style={{ fontSize: 28, fontWeight: 900, color: '#16a34a', lineHeight: 1 }}>{inside}</div>
                  <div style={{ fontSize: 10, color: '#64748b', marginTop: 2 }}>Inside</div>
                </div>
                <div style={{ width: 1, height: 32, background: '#bbf7d0' }} />
                <div>
                  <div style={{ fontSize: 28, fontWeight: 900, color: '#d97706', lineHeight: 1 }}>{exitedTotal}</div>
                  <div style={{ fontSize: 10, color: '#64748b', marginTop: 2 }}>Exited</div>
                </div>
              </div>
              <div style={{ height: 5, background: '#bbf7d0', borderRadius: 3, overflow: 'hidden' }}>
                <div style={{ height: '100%', width: `${total > 0 ? (inside / total) * 100 : 0}%`, background: '#16a34a', borderRadius: 3 }} />
              </div>
            </div>
          </div>
        </div>

        {/* Top Transporters */}
        <div style={{ ...card, margin: 0 }}>
          <SectionHdr icon="fa-building-columns" title="Top Transporters" sub="By active vehicles inside (not exited)" iconBg={brand.primaryLight} iconColor={brand.primary} />
          <TopTransporters records={records} />
        </div>
      </div>

      {/* ── Activity Table ── */}
      <div style={{ background: '#fff', borderRadius: 14, boxShadow: '0 2px 12px rgba(0,0,0,0.07)', overflow: 'hidden' }}>
        <div style={{ padding: '14px 20px', borderBottom: '1px solid #f1f5f9' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ width: 32, height: 32, borderRadius: 8, background: brand.primaryLight, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <i className="fa-solid fa-list-check" style={{ color: brand.primary, fontSize: 13 }} />
              </div>
              <div>
                <div style={{ fontWeight: 800, fontSize: 14, color: '#1e293b' }}>Gate Pass Activity</div>
                <div style={{ fontSize: 11, color: brand.textSecondary }}>Active first · newest on top · {tableData.length} records</div>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              {loading && <i className="fa-solid fa-circle-notch fa-spin" style={{ color: brand.primary, fontSize: 14 }} />}
              <button onClick={() => exportCSV(tableData)} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '7px 14px', border: `1.5px solid ${brand.primary}`, borderRadius: 8, background: '#fff', color: brand.primary, fontSize: 12, fontWeight: 700, cursor: 'pointer' }}>
                <i className="fa-solid fa-file-csv" /> Export CSV
              </button>
            </div>
          </div>

          {/* Search + Process Filter */}
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
            <div style={{ position: 'relative', flex: '1 1 200px', maxWidth: 320 }}>
              <i className="fa-solid fa-magnifying-glass" style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8', fontSize: 12, pointerEvents: 'none' }} />
              <input
                value={tableSearch}
                onChange={e => setTableSearch(e.target.value)}
                placeholder="Search vehicle, GP no., driver, transporter…"
                style={{ width: '100%', paddingLeft: 30, paddingRight: 10, paddingTop: 7, paddingBottom: 7, border: '1.5px solid #e2e8f0', borderRadius: 8, fontSize: 12, color: '#1e293b', outline: 'none', background: '#f8fafc', boxSizing: 'border-box' }}
              />
              {tableSearch && (
                <button onClick={() => setTableSearch('')} style={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: '#94a3b8', padding: 0, fontSize: 12 }}>
                  <i className="fa-solid fa-xmark" />
                </button>
              )}
            </div>
            <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
              {(['all','inbound','outbound','internal','scrap'] as PtFilter[]).map(f => {
                const meta = f !== 'all' ? PT_META[f] : null
                const active = tablePtFilter === f
                return (
                  <button key={f} onClick={() => setTablePtFilter(f)}
                    style={{ padding: '6px 12px', borderRadius: 7, fontWeight: 700, fontSize: 11, cursor: 'pointer', border: 'none',
                      background: active ? (meta ? meta.color : brand.primary) : '#f1f5f9',
                      color: active ? '#fff' : '#64748b', transition: 'all 0.15s',
                    }}>
                    {meta && <i className={`fa-solid ${meta.icon}`} style={{ marginRight: 4, fontSize: 9 }} />}
                    {f === 'all' ? 'All' : meta?.label}
                  </button>
                )
              })}
            </div>
          </div>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: brand.primary }}>
                {['Gate Pass No.','Vehicle','Process','Status','Weight','Stage','Created On','Created By','Transporter'].map(h => (
                  <th key={h} style={{ padding: '10px 14px', fontSize: 11, fontWeight: 700, color: '#fff', textTransform: 'uppercase', letterSpacing: '0.05em', whiteSpace: 'nowrap', textAlign: 'left' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {tableData.length === 0 ? (
                <tr>
                  <td colSpan={9} style={{ padding: 48, textAlign: 'center', color: brand.textSecondary, fontSize: 13 }}>
                    <i className="fa-solid fa-inbox" style={{ display: 'block', fontSize: 28, marginBottom: 8, opacity: 0.3 }} />
                    {tableSearch || tablePtFilter !== 'all' ? 'No results match your filter' : 'No gate passes found'}
                  </td>
                </tr>
              ) : tableData.map((r, i) => {
                const pt  = PT_META[r.processType]
                const sm  = STATUS_META[r.status] || { label: r.status, color: '#64748b', bg: '#f1f5f9' }
                const ws  = r.weightStatus ? WS_META[r.weightStatus] : null
                const sc  = STAGE_COLOR[r.pipeline]
                const rowBg = r.isToday ? (i % 2 === 0 ? '#fffbeb' : '#fef9c3') : (i % 2 === 0 ? '#fff' : '#f8fafc')
                return (
                  <tr key={r.id} style={{ background: rowBg, borderBottom: '1px solid #f1f5f9' }}
                    onMouseEnter={e => (e.currentTarget.style.background = '#f0f5ff')}
                    onMouseLeave={e => (e.currentTarget.style.background = rowBg)}
                  >
                    <td style={{ padding: '9px 14px', fontWeight: 700, color: brand.primary, fontSize: 13, whiteSpace: 'nowrap' }}>
                      <i className="fa-solid fa-ticket" style={{ marginRight: 5, fontSize: 10 }} />{r.gatepassNo || '—'}
                      {r.isToday && <span style={{ marginLeft: 5, fontSize: 9, background: '#fef9c3', color: '#ca8a04', borderRadius: 10, padding: '1px 5px', fontWeight: 800 }}>TODAY</span>}
                    </td>
                    <td style={{ padding: '9px 14px', fontWeight: 600, fontSize: 13, whiteSpace: 'nowrap' }}>
                      <i className="fa-solid fa-truck" style={{ marginRight: 5, fontSize: 10, color: brand.textSecondary }} />{r.vehicleNo || '—'}
                    </td>
                    <td style={{ padding: '9px 14px' }}>
                      {pt ? <Pill bg={pt.bg} color={pt.color}><i className={`fa-solid ${pt.icon}`} style={{ fontSize: 9 }} />{pt.label}</Pill>
                          : <span style={{ fontSize: 12, color: '#94a3b8' }}>{r.processType || '—'}</span>}
                    </td>
                    <td style={{ padding: '9px 14px' }}>
                      <Pill bg={sm.bg} color={sm.color}>{sm.label}</Pill>
                    </td>
                    <td style={{ padding: '9px 14px' }}>
                      {ws ? <Pill bg={ws.bg} color={ws.color}>{ws.label}</Pill>
                          : <span style={{ fontSize: 11, color: '#94a3b8', fontStyle: 'italic' }}>No weight</span>}
                    </td>
                    <td style={{ padding: '9px 14px' }}>
                      <span style={{ display: 'inline-block', padding: '2px 9px', borderRadius: 20, background: sc + '18', color: sc, fontWeight: 700, fontSize: 11 }}>
                        {STAGE_LABEL[r.pipeline]}
                      </span>
                    </td>
                    <td style={{ padding: '9px 14px', fontSize: 12, color: '#475569', whiteSpace: 'nowrap' }}>
                      {r.createdOn
                        ? <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                            <i className="fa-regular fa-calendar" style={{ color: brand.primary, fontSize: 10 }} />{fmtDate(r.createdOn)}
                          </span>
                        : <span style={{ color: '#cbd5e1', fontStyle: 'italic' }}>—</span>}
                    </td>
                    <td style={{ padding: '9px 14px', fontSize: 12, color: '#475569' }}>{r.createdBy || '—'}</td>
                    <td style={{ padding: '9px 14px', fontSize: 12, color: '#475569' }}>{r.transporter || '—'}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        {hasDates && (
          <div style={{ padding: '9px 20px', borderTop: '1px solid #f1f5f9', display: 'flex', alignItems: 'center', gap: 16, fontSize: 11, color: brand.textSecondary }}>
            <span><span style={{ width: 11, height: 11, borderRadius: 3, background: '#fef9c3', border: '1px solid #fde047', display: 'inline-block', marginRight: 5, verticalAlign: 'middle' }} />Yellow rows = Today</span>
            <span><span style={{ width: 11, height: 11, borderRadius: 3, background: '#fff', border: '1px solid #e2e8f0', display: 'inline-block', marginRight: 5, verticalAlign: 'middle' }} />White rows = Previous dates</span>
          </div>
        )}
      </div>
    </div>
  )
}
