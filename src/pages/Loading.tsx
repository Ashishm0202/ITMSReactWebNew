import React, { useState, useEffect } from 'react'
import { brand } from '../theme/colors'
import { GPEntryMasterApi, MaterialApi, LocationApi } from '../services/Api'
import { MaterialM } from '../types/MaterialM'
import { LocationM } from '../types/LocationM'
import { GPEntryMasterM } from '../types/GPEntryMasterM '
import { useData } from '../context/DataProvider'

// ─── Types ────────────────────────────────────────────────────────────────────

interface MaterialItem {
  id: string
  materialCode: string
  materialDescription: string
  qty: string
  uom: string
  checked: boolean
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
  datetime: string
  status: string
  sendBy: string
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
  companyId: string
  plantId: string
  createdBy: string
  prefix: string
  pos: POEntry[]
  processStatus: string
  raw: GPEntryMasterM
}

// ─── Constants ────────────────────────────────────────────────────────────────

const PROCESS_TYPES = [
  { value: 'inbound',  label: 'Inbound',  icon: 'fa-arrow-down',    color: '#16a34a', bg: '#dcfce7' },
  { value: 'outbound', label: 'Outbound', icon: 'fa-arrow-up',      color: '#0284c7', bg: '#dbeafe' },
  { value: 'internal', label: 'Internal', icon: 'fa-arrows-rotate', color: '#d97706', bg: '#fef3c7' },
  { value: 'scrap',    label: 'Scrap',    icon: 'fa-trash-can',     color: '#dc2626', bg: '#fee2e2' },
]

const UOM_OPTIONS = ['KG', 'MT', 'NOS', 'LTR', 'MTR', 'SET', 'BOX', 'PKT', 'BAG', 'ROLL']

// ─── Helpers ──────────────────────────────────────────────────────────────────

const sf = (obj: any, ...keys: string[]): any => {
  for (const k of keys) {
    if (obj?.[k] !== undefined && obj?.[k] !== null) return obj[k]
  }
  return undefined
}

const genId = () => Math.random().toString(36).slice(2, 9)

const emptyMat = (): MaterialItem => ({
  id: genId(), materialCode: '', materialDescription: '', qty: '', uom: '', checked: true,
})

const parseGP = (rec: any): GatePassItem => {
  let pos: POEntry[] = []
  let processStatus = ''
  try {
    const raw = sf(rec, 'jsonData', 'JsonData')
    if (raw) {
      const parsed: GPJsonData = JSON.parse(raw)
      if (Array.isArray(parsed?.pos)) pos = parsed.pos
      processStatus = parsed?.status || ''
    }
  } catch (_) {}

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
    companyId:            String(sf(rec, 'companyId', 'CompanyId') ?? ''),
    plantId:              String(sf(rec, 'plantId', 'PlantId') ?? ''),
    createdBy:            String(sf(rec, 'createdBy', 'CreatedBy') ?? ''),
    prefix:               String(sf(rec, 'prefix', 'Prefix') ?? ''),
    pos,
    processStatus,
    raw: rec as GPEntryMasterM,
  }
}

const getProcessTypeMeta = (val: string) =>
  PROCESS_TYPES.find(p => p.value === (val ?? '').toLowerCase())

// ─── Styles ───────────────────────────────────────────────────────────────────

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

  const filtered = list.filter(g =>
    g.gatepassNo.toLowerCase().includes(search.toLowerCase()) ||
    g.vehicleNo.toLowerCase().includes(search.toLowerCase()) ||
    g.driverName.toLowerCase().includes(search.toLowerCase())
  )

  if (listLoading) {
    return (
      <div style={{ padding: '24px 0', textAlign: 'center', color: brand.textSecondary }}>
        <i className="fa-solid fa-circle-notch fa-spin" style={{ color: brand.primary, fontSize: 24, marginBottom: 10, display: 'block' }} />
        <span style={{ fontSize: 13 }}>Loading gate passes…</span>
      </div>
    )
  }

  return (
    <div style={{ position: 'relative' }} data-gp-dropdown="true">
      <button
        onClick={() => setDropOpen(d => !d)}
        style={{
          width: '100%', border: `2px solid ${dropOpen ? brand.primary : selected ? '#86efac' : '#e2e8f0'}`,
          borderRadius: 12, padding: '14px 18px', background: selected ? '#f0fdf4' : '#fff',
          cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 14,
          fontSize: 14, textAlign: 'left', transition: 'all 0.2s',
        }}
      >
        <div style={{ width: 40, height: 40, borderRadius: 10, background: selected ? '#dcfce7' : brand.primaryLight, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          <i className="fa-solid fa-ticket" style={{ color: selected ? '#16a34a' : brand.primary, fontSize: 15 }} />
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
            <span style={{ color: '#94a3b8', fontSize: 14 }}>Select an Outbound Gate Pass…</span>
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
          <div style={{ maxHeight: 300, overflowY: 'auto' }}>
            {filtered.length === 0 ? (
              <div style={{ padding: '24px', textAlign: 'center', fontSize: 13, color: brand.textSecondary }}>
                <i className="fa-solid fa-filter-circle-xmark" style={{ display: 'block', fontSize: 26, marginBottom: 8, opacity: 0.4 }} />
                No outbound gate passes found
              </div>
            ) : filtered.map(gp => {
              const pt = getProcessTypeMeta(gp.processType)
              const isActive = selected?.id === gp.id
              return (
                <button key={gp.id} onClick={() => { onSelect(gp); setDropOpen(false); setSearch('') }}
                  style={{ width: '100%', border: 'none', background: isActive ? brand.primaryLight : '#fff', padding: '12px 18px', cursor: 'pointer', textAlign: 'left', borderBottom: '1px solid #f8fafc', display: 'flex', alignItems: 'center', gap: 14 }}
                  onMouseEnter={e => { if (!isActive) (e.currentTarget as HTMLElement).style.background = '#f8fafc' }}
                  onMouseLeave={e => { if (!isActive) (e.currentTarget as HTMLElement).style.background = '#fff' }}
                >
                  <div style={{ width: 40, height: 40, borderRadius: 10, background: isActive ? brand.primary : brand.primaryLight, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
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
                    {gp.processStatus === 'L' && <span style={pill('#dcfce7', '#16a34a')}>Loaded</span>}
                  </div>
                  {isActive && <i className="fa-solid fa-circle-check" style={{ color: brand.primary, fontSize: 16, flexShrink: 0 }} />}
                </button>
              )
            })}
          </div>
          <div style={{ padding: '8px 16px', borderTop: '1px solid #f1f5f9', background: '#f8fafc', fontSize: 11, color: brand.textSecondary, textAlign: 'right' }}>
            {filtered.length} of {list.length} records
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
        { icon: 'fa-truck',            label: 'Vehicle No.',   value: gp.vehicleNo,             color: brand.primary },
        { icon: 'fa-id-card',          label: 'Driver',        value: gp.driverName || '—',      color: '#6a1b9a' },
        { icon: 'fa-building-columns', label: 'Transporter',   value: gp.transporter || '—',     color: '#00897b' },
        { icon: 'fa-layer-group',      label: 'Process Type',  value: pt?.label || gp.processType || '—', color: pt?.color || '#64748b' },
        { icon: 'fa-layer-group',      label: 'Multi WT',      value: gp.multiWT ? 'YES' : 'NO', color: gp.multiWT ? '#16a34a' : '#64748b' },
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

// ─── Location Select ──────────────────────────────────────────────────────────

function LocationSelect({
  locations,
  value,
  onChange,
  accentColor,
  placeholder,
  locationsLoading,
  error,
}: {
  locations: LocationM[]
  value: string
  onChange: (val: string) => void
  accentColor: string
  placeholder: string
  locationsLoading: boolean
  error?: string
}) {
  const selected = locations.find(l => l.name === value)

  return (
    <div>
      <div style={{ position: 'relative' }}>
        <i className="fa-solid fa-location-dot" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: accentColor, fontSize: 13, pointerEvents: 'none', zIndex: 1 }} />
        <select
          value={value}
          onChange={e => onChange(e.target.value)}
          disabled={locationsLoading}
          style={{
            ...inputSt,
            paddingLeft: 34,
            borderColor: error ? '#e53935' : value ? accentColor + '80' : '#e2e8f0',
            background: value ? accentColor + '08' : '#fff',
            cursor: locationsLoading ? 'not-allowed' : 'pointer',
            appearance: 'none',
            WebkitAppearance: 'none',
          }}
          onFocus={e => (e.target.style.borderColor = accentColor)}
          onBlur={e => (e.target.style.borderColor = error ? '#e53935' : value ? accentColor + '80' : '#e2e8f0')}
        >
          <option value="">{locationsLoading ? 'Loading locations…' : placeholder}</option>
          {locations.map(loc => (
            <option key={loc.id} value={loc.name ?? ''}>
              {loc.prefix ? `[${loc.prefix}] ${loc.name}` : loc.name}
            </option>
          ))}
        </select>
        <i className="fa-solid fa-chevron-down" style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', color: brand.textSecondary, fontSize: 11, pointerEvents: 'none' }} />
      </div>
      {error && <span style={{ fontSize: 11, color: '#e53935', marginTop: 3, display: 'block' }}>{error}</span>}
      {/* No locations available hint */}
      {!locationsLoading && locations.length === 0 && (
        <div style={{ marginTop: 5, fontSize: 11, color: '#e53935', display: 'flex', alignItems: 'center', gap: 5 }}>
          <i className="fa-solid fa-circle-exclamation" style={{ fontSize: 10 }} />
          No loading locations configured. Please add locations with Area = "Loading" in Location Master.
        </div>
      )}
      {selected?.description && (
        <div style={{ marginTop: 5, fontSize: 11, color: brand.textSecondary, display: 'flex', alignItems: 'center', gap: 5 }}>
          <i className="fa-solid fa-circle-info" style={{ fontSize: 10 }} />
          {selected.description}
        </div>
      )}
    </div>
  )
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function Loading() {
  const { currentUser } = useData()
  const [allList, setAllList]           = useState<GatePassItem[]>([])
  const [listLoading, setListLoading]   = useState(true)
  const [selected, setSelected]         = useState<GatePassItem | null>(null)
  const [outboundNo, setOutboundNo]     = useState('')
  const [loadingLocation, setLoadingLocation] = useState('')
  const [locationError, setLocationError]     = useState('')
  const [materials, setMaterials]       = useState<MaterialItem[]>([emptyMat()])
  const [remark, setRemark]             = useState('')
  const [saving, setSaving]             = useState(false)
  const [apiError, setApiError]         = useState<string | null>(null)
  const [success, setSuccess]           = useState(false)
  const [matList, setMatList]           = useState<MaterialM[]>([])
  const [locationList, setLocationList] = useState<LocationM[]>([])
  const [locationsLoading, setLocationsLoading] = useState(true)

  // ── Only outbound GPs ──────────────────────────────────────────────────────
  const list = allList.filter(g => g.processType?.toLowerCase()?.trim() === 'outbound')

  // ── Only locations with area === 'Loading' ─────────────────────────────────
  const loadingLocations = locationList.filter(l => (l.area ?? '') === 'Loading')

  const fetchAll = async () => {
    setListLoading(true)
    try {
      const data = await GPEntryMasterApi.getAll()
      if (Array.isArray(data)) setAllList(data.map(parseGP))
    } catch (_) {}
    finally { setListLoading(false) }
  }

  useEffect(() => {
    fetchAll()
    MaterialApi.getActive()
      .then(d => setMatList(Array.isArray(d) ? d : []))
      .catch(() => {})
    LocationApi.getActive()
      .then(d => { setLocationList(Array.isArray(d) ? d : []); setLocationsLoading(false) })
      .catch(() => setLocationsLoading(false))
  }, [])

  const reset = () => {
    setOutboundNo('')
    setLoadingLocation('')
    setLocationError('')
    setMaterials([emptyMat()])
    setRemark('')
    setApiError(null)
    setSuccess(false)
  }

  const handleSelect = (gp: GatePassItem) => { reset(); setSelected(gp) }
  const handleClear  = () => { setSelected(null); reset() }

  const addRow    = () => setMaterials(prev => [...prev, emptyMat()])
  const removeRow = (id: string) => setMaterials(prev => prev.length > 1 ? prev.filter(m => m.id !== id) : prev)
  const updateRow = (id: string, field: keyof Omit<MaterialItem, 'id' | 'checked'>, val: string) =>
    setMaterials(prev => prev.map(m => m.id === id ? { ...m, [field]: val } : m))
  const toggleRow = (id: string) =>
    setMaterials(prev => prev.map(m => m.id === id ? { ...m, checked: !m.checked } : m))
  const selectMaterialRow = (id: string, code: string) => {
    const found = matList.find(m => m.materialCode === code)
    setMaterials(prev => prev.map(m => m.id === id ? {
      ...m,
      materialCode: code,
      materialDescription: found?.description ?? '',
    } : m))
  }

  const handleSubmit = async () => {
    if (!selected) return
    if (!outboundNo.trim()) { setApiError('Please enter an Outbound No.'); return }
    if (!loadingLocation.trim()) { setLocationError('Loading location is required'); return }

    const checkedMats = materials.filter(m => m.checked)
    if (checkedMats.length === 0) { setApiError('Please check at least one material to load.'); return }

    for (const m of checkedMats) {
      if (!m.materialCode.trim()) { setApiError('Please enter Material Code for all checked rows.'); return }
      if (!m.qty.trim() || isNaN(parseFloat(m.qty)) || parseFloat(m.qty) <= 0) {
        setApiError(`Invalid quantity for material "${m.materialCode || 'row'}".`); return
      }
      if (!m.uom) { setApiError(`Please select UOM for material "${m.materialCode}".`); return }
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
        pos: selected.pos,
        process: 'Loading',
        status: 'L',
        loading: {
          outboundNo: outboundNo.trim(),
          loadingLocation: loadingLocation.trim(),
          outboundMaterials: checkedMats.map(({ materialCode, materialDescription, qty, uom }) => ({
            materialCode, materialDescription, qty, uom,
            datetime: now, status: 'L', sendBy,
          })),
          sendBy, datetime: now,
          remark: remark.trim(),
        },
      }

      const payload: GPEntryMasterM = {
        ...selected.raw,
        id:                   selected.id,
        loadingUnloadingFlag: 1,
        status:               'L',
        prefix:               selected.prefix,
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
            <div style={{ width: 46, height: 46, borderRadius: 13, background: 'linear-gradient(135deg, #16a34a, #15803d)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 14px rgba(22,163,74,0.35)' }}>
              <i className="fa-solid fa-arrow-down" style={{ color: '#fff', fontSize: 20 }} />
            </div>
            <div>
              <h2 style={{ margin: 0, fontSize: 22, fontWeight: 800, color: '#16a34a' }}>Loading Entry</h2>
              <p style={{ margin: '3px 0 0', fontSize: 13, color: brand.textSecondary }}>Record outbound material loading for gate passes</p>
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '6px 14px', borderRadius: 20, background: '#dcfce7', color: '#16a34a', fontWeight: 700, fontSize: 13 }}>
            <i className="fa-solid fa-ticket" style={{ fontSize: 11 }} />{list.length} Outbound {list.length === 1 ? 'Pass' : 'Passes'}
          </span>
          <button onClick={fetchAll} style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '9px 18px', border: '1.5px solid #16a34a', borderRadius: 10, background: '#fff', color: '#16a34a', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
            <i className={`fa-solid fa-rotate-right ${listLoading ? 'fa-spin' : ''}`} /> Refresh
          </button>
        </div>
      </div>

      {apiError && <ErrorBanner msg={apiError} onClose={() => setApiError(null)} />}

      {/* ── Success Screen ── */}
      {success && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 9999, background: 'rgba(0,0,0,0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
          <div style={{ background: '#fff', borderRadius: 20, padding: '48px 40px', maxWidth: 460, width: '100%', textAlign: 'center', boxShadow: '0 24px 80px rgba(0,0,0,0.22)' }}>
            <div style={{ width: 72, height: 72, borderRadius: '50%', background: 'linear-gradient(135deg, #16a34a, #15803d)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px', boxShadow: '0 8px 24px rgba(22,163,74,0.4)' }}>
              <i className="fa-solid fa-circle-check" style={{ color: '#fff', fontSize: 34 }} />
            </div>
            <div style={{ fontSize: 22, fontWeight: 800, color: '#15803d', marginBottom: 8 }}>Loading Entry Saved!</div>
            <div style={{ fontSize: 14, color: '#64748b', marginBottom: 20, lineHeight: 1.6 }}>
              Gate pass <strong style={{ color: '#1e293b' }}>{selected?.gatepassNo}</strong> has been successfully updated with outbound no.{' '}
              <strong style={{ color: '#16a34a' }}>{outboundNo}</strong>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: '10px 20px', borderRadius: 10, background: '#f0fdf4', border: '1px solid #bbf7d0' }}>
                <i className="fa-solid fa-location-dot" style={{ color: '#16a34a', fontSize: 13 }} />
                <span style={{ fontSize: 13, fontWeight: 700, color: '#15803d' }}>Location: {loadingLocation}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: '10px 20px', borderRadius: 10, background: '#f0fdf4', border: '1px solid #bbf7d0' }}>
                <i className="fa-solid fa-tag" style={{ color: '#16a34a', fontSize: 13 }} />
                <span style={{ fontSize: 13, fontWeight: 700, color: '#15803d' }}>Status: L — Loading</span>
              </div>
              <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 6 }}>
                <i className="fa-solid fa-circle-notch fa-spin" style={{ marginRight: 6, color: '#16a34a' }} />
                Redirecting to new entry in a moment…
              </div>
            </div>
            <button onClick={() => { setSelected(null); reset() }} style={{ marginTop: 24, padding: '10px 32px', border: 'none', borderRadius: 10, background: 'linear-gradient(135deg, #16a34a, #15803d)', color: '#fff', fontSize: 14, fontWeight: 700, cursor: 'pointer', boxShadow: '0 4px 14px rgba(22,163,74,0.35)' }}>
              <i className="fa-solid fa-plus" style={{ marginRight: 8 }} />New Entry
            </button>
          </div>
        </div>
      )}

      {/* ── Step 1 ── */}
      <div style={card}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 18 }}>
          <div style={stepBadge('#16a34a')}>1</div>
          <div>
            <div style={{ fontWeight: 700, fontSize: 15, color: '#1e293b' }}>Select Gate Pass</div>
            <div style={{ fontSize: 12, color: brand.textSecondary }}>Choose an outbound gate pass to record loading details</div>
          </div>
        </div>
        <GPSelector list={list} selected={selected} onSelect={handleSelect} onClear={handleClear} listLoading={listLoading} />
      </div>

      {selected && (
        <>
          {/* ── Step 2 ── */}
          <div style={card}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 22, flexWrap: 'wrap' }}>
              <div style={stepBadge('#16a34a')}>2</div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 700, fontSize: 15, color: '#1e293b' }}>Gate Pass Details &amp; Materials</div>
                <div style={{ fontSize: 12, color: brand.textSecondary }}>Enter outbound no., loading location, and add materials</div>
              </div>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '5px 14px', borderRadius: 20, background: '#16a34a', color: '#fff', fontWeight: 700, fontSize: 12 }}>
                <i className="fa-solid fa-ticket" style={{ fontSize: 11 }} />{selected.gatepassNo}
              </span>
              <span style={pill('#dbeafe', '#0284c7')}>Outbound</span>
            </div>

            <GPInfoCards gp={selected} />

            {/* Outbound No. + Loading Location — side by side */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 20 }}>
              {/* Outbound No. */}
              <div>
                <label style={labelSt}>Outbound No. <span style={{ color: '#e53935' }}>*</span></label>
                <div style={{ position: 'relative' }}>
                  <i className="fa-solid fa-hashtag" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#16a34a', fontSize: 13, pointerEvents: 'none' }} />
                  <input
                    style={{ ...inputSt, paddingLeft: 34, fontWeight: 700, letterSpacing: '0.03em' }}
                    placeholder="Enter Outbound No."
                    value={outboundNo}
                    onChange={e => setOutboundNo(e.target.value.toUpperCase())}
                    onFocus={e => (e.target.style.borderColor = '#16a34a')}
                    onBlur={e => (e.target.style.borderColor = '#e2e8f0')}
                  />
                </div>
              </div>

              {/* Loading Location — filtered to area === 'Loading' */}
              <div>
                <label style={labelSt}>
                  Loading Point <span style={{ color: '#e53935' }}>*</span>
                  {!locationsLoading && (
                    <span style={{ marginLeft: 8, fontSize: 10, fontWeight: 400, color: '#16a34a', textTransform: 'none' }}>
                      ({loadingLocations.length} available)
                    </span>
                  )}
                </label>
                <LocationSelect
                  locations={loadingLocations}
                  value={loadingLocation}
                  onChange={v => { setLoadingLocation(v); setLocationError('') }}
                  accentColor="#16a34a"
                  placeholder="— Select Loading Location —"
                  locationsLoading={locationsLoading}
                  error={locationError}
                />
              </div>
            </div>

            {/* Materials Table */}
            <div style={{ border: '1px solid #bbf7d0', borderRadius: 12, overflow: 'hidden' }}>
              <div style={{ padding: '12px 18px', background: '#f0fdf4', borderBottom: '1px solid #bbf7d0', display: 'flex', alignItems: 'center', gap: 8 }}>
                <i className="fa-solid fa-boxes-stacked" style={{ color: '#16a34a', fontSize: 13 }} />
                <span style={{ fontWeight: 700, fontSize: 13, color: '#15803d' }}>Materials to Load</span>
                <span style={{ ...pill('#dcfce7', '#16a34a'), marginLeft: 4, fontSize: 11 }}>
                  {materials.filter(m => m.checked).length} checked / {materials.length} rows
                </span>
                <button onClick={addRow} style={{ marginLeft: 'auto', padding: '5px 14px', background: '#16a34a', border: 'none', borderRadius: 7, color: '#fff', fontSize: 12, fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 5 }}>
                  <i className="fa-solid fa-plus" /> Add Row
                </button>
              </div>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr style={{ background: '#16a34a' }}>
                      {['', '#', 'Material Code *', 'Description', 'Qty *', 'UOM *', ''].map((h, i) => (
                        <th key={i} style={thSt}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {materials.map((mat, idx) => (
                      <tr key={mat.id}
                        style={{ background: mat.checked ? '#f0fdf4' : idx % 2 === 0 ? '#fff' : '#f9fbff', cursor: 'pointer', transition: 'background 0.15s' }}
                        onClick={() => toggleRow(mat.id)}
                      >
                        <td style={{ ...tdSt, width: 44, textAlign: 'center' }}>
                          <input type="checkbox" checked={mat.checked} onChange={() => toggleRow(mat.id)} onClick={e => e.stopPropagation()} style={{ width: 17, height: 17, cursor: 'pointer', accentColor: '#16a34a' }} />
                        </td>
                        <td style={{ ...tdSt, fontSize: 11, color: brand.textSecondary, width: 32 }}>
                          <span style={{ width: 22, height: 22, background: '#dcfce7', borderRadius: 4, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, fontWeight: 700, color: '#16a34a' }}>{idx + 1}</span>
                        </td>
                        <td style={tdSt} onClick={e => e.stopPropagation()}>
                          <div>
                            <select
                              style={{ border: '1.5px solid #e2e8f0', borderRadius: 6, padding: '7px 10px', fontSize: 12, width: 180, outline: 'none', fontFamily: 'inherit', cursor: 'pointer' }}
                              value={mat.materialCode}
                              onChange={e => selectMaterialRow(mat.id, e.target.value)}
                            >
                              <option value="">— Select Material —</option>
                              {matList.map(ml => (
                                <option key={ml.materialCode} value={ml.materialCode ?? ''}>{ml.materialName}</option>
                              ))}
                            </select>
                            {mat.materialCode && (
                              <div style={{ fontSize: 10, color: brand.textSecondary, marginTop: 2, fontWeight: 600 }}>Code: {mat.materialCode}</div>
                            )}
                          </div>
                        </td>
                        <td style={tdSt} onClick={e => e.stopPropagation()}>
                          <input style={{ border: '1.5px solid #e2e8f0', borderRadius: 6, padding: '7px 10px', fontSize: 12, width: 200, outline: 'none', fontFamily: 'inherit', background: '#f8fafc', color: brand.textSecondary }} placeholder="Auto-filled from selection" value={mat.materialDescription} readOnly tabIndex={-1} />
                        </td>
                        <td style={tdSt} onClick={e => e.stopPropagation()}>
                          <input type="number" style={{ border: '1.5px solid #e2e8f0', borderRadius: 6, padding: '7px 10px', fontSize: 12, width: 90, outline: 'none', fontFamily: 'inherit' }} placeholder="0" value={mat.qty} onChange={e => updateRow(mat.id, 'qty', e.target.value)} />
                        </td>
                        <td style={tdSt} onClick={e => e.stopPropagation()}>
                          <select style={{ border: '1.5px solid #e2e8f0', borderRadius: 6, padding: '7px 10px', fontSize: 12, width: 85, outline: 'none', cursor: 'pointer', fontFamily: 'inherit' }} value={mat.uom} onChange={e => updateRow(mat.id, 'uom', e.target.value)}>
                            <option value="">UOM</option>
                            {UOM_OPTIONS.map(u => <option key={u} value={u}>{u}</option>)}
                          </select>
                        </td>
                        <td style={{ ...tdSt, width: 40 }} onClick={e => e.stopPropagation()}>
                          <button onClick={() => removeRow(mat.id)} disabled={materials.length === 1} style={{ background: 'none', border: 'none', cursor: materials.length === 1 ? 'not-allowed' : 'pointer', color: materials.length === 1 ? '#cbd5e1' : '#94a3b8', fontSize: 14 }}>
                            <i className="fa-solid fa-trash-can" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* ── Step 3 ── */}
          <div style={{ ...card, border: '1.5px solid #bbf7d0' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
              <div style={stepBadge('#16a34a')}>3</div>
              <div>
                <div style={{ fontWeight: 700, fontSize: 15, color: '#1e293b' }}>Remark &amp; Submit</div>
                <div style={{ fontSize: 12, color: brand.textSecondary }}>Add remarks and save the loading entry (status: L)</div>
              </div>
              {currentUser?.name && (
                <div style={{ marginLeft: 'auto', display: 'inline-flex', alignItems: 'center', gap: 7, padding: '6px 14px', borderRadius: 20, background: '#f1f5f9', color: '#475569', fontSize: 12, fontWeight: 600 }}>
                  <i className="fa-solid fa-user-check" style={{ fontSize: 11, color: '#16a34a' }} />By: <strong>{currentUser.name}</strong>
                </div>
              )}
            </div>
            <div style={{ marginBottom: 20 }}>
              <label style={labelSt}>Remark</label>
              <div style={{ position: 'relative' }}>
                <i className="fa-solid fa-comment-dots" style={{ position: 'absolute', left: 12, top: 12, color: brand.textSecondary, fontSize: 13, pointerEvents: 'none' }} />
                <textarea value={remark} onChange={e => setRemark(e.target.value)} placeholder="Enter any remarks, notes or instructions…" style={{ ...inputSt, paddingLeft: 36, resize: 'none', minHeight: 90 }} onFocus={e => (e.target.style.borderColor = '#16a34a')} onBlur={e => (e.target.style.borderColor = '#e2e8f0')} />
              </div>
            </div>
            <div style={{ borderTop: '1px solid #f1f5f9', paddingTop: 18, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '5px 14px', borderRadius: 20, background: '#dcfce7', color: '#16a34a', fontWeight: 700, fontSize: 12 }}>
                  <i className="fa-solid fa-arrow-down" style={{ fontSize: 11 }} /> Loading — Status: <strong>L</strong>
                </span>
                {loadingLocation && (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '5px 14px', borderRadius: 20, background: '#f0fdf4', color: '#16a34a', fontWeight: 600, fontSize: 12, border: '1px solid #bbf7d0' }}>
                    <i className="fa-solid fa-location-dot" style={{ fontSize: 11 }} />{loadingLocation}
                  </span>
                )}
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                <button onClick={handleClear} style={{ padding: '10px 22px', border: '1.5px solid #e2e8f0', borderRadius: 10, background: '#fff', cursor: 'pointer', fontSize: 14, color: brand.textSecondary, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 7 }}>
                  <i className="fa-solid fa-xmark" /> Clear
                </button>
                <button onClick={handleSubmit} disabled={saving} style={{ padding: '10px 32px', border: 'none', borderRadius: 10, background: saving ? '#86efac' : 'linear-gradient(135deg, #16a34a, #15803d)', color: '#fff', cursor: saving ? 'not-allowed' : 'pointer', fontSize: 14, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8, boxShadow: saving ? 'none' : '0 4px 16px rgba(22,163,74,0.4)' }}>
                  {saving ? <><i className="fa-solid fa-circle-notch fa-spin" /> Saving…</> : <><i className="fa-solid fa-floppy-disk" /> Save Loading Entry</>}
                </button>
              </div>
            </div>
          </div>
        </>
      )}

      {!selected && !listLoading && (
        <div style={{ ...card, textAlign: 'center', padding: '60px 24px', borderStyle: 'dashed', borderColor: '#bbf7d0', background: '#fafbfd' }}>
          {list.length === 0 ? (
            <>
              <i className="fa-solid fa-arrow-down" style={{ fontSize: 44, color: '#16a34a', opacity: 0.25, marginBottom: 18, display: 'block' }} />
              <div style={{ fontWeight: 700, fontSize: 16, color: '#1e293b', marginBottom: 6 }}>No Outbound Gate Passes</div>
              <div style={{ fontSize: 13, color: brand.textSecondary }}>Create outbound gate passes in Gate Pass Entry first.</div>
            </>
          ) : (
            <>
              <i className="fa-solid fa-arrow-down" style={{ fontSize: 44, color: '#16a34a', opacity: 0.25, marginBottom: 18, display: 'block' }} />
              <div style={{ fontWeight: 700, fontSize: 16, color: '#1e293b', marginBottom: 6 }}>No Gate Pass Selected</div>
              <div style={{ fontSize: 13, color: brand.textSecondary }}>Select an outbound gate pass above to record loading details.</div>
            </>
          )}
        </div>
      )}
    </div>
  )
}