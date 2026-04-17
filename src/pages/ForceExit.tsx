import React, { useState, useEffect } from 'react'
import { brand } from '../theme/colors'
import { GPEntryMasterApi } from '../services/Api'
import { GPEntryMasterM } from '../types/GPEntryMasterM '
import { useData } from '../context/DataProvider'

// ─── Types ────────────────────────────────────────────────────────────────────

interface MaterialItem {
  id: string
  materialCode: string
  materialDescription: string
  qty: string
  uom: string
  [key: string]: any
}

interface Challan {
  id: string
  challanNo: string
  challanDate: string
  materials: MaterialItem[]
}

interface POEntry {
  id: string
  poNo: string
  poDate: string
  challans: Challan[]
}

interface OutboundMaterialItem {
  materialCode: string
  materialDescription: string
  qty: string
  uom: string
  datetime?: string
  status?: string
  sendBy?: string
}

interface GPJsonData {
  pos: POEntry[]
  sendBy?: string
  datetime?: string
  remark?: string
  process?: string
  status?: string
  outboundNo?: string
  outboundMaterials?: OutboundMaterialItem[]
  exitChallanNo?: string
  exitChallanDate?: string
}

interface GatePassItem {
  id: string
  gatepassNo: string
  vehicleNo: string
  driverName: string
  transporter: string
  processType: string
  loadingUnloadingFlag: number
  vehicleStatus: number
  multiWT: boolean
  status: string
  weightStatus: string | null
  companyId: string
  plantId: string
  createdBy: string
  prefix: string
  pos: POEntry[]
  processStatus: string
  outboundNo: string
  outboundMaterials: OutboundMaterialItem[]
  raw: GPEntryMasterM
}

// ─── Constants ────────────────────────────────────────────────────────────────

const PROCESS_TYPES = [
  { value: 'inbound',  label: 'Inbound',  icon: 'fa-arrow-down',    color: '#16a34a', bg: '#dcfce7' },
  { value: 'outbound', label: 'Outbound', icon: 'fa-arrow-up',      color: '#0284c7', bg: '#dbeafe' },
  { value: 'internal', label: 'Internal', icon: 'fa-arrows-rotate', color: '#d97706', bg: '#fef3c7' },
  { value: 'scrap',    label: 'Scrap',    icon: 'fa-trash-can',     color: '#dc2626', bg: '#fee2e2' },
]

const TODAY = new Date().toISOString().split('T')[0]

// ─── Helpers ──────────────────────────────────────────────────────────────────

const sf = (obj: any, ...keys: string[]): any => {
  for (const k of keys) {
    if (obj?.[k] !== undefined && obj?.[k] !== null) return obj[k]
  }
  return undefined
}

const genId = () => Math.random().toString(36).slice(2, 9)

const parseGP = (rec: any): GatePassItem => {
  let pos: POEntry[] = []
  let processStatus = ''
  let outboundNo = ''
  let outboundMaterials: OutboundMaterialItem[] = []

  try {
    const raw = sf(rec, 'jsonData', 'JsonData')
    if (raw) {
      const parsed: GPJsonData = JSON.parse(raw)
      if (Array.isArray(parsed?.pos)) pos = parsed.pos
      processStatus      = parsed?.status || ''
      outboundNo         = (parsed as any)?.loading?.outboundNo || parsed?.outboundNo || ''
      outboundMaterials  = Array.isArray((parsed as any)?.loading?.outboundMaterials)
        ? (parsed as any).loading.outboundMaterials
        : Array.isArray(parsed?.outboundMaterials) ? parsed.outboundMaterials : []
    }
  } catch (_) {}

  pos = pos.map(po => ({
    ...po,
    challans: po.challans.map(ch => ({
      ...ch,
      materials: ch.materials.map(mat => ({ ...mat, id: mat.id || genId() })),
    })),
  }))

  return {
    id:                   String(sf(rec, 'id', 'Id') ?? ''),
    gatepassNo:           String(sf(rec, 'gatepassNo', 'GatepassNo', 'gatePassNo', 'GatePassNo') ?? ''),
    vehicleNo:            String(sf(rec, 'vehicleNo', 'VehicleNo') ?? ''),
    driverName:           String(sf(rec, 'driverName', 'DriverName') ?? ''),
    transporter:          String(sf(rec, 'transporter', 'Transporter') ?? ''),
    processType:          String(sf(rec, 'processType', 'ProcessType') ?? '').replace(/\u0000/g, '').trim(),
    loadingUnloadingFlag: Number(sf(rec, 'loadingUnloadingFlag', 'LoadingUnloadingFlag') ?? 1),
    vehicleStatus:        Number(sf(rec, 'vehicleStatus', 'VehicleStatus') ?? 0),
    multiWT:              Boolean(sf(rec, 'multiWT', 'MultiWT') ?? false),
    status:               String(sf(rec, 'status', 'Status') ?? ''),
    weightStatus:         sf(rec, 'weightStatus', 'WeightStatus') ?? null,
    companyId:            String(sf(rec, 'companyId', 'CompanyId') ?? ''),
    plantId:              String(sf(rec, 'plantId', 'PlantId') ?? ''),
    createdBy:            String(sf(rec, 'createdBy', 'CreatedBy') ?? ''),
    prefix:               String(sf(rec, 'prefix', 'Prefix') ?? ''),
    pos,
    processStatus,
    outboundNo,
    outboundMaterials,
    raw: rec as GPEntryMasterM,
  }
}

const getProcessTypeMeta = (val: string) =>
  PROCESS_TYPES.find(p => p.value === (val ?? '').toLowerCase())

// ─── Styles ───────────────────────────────────────────────────────────────────

const C  = '#dc2626'  // red primary
const CL = '#fee2e2'  // red light bg
const CD = '#b91c1c'  // red dark

const card: React.CSSProperties = {
  background: '#fff',
  borderRadius: 14,
  boxShadow: '0 2px 16px rgba(0,0,0,0.07)',
  padding: '24px 28px',
  marginBottom: 20,
}

const labelSt: React.CSSProperties = {
  fontSize: 11,
  fontWeight: 700,
  color: brand.textSecondary,
  textTransform: 'uppercase',
  letterSpacing: '0.06em',
  marginBottom: 7,
  display: 'block',
}

const inputSt: React.CSSProperties = {
  width: '100%',
  border: '1.5px solid #e2e8f0',
  borderRadius: 8,
  padding: '10px 14px',
  fontSize: 14,
  color: '#1e293b',
  outline: 'none',
  background: '#fff',
  boxSizing: 'border-box',
  fontFamily: 'inherit',
}

const thSt: React.CSSProperties = {
  padding: '11px 14px',
  fontSize: 11,
  fontWeight: 700,
  color: '#fff',
  textTransform: 'uppercase',
  letterSpacing: '0.05em',
  whiteSpace: 'nowrap',
  textAlign: 'left',
}

const tdSt: React.CSSProperties = {
  padding: '10px 14px',
  fontSize: 13,
  color: '#334155',
  borderBottom: '1px solid #f1f5f9',
  verticalAlign: 'middle',
}

const pill = (bg: string, color: string): React.CSSProperties => ({
  display: 'inline-block',
  padding: '2px 9px',
  borderRadius: 20,
  background: bg,
  color,
  fontSize: 11,
  fontWeight: 700,
})

const stepBadge = (color: string): React.CSSProperties => ({
  width: 30, height: 30, borderRadius: '50%',
  background: color, display: 'flex', alignItems: 'center', justifyContent: 'center',
  fontSize: 13, fontWeight: 700, color: '#fff', flexShrink: 0,
})

// ─── Error Banner ─────────────────────────────────────────────────────────────

function ErrorBanner({ msg, onClose }: { msg: string; onClose: () => void }) {
  return (
    <div style={{ background: '#fff5f5', border: '1.5px solid #fca5a5', borderRadius: 12, padding: '13px 18px', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 10 }}>
      <i className="fa-solid fa-triangle-exclamation" style={{ color: '#e53935', fontSize: 15, flexShrink: 0 }} />
      <span style={{ fontSize: 13, color: '#b91c1c', flex: 1 }}>{msg}</span>
      <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#94a3b8', padding: 0 }}>
        <i className="fa-solid fa-xmark" />
      </button>
    </div>
  )
}

// ─── GP Selector Dropdown ─────────────────────────────────────────────────────

/**
 * Filter rules for Force Exit:
 *  - Inbound : status === 'C'  AND weightStatus is null/empty
 *  - Outbound: status === 'C'  AND (weightStatus is null/empty  OR  weightStatus === 'W1')
 */
function isForceExitEligible(g: GatePassItem): boolean {
  const pt = g.processType?.toLowerCase().trim()
  const st = g.status?.toUpperCase().trim()
  const ws = g.weightStatus

  if (pt === 'inbound')  return st === 'C' && !ws
  if (pt === 'outbound') return st === 'C' && (!ws || ws === 'W1')
  return false
}

function GPSelector({
  list, selected, onSelect, onClear, listLoading,
}: {
  list: GatePassItem[]
  selected: GatePassItem | null
  onSelect: (gp: GatePassItem) => void
  onClear: () => void
  listLoading: boolean
}) {
  const [search, setSearch] = useState('')
  const [dropOpen, setDropOpen] = useState(false)

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (!(e.target as HTMLElement).closest('[data-gp-dropdown]')) setDropOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const filtered = list.filter(g => {
    if (!isForceExitEligible(g)) return false
    return (
      g.gatepassNo.toLowerCase().includes(search.toLowerCase()) ||
      g.vehicleNo.toLowerCase().includes(search.toLowerCase()) ||
      g.driverName.toLowerCase().includes(search.toLowerCase())
    )
  })

  if (listLoading) {
    return (
      <div style={{ padding: '24px 0', textAlign: 'center', color: brand.textSecondary }}>
        <i className="fa-solid fa-circle-notch fa-spin" style={{ color: C, fontSize: 24, marginBottom: 10, display: 'block' }} />
        <span style={{ fontSize: 13 }}>Loading gate passes…</span>
      </div>
    )
  }

  return (
    <div style={{ position: 'relative' }} data-gp-dropdown="true">
      <button
        onClick={() => setDropOpen(d => !d)}
        style={{
          width: '100%', border: `2px solid ${dropOpen ? C : selected ? '#fca5a5' : '#e2e8f0'}`,
          borderRadius: 12, padding: '14px 18px', background: selected ? '#fff5f5' : '#fff',
          cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 14,
          fontSize: 14, textAlign: 'left', transition: 'all 0.2s',
        }}
      >
        <div style={{ width: 40, height: 40, borderRadius: 10, background: selected ? CL : brand.primaryLight, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          <i className="fa-solid fa-ticket" style={{ color: selected ? C : brand.primary, fontSize: 15 }} />
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          {selected ? (
            <>
              <div style={{ fontWeight: 700, color: '#1e293b', fontSize: 15 }}>{selected.gatepassNo}</div>
              <div style={{ fontSize: 12, color: brand.textSecondary, marginTop: 2 }}>
                <i className="fa-solid fa-truck" style={{ marginRight: 4, fontSize: 10 }} />{selected.vehicleNo}
                <span style={{ margin: '0 8px', color: '#cbd5e1' }}>·</span>
                <i className="fa-solid fa-id-card" style={{ marginRight: 4, fontSize: 10 }} />{selected.driverName || '—'}
                <span style={{ margin: '0 8px', color: '#cbd5e1' }}>·</span>
                <i className="fa-solid fa-building" style={{ marginRight: 4, fontSize: 10 }} />{selected.transporter || '—'}
              </div>
            </>
          ) : (
            <span style={{ color: '#94a3b8', fontSize: 14 }}>Select a Gate Pass for Force Exit…</span>
          )}
        </div>
        {selected && (
          <span onClick={e => { e.stopPropagation(); onClear() }} style={{ color: '#94a3b8', padding: '4px 8px', borderRadius: 6, cursor: 'pointer', fontSize: 13 }} title="Clear">
            <i className="fa-solid fa-xmark" />
          </span>
        )}
        <i className={`fa-solid fa-chevron-${dropOpen ? 'up' : 'down'}`} style={{ fontSize: 12, color: brand.textSecondary, flexShrink: 0 }} />
      </button>

      {dropOpen && (
        <div style={{ position: 'absolute', top: 'calc(100% + 8px)', left: 0, right: 0, zIndex: 200, background: '#fff', border: '1.5px solid #e2e8f0', borderRadius: 14, boxShadow: '0 12px 40px rgba(0,0,0,0.14)', overflow: 'hidden' }}>
          <div style={{ padding: '11px 16px', borderBottom: '1px solid #f1f5f9', display: 'flex', alignItems: 'center', gap: 8, background: '#f8fafc' }}>
            <i className="fa-solid fa-magnifying-glass" style={{ color: brand.textSecondary, fontSize: 13 }} />
            <input autoFocus value={search} onChange={e => setSearch(e.target.value)} placeholder="Search gate pass no., vehicle or driver…"
              style={{ border: 'none', outline: 'none', fontSize: 13, flex: 1, color: '#1e293b', background: 'transparent' }} />
            {search && <button onClick={() => setSearch('')} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#94a3b8', padding: 0, fontSize: 13 }}><i className="fa-solid fa-xmark" /></button>}
          </div>
          <div style={{ maxHeight: 320, overflowY: 'auto' }}>
            {filtered.length === 0 ? (
              <div style={{ padding: '24px', textAlign: 'center', fontSize: 13, color: brand.textSecondary }}>
                <i className="fa-solid fa-filter-circle-xmark" style={{ display: 'block', fontSize: 26, marginBottom: 8, opacity: 0.4 }} />
                No force-exit eligible gate passes found
              </div>
            ) : filtered.map(gp => {
              const pt      = getProcessTypeMeta(gp.processType)
              const isActive = selected?.id === gp.id
              const wsLabel = gp.weightStatus === 'W1' ? 'W1' : 'No Weight'
              return (
                <button key={gp.id} onClick={() => { onSelect(gp); setDropOpen(false); setSearch('') }}
                  style={{ width: '100%', border: 'none', background: isActive ? '#fff5f5' : '#fff', padding: '12px 18px', cursor: 'pointer', textAlign: 'left', borderBottom: '1px solid #f8fafc', display: 'flex', alignItems: 'center', gap: 14 }}
                  onMouseEnter={e => { if (!isActive) (e.currentTarget as HTMLElement).style.background = '#f8fafc' }}
                  onMouseLeave={e => { if (!isActive) (e.currentTarget as HTMLElement).style.background = '#fff' }}
                >
                  <div style={{ width: 40, height: 40, borderRadius: 10, background: isActive ? C : brand.primaryLight, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <i className="fa-solid fa-ticket" style={{ color: isActive ? '#fff' : brand.primary, fontSize: 14 }} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: 13, color: '#1e293b' }}>{gp.gatepassNo || '—'}</div>
                    <div style={{ fontSize: 12, color: brand.textSecondary, marginTop: 2, display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                      <span><i className="fa-solid fa-truck" style={{ marginRight: 4, fontSize: 10 }} />{gp.vehicleNo}</span>
                      <span><i className="fa-solid fa-id-card" style={{ marginRight: 4, fontSize: 10 }} />{gp.driverName || '—'}</span>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                    {pt && <span style={pill(pt.bg, pt.color)}><i className={`fa-solid ${pt.icon}`} style={{ marginRight: 4, fontSize: 9 }} />{pt.label}</span>}
                    <span style={pill('#fef3c7', '#b45309')}><i className="fa-solid fa-weight-scale" style={{ marginRight: 4, fontSize: 9 }} />{wsLabel}</span>
                    <span style={pill(CL, C)}>Force Exit</span>
                  </div>
                  {isActive && <i className="fa-solid fa-circle-check" style={{ color: C, fontSize: 16, flexShrink: 0 }} />}
                </button>
              )
            })}
          </div>
          <div style={{ padding: '8px 16px', borderTop: '1px solid #f1f5f9', background: '#f8fafc', fontSize: 11, color: brand.textSecondary, textAlign: 'right' }}>
            {filtered.length} eligible of {list.length} total records
          </div>
        </div>
      )}
    </div>
  )
}

// ─── GP Info Cards ────────────────────────────────────────────────────────────

function GPInfoCards({ gp }: { gp: GatePassItem }) {
  const pt = getProcessTypeMeta(gp.processType)
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12, marginBottom: 24 }}>
      {[
        { icon: 'fa-truck',            label: 'Vehicle No.',    value: gp.vehicleNo,                       color: brand.primary },
        { icon: 'fa-id-card',          label: 'Driver',         value: gp.driverName || '—',               color: '#6a1b9a' },
        { icon: 'fa-building-columns', label: 'Transporter',    value: gp.transporter || '—',              color: '#00897b' },
        { icon: 'fa-layer-group',      label: 'Process Type',   value: pt?.label || gp.processType || '—', color: pt?.color || '#64748b' },
        { icon: 'fa-layer-group',      label: 'Multi WT',       value: gp.multiWT ? 'YES' : 'NO',          color: gp.multiWT ? '#16a34a' : '#64748b' },
        { icon: 'fa-weight-scale',     label: 'Weight Status',  value: gp.weightStatus || 'None',          color: C },
        { icon: 'fa-circle-dot',       label: 'Current Status', value: gp.status || '—',                   color: '#64748b' },
      ].map(info => (
        <div key={info.label} style={{ background: '#f8fafc', borderRadius: 12, padding: '13px 16px', display: 'flex', alignItems: 'center', gap: 12, border: '1px solid #f1f5f9' }}>
          <div style={{ width: 38, height: 38, borderRadius: 10, background: info.color + '18', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <i className={`fa-solid ${info.icon}`} style={{ color: info.color, fontSize: 15 }} />
          </div>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 11, color: brand.textSecondary, fontWeight: 600 }}>{info.label}</div>
            <div style={{ fontSize: 13, fontWeight: 700, color: '#1e293b', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{info.value}</div>
          </div>
        </div>
      ))}
    </div>
  )
}

// ─── Materials Table (read-only) ──────────────────────────────────────────────

function InboundMaterialsTable({ gp }: { gp: GatePassItem }) {
  const flatMaterials = gp.pos.flatMap(po =>
    po.challans.flatMap(ch => ch.materials.map(mat => ({ po, ch, mat })))
  )
  return (
    <div style={{ border: `1px solid #fca5a5`, borderRadius: 12, overflow: 'hidden', marginBottom: 0 }}>
      <div style={{ padding: '12px 18px', background: '#fff5f5', borderBottom: '1px solid #fca5a5', display: 'flex', alignItems: 'center', gap: 8 }}>
        <i className="fa-solid fa-boxes-stacked" style={{ color: C, fontSize: 13 }} />
        <span style={{ fontWeight: 700, fontSize: 13, color: '#7f1d1d' }}>Inbound Materials</span>
        <span style={{ ...pill(CL, C), marginLeft: 4, fontSize: 11 }}>{flatMaterials.length} items</span>
      </div>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ background: C }}>
              {['#', 'PO No.', 'Challan No.', 'Material Code', 'Description', 'Qty', 'UOM'].map((h, i) => (
                <th key={i} style={thSt}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {flatMaterials.length === 0 ? (
              <tr><td colSpan={7} style={{ ...tdSt, textAlign: 'center', padding: 32, color: brand.textSecondary }}>
                <i className="fa-solid fa-boxes-stacked" style={{ display: 'block', fontSize: 28, marginBottom: 8, opacity: 0.3 }} />
                No materials found
              </td></tr>
            ) : flatMaterials.map(({ po, ch, mat }, idx) => (
              <tr key={mat.id} style={{ background: idx % 2 === 0 ? '#fff' : '#fff5f5' }}>
                <td style={{ ...tdSt, fontSize: 11 }}>
                  <span style={{ width: 22, height: 22, background: CL, borderRadius: 4, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, fontWeight: 700, color: C }}>{idx + 1}</span>
                </td>
                <td style={{ ...tdSt, fontWeight: 700, color: C }}>{po.poNo || '—'}</td>
                <td style={{ ...tdSt, fontWeight: 600 }}>{ch.challanNo || '—'}</td>
                <td style={tdSt}><span style={{ fontWeight: 700 }}>{mat.materialCode || '—'}</span></td>
                <td style={tdSt}>{mat.materialDescription || '—'}</td>
                <td style={tdSt}><span style={pill(CL, CD)}>{mat.qty || '—'}</span></td>
                <td style={tdSt}><span style={pill('#ede9fe', '#7c3aed')}>{mat.uom || '—'}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function OutboundMaterialsTable({ gp }: { gp: GatePassItem }) {
  return (
    <div style={{ border: `1px solid #fca5a5`, borderRadius: 12, overflow: 'hidden', marginBottom: 0 }}>
      <div style={{ padding: '12px 18px', background: '#fff5f5', borderBottom: '1px solid #fca5a5', display: 'flex', alignItems: 'center', gap: 8 }}>
        <i className="fa-solid fa-boxes-stacked" style={{ color: C, fontSize: 13 }} />
        <span style={{ fontWeight: 700, fontSize: 13, color: '#7f1d1d' }}>Loaded Materials</span>
        {gp.outboundNo && (
          <span style={{ ...pill(CL, C), marginLeft: 4, fontSize: 11 }}>
            <i className="fa-solid fa-hashtag" style={{ marginRight: 3, fontSize: 9 }} />{gp.outboundNo}
          </span>
        )}
        <span style={{ ...pill(CL, C), marginLeft: 4, fontSize: 11 }}>{gp.outboundMaterials.length} items</span>
      </div>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ background: C }}>
              {['#', 'Material Code', 'Description', 'Qty', 'UOM'].map((h, i) => (
                <th key={i} style={thSt}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {gp.outboundMaterials.length === 0 ? (
              <tr><td colSpan={5} style={{ ...tdSt, textAlign: 'center', padding: 32, color: brand.textSecondary }}>
                <i className="fa-solid fa-boxes-stacked" style={{ display: 'block', fontSize: 28, marginBottom: 8, opacity: 0.3 }} />
                No loaded materials found
              </td></tr>
            ) : gp.outboundMaterials.map((mat, idx) => (
              <tr key={idx} style={{ background: idx % 2 === 0 ? '#fff' : '#fff5f5' }}>
                <td style={{ ...tdSt, fontSize: 11 }}>
                  <span style={{ width: 22, height: 22, background: CL, borderRadius: 4, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, fontWeight: 700, color: C }}>{idx + 1}</span>
                </td>
                <td style={tdSt}><span style={{ fontWeight: 700 }}>{mat.materialCode || '—'}</span></td>
                <td style={tdSt}>{mat.materialDescription || '—'}</td>
                <td style={tdSt}><span style={pill(CL, CD)}>{mat.qty || '—'}</span></td>
                <td style={tdSt}><span style={pill('#ede9fe', '#7c3aed')}>{mat.uom || '—'}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function ForceExit() {
  const { currentUser } = useData()
  const [allList, setAllList]         = useState<GatePassItem[]>([])
  const [listLoading, setListLoading] = useState(true)
  const [selected, setSelected]       = useState<GatePassItem | null>(null)
  const [challanNo, setChallanNo]     = useState('')
  const [challanDate, setChallanDate] = useState(TODAY)
  const [remark, setRemark]           = useState('')
  const [saving, setSaving]           = useState(false)
  const [apiError, setApiError]       = useState<string | null>(null)
  const [success, setSuccess]         = useState(false)

  const fetchAll = async () => {
    setListLoading(true)
    try {
      const data = await GPEntryMasterApi.getAll()
      if (Array.isArray(data)) setAllList(data.map(parseGP))
    } catch (_) {}
    finally { setListLoading(false) }
  }

  useEffect(() => { fetchAll() }, [])

  const reset = () => {
    setChallanNo('')
    setChallanDate(TODAY)
    setRemark('')
    setApiError(null)
    setSuccess(false)
  }

  const handleSelect = (gp: GatePassItem) => { reset(); setSelected(gp) }
  const handleClear  = () => { setSelected(null); reset() }

  // ── Derived state ──
  const isInbound  = selected?.processType?.toLowerCase().trim() === 'inbound'
  const isOutbound = selected?.processType?.toLowerCase().trim() === 'outbound'

  // All passes shown in dropdown are already force-exit eligible
  const canExit = !!selected

  const handleSubmit = async () => {
    if (!selected || !canExit) return

    if (isOutbound) {
      if (!challanNo.trim()) { setApiError('Please enter the Challan No.'); return }
      if (!challanDate)      { setApiError('Please select the Challan Date.'); return }
    }

    setSaving(true)
    setApiError(null)
    const sendBy = currentUser?.name || currentUser?.email || 'System'
    const now    = new Date().toISOString()

    try {
      let existingJson: Record<string, any> = {}
      try { existingJson = JSON.parse(sf(selected.raw, 'jsonData', 'JsonData') || '{}') } catch (_) {}

      const updatedJson = {
        ...existingJson,
        pos:     selected.pos,
        process: 'ForceExit',
        status:  'FE',
        forceExit: {
          sendBy,
          datetime: now,
          remark:   remark.trim(),
          ...(isOutbound && {
            challanNo:   challanNo.trim().toUpperCase(),
            challanDate: challanDate,
          }),
        },
      }

      const payload: GPEntryMasterM = {
        ...selected.raw,
        id:                   selected.id,
        loadingUnloadingFlag: isOutbound ? 1 : 2,
        status:               'FE',
        prefix:               (selected.raw as any).prefix ?? (selected.raw as any).Prefix,
        jsonData:             JSON.stringify(updatedJson),
        updatedBy:            sendBy,
      }

      await GPEntryMasterApi.save(payload)
      setSuccess(true)
      await fetchAll()
      setTimeout(() => { setSelected(null); reset() }, 4000)
    } catch (_) {
      setApiError('Failed to save. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div style={{ padding: 24 }}>

      {/* ── Page Header ── */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div style={{ width: 46, height: 46, borderRadius: 13, background: `linear-gradient(135deg, ${C}, ${CD})`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 14px rgba(220,38,38,0.35)' }}>
              <i className="fa-solid fa-person-running-fast" style={{ color: '#fff', fontSize: 20 }} />
            </div>
            <div>
              <h2 style={{ margin: 0, fontSize: 22, fontWeight: 800, color: C }}>Force Exit Entry</h2>
              <p style={{ margin: '3px 0 0', fontSize: 13, color: brand.textSecondary }}>Force exit for gate passes that are incomplete or pending weigh-bridge</p>
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '6px 14px', borderRadius: 20, background: CL, color: C, fontWeight: 700, fontSize: 13 }}>
            <i className="fa-solid fa-ticket" style={{ fontSize: 11 }} />{allList.filter(isForceExitEligible).length} Eligible Passes
          </span>
          <button
            onClick={fetchAll}
            style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '9px 18px', border: `1.5px solid ${C}`, borderRadius: 10, background: '#fff', color: C, fontSize: 13, fontWeight: 600, cursor: 'pointer' }}
          >
            <i className={`fa-solid fa-rotate-right ${listLoading ? 'fa-spin' : ''}`} /> Refresh
          </button>
        </div>
      </div>

      {/* ── Force Exit Info Banner ── */}
      <div style={{ background: '#fff5f5', border: '1.5px solid #fca5a5', borderRadius: 12, padding: '13px 18px', marginBottom: 20, display: 'flex', alignItems: 'flex-start', gap: 12 }}>
        <i className="fa-solid fa-circle-exclamation" style={{ color: C, fontSize: 16, flexShrink: 0, marginTop: 1 }} />
        <div style={{ fontSize: 13, color: '#7f1d1d', lineHeight: 1.6 }}>
          <strong>Force Exit Eligibility:</strong>
          <span style={{ marginLeft: 6 }}>
            <strong>Inbound</strong> — Status <code style={{ background: '#fee2e2', padding: '0 4px', borderRadius: 3 }}>C</code> with no weight recorded.
            <span style={{ margin: '0 10px', color: '#fca5a5' }}>|</span>
            <strong>Outbound</strong> — Status <code style={{ background: '#fee2e2', padding: '0 4px', borderRadius: 3 }}>C</code> with no weight or weight status <code style={{ background: '#fee2e2', padding: '0 4px', borderRadius: 3 }}>W1</code>.
          </span>
        </div>
      </div>

      {/* ── Alerts ── */}
      {apiError && <ErrorBanner msg={apiError} onClose={() => setApiError(null)} />}

      {/* ── Success Overlay ── */}
      {success && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 9999, background: 'rgba(0,0,0,0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
          <div style={{ background: '#fff', borderRadius: 20, padding: '48px 40px', maxWidth: 460, width: '100%', textAlign: 'center', boxShadow: '0 24px 80px rgba(0,0,0,0.22)' }}>
            <div style={{ width: 72, height: 72, borderRadius: '50%', background: `linear-gradient(135deg, ${C}, ${CD})`, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px', boxShadow: '0 8px 24px rgba(220,38,38,0.4)' }}>
              <i className="fa-solid fa-person-running-fast" style={{ color: '#fff', fontSize: 32 }} />
            </div>
            <div style={{ fontSize: 22, fontWeight: 800, color: CD, marginBottom: 8 }}>Force Exit Saved!</div>
            <div style={{ fontSize: 14, color: '#64748b', marginBottom: 20, lineHeight: 1.6 }}>
              Gate pass <strong style={{ color: '#1e293b' }}>{selected?.gatepassNo}</strong> has been force-exited successfully.
              {isOutbound && challanNo && (
                <><br />Challan No: <strong style={{ color: C }}>{challanNo.toUpperCase()}</strong></>
              )}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: '10px 20px', borderRadius: 10, background: CL, border: `1px solid #fca5a5` }}>
                <i className="fa-solid fa-tag" style={{ color: C, fontSize: 13 }} />
                <span style={{ fontSize: 13, fontWeight: 700, color: CD }}>Status: FE — Force Exit</span>
              </div>
              <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 6 }}>
                <i className="fa-solid fa-circle-notch fa-spin" style={{ marginRight: 6, color: C }} />
                Redirecting to new entry in a moment…
              </div>
            </div>
            <button
              onClick={() => { setSelected(null); reset() }}
              style={{ marginTop: 24, padding: '10px 32px', border: 'none', borderRadius: 10, background: `linear-gradient(135deg, ${C}, ${CD})`, color: '#fff', fontSize: 14, fontWeight: 700, cursor: 'pointer', boxShadow: '0 4px 14px rgba(220,38,38,0.35)' }}
            >
              <i className="fa-solid fa-plus" style={{ marginRight: 8 }} />New Entry
            </button>
          </div>
        </div>
      )}

      {/* ── Step 1: Select Gate Pass ── */}
      <div style={card}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 18 }}>
          <div style={stepBadge(C)}>1</div>
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 700, fontSize: 15, color: '#1e293b' }}>Select Gate Pass</div>
            <div style={{ fontSize: 12, color: brand.textSecondary }}>Only force-exit eligible gate passes are shown</div>
          </div>
          <span style={{ ...pill(CL, C), fontSize: 12, padding: '4px 12px' }}>{allList.filter(isForceExitEligible).length} Eligible</span>
        </div>
        <GPSelector list={allList} selected={selected} onSelect={handleSelect} onClear={handleClear} listLoading={listLoading} />
      </div>

      {selected && (
        <>
          {/* ── Step 2: Gate Pass Details ── */}
          <div style={card}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 22, flexWrap: 'wrap' }}>
              <div style={stepBadge(C)}>2</div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 700, fontSize: 15, color: '#1e293b' }}>Gate Pass Details</div>
                <div style={{ fontSize: 12, color: brand.textSecondary }}>
                  {isInbound ? 'Inbound — materials shown from PO structure' : 'Outbound — materials shown from loading entry'}
                </div>
              </div>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '5px 14px', borderRadius: 20, background: C, color: '#fff', fontWeight: 700, fontSize: 12 }}>
                <i className="fa-solid fa-ticket" style={{ fontSize: 11 }} />{selected.gatepassNo}
              </span>
              {(() => {
                const pt = getProcessTypeMeta(selected.processType)
                return pt ? <span style={pill(pt.bg, pt.color)}><i className={`fa-solid ${pt.icon}`} style={{ marginRight: 4, fontSize: 9 }} />{pt.label}</span> : null
              })()}
              <span style={pill(CL, C)}>
                <i className="fa-solid fa-person-running-fast" style={{ marginRight: 4, fontSize: 9 }} />Force Exit
              </span>
            </div>

            <GPInfoCards gp={selected} />

            {/* Materials */}
            {isInbound  && <InboundMaterialsTable  gp={selected} />}
            {isOutbound && <OutboundMaterialsTable gp={selected} />}
          </div>

          {/* ── Step 3: Challan (Outbound only) + Remark + Submit ── */}
          <div style={{ ...card, border: `1.5px solid #fca5a5` }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
              <div style={stepBadge(C)}>3</div>
              <div>
                <div style={{ fontWeight: 700, fontSize: 15, color: '#1e293b' }}>
                  {isOutbound ? 'Challan, Remark & Submit' : 'Remark & Submit'}
                </div>
                <div style={{ fontSize: 12, color: brand.textSecondary }}>
                  {isOutbound ? 'Enter challan details and save force exit entry (status: E)' : 'Add remark and save force exit entry (status: E)'}
                </div>
              </div>
              {currentUser?.name && (
                <div style={{ marginLeft: 'auto', display: 'inline-flex', alignItems: 'center', gap: 7, padding: '6px 14px', borderRadius: 20, background: '#f1f5f9', color: '#475569', fontSize: 12, fontWeight: 600 }}>
                  <i className="fa-solid fa-user-check" style={{ fontSize: 11, color: C }} />By: <strong>{currentUser.name}</strong>
                </div>
              )}
            </div>

            {/* Challan fields — outbound only */}
            {isOutbound && (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 20 }}>
                <div>
                  <label style={labelSt}>Challan No. <span style={{ color: '#e53935' }}>*</span></label>
                  <div style={{ position: 'relative' }}>
                    <i className="fa-solid fa-file-invoice" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: C, fontSize: 13, pointerEvents: 'none' }} />
                    <input
                      style={{ ...inputSt, paddingLeft: 34, fontWeight: 600, borderColor: '#fca5a5', background: '#fff5f5' }}
                      placeholder="e.g. CH-2025-0001"
                      value={challanNo}
                      onChange={e => setChallanNo(e.target.value.toUpperCase())}
                      onFocus={e => (e.target.style.borderColor = C)}
                      onBlur={e => (e.target.style.borderColor = '#fca5a5')}
                    />
                  </div>
                </div>
                <div>
                  <label style={labelSt}>Challan Date <span style={{ color: '#e53935' }}>*</span></label>
                  <div style={{ position: 'relative' }}>
                    <i className="fa-solid fa-calendar-days" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: C, fontSize: 13, pointerEvents: 'none' }} />
                    <input
                      type="date"
                      max={TODAY}
                      style={{ ...inputSt, paddingLeft: 34, fontWeight: 600, borderColor: '#fca5a5', background: '#fff5f5', cursor: 'pointer' }}
                      value={challanDate}
                      onChange={e => setChallanDate(e.target.value)}
                      onFocus={e => (e.target.style.borderColor = C)}
                      onBlur={e => (e.target.style.borderColor = '#fca5a5')}
                    />
                  </div>
                  <div style={{ fontSize: 11, color: brand.textSecondary, marginTop: 4 }}>
                    <i className="fa-solid fa-circle-info" style={{ marginRight: 4, color: C }} />
                    Future dates are disabled
                  </div>
                </div>
              </div>
            )}

            {/* Remark */}
            <div style={{ marginBottom: 20 }}>
              <label style={labelSt}>Remark</label>
              <div style={{ position: 'relative' }}>
                <i className="fa-solid fa-comment-dots" style={{ position: 'absolute', left: 12, top: 12, color: brand.textSecondary, fontSize: 13, pointerEvents: 'none' }} />
                <textarea
                  value={remark}
                  onChange={e => setRemark(e.target.value)}
                  placeholder="Enter reason for force exit or any additional remarks…"
                  style={{ ...inputSt, paddingLeft: 36, resize: 'none', minHeight: 90 }}
                  onFocus={e => (e.target.style.borderColor = C)}
                  onBlur={e => (e.target.style.borderColor = '#e2e8f0')}
                />
              </div>
            </div>

            <div style={{ borderTop: '1px solid #f1f5f9', paddingTop: 18, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '5px 14px', borderRadius: 20, background: CL, color: C, fontWeight: 700, fontSize: 12 }}>
                <i className="fa-solid fa-person-running-fast" style={{ fontSize: 11 }} /> Force Exit — Status: <strong>FE</strong>
              </span>
              <div style={{ display: 'flex', gap: 10 }}>
                <button
                  onClick={handleClear}
                  style={{ padding: '10px 22px', border: '1.5px solid #e2e8f0', borderRadius: 10, background: '#fff', cursor: 'pointer', fontSize: 14, color: brand.textSecondary, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 7 }}
                >
                  <i className="fa-solid fa-xmark" /> Clear
                </button>
                <button
                  onClick={handleSubmit}
                  disabled={saving}
                  style={{ padding: '10px 32px', border: 'none', borderRadius: 10, background: saving ? '#fca5a5' : `linear-gradient(135deg, ${C}, ${CD})`, color: '#fff', cursor: saving ? 'not-allowed' : 'pointer', fontSize: 14, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8, boxShadow: saving ? 'none' : '0 4px 16px rgba(220,38,38,0.4)' }}
                >
                  {saving
                    ? <><i className="fa-solid fa-circle-notch fa-spin" /> Saving…</>
                    : <><i className="fa-solid fa-person-running-fast" /> Save Force Exit</>
                  }
                </button>
              </div>
            </div>
          </div>
        </>
      )}

      {!selected && !listLoading && (
        <div style={{ ...card, textAlign: 'center', padding: '60px 24px', borderStyle: 'dashed', borderColor: '#fca5a5', background: '#fafbfd' }}>
          {allList.filter(isForceExitEligible).length === 0 ? (
            <>
              <i className="fa-solid fa-person-running-fast" style={{ fontSize: 44, color: C, opacity: 0.25, marginBottom: 18, display: 'block' }} />
              <div style={{ fontWeight: 700, fontSize: 16, color: '#1e293b', marginBottom: 6 }}>No Eligible Gate Passes</div>
              <div style={{ fontSize: 13, color: brand.textSecondary }}>No gate passes currently meet the force exit criteria.</div>
            </>
          ) : (
            <>
              <i className="fa-solid fa-person-running-fast" style={{ fontSize: 44, color: C, opacity: 0.25, marginBottom: 18, display: 'block' }} />
              <div style={{ fontWeight: 700, fontSize: 16, color: '#1e293b', marginBottom: 6 }}>No Gate Pass Selected</div>
              <div style={{ fontSize: 13, color: brand.textSecondary }}>Select a gate pass above to record force exit details.</div>
            </>
          )}
        </div>
      )}
    </div>
  )
}
