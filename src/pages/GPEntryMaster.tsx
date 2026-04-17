import React, { useState, useCallback, useEffect } from 'react'
import { brand } from '../theme/colors'
import { GPEntryMasterApi, getVehicle, getDriver, getTransporter, MaterialApi } from '../services/Api'
import { GPEntryMasterM } from '../types/GPEntryMasterM '
import { useData } from '../context/DataProvider'
import { MaterialM } from '../types/MaterialM'

// ─── Internal Types ───────────────────────────────────────────────────────────

interface MaterialItem {
  id: string
  materialCode: string
  materialDescription: string
  qty: string
  uom: string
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

interface GPJsonData {
  pos: POEntry[]
  poType?: string
}

interface GatePassRow {
  id: string
  companyId: string
  plantId: string
  vehicleNo: string
  driverName: string
  transporter: string
  gatepassNo: string
  loadingUnloadingFlag: number
  vehicleStatus: number
  multiWT: boolean
  processType: string
  createdBy: string
  updatedBy: string
  status: string
  pos: POEntry[]
  rawRecord: GPEntryMasterM
}

interface FormState {
  prefix: string
  vehicleNo: string
  driverName: string
  transporter: string
  processType: string
  poType: string
  pos: POEntry[]
}

type DialogMode = 'add' | 'edit' | 'view'

// ─── Background / Hardcoded defaults ─────────────────────────────────────────
const HARDCODED_COMPANY_ID      = '00000000-0000-0000-0000-000000000001'
const HARDCODED_PLANT_ID        = '00000000-0000-0000-0000-000000000002'
const DEFAULT_VEHICLE_STATUS    = 0
const DEFAULT_LU_FLAG           = 1
const DEFAULT_STATUS            = 'ACTIVE'

// ─── Display Maps ─────────────────────────────────────────────────────────────

const VEHICLE_STATUS_MAP: Record<number, { label: string; bg: string; color: string }> = {
  0: { label: 'IN',      bg: '#dcfce7', color: '#16a34a' },
  1: { label: 'OUT',     bg: '#fee2e2', color: '#dc2626' },
  2: { label: 'WAITING', bg: '#fef3c7', color: '#d97706' },
}

const LU_FLAG_MAP: Record<number, { label: string; icon: string }> = {
  0: { label: 'NONE',      icon: 'fa-ban' },
  1: { label: 'LOADING',   icon: 'fa-arrow-down' },
  2: { label: 'UNLOADING', icon: 'fa-arrow-up' },
  3: { label: 'BOTH',      icon: 'fa-arrows-up-down' },
}

const PROCESS_TYPES = [
  { value: 'inbound',  label: 'Inbound',  icon: 'fa-arrow-down',    color: '#16a34a', bg: '#dcfce7' },
  { value: 'outbound', label: 'Outbound', icon: 'fa-arrow-up',      color: '#0284c7', bg: '#dbeafe' },
  { value: 'internal', label: 'Internal', icon: 'fa-arrows-rotate', color: '#d97706', bg: '#fef3c7' },
  { value: 'scrap',    label: 'Scrap',    icon: 'fa-trash-can',     color: '#dc2626', bg: '#fee2e2' },
]


const UOM_OPTIONS = ['KG', 'MT', 'NOS', 'LTR', 'MTR', 'SET', 'BOX', 'PKT', 'BAG', 'ROLL']

// ─── Helpers ──────────────────────────────────────────────────────────────────

const genId         = () => Math.random().toString(36).slice(2, 9)
const emptyMaterial = (): MaterialItem => ({ id: genId(), materialCode: '', materialDescription: '', qty: '', uom: '' })
const emptyChallan  = (): Challan      => ({ id: genId(), challanNo: '', challanDate: '', materials: [emptyMaterial()] })
const emptyPO       = (): POEntry      => ({ id: genId(), poNo: '', poDate: '', challans: [emptyChallan()] })
const defaultForm   = (): FormState    => ({ prefix: 'GP', vehicleNo: '', driverName: '', transporter: '', processType: '', poType: '', pos: [emptyPO()] })

const generateGPNo = (prefix: string, vehicleNo: string, count: number) => {
  const veh = vehicleNo.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 4)
  return `${(prefix || 'GP').toUpperCase()}-${new Date().getFullYear()}-${veh}-${String(count).padStart(4, '0')}`
}

const countAllMaterials = (pos: POEntry[]) =>
  pos.reduce((a, p) => a + p.challans.reduce((b, c) => b + c.materials.filter(m => m.materialCode.trim() !== '').length, 0), 0)

const computeMultiWT = (pos: POEntry[]): boolean =>
  pos.some(p => p.challans.some(c => c.materials.filter(m => m.materialCode.trim() !== '').length > 1))

const getProcessType = (val: string) =>
  PROCESS_TYPES.find(p => p.value === (val ?? '').toLowerCase())

const sf = (obj: any, ...keys: string[]): any => {
  for (const k of keys) {
    if (obj?.[k] !== undefined && obj?.[k] !== null) return obj[k]
  }
  return undefined
}

// ─── Parse API record → GatePassRow ──────────────────────────────────────────

const parseRecord = (rec: any): GatePassRow => {
  let pos: POEntry[] = [emptyPO()]
  const rawJson = sf(rec, 'jsonData', 'JsonData')
  try {
    if (rawJson) {
      const parsed: GPJsonData = JSON.parse(rawJson)
      if (Array.isArray(parsed?.pos) && parsed.pos.length > 0) {
        pos = parsed.pos.map((po: any) => ({
          id:       po.id ?? genId(),
          poNo:     sf(po, 'poNo', 'PoNo') ?? '',
          poDate:   sf(po, 'poDate', 'PoDate') ?? '',
          challans: (po.challans ?? []).map((ch: any) => ({
            id:          ch.id ?? genId(),
            challanNo:   sf(ch, 'challanNo', 'ChallanNo') ?? '',
            challanDate: sf(ch, 'challanDate', 'ChallanDate') ?? '',
            materials:   (ch.materials ?? []).map((m: any) => ({
              id:                  m.id ?? genId(),
              materialCode:        sf(m, 'materialCode', 'MaterialCode') ?? '',
              materialDescription: sf(m, 'materialDescription', 'MaterialDescription') ?? '',
              qty:                 String(sf(m, 'qty', 'Qty') ?? ''),
              uom:                 sf(m, 'uom', 'Uom', 'UOM') ?? '',
            })),
          })),
        }))
      }
    }
  } catch (e) {
    console.warn('parseRecord: failed to parse jsonData', e, rawJson)
  }

  return {
    id:                   String(sf(rec, 'id', 'Id') ?? ''),
    companyId:            String(sf(rec, 'companyId', 'CompanyId') ?? ''),
    plantId:              String(sf(rec, 'plantId', 'PlantId') ?? ''),
    vehicleNo:            String(sf(rec, 'vehicleNo', 'VehicleNo') ?? ''),
    driverName:           String(sf(rec, 'driverName', 'DriverName') ?? ''),
    transporter:          String(sf(rec, 'transporter', 'Transporter') ?? ''),
    gatepassNo:           String(sf(rec, 'gatepassNo', 'GatepassNo', 'gatePassNo', 'GatePassNo') ?? ''),
    loadingUnloadingFlag: Number(sf(rec, 'loadingUnloadingFlag', 'LoadingUnloadingFlag') ?? DEFAULT_LU_FLAG),
    vehicleStatus:        Number(sf(rec, 'vehicleStatus', 'VehicleStatus') ?? DEFAULT_VEHICLE_STATUS),
    multiWT:              Boolean(sf(rec, 'multiWT', 'MultiWT') ?? false),
    processType:          String(sf(rec, 'processType', 'ProcessType') ?? '').replace(/\u0000/g, '').trim(),
    createdBy:            String(sf(rec, 'createdBy', 'CreatedBy') ?? ''),
    updatedBy:            String(sf(rec, 'updatedBy', 'UpdatedBy') ?? ''),
    status:               String(sf(rec, 'status', 'Status') ?? DEFAULT_STATUS),
    pos,
    rawRecord: rec as GPEntryMasterM,
  }
}

const rowToForm = (row: GatePassRow): FormState => {
  let poType = ''
  try {
    const raw = sf(row.rawRecord, 'jsonData', 'JsonData')
    if (raw) {
      const parsed: GPJsonData = JSON.parse(raw)
      poType = parsed?.poType || ''
    }
  } catch (_) {}
  return {
    prefix:      (row.rawRecord?.prefix) || (row.gatepassNo ? row.gatepassNo.split('-')[0] : '') || 'GP',
    vehicleNo:   row.vehicleNo,
    driverName:  row.driverName,
    transporter: row.transporter,
    processType: row.processType,
    poType,
    pos: row.pos.map(po => ({
      ...po,
      challans: po.challans.map(ch => ({
        ...ch,
        materials: ch.materials.map(m => ({ ...m })),
      })),
    })),
  }
}

const buildPayload = (
  form: FormState,
  existingRows: GatePassRow[],
  editingRow: GatePassRow | null,
  currentUserName: string
): GPEntryMasterM => {
  const gpNo = editingRow?.gatepassNo && editingRow.gatepassNo !== ''
    ? editingRow.gatepassNo
    : generateGPNo(
        form.prefix,
        form.vehicleNo,
        existingRows.filter(r => r.vehicleNo === form.vehicleNo.toUpperCase()).length + 1
      )

  let existingJson: Record<string, any> = {}
  if (editingRow?.rawRecord?.jsonData) {
    try { existingJson = JSON.parse(editingRow.rawRecord.jsonData) } catch (_) {}
  }

  return {
    ...(editingRow?.id ? { id: editingRow.id } : {}),
    companyId:            HARDCODED_COMPANY_ID,
    plantId:              HARDCODED_PLANT_ID,
    prefix:               (form.prefix || 'GP').toUpperCase(),
    vehicleNo:            form.vehicleNo.toUpperCase(),
    driverName:           form.driverName,
    transporter:          form.transporter,
    gatepassNo:           gpNo,
    processType:          form.processType,
    multiWT:              computeMultiWT(form.pos),
    vehicleStatus:        editingRow?.vehicleStatus        ?? DEFAULT_VEHICLE_STATUS,
    loadingUnloadingFlag: editingRow?.loadingUnloadingFlag ?? DEFAULT_LU_FLAG,
    status:               editingRow ? 'U' : 'C',
    jsonData:             JSON.stringify({ ...existingJson, pos: form.pos, poType: form.poType }),
    createdBy:            editingRow?.createdBy || currentUserName,
    updatedBy:            currentUserName,
  }
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function GPEntryMaster() {
  const [rows, setRows]               = useState<GatePassRow[]>([])
  const [loading, setLoading]         = useState(true)
  const [apiError, setApiError]       = useState<string | null>(null)
  const [saving, setSaving]           = useState(false)
  const [dialogOpen, setDialogOpen]   = useState(false)
  const [dialogMode, setDialogMode]   = useState<DialogMode>('add')
  const [selectedRow, setSelectedRow] = useState<GatePassRow | null>(null)
  const [search, setSearch]           = useState('')
  const [deleteTarget, setDeleteTarget] = useState<GatePassRow | null>(null)
  const [vehicleList, setVehicleList]       = useState<any[]>([])
  const [driverList, setDriverList]         = useState<any[]>([])
  const [transporterList, setTransporterList] = useState<any[]>([])
  const [deleteOpen, setDeleteOpen]   = useState(false)
  const [timelineRow, setTimelineRow] = useState<GatePassRow | null>(null)

  const fetchAll = async () => {
    setLoading(true)
    setApiError(null)
    try {
      const data = await GPEntryMasterApi.getAll()
      console.log('API response:', data)
      if (Array.isArray(data) && data.length > 0) {
        setRows(data.map(parseRecord))
      } else {
        setRows([])
      }
    } catch (err) {
      console.error('Fetch error:', err)
      setApiError('Failed to load gate pass records. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchAll()
    getVehicle().then(d => { console.log('[GPEntryMaster] vehicleList:', d); console.log('[GPEntryMaster] vehicle keys:', d?.[0] ? Object.keys(d[0]) : 'empty'); setVehicleList(Array.isArray(d) ? d : []) }).catch(e => console.error('[GPEntryMaster] vehicle fetch error:', e))
    getDriver().then(d => { console.log('[GPEntryMaster] driverList:', d); console.log('[GPEntryMaster] driver keys:', d?.[0] ? Object.keys(d[0]) : 'empty'); setDriverList(Array.isArray(d) ? d : []) }).catch(e => console.error('[GPEntryMaster] driver fetch error:', e))
    getTransporter().then(d => { console.log('[GPEntryMaster] transporterList:', d); console.log('[GPEntryMaster] transporter keys:', d?.[0] ? Object.keys(d[0]) : 'empty'); setTransporterList(Array.isArray(d) ? d : []) }).catch(() => {})
  }, [])

  const openDialog = (mode: DialogMode, row?: GatePassRow) => {
    setDialogMode(mode)
    setSelectedRow(row ?? null)
    setDialogOpen(true)
  }

  const handleSaved = async (payload: GPEntryMasterM) => {
    setSaving(true)
    try {
      console.log('Saving payload:', payload)
      await GPEntryMasterApi.save(payload)
      await fetchAll()
      setDialogOpen(false)
    } catch (err) {
      console.error('Save error:', err)
      setApiError('Failed to save gate pass. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  const askDelete    = (row: GatePassRow) => { setDeleteTarget(row); setDeleteOpen(true) }
  const cancelDelete = () => { setDeleteOpen(false); setDeleteTarget(null) }
  const confirmDelete = async () => {
    if (deleteTarget?.id) {
      try {
        await GPEntryMasterApi.delete(deleteTarget.id)
        setRows(prev => prev.filter(r => r.id !== deleteTarget.id))
      } catch (err) {
        console.error('Delete error:', err)
        setApiError('Failed to delete gate pass.')
      }
    }
    setDeleteOpen(false)
    setDeleteTarget(null)
  }

  const filtered = rows.filter(r =>
    r.status === 'C' && (
      r.gatepassNo.toLowerCase().includes(search.toLowerCase()) ||
      r.vehicleNo.toLowerCase().includes(search.toLowerCase()) ||
      r.processType.toLowerCase().includes(search.toLowerCase()) ||
      r.transporter.toLowerCase().includes(search.toLowerCase()) ||
      r.driverName.toLowerCase().includes(search.toLowerCase())
    )
  )

  const totalChallans  = rows.reduce((a, r) => a + r.pos.reduce((b, p) => b + p.challans.length, 0), 0)
  const totalMaterials = rows.reduce(
    (a, r) => a + r.pos.reduce((b, p) => b + p.challans.reduce((c, ch) => c + ch.materials.length, 0), 0), 0
  )

  return (
    <div style={{ padding: 24 }}>

      {/* ── Page Header ── */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: brand.primary }}>Gate Pass Entry</h2>
          <p style={{ margin: '4px 0 0', fontSize: 14, color: brand.textSecondary }}>Manage inward / outward material gate passes</p>
        </div>
        <button onClick={() => openDialog('add')} style={primaryBtn}>
          <i className="fa-solid fa-plus" style={{ marginRight: 7 }} /> Add Gate Pass
        </button>
      </div>

      {/* ── Error Banner ── */}
      {apiError && (
        <div style={{ background: '#fff5f5', border: '1.5px solid #fca5a5', borderRadius: 9, padding: '12px 16px', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 10 }}>
          <i className="fa-solid fa-triangle-exclamation" style={{ color: '#e53935', fontSize: 16 }} />
          <span style={{ fontSize: 13, color: '#b91c1c', flex: 1 }}>{apiError}</span>
          <button onClick={() => setApiError(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#94a3b8' }}>
            <i className="fa-solid fa-xmark" />
          </button>
        </div>
      )}

      {/* ── Stats Row ── */}
      <div style={{ display: 'flex', gap: 14, marginBottom: 20, flexWrap: 'wrap' }}>
        {[
          { label: 'Total Gate Passes', value: rows.length,                         icon: 'fa-ticket',       color: brand.primary },
          { label: 'Total Challans',    value: totalChallans,                       icon: 'fa-file-invoice',  color: '#6a1b9a' },
          { label: 'Material Entries',  value: totalMaterials,                      icon: 'fa-boxes-stacked', color: '#00897b' },
          { label: 'Multi-WT Passes',   value: rows.filter(r => r.multiWT).length, icon: 'fa-layer-group',   color: '#d97706' },
        ].map(s => (
          <div key={s.label} style={{ flex: '1 1 150px', background: '#fff', borderRadius: 10, padding: '14px 18px', boxShadow: '0 2px 8px rgba(0,0,0,0.07)', display: 'flex', alignItems: 'center', gap: 14, borderLeft: `4px solid ${s.color}` }}>
            <div style={{ width: 40, height: 40, borderRadius: 8, backgroundColor: s.color + '18', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <i className={`fa-solid ${s.icon}`} style={{ color: s.color, fontSize: 16 }} />
            </div>
            <div>
              <div style={{ fontSize: 22, fontWeight: 800, color: '#1e293b' }}>{s.value}</div>
              <div style={{ fontSize: 12, color: brand.textSecondary }}>{s.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* ── Table Card ── */}
      <div style={{ backgroundColor: '#fff', borderRadius: 10, boxShadow: '0 2px 10px rgba(0,0,0,0.08)', overflow: 'hidden' }}>

        {/* Search + Refresh */}
        <div style={{ padding: '14px 16px', borderBottom: '1px solid #f0f0f0', display: 'flex', alignItems: 'center', gap: 10 }}>
          <i className="fa-solid fa-magnifying-glass" style={{ color: brand.textSecondary, fontSize: 14 }} />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search by Gate Pass No., Vehicle, Driver, Transporter or Process…"
            style={{ border: 'none', outline: 'none', fontSize: 14, color: '#1e293b', background: 'transparent', flex: 1 }}
          />
          {search && (
            <button onClick={() => setSearch('')} style={{ background: 'none', border: 'none', cursor: 'pointer', color: brand.textSecondary }}>
              <i className="fa-solid fa-xmark" />
            </button>
          )}
          <button
            onClick={fetchAll}
            title="Refresh"
            style={{ background: 'none', border: '1px solid #e2e8f0', borderRadius: 6, padding: '5px 10px', cursor: 'pointer', color: brand.textSecondary, fontSize: 13, display: 'flex', alignItems: 'center', gap: 5 }}
          >
            <i className={`fa-solid fa-rotate-right ${loading ? 'fa-spin' : ''}`} />
          </button>
        </div>

        {/* Table Body */}
        {loading ? (
          <div style={{ padding: 60, textAlign: 'center', color: brand.textSecondary }}>
            <i className="fa-solid fa-circle-notch fa-spin" style={{ fontSize: 36, marginBottom: 14, display: 'block', color: brand.primary }} />
            <div style={{ fontWeight: 600, fontSize: 14 }}>Loading gate passes…</div>
          </div>
        ) : rows.length === 0 ? (
          <div style={{ padding: 60, textAlign: 'center', color: brand.textSecondary }}>
            <i className="fa-solid fa-ticket" style={{ fontSize: 40, marginBottom: 14, display: 'block', opacity: 0.3 }} />
            <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 6, color: '#1e293b' }}>No gate passes found</div>
            <div style={{ fontSize: 13, marginBottom: 20 }}>Click "Add Gate Pass" to create your first entry.</div>
            <button onClick={() => openDialog('add')} style={{ ...primaryBtn, margin: '0 auto' }}>
              <i className="fa-solid fa-plus" style={{ marginRight: 7 }} /> Add Gate Pass
            </button>
          </div>
        ) : filtered.length === 0 ? (
          <div style={{ padding: 48, textAlign: 'center', color: brand.textSecondary, fontSize: 14 }}>
            <i className="fa-solid fa-filter-circle-xmark" style={{ fontSize: 30, marginBottom: 10, display: 'block' }} />
            No results for "<strong>{search}</strong>"
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ backgroundColor: brand.primary }}>
                  {['#', 'Gate Pass No.', 'Vehicle No.', 'Driver', 'Transporter', 'Process Type', 'Multi WT', 'POs', 'Challans', 'Actions'].map(h => (
                    <th key={h} style={{ ...thStyle, textAlign: h === 'Actions' ? 'center' : 'left' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((row, index) => {
                  const challanCount = row.pos.reduce((a, p) => a + p.challans.length, 0)
                  const pt = getProcessType(row.processType)
                  return (
                    <tr
                      key={row.id || index}
                      style={{ backgroundColor: index % 2 === 0 ? '#fff' : '#f9fbff' }}
                      onMouseEnter={e => (e.currentTarget.style.backgroundColor = '#eef5ff')}
                      onMouseLeave={e => (e.currentTarget.style.backgroundColor = index % 2 === 0 ? '#fff' : '#f9fbff')}
                    >
                      <td style={tdStyle}>{index + 1}</td>
                      <td style={{ ...tdStyle, fontWeight: 700, color: brand.primary }}>
                        {/* <i className="fa-solid fa-ticket" style={{ marginRight: 6, fontSize: 11 }} /> */}
                        {row.gatepassNo || <span style={{ color: '#94a3b8', fontWeight: 400, fontStyle: 'italic' }}>Pending</span>}
                      </td>
                      <td style={{ ...tdStyle, fontWeight: 600 }}>
                        {/* <i className="fa-solid fa-truck" style={{ marginRight: 6, fontSize: 11, color: brand.textSecondary }} /> */}
                        {row.vehicleNo || '—'}
                      </td>
                      <td style={tdStyle}>
                        {row.driverName
                          ? <span><i  style={{ marginRight: 5, fontSize: 11, color: brand.textSecondary }} />{row.driverName}</span>
                          : '—'}
                      </td>
                      <td style={tdStyle}>
                        {row.transporter
                          ? <span><i  style={{ marginRight: 5, fontSize: 11, color: brand.textSecondary }} />{row.transporter}</span>
                          : '—'}
                      </td>
                      <td style={tdStyle}>
                        {pt
                          ? <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '3px 10px', borderRadius: 20, background: pt.bg, color: pt.color, fontWeight: 600, fontSize: 11 }}>
                              <i className={`fa-solid ${pt.icon}`} style={{ fontSize: 9 }} />{pt.label}
                            </span>
                          : <span style={{ color: '#94a3b8' }}>{row.processType || '—'}</span>
                        }
                      </td>
                      <td style={tdStyle}>
                        <span style={pill(row.multiWT ? '#dcfce7' : '#f1f5f9', row.multiWT ? '#16a34a' : '#64748b')}>
                          {row.multiWT ? 'YES' : 'NO'}
                        </span>
                      </td>
                      <td style={tdStyle}>
                        <span style={pill('#dbeafe', '#1d4ed8')}>{row.pos.length}</span>
                      </td>
                      <td style={tdStyle}>
                        <span style={pill('#ede9fe', '#7c3aed')}>{challanCount}</span>
                      </td>
                      <td style={{ ...tdStyle, textAlign: 'center' }}>
                        <div style={{ display: 'flex', gap: 6, justifyContent: 'center' }}>
                          <button onClick={() => openDialog('view', row)} title="View"     style={iconBtn('#00897b')}><i className="fa-solid fa-eye" /></button>
                          <button onClick={() => openDialog('edit', row)} title="Edit"     style={iconBtn(brand.primary)}><i className="fa-solid fa-pen-to-square" /></button>
                          <button onClick={() => setTimelineRow(row)}     title="Timeline" style={iconBtn(brand.primary)}><i className="fa-solid fa-timeline" /></button>
                          <button onClick={() => askDelete(row)}          title="Delete"   style={iconBtn('#e53935')}><i className="fa-solid fa-trash" /></button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>

            <div style={{ padding: '10px 16px', borderTop: '1px solid #f0f0f0', fontSize: 12, color: brand.textSecondary, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span>Showing <strong>{filtered.length}</strong> of <strong>{rows.length}</strong> gate passes</span>
              <button onClick={fetchAll} style={{ background: 'none', border: 'none', cursor: 'pointer', color: brand.primary, fontSize: 12, fontWeight: 600 }}>
                <i className="fa-solid fa-rotate-right" style={{ marginRight: 4 }} />Refresh
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ── Add / Edit Modal ── */}
      {dialogOpen && (dialogMode === 'add' || dialogMode === 'edit') && (
        <Modal
          title={dialogMode === 'add' ? 'New Gate Pass Entry' : `Edit Gate Pass — ${selectedRow?.gatepassNo ?? ''}`}
          onClose={() => setDialogOpen(false)} wide
        >
          <GPEntryForm
            existingRows={rows}
            editingRow={dialogMode === 'edit' ? selectedRow : null}
            saving={saving}
            onSaved={handleSaved}
            onClose={() => setDialogOpen(false)}
            vehicleList={vehicleList}
            driverList={driverList}
            transporterList={transporterList}
          />
        </Modal>
      )}

      {/* ── View Modal ── */}
      {dialogOpen && dialogMode === 'view' && selectedRow && (
        <Modal title={`Gate Pass — ${selectedRow.gatepassNo || '—'}`} onClose={() => setDialogOpen(false)} wide>
          <GPViewDetail row={selectedRow} />
        </Modal>
      )}

      {/* ── Delete Confirm ── */}
      {deleteOpen && deleteTarget && (
        <div style={overlayStyle} onClick={e => { if (e.target === e.currentTarget) cancelDelete() }}>
          <div style={{ background: '#fff', borderRadius: 14, width: '100%', maxWidth: 430, boxShadow: '0 12px 40px rgba(0,0,0,0.25)', overflow: 'hidden' }}>
            <div style={{ background: 'linear-gradient(90deg,#e53935,#b71c1c)', padding: '16px 20px', display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{ width: 38, height: 38, borderRadius: '50%', background: 'rgba(255,255,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <i className="fa-solid fa-triangle-exclamation" style={{ color: '#fff', fontSize: 18 }} />
              </div>
              <span style={{ color: '#fff', fontWeight: 700, fontSize: 16 }}>Confirm Delete</span>
            </div>
            <div style={{ padding: '22px 24px 12px' }}>
              <p style={{ margin: '0 0 14px', fontSize: 15, color: '#1e293b', fontWeight: 500 }}>
                Are you sure you want to delete this gate pass?
              </p>
              <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 9, padding: '12px 16px' }}>
                <div style={{ fontSize: 14, color: '#7f1d1d', fontWeight: 700, marginBottom: 6 }}>
                  <i className="fa-solid fa-ticket" style={{ marginRight: 7 }} />{deleteTarget.gatepassNo || '—'}
                </div>
                <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                  <span style={{ fontSize: 12, color: '#991b1b' }}>
                    <i className="fa-solid fa-truck" style={{ marginRight: 5 }} />{deleteTarget.vehicleNo}
                  </span>
                  {(() => {
                    const pt = getProcessType(deleteTarget.processType)
                    return pt ? (
                      <span style={{ fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 4, padding: '1px 8px', borderRadius: 20, background: pt.bg, color: pt.color, fontWeight: 600 }}>
                        <i className={`fa-solid ${pt.icon}`} style={{ fontSize: 9 }} />{pt.label}
                      </span>
                    ) : null
                  })()}
                </div>
              </div>
              <p style={{ fontSize: 12, color: '#64748b', margin: '10px 0 0' }}>
                <i className="fa-solid fa-circle-info" style={{ marginRight: 5 }} />This action <strong>cannot be undone</strong>.
              </p>
            </div>
            <div style={{ padding: '12px 24px 20px', display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
              <button onClick={cancelDelete} style={cancelBtnSt}><i className="fa-solid fa-xmark" style={{ marginRight: 6 }} /> No, Cancel</button>
              <button onClick={confirmDelete} style={deleteBtnSt}><i className="fa-solid fa-trash" style={{ marginRight: 6 }} /> Yes, Delete</button>
            </div>
          </div>
        </div>
      )}
      {/* ── Timeline Modal ── */}
      {timelineRow && (
        <GPTimeline row={timelineRow} onClose={() => setTimelineRow(null)} />
      )}
    </div>
  )
}

// ─── GP Timeline ─────────────────────────────────────────────────────────────

function GPTimeline({ row, onClose }: { row: GatePassRow; onClose: () => void }) {
  const raw = row.rawRecord
  let json: Record<string, any> = {}
  try { json = JSON.parse(sf(raw, 'jsonData', 'JsonData') || '{}') } catch (_) {}

  const processType   = (row.processType || '').toLowerCase().trim()
  const isInbound     = processType === 'inbound'
  const isOutbound    = processType === 'outbound'
  const rawStatus     = (row.status || '').toUpperCase().trim()
  const processStatus = (json.status || '').toUpperCase().trim()   // L, UL, E, FE …
  const weightStatus  = sf(raw, 'weightStatus', 'WeightStatus') as string | null | undefined

  const pt = getProcessType(processType)

  // ── Derived flags ─────────────────────────────────────────────────────────
  const w1Done           = weightStatus === 'W1' || weightStatus === 'W2'
  const w2Done           = weightStatus === 'W2'
  const loadUnloadDone   = isOutbound
    ? (processStatus === 'L'  || !!json.loading)
    : isInbound
      ? (processStatus === 'UL' || !!json.unloading)
      : false
  const exitDone         = rawStatus === 'E' || rawStatus === 'FE' || !!json.exit || !!json.forceExit
  const isForceExit      = rawStatus === 'FE' || !!json.forceExit

  // Step state: 'done' | 'active' | 'pending'
  const s1: 'done'    = 'done'
  const s2            = w1Done ? 'done' : 'active'
  const s3            = loadUnloadDone ? 'done' : w1Done ? 'active' : 'pending'
  const s4            = w2Done ? 'done' : (loadUnloadDone && !w2Done) ? 'active' : 'pending'
  const s5            = exitDone ? 'done' : (w2Done && loadUnloadDone) ? 'active' : 'pending'

  // ── Helpers ───────────────────────────────────────────────────────────────
  const fmtDt = (dt?: string) => {
    if (!dt) return '—'
    try { return new Date(dt).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) }
    catch { return dt }
  }

  const doneSteps = [s1, s2, s3, s4, s5].filter(s => s === 'done').length
  const progressPct = Math.round((doneSteps / 5) * 100)

  // ── Step definitions ──────────────────────────────────────────────────────
  type StepState = 'done' | 'active' | 'pending'
  type Step = {
    key: string
    label: string
    subLabel: string
    icon: string
    color: string
    state: StepState
    details?: React.ReactNode
    actionMsg?: string
    actionIcon?: string
    actionColor?: string
  }

  const exitData     = json.exit || json.forceExit || {}
  const loadData     = isOutbound ? json.loading   : json.unloading
  const weightLabel1 = isInbound  ? 'Tare Weight'  : 'Gross Weight'
  const weightLabel2 = isInbound  ? 'Gross Weight' : 'Tare Weight'
  const luLabel      = isOutbound ? 'Loading'      : 'Unloading'
  const luIcon       = isOutbound ? 'fa-arrow-up'  : 'fa-arrow-down'
  const luColor      = isOutbound ? '#0284c7'       : '#7c3aed'

  const steps: Step[] = [
    // ── Step 1: Gate Entry ──
    {
      key: 'gateEntry',
      label: 'Gate Entry Created',
      subLabel: 'Vehicle registered at gate',
      icon: 'fa-door-open',
      color: '#16a34a',
      state: s1,
      details: (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px 16px', fontSize: 12 }}>
          {[
            { k: 'GP No',        v: row.gatepassNo,  icon: 'fa-ticket' },
            { k: 'Vehicle',      v: row.vehicleNo,   icon: 'fa-truck' },
            { k: 'Driver',       v: row.driverName,  icon: 'fa-id-card' },
            { k: 'Transporter',  v: row.transporter, icon: 'fa-building-columns' },
            { k: 'Process Type', v: pt?.label || row.processType, icon: pt?.icon || 'fa-layer-group' },
            { k: 'Created By',   v: raw.createdBy,   icon: 'fa-user' },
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

    // ── Step 2: 1st Weighing ──
    {
      key: 'weight1',
      label: `1st Weighing — ${weightLabel1}`,
      subLabel: isInbound ? 'Empty vehicle weight recorded' : 'Loaded vehicle weight recorded',
      icon: 'fa-weight-scale',
      color: '#0369a1',
      state: s2,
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
      actionIcon: 'fa-weight-scale',
      actionColor: '#0369a1',
    },

    // ── Step 3: Loading / Unloading ──
    {
      key: 'loadunload',
      label: luLabel,
      subLabel: isOutbound ? 'Materials loaded onto vehicle' : 'Materials unloaded from vehicle',
      icon: luIcon,
      color: luColor,
      state: s3,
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
          {loadData.outboundNo && (
            <div style={{ display: 'flex', gap: 6, alignItems: 'center', color: '#64748b' }}>
              <i className="fa-solid fa-hashtag" style={{ color: luColor, fontSize: 11 }} />
              <span style={{ color: '#1e293b', fontWeight: 700 }}>{loadData.outboundNo}</span>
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
      actionIcon: luIcon,
      actionColor: luColor,
    },

    // ── Step 4: 2nd Weighing ──
    {
      key: 'weight2',
      label: `2nd Weighing — ${weightLabel2}`,
      subLabel: isInbound ? 'Loaded vehicle weight recorded' : 'Empty vehicle weight recorded',
      icon: 'fa-scale-balanced',
      color: '#0891b2',
      state: s4,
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
      actionIcon: 'fa-scale-balanced',
      actionColor: '#0891b2',
    },

    // ── Step 5: Exit ──
    {
      key: 'exit',
      label: exitDone
        ? isForceExit ? 'Force Exit — Completed' : 'Exit — Process Complete'
        : isForceExit ? 'Force Exit' : 'Exit',
      subLabel: isForceExit ? 'Vehicle force-exited from gate' : 'Vehicle exited from gate',
      icon: isForceExit ? 'fa-person-running-fast' : 'fa-right-from-bracket',
      color: isForceExit ? '#dc2626' : '#d97706',
      state: s5,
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
      actionIcon: isForceExit ? 'fa-person-running-fast' : 'fa-right-from-bracket',
      actionColor: isForceExit ? '#dc2626' : '#d97706',
    },
  ]

  // ── Status label map ──────────────────────────────────────────────────────
  const statusMap: Record<string, { label: string; color: string; bg: string }> = {
    C:  { label: 'Created',     color: '#16a34a', bg: '#dcfce7' },
    L:  { label: 'Loaded',      color: '#0284c7', bg: '#dbeafe' },
    UL: { label: 'Unloaded',    color: '#7c3aed', bg: '#ede9fe' },
    E:  { label: 'Exited',      color: '#d97706', bg: '#fef3c7' },
    FE: { label: 'Force Exited',color: '#dc2626', bg: '#fee2e2' },
  }
  const statusInfo = statusMap[rawStatus] || { label: rawStatus || 'Unknown', color: '#64748b', bg: '#f1f5f9' }
  const wsMap: Record<string, { label: string; color: string; bg: string }> = {
    W1: { label: 'W1 — 1st Weigh Done', color: '#0369a1', bg: '#e0f2fe' },
    W2: { label: 'W2 — Both Weights Done', color: '#0891b2', bg: '#cffafe' },
  }
  const wsInfo = weightStatus ? wsMap[weightStatus] : null

  // ── Active step for "Next Action" banner ──────────────────────────────────
  const activeStep = steps.find(s => s.state === 'active')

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

          {/* ── Header ── */}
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
                    {pt && (
                      <>
                        <span style={{ opacity: 0.5 }}>·</span>
                        <i className={`fa-solid ${pt.icon}`} style={{ fontSize: 10 }} />{pt.label}
                      </>
                    )}
                  </div>
                </div>
              </div>
              <button onClick={onClose} style={{ background: 'rgba(255,255,255,0.15)', border: 'none', borderRadius: 10, color: '#fff', width: 34, height: 34, cursor: 'pointer', fontSize: 18, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>×</button>
            </div>

            {/* Progress bar */}
            <div style={{ marginBottom: 0, paddingBottom: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.7)', fontWeight: 600 }}>
                  {doneSteps} of 5 steps completed
                </span>
                <span style={{ fontSize: 12, color: '#fff', fontWeight: 800 }}>{progressPct}%</span>
              </div>
              <div style={{ height: 6, background: 'rgba(255,255,255,0.2)', borderRadius: 10, overflow: 'hidden' }}>
                <div style={{ height: '100%', width: `${progressPct}%`, background: progressPct === 100 ? '#4ade80' : '#a5f3fc', borderRadius: 10, transition: 'width 0.6s ease' }} />
              </div>
              {/* Step dots */}
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6 }}>
                {steps.map((s, i) => (
                  <div key={s.key} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3 }}>
                    <div style={{
                      width: 8, height: 8, borderRadius: '50%',
                      background: s.state === 'done' ? '#4ade80' : s.state === 'active' ? '#fbbf24' : 'rgba(255,255,255,0.25)',
                      transition: 'background 0.3s',
                    }} />
                    <span style={{ fontSize: 9, color: 'rgba(255,255,255,0.55)', fontWeight: 600 }}>{i + 1}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* ── Next Action Banner ── */}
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

          {/* ── Timeline body ── */}
          <div style={{ padding: '20px 24px 4px', overflowY: 'auto', flex: 1 }}>
            {steps.map((step, i) => {
              const isDone    = step.state === 'done'
              const isActive  = step.state === 'active'
              const isPending = step.state === 'pending'

              return (
                <div key={step.key} style={{ display: 'flex', gap: 0 }}>
                  {/* Left column: icon + connector */}
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flexShrink: 0, marginRight: 16 }}>
                    {/* Circle */}
                    <div style={{
                      width: 44, height: 44, borderRadius: '50%',
                      background: isDone    ? step.color
                                : isActive  ? '#fff'
                                : '#f1f5f9',
                      border: isDone    ? `3px solid ${step.color}`
                            : isActive  ? `3px solid ${step.color}`
                            : '3px solid #e2e8f0',
                      color: isDone    ? '#fff'
                           : isActive  ? step.color
                           : '#cbd5e1',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: 15, flexShrink: 0,
                      boxShadow: isDone   ? `0 4px 14px ${step.color}40`
                               : isActive ? `0 0 0 4px ${step.color}20`
                               : 'none',
                      transition: 'all 0.25s',
                      animation: isActive ? 'tlPulse 2s ease infinite' : 'none',
                    }}>
                      {isDone
                        ? <i className="fa-solid fa-check" style={{ fontSize: 16 }} />
                        : <i className={`fa-solid ${step.icon}`} />
                      }
                    </div>
                    {/* Connector line */}
                    {i < steps.length - 1 && (
                      <div style={{
                        width: 2, flex: 1, minHeight: 20,
                        background: isDone
                          ? `linear-gradient(to bottom, ${step.color}80, ${steps[i + 1].color}40)`
                          : '#e2e8f0',
                        margin: '5px 0',
                        borderRadius: 2,
                      }} />
                    )}
                  </div>

                  {/* Right column: content */}
                  <div style={{ flex: 1, paddingBottom: 20 }}>
                    {/* Step title row */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6, minHeight: 44 }}>
                      <div style={{ flex: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
                          <span style={{
                            fontWeight: 800, fontSize: 13.5,
                            color: isDone ? '#1e293b' : isActive ? step.color : '#94a3b8',
                          }}>
                            {step.label}
                          </span>
                          {isDone && (
                            <span style={{ fontSize: 10, background: `${step.color}15`, color: step.color, borderRadius: 20, padding: '2px 9px', fontWeight: 800, border: `1px solid ${step.color}30` }}>
                              ✓ Done
                            </span>
                          )}
                          {isActive && (
                            <span style={{ fontSize: 10, background: '#fef9c3', color: '#ca8a04', borderRadius: 20, padding: '2px 9px', fontWeight: 800, border: '1px solid #fde047', animation: 'tlActivePulse 1.5s ease infinite' }}>
                              ● Active
                            </span>
                          )}
                          {isPending && (
                            <span style={{ fontSize: 10, background: '#f1f5f9', color: '#94a3b8', borderRadius: 20, padding: '2px 9px', fontWeight: 700 }}>
                              Pending
                            </span>
                          )}
                        </div>
                        <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 1 }}>{step.subLabel}</div>
                      </div>
                    </div>

                    {/* Step detail card */}
                    {isDone && step.details && (
                      <div style={{
                        background: `${step.color}07`,
                        border: `1.5px solid ${step.color}20`,
                        borderRadius: 12,
                        padding: '12px 14px',
                        marginBottom: 4,
                      }}>
                        {step.details}
                      </div>
                    )}

                    {/* Active: action card */}
                    {isActive && (
                      <div style={{
                        background: `${step.color}0a`,
                        border: `1.5px dashed ${step.color}50`,
                        borderRadius: 12,
                        padding: '10px 14px',
                        display: 'flex', alignItems: 'center', gap: 10,
                        marginBottom: 4,
                      }}>
                        <i className={`fa-solid ${step.actionIcon || step.icon}`} style={{ color: step.actionColor || step.color, fontSize: 15 }} />
                        <span style={{ fontSize: 12, fontWeight: 700, color: step.actionColor || step.color }}>
                          {step.actionMsg}
                        </span>
                      </div>
                    )}

                    {/* Pending: muted hint */}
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

          {/* ── Footer ── */}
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

// ─── Material Table (shared helper) ──────────────────────────────────────────

function MaterialTable({
  po, ch, pi, ci, errors, addMaterial, removeMaterial, updateMaterial, matList, selectMaterial,
}: {
  po: POEntry; ch: Challan; pi: number; ci: number
  errors: Record<string, string>
  matList: MaterialM[]
  addMaterial: (poId: string, cId: string) => void
  removeMaterial: (poId: string, cId: string, mId: string) => void
  updateMaterial: (poId: string, cId: string, mId: string, f: keyof Omit<MaterialItem, 'id'>, v: string) => void
  selectMaterial: (poId: string, cId: string, mId: string, code: string) => void
}) {
  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
        <span style={{ fontSize: 12, fontWeight: 600, color: '#64748b' }}>
          <i className="fa-solid fa-boxes-stacked" style={{ marginRight: 5, color: '#00897b' }} />
          Materials ({ch.materials.length})
        </span>
        <button style={addSmBtn('#00897b')} onClick={() => addMaterial(po.id, ch.id)}>
          <i className="fa-solid fa-plus" style={{ marginRight: 4 }} /> Add Material
        </button>
      </div>
      <div style={{ overflowX: 'auto', borderRadius: 7, border: '1.5px solid #e2e8f0' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
          <thead>
            <tr style={{ background: '#f8fafc' }}>
              {['#', 'Material Code *', 'Description', 'Qty *', 'UOM *', ''].map(h => (
                <th key={h} style={{ ...matThSt, color: '#475569' }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ch.materials.map((m, mi) => (
              <tr key={m.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                <td style={{ ...matTdSt, color: '#94a3b8', fontWeight: 700, width: 28, textAlign: 'center' }}>{mi + 1}</td>

                {/* Material Code — dropdown from active materials */}
                <td style={{ ...matTdSt, minWidth: 180 }}>
                  <div>
                    <select
                      style={{ ...tblInputSt, cursor: 'pointer', ...(errors[`m_${m.id}_code`] ? errInputSt : {}) }}
                      value={m.materialCode}
                      onChange={e => selectMaterial(po.id, ch.id, m.id, e.target.value)}
                    >
                      <option value="">— Select Material —</option>
                      {matList.map(mat => (
                        <option key={mat.materialCode} value={mat.materialCode ?? ''}>
                          {mat.materialName}
                        </option>
                      ))}
                    </select>
                    {m.materialCode && (
                      <div style={{ fontSize: 10, color: brand.textSecondary, marginTop: 2, fontWeight: 600 }}>
                        Code: {m.materialCode}
                      </div>
                    )}
                    {errors[`m_${m.id}_code`] && (
                      <div style={{ fontSize: 10, color: '#dc2626', marginTop: 2 }}>
                        <i className="fa-solid fa-circle-exclamation" style={{ marginRight: 3 }} />
                        {errors[`m_${m.id}_code`]}
                      </div>
                    )}
                  </div>
                </td>

                {/* Description — auto-filled, read-only */}
                <td style={{ ...matTdSt, minWidth: 160 }}>
                  <input
                    style={{ ...tblInputSt, background: '#f8fafc', color: brand.textSecondary }}
                    placeholder="Auto-filled from selection"
                    value={m.materialDescription}
                    readOnly
                    tabIndex={-1}
                  />
                </td>

                {/* Qty */}
                <td style={{ ...matTdSt, minWidth: 90 }}>
                  <div>
                    <input
                      style={{ ...tblInputSt, ...(errors[`m_${m.id}_qty`] ? errInputSt : {}) }}
                      type="number"
                      placeholder="0.00"
                      min="0"
                      step="0.01"
                      value={m.qty}
                      onChange={e => updateMaterial(po.id, ch.id, m.id, 'qty', e.target.value)}
                    />
                    {errors[`m_${m.id}_qty`] && (
                      <div style={{ fontSize: 10, color: '#dc2626', marginTop: 2 }}>
                        <i className="fa-solid fa-circle-exclamation" style={{ marginRight: 3 }} />
                        {errors[`m_${m.id}_qty`]}
                      </div>
                    )}
                  </div>
                </td>

                {/* UOM */}
                <td style={{ ...matTdSt, minWidth: 90 }}>
                  <div>
                    <select
                      style={{ ...tblInputSt, cursor: 'pointer', ...(errors[`m_${m.id}_uom`] ? errInputSt : {}) }}
                      value={m.uom}
                      onChange={e => updateMaterial(po.id, ch.id, m.id, 'uom', e.target.value)}
                    >
                      <option value="">UOM</option>
                      {UOM_OPTIONS.map(u => <option key={u} value={u}>{u}</option>)}
                    </select>
                    {errors[`m_${m.id}_uom`] && (
                      <div style={{ fontSize: 10, color: '#dc2626', marginTop: 2 }}>
                        <i className="fa-solid fa-circle-exclamation" style={{ marginRight: 3 }} />
                        {errors[`m_${m.id}_uom`]}
                      </div>
                    )}
                  </div>
                </td>

                {/* Remove */}
                <td style={{ ...matTdSt, width: 36, textAlign: 'center' }}>
                  {ch.materials.length > 1 && (
                    <button
                      onClick={() => removeMaterial(po.id, ch.id, m.id)}
                      style={{ background: '#fee2e2', border: 'none', borderRadius: 5, color: '#e53935', fontSize: 12, cursor: 'pointer', width: 26, height: 26, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                      title="Remove material"
                    >
                      <i className="fa-solid fa-xmark" />
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

// ─── Entry / Edit Form ────────────────────────────────────────────────────────

function GPEntryForm({
  existingRows, editingRow, saving, onSaved, onClose,
  vehicleList, driverList, transporterList,
}: {
  existingRows: GatePassRow[]
  editingRow: GatePassRow | null
  saving: boolean
  onSaved: (payload: GPEntryMasterM) => void
  onClose: () => void
  vehicleList: any[]
  driverList: any[]
  transporterList: any[]
}) {
  const { currentUser } = useData()
  const isEdit = !!editingRow
  const [form, setForm] = useState<FormState>(editingRow ? rowToForm(editingRow) : defaultForm())
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [matList, setMatList] = useState<MaterialM[]>([])

  useEffect(() => {
    MaterialApi.getActive()
      .then(d => setMatList(Array.isArray(d) ? d : []))
      .catch(() => {})
  }, [])

  // Only PO mode uses collapse for PO blocks
  const [expandedPOs, setExpandedPOs] = useState<Set<string>>(new Set(form.pos.map(p => p.id)))
  // Only PO/WithoutPO modes use collapse for Challan blocks
  const [expandedChallans, setExpandedChallans] = useState<Set<string>>(
    new Set(form.pos.flatMap(p => p.challans.map(c => c.id)))
  )

  const multiWT       = computeMultiWT(form.pos)
  const totalMatCount = countAllMaterials(form.pos)

  const setField = (key: keyof Omit<FormState, 'pos'>, val: string) =>
    setForm(prev => ({ ...prev, [key]: val }))

  // When poType changes, reset pos to a single clean entry so old validation errors don't linger
  const handlePoTypeChange = (val: string) => {
    const p = emptyPO()
    setForm(prev => ({ ...prev, poType: val, pos: [p] }))
    setExpandedPOs(new Set([p.id]))
    setExpandedChallans(new Set(p.challans.map(c => c.id)))
    setErrors({})
  }

  // ── PO ops ────────────────────────────────────────────────────────────────
  const addPO = () => {
    const p = emptyPO()
    setForm(prev => ({ ...prev, pos: [...prev.pos, p] }))
    setExpandedPOs(s => new Set([...s, p.id]))
    setExpandedChallans(s => new Set([...s, ...p.challans.map(c => c.id)]))
  }
  const removePO = (id: string) => setForm(prev => ({ ...prev, pos: prev.pos.filter(p => p.id !== id) }))
  const updatePO = (id: string, f: 'poNo' | 'poDate', v: string) =>
    setForm(prev => ({ ...prev, pos: prev.pos.map(p => p.id === id ? { ...p, [f]: v } : p) }))

  // ── Challan ops ────────────────────────────────────────────────────────────
  const addChallan = (poId: string) => {
    const c = emptyChallan()
    setForm(prev => ({ ...prev, pos: prev.pos.map(p => p.id === poId ? { ...p, challans: [...p.challans, c] } : p) }))
    setExpandedChallans(s => new Set([...s, c.id]))
  }
  const removeChallan = (poId: string, cId: string) =>
    setForm(prev => ({ ...prev, pos: prev.pos.map(p => p.id === poId ? { ...p, challans: p.challans.filter(c => c.id !== cId) } : p) }))
  const updateChallan = (poId: string, cId: string, f: 'challanNo' | 'challanDate', v: string) =>
    setForm(prev => ({ ...prev, pos: prev.pos.map(p => p.id === poId ? { ...p, challans: p.challans.map(c => c.id === cId ? { ...c, [f]: v } : c) } : p) }))

  // ── Material ops ───────────────────────────────────────────────────────────
  const addMaterial = (poId: string, cId: string) =>
    setForm(prev => ({ ...prev, pos: prev.pos.map(p => p.id === poId ? { ...p, challans: p.challans.map(c => c.id === cId ? { ...c, materials: [...c.materials, emptyMaterial()] } : c) } : p) }))
  const removeMaterial = (poId: string, cId: string, mId: string) =>
    setForm(prev => ({ ...prev, pos: prev.pos.map(p => p.id === poId ? { ...p, challans: p.challans.map(c => c.id === cId ? { ...c, materials: c.materials.filter(m => m.id !== mId) } : c) } : p) }))
  const updateMaterial = (poId: string, cId: string, mId: string, f: keyof Omit<MaterialItem, 'id'>, v: string) =>
    setForm(prev => ({ ...prev, pos: prev.pos.map(p => p.id === poId ? { ...p, challans: p.challans.map(c => c.id === cId ? { ...c, materials: c.materials.map(m => m.id === mId ? { ...m, [f]: v } : m) } : c) } : p) }))

  const selectMaterial = (poId: string, cId: string, mId: string, code: string) => {
    const found = matList.find(mat => mat.materialCode === code)
    setForm(prev => ({
      ...prev,
      pos: prev.pos.map(p => p.id === poId ? {
        ...p,
        challans: p.challans.map(c => c.id === cId ? {
          ...c,
          materials: c.materials.map(m => m.id === mId ? {
            ...m,
            materialCode: code,
            materialDescription: found?.description ?? '',
          } : m)
        } : c)
      } : p)
    }))
  }

  const togglePO      = (id: string) => setExpandedPOs(s => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n })
  const toggleChallan = (id: string) => setExpandedChallans(s => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n })

  // ── Validation ─────────────────────────────────────────────────────────────
  const validate = useCallback(() => {
    const errs: Record<string, string> = {}
    if (!form.vehicleNo.trim())  errs.vehicleNo   = 'Vehicle No. is required'
    if (!form.driverName.trim()) errs.driverName  = 'Driver Name is required'
    if (!form.transporter)       errs.transporter = 'Transporter is required'
    if (!form.processType)       errs.processType = 'Process Type is required'
    if (!form.poType)            errs.poType      = 'PO Type is required'

    const isOutbound = form.processType.toLowerCase() === 'outbound'

    if (!isOutbound && form.poType) {
      const isPO        = form.poType === 'PO'
      const isWithoutPO = form.poType === 'Without PO'
      const isByHand    = form.poType === 'By Hand'

      form.pos.forEach((po, pi) => {

        // ── PO type: validate PO No + Date + Challans + Materials ──────────
        if (isPO) {
          if (!po.poNo.trim()) errs[`po_${po.id}_no`]   = `PO ${pi + 1}: PO No. is required`
          if (!po.poDate)      errs[`po_${po.id}_date`] = `PO ${pi + 1}: PO Date is required`

          po.challans.forEach((c, ci) => {
            if (!c.challanNo.trim()) errs[`ch_${c.id}_no`]   = `PO ${pi + 1} → Challan ${ci + 1}: Challan No. required`
            if (!c.challanDate)      errs[`ch_${c.id}_date`] = `PO ${pi + 1} → Challan ${ci + 1}: Date required`

            c.materials.forEach((m, mi) => {
              if (!m.materialCode.trim())         errs[`m_${m.id}_code`] = `PO ${pi + 1} Ch ${ci + 1} Row ${mi + 1}: Material Code required`
              if (!m.qty || isNaN(Number(m.qty)) || Number(m.qty) <= 0) errs[`m_${m.id}_qty`] = `PO ${pi + 1} Ch ${ci + 1} Row ${mi + 1}: Valid Qty required`
              if (!m.uom)                         errs[`m_${m.id}_uom`]  = `PO ${pi + 1} Ch ${ci + 1} Row ${mi + 1}: UOM required`
            })
          })
        }

        // ── Without PO: NO PO fields — validate only Challans + Materials ──
        if (isWithoutPO) {
          po.challans.forEach((c, ci) => {
            if (!c.challanNo.trim()) errs[`ch_${c.id}_no`]   = `Challan ${ci + 1}: Challan No. required`
            if (!c.challanDate)      errs[`ch_${c.id}_date`] = `Challan ${ci + 1}: Date required`

            c.materials.forEach((m, mi) => {
              if (!m.materialCode.trim())         errs[`m_${m.id}_code`] = `Challan ${ci + 1} Row ${mi + 1}: Material Code required`
              if (!m.qty || isNaN(Number(m.qty)) || Number(m.qty) <= 0) errs[`m_${m.id}_qty`] = `Challan ${ci + 1} Row ${mi + 1}: Valid Qty required`
              if (!m.uom)                         errs[`m_${m.id}_uom`]  = `Challan ${ci + 1} Row ${mi + 1}: UOM required`
            })
          })
        }

        // ── By Hand: NO PO/Challan fields — validate only Materials ────────
        if (isByHand) {
          po.challans.forEach((c, ci) => {
            c.materials.forEach((m, mi) => {
              if (!m.materialCode.trim())         errs[`m_${m.id}_code`] = `Entry ${pi + 1} Row ${mi + 1}: Material Code required`
              if (!m.qty || isNaN(Number(m.qty)) || Number(m.qty) <= 0) errs[`m_${m.id}_qty`] = `Entry ${pi + 1} Row ${mi + 1}: Valid Qty required`
              if (!m.uom)                         errs[`m_${m.id}_uom`]  = `Entry ${pi + 1} Row ${mi + 1}: UOM required`
            })
          })
        }
      })
    }

    setErrors(errs)
    return Object.keys(errs).length === 0
  }, [form])

  const handleSave = () => {
    if (!validate()) return
    const userName = currentUser?.name || currentUser?.email || 'System'
    onSaved(buildPayload(form, existingRows, editingRow, userName))
  }

  const errList    = Object.values(errors)
  const selectedPT = getProcessType(form.processType)
  const isOutbound = form.processType.toLowerCase() === 'outbound'

  // Derived booleans from poType
  const isPO        = form.poType === 'PO'
  const isWithoutPO = form.poType === 'Without PO'
  const isByHand    = form.poType === 'By Hand'

  return (
    <div>
      {/* Multi WT indicator */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14, padding: '10px 14px', background: multiWT ? '#dcfce7' : '#f1f5f9', borderRadius: 8, border: `1px solid ${multiWT ? '#86efac' : '#e2e8f0'}` }}>
        <i className={`fa-solid ${multiWT ? 'fa-layer-group' : 'fa-minus'}`} style={{ color: multiWT ? '#16a34a' : '#94a3b8', fontSize: 14 }} />
        <span style={{ fontSize: 12, fontWeight: 600, color: multiWT ? '#16a34a' : '#64748b' }}>
          Multi WT: <strong>{multiWT ? 'YES' : 'NO'}</strong>
        </span>
        <span style={{ fontSize: 11, color: '#94a3b8', marginLeft: 4 }}>
          (auto — {totalMatCount} material code{totalMatCount !== 1 ? 's' : ''} entered)
        </span>
      </div>

      {/* ── Section 1: Vehicle & Process ── */}
      <div style={sectionBox}>
        <SectionTitle icon="fa-truck" label="Vehicle &amp; Process Information" />
        <Divider />
        <div style={grid2}>

          <Field label="Prefix" icon="fa-tag">
            <input
              style={inputSt}
              placeholder="GP"
              value={form.prefix}
              onChange={e => setField('prefix', e.target.value.toUpperCase())}
              maxLength={10}
            />
          </Field>

          <Field label="Vehicle Number" icon="fa-truck" required error={errors.vehicleNo}>
            <select
              style={{ ...inputSt, cursor: 'pointer', ...(errors.vehicleNo ? errInputSt : {}) }}
              value={form.vehicleNo}
              onChange={e => setField('vehicleNo', e.target.value)}
            >
              <option value="">— Select Vehicle —</option>
              {vehicleList.map((v, i) => {
                const val = v.VehicleNumber ?? v.value ?? v.Value ?? v.vehicleNo ?? v.VehicleNo ?? v.name ?? v.Name ?? String(i)
                return <option key={i} value={val}>{val}</option>
              })}
            </select>
          </Field>

          <Field label="Driver Name" icon="fa-id-card" required error={errors.driverName}>
            <select
              style={{ ...inputSt, cursor: 'pointer', ...(errors.driverName ? errInputSt : {}) }}
              value={form.driverName}
              onChange={e => setField('driverName', e.target.value)}
            >
              <option value="">— Select Driver —</option>
              {driverList.map((d, i) => {
                const val = d.value ?? d.Value ?? d.driverName ?? d.DriverName ?? d.name ?? d.Name ?? String(i)
                return <option key={i} value={val}>{val}</option>
              })}
            </select>
          </Field>

          <Field label="Transporter" icon="fa-building-columns" required error={errors.transporter}>
            <select
              style={{ ...inputSt, cursor: 'pointer', ...(errors.transporter ? errInputSt : {}) }}
              value={form.transporter}
              onChange={e => setField('transporter', e.target.value)}
            >
              <option value="">— Select Transporter —</option>
              {transporterList.map((t, i) => {
                const val = t.value ?? t.Value ?? t.transporterName ?? t.TransporterName ?? t.name ?? t.Name ?? String(i)
                return <option key={i} value={val}>{val}</option>
              })}
            </select>
          </Field>

          <Field label="Process Type" icon="fa-arrows-rotate" required error={errors.processType}>
            <select
              style={{ ...inputSt, cursor: 'pointer', ...(errors.processType ? errInputSt : {}) }}
              value={form.processType}
              onChange={e => setField('processType', e.target.value)}
            >
              <option value="">— Select Process Type —</option>
              {PROCESS_TYPES.map(pt => <option key={pt.value} value={pt.value}>{pt.label}</option>)}
            </select>
            {selectedPT && (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, marginTop: 4, padding: '2px 10px', borderRadius: 20, background: selectedPT.bg, color: selectedPT.color, fontWeight: 600, fontSize: 11, width: 'fit-content' }}>
                <i className={`fa-solid ${selectedPT.icon}`} style={{ fontSize: 9 }} /> {selectedPT.label}
              </span>
            )}
          </Field>

          <Field label="PO Type" icon="fa-file-contract" required error={errors.poType}>
            <div style={{ display: 'flex', gap: 10 }}>
              {['PO', 'Without PO', 'By Hand'].map(opt => {
                const isActive = form.poType === opt
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => handlePoTypeChange(opt)}
                    style={{
                      flex: 1, padding: '9px 6px', border: `2px solid ${isActive ? brand.primary : '#e2e8f0'}`,
                      borderRadius: 8, background: isActive ? brand.primary : '#fff',
                      color: isActive ? '#fff' : '#475569', fontWeight: 600, fontSize: 12,
                      cursor: 'pointer', transition: 'all 0.15s',
                    }}
                  >
                    {opt}
                  </button>
                )
              })}
            </div>
            {errors.poType && (
              <span style={{ fontSize: 11, color: '#dc2626', display: 'flex', alignItems: 'center', gap: 4, marginTop: 4 }}>
                <i className="fa-solid fa-circle-exclamation" style={{ fontSize: 10 }} />{errors.poType}
              </span>
            )}
          </Field>

        </div>
      </div>

      {/* ── Outbound notice ── */}
      {isOutbound && (
        <div style={{ ...sectionBox, marginTop: 14, background: '#fffbeb', border: '1.5px solid #fde68a' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: '#92400e', fontSize: 13, fontWeight: 600 }}>
            <i className="fa-solid fa-circle-info" style={{ color: '#d97706' }} />
            PO / Challan / Material details are not required for <strong>Outbound</strong> process. They will be managed in the Process Entry page.
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════
          CASE 1 — PO: Show PO No + Date + Challans (No + Date) + Materials
         ══════════════════════════════════════════════════════════════════════ */}
      {!isOutbound && isPO && form.pos.map((po, pi) => (
        <div key={po.id} style={{ ...sectionBox, marginTop: 14 }}>

          {/* PO Block header */}
          <div
            style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer', userSelect: 'none' }}
            onClick={() => togglePO(po.id)}
          >
            <div style={secTitleSt}>
              <i className="fa-solid fa-file-lines" style={{ marginRight: 8, color: brand.primary }} />
              Purchase Order #{pi + 1}
              {po.poNo && <span style={{ ...pill('#dbeafe', '#1d4ed8'), marginLeft: 8, fontSize: 11 }}>{po.poNo}</span>}
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              {form.pos.length > 1 && (
                <button onClick={e => { e.stopPropagation(); removePO(po.id) }} style={removeSt}>
                  <i className="fa-solid fa-trash" style={{ marginRight: 4 }} /> Remove
                </button>
              )}
              <i className={`fa-solid fa-chevron-${expandedPOs.has(po.id) ? 'up' : 'down'}`} style={{ color: brand.textSecondary, fontSize: 13 }} />
            </div>
          </div>

          {expandedPOs.has(po.id) && (
            <>
              <Divider />

              {/* PO No + Date */}
              <div style={{ ...grid2, marginBottom: 16 }}>
                <Field label="PO Number" icon="fa-file-lines" required error={errors[`po_${po.id}_no`]}>
                  <input
                    style={{ ...inputSt, ...(errors[`po_${po.id}_no`] ? errInputSt : {}) }}
                    placeholder="PO-2024-XXXX"
                    value={po.poNo}
                    onChange={e => updatePO(po.id, 'poNo', e.target.value)}
                  />
                </Field>
                <Field label="PO Date" icon="fa-calendar" required error={errors[`po_${po.id}_date`]}>
                  <input
                    type="date"
                    style={{ ...inputSt, ...(errors[`po_${po.id}_date`] ? errInputSt : {}) }}
                    max={new Date().toISOString().split('T')[0]}
                    value={po.poDate}
                    onChange={e => updatePO(po.id, 'poDate', e.target.value)}
                  />
                </Field>
              </div>

              {/* Challans under this PO */}
              <div style={{ borderTop: '1.5px dashed #e2e8f0', paddingTop: 14 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                  <span style={{ fontSize: 13, fontWeight: 600, color: brand.textSecondary }}>
                    <i className="fa-solid fa-file-invoice" style={{ marginRight: 6 }} />Challans ({po.challans.length})
                  </span>
                  <button style={addSmBtn('#6a1b9a')} onClick={() => addChallan(po.id)}>
                    <i className="fa-solid fa-plus" style={{ marginRight: 4 }} /> Add Challan
                  </button>
                </div>

                {po.challans.map((ch, ci) => (
                  <div key={ch.id} style={{ ...challanBoxSt, marginBottom: 8 }}>

                    {/* Challan header */}
                    <div
                      style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer', padding: '10px 14px', userSelect: 'none' }}
                      onClick={() => toggleChallan(ch.id)}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 600, color: '#334155' }}>
                        <div style={challanBadge}>{ci + 1}</div>
                        Challan #{ci + 1}
                        {ch.challanNo && <span style={{ ...pill('#ede9fe', '#7c3aed'), fontSize: 10 }}>{ch.challanNo}</span>}
                        {(() => {
                          const cnt = ch.materials.filter(m => m.materialCode.trim() !== '').length
                          return cnt > 0
                            ? <span style={{ ...pill(cnt > 1 ? '#fef3c7' : '#f1f5f9', cnt > 1 ? '#d97706' : '#64748b'), fontSize: 10 }}>{cnt} mat{cnt > 1 ? 's' : ''}</span>
                            : null
                        })()}
                      </div>
                      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                        {po.challans.length > 1 && (
                          <button onClick={e => { e.stopPropagation(); removeChallan(po.id, ch.id) }} style={removeSmSt}>✕</button>
                        )}
                        <i className={`fa-solid fa-chevron-${expandedChallans.has(ch.id) ? 'up' : 'down'}`} style={{ fontSize: 11, color: '#94a3b8' }} />
                      </div>
                    </div>

                    {expandedChallans.has(ch.id) && (
                      <div style={{ padding: '0 14px 14px' }}>
                        {/* Challan No + Date */}
                        <div style={{ ...grid2, marginBottom: 14 }}>
                          <Field label="Challan No." icon="fa-file-invoice" required error={errors[`ch_${ch.id}_no`]}>
                            <input
                              style={{ ...inputSt, ...(errors[`ch_${ch.id}_no`] ? errInputSt : {}) }}
                              placeholder="CH-XXXX"
                              value={ch.challanNo}
                              onChange={e => updateChallan(po.id, ch.id, 'challanNo', e.target.value)}
                            />
                          </Field>
                          <Field label="Challan Date" icon="fa-calendar" required error={errors[`ch_${ch.id}_date`]}>
                            <input
                              type="date"
                              style={{ ...inputSt, ...(errors[`ch_${ch.id}_date`] ? errInputSt : {}) }}
                              max={new Date().toISOString().split('T')[0]}
                              value={ch.challanDate}
                              onChange={e => updateChallan(po.id, ch.id, 'challanDate', e.target.value)}
                            />
                          </Field>
                        </div>
                        {/* Materials */}
                        <MaterialTable
                          po={po} ch={ch} pi={pi} ci={ci} errors={errors}
                          matList={matList} selectMaterial={selectMaterial}
                          addMaterial={addMaterial} removeMaterial={removeMaterial} updateMaterial={updateMaterial}
                        />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      ))}

      {/* ══════════════════════════════════════════════════════════════════════
          CASE 2 — Without PO: NO PO No/Date. Show Challan No + Date + Materials
         ══════════════════════════════════════════════════════════════════════ */}
      {!isOutbound && isWithoutPO && (
        <div style={{ ...sectionBox, marginTop: 14 }}>
          <SectionTitle icon="fa-file-invoice" label="Challans" />
          <Divider />

          {/* Info hint */}
          <div style={{ marginBottom: 14, padding: '8px 12px', background: '#f0f9ff', border: '1px solid #bae6fd', borderRadius: 7, fontSize: 12, color: '#0369a1', display: 'flex', alignItems: 'center', gap: 7 }}>
            <i className="fa-solid fa-circle-info" />
            No PO required — enter Challan details and materials directly.
          </div>

          {/* Challans (from first PO entry, but displayed without PO wrapper) */}
          {form.pos[0]?.challans.map((ch, ci) => (
            <div key={ch.id} style={{ ...challanBoxSt, marginBottom: 10 }}>

              {/* Challan header */}
              <div
                style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer', padding: '10px 14px', userSelect: 'none' }}
                onClick={() => toggleChallan(ch.id)}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 600, color: '#334155' }}>
                  <div style={challanBadge}>{ci + 1}</div>
                  Challan #{ci + 1}
                  {ch.challanNo && <span style={{ ...pill('#ede9fe', '#7c3aed'), fontSize: 10 }}>{ch.challanNo}</span>}
                  {(() => {
                    const cnt = ch.materials.filter(m => m.materialCode.trim() !== '').length
                    return cnt > 0
                      ? <span style={{ ...pill(cnt > 1 ? '#fef3c7' : '#f1f5f9', cnt > 1 ? '#d97706' : '#64748b'), fontSize: 10 }}>{cnt} mat{cnt > 1 ? 's' : ''}</span>
                      : null
                  })()}
                </div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  {form.pos[0].challans.length > 1 && (
                    <button onClick={e => { e.stopPropagation(); removeChallan(form.pos[0].id, ch.id) }} style={removeSmSt}>✕</button>
                  )}
                  <i className={`fa-solid fa-chevron-${expandedChallans.has(ch.id) ? 'up' : 'down'}`} style={{ fontSize: 11, color: '#94a3b8' }} />
                </div>
              </div>

              {expandedChallans.has(ch.id) && (
                <div style={{ padding: '0 14px 14px' }}>
                  {/* Challan No + Date ONLY (no PO fields) */}
                  <div style={{ ...grid2, marginBottom: 14 }}>
                    <Field label="Challan No." icon="fa-file-invoice" required error={errors[`ch_${ch.id}_no`]}>
                      <input
                        style={{ ...inputSt, ...(errors[`ch_${ch.id}_no`] ? errInputSt : {}) }}
                        placeholder="CH-XXXX"
                        value={ch.challanNo}
                        onChange={e => updateChallan(form.pos[0].id, ch.id, 'challanNo', e.target.value)}
                      />
                    </Field>
                    <Field label="Challan Date" icon="fa-calendar" required error={errors[`ch_${ch.id}_date`]}>
                      <input
                        type="date"
                        style={{ ...inputSt, ...(errors[`ch_${ch.id}_date`] ? errInputSt : {}) }}
                        max={new Date().toISOString().split('T')[0]}
                        value={ch.challanDate}
                        onChange={e => updateChallan(form.pos[0].id, ch.id, 'challanDate', e.target.value)}
                      />
                    </Field>
                  </div>
                  {/* Materials */}
                  <MaterialTable
                    po={form.pos[0]} ch={ch} pi={0} ci={ci} errors={errors}
                    matList={matList} selectMaterial={selectMaterial}
                    addMaterial={addMaterial} removeMaterial={removeMaterial} updateMaterial={updateMaterial}
                  />
                </div>
              )}
            </div>
          ))}

          {/* Add Challan button */}
          <button style={addSmBtn('#6a1b9a')} onClick={() => addChallan(form.pos[0].id)}>
            <i className="fa-solid fa-plus" style={{ marginRight: 4 }} /> Add Challan
          </button>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════
          CASE 3 — By Hand: NO PO / NO Challan fields. Show Materials only.
         ══════════════════════════════════════════════════════════════════════ */}
      {!isOutbound && isByHand && (
        <div style={{ ...sectionBox, marginTop: 14 }}>
          <SectionTitle icon="fa-boxes-stacked" label="Material Entries (By Hand)" />
          <Divider />

          {/* Info hint */}
          <div style={{ marginBottom: 14, padding: '8px 12px', background: '#f0fdf4', border: '1px solid #86efac', borderRadius: 7, fontSize: 12, color: '#15803d', display: 'flex', alignItems: 'center', gap: 7 }}>
            <i className="fa-solid fa-circle-info" />
            No PO or Challan required — enter material details directly below.
          </div>

          {/* Materials directly — one group per PO entry (shown as "Entry") */}
          {form.pos.map((po, pi) => (
            <div key={po.id} style={{ marginBottom: 18 }}>
              {form.pos.length > 1 && (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                  <span style={{ fontSize: 13, fontWeight: 700, color: '#334155', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span style={{ ...pill('#dbeafe', '#1d4ed8'), fontWeight: 800 }}>#{pi + 1}</span>
                    Material Group {pi + 1}
                  </span>
                  <button onClick={() => removePO(po.id)} style={removeSt}>
                    <i className="fa-solid fa-trash" style={{ marginRight: 4 }} /> Remove Group
                  </button>
                </div>
              )}
              {/* Render material table for the single challan inside this PO */}
              <MaterialTable
                po={po} ch={po.challans[0]} pi={pi} ci={0} errors={errors}
                matList={matList} selectMaterial={selectMaterial}
                addMaterial={addMaterial} removeMaterial={removeMaterial} updateMaterial={updateMaterial}
              />
            </div>
          ))}
        </div>
      )}

      {/* ── Add More PO / Challan Group / Material Group button ── */}
      {!isOutbound && form.poType && (
        <button style={addPOBtnSt} onClick={addPO}>
          <i className="fa-solid fa-circle-plus" style={{ marginRight: 8 }} />
          {isPO
            ? 'Add Another PO'
            : isByHand
              ? 'Add Material Group'
              : null /* Without PO uses "Add Challan" button inline */
          }
        </button>
      )}

      {/* Error Summary */}
      {errList.length > 0 && (
        <div style={{ background: '#fff5f5', border: '1.5px solid #fca5a5', borderRadius: 8, padding: '12px 16px', marginTop: 14 }}>
          <div style={{ fontWeight: 700, color: '#dc2626', fontSize: 13, marginBottom: 6 }}>
            <i className="fa-solid fa-circle-exclamation" style={{ marginRight: 6 }} />
            Please fix {errList.length} issue{errList.length > 1 ? 's' : ''}:
          </div>
          <ul style={{ margin: 0, paddingLeft: 18 }}>
            {errList.slice(0, 6).map((e, i) => <li key={i} style={{ fontSize: 12, color: '#dc2626', marginBottom: 2 }}>{e}</li>)}
            {errList.length > 6 && <li style={{ fontSize: 12, color: '#dc2626' }}>…and {errList.length - 6} more</li>}
          </ul>
        </div>
      )}

      {/* Footer */}
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12, marginTop: 20, paddingTop: 16, borderTop: '1px solid #f0f0f0' }}>
        <button onClick={onClose} disabled={saving} style={cancelBtnSt}>
          <i className="fa-solid fa-xmark" style={{ marginRight: 6 }} /> Cancel
        </button>
        <button onClick={handleSave} disabled={saving} style={{ ...saveBtnSt, opacity: saving ? 0.7 : 1 }}>
          {saving
            ? <><i className="fa-solid fa-circle-notch fa-spin" style={{ marginRight: 6 }} />Saving…</>
            : <><i className={`fa-solid ${isEdit ? 'fa-pen-to-square' : 'fa-floppy-disk'}`} style={{ marginRight: 6 }} />{isEdit ? 'Update Gate Pass' : 'Save & Generate Pass'}</>
          }
        </button>
      </div>
    </div>
  )
}

// ─── View Detail ──────────────────────────────────────────────────────────────

function GPViewDetail({ row }: { row: GatePassRow }) {
  const pt  = getProcessType(row.processType)
  const vs  = VEHICLE_STATUS_MAP[row.vehicleStatus]
  const luf = LU_FLAG_MAP[row.loadingUnloadingFlag]

  return (
    <div>
      {/* Banner */}
      <div style={{ background: 'linear-gradient(135deg,#0f172a,#1e3a5f)', borderRadius: 10, padding: '16px 20px', marginBottom: 16 }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <div style={{ fontSize: 18, fontWeight: 800, color: '#00c896' }}>
              <i className="fa-solid fa-ticket" style={{ marginRight: 8 }} />{row.gatepassNo || '—'}
            </div>
            <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 6, display: 'flex', gap: 14, flexWrap: 'wrap' }}>
              <span><i className="fa-solid fa-truck" style={{ marginRight: 5 }} />{row.vehicleNo}</span>
              <span><i className="fa-solid fa-id-card" style={{ marginRight: 5 }} />{row.driverName || '—'}</span>
              <span><i className="fa-solid fa-building-columns" style={{ marginRight: 5 }} />{row.transporter || '—'}</span>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {pt && <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '4px 12px', borderRadius: 20, background: pt.bg, color: pt.color, fontWeight: 700, fontSize: 12 }}><i className={`fa-solid ${pt.icon}`} style={{ fontSize: 10 }} />{pt.label}</span>}
            <span style={pill('#dcfce7', '#16a34a')}>{row.pos.length} PO{row.pos.length > 1 ? 's' : ''}</span>
            <span style={pill('#ede9fe', '#7c3aed')}>{row.pos.reduce((a, p) => a + p.challans.length, 0)} Challans</span>
          </div>
        </div>
      </div>

      {/* Meta info grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(160px,1fr))', gap: 10, marginBottom: 16 }}>
        {[
          { label: 'Vehicle Status', value: vs?.label ?? '—',             icon: 'fa-circle-dot',    bg: vs?.bg ?? '#f8fafc',  color: vs?.color ?? '#1e293b' },
          { label: 'L/U Flag',       value: luf?.label ?? '—',            icon: 'fa-boxes-packing', bg: '#f0fdf4',            color: '#15803d' },
          { label: 'Multi WT',       value: row.multiWT ? 'YES' : 'NO',   icon: 'fa-layer-group',   bg: row.multiWT ? '#dcfce7' : '#f1f5f9', color: row.multiWT ? '#16a34a' : '#64748b' },
          { label: 'Status',         value: row.status || '—',            icon: 'fa-circle-check',  bg: '#f8fafc',            color: '#1e293b' },
        ].map(m => (
          <div key={m.label} style={{ background: m.bg, border: '1px solid #e2e8f0', borderRadius: 8, padding: '10px 14px' }}>
            <div style={{ fontSize: 11, color: '#64748b', marginBottom: 4, display: 'flex', alignItems: 'center', gap: 5 }}>
              <i className={`fa-solid ${m.icon}`} style={{ fontSize: 10 }} />{m.label}
            </div>
            <div style={{ fontWeight: 700, fontSize: 13, color: m.color }}>{m.value}</div>
          </div>
        ))}
      </div>

      {/* POs */}
      {row.pos.map((po, pi) => (
        <div key={po.id} style={{ ...sectionBox, marginBottom: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
            <span style={{ ...pill('#dbeafe', '#1d4ed8'), fontWeight: 700 }}>PO {pi + 1}</span>
            <span style={{ fontWeight: 700, fontSize: 14, color: '#1e293b' }}>{po.poNo || '—'}</span>
            {po.poDate && (
              <span style={{ fontSize: 12, color: '#64748b', marginLeft: 'auto' }}>
                <i className="fa-regular fa-calendar" style={{ marginRight: 4 }} />{po.poDate}
              </span>
            )}
          </div>
          {po.challans.map((ch, ci) => (
            <div key={ch.id} style={{ ...challanBoxSt, marginBottom: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 14px', background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                <div style={challanBadge}>{ci + 1}</div>
                <span style={{ fontWeight: 600, fontSize: 13 }}>{ch.challanNo || '—'}</span>
                {ch.challanDate && (
                  <span style={{ fontSize: 12, color: '#64748b', marginLeft: 'auto' }}>
                    <i className="fa-regular fa-calendar" style={{ marginRight: 4 }} />{ch.challanDate}
                  </span>
                )}
              </div>
              <div style={{ padding: '0 14px 14px' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12, marginTop: 10 }}>
                  <thead>
                    <tr>{['#', 'Material Code', 'Description', 'Qty', 'UOM'].map(h => <th key={h} style={{ ...matThSt, background: '#f1f5f9', color: '#475569' }}>{h}</th>)}</tr>
                  </thead>
                  <tbody>
                    {ch.materials.map((m, mi) => (
                      <tr key={m.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                        <td style={matTdSt}>{mi + 1}</td>
                        <td style={{ ...matTdSt, fontWeight: 600, color: brand.primary }}>{m.materialCode}</td>
                        <td style={matTdSt}>{m.materialDescription || '—'}</td>
                        <td style={{ ...matTdSt, fontWeight: 600 }}>{m.qty}</td>
                        <td style={matTdSt}><span style={pill('#dcfce7', '#16a34a')}>{m.uom}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      ))}
    </div>
  )
}

// ─── Modal ────────────────────────────────────────────────────────────────────

function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: React.ReactNode; wide?: boolean }) {
  return (
    <div style={overlayStyle} onClick={e => { if (e.target === e.currentTarget) onClose() }}>
      <div style={{ backgroundColor: '#fff', borderRadius: 14, width: '100%', maxWidth: wide ? 860 : 680, maxHeight: '92vh', display: 'flex', flexDirection: 'column', boxShadow: '0 8px 40px rgba(0,0,0,0.2)', overflow: 'hidden' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 20px', borderBottom: '1px solid #eee', backgroundColor: brand.primary }}>
          <span style={{ fontWeight: 700, fontSize: 16, color: '#fff' }}>{title}</span>
          <button onClick={onClose} style={{ background: 'rgba(255,255,255,0.15)', border: 'none', color: '#fff', width: 32, height: 32, borderRadius: '50%', cursor: 'pointer', fontSize: 16, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <i className="fa-solid fa-xmark" />
          </button>
        </div>
        <div style={{ flex: 1, overflowY: 'auto', padding: 20 }}>{children}</div>
      </div>
    </div>
  )
}

// ─── Helper Components ────────────────────────────────────────────────────────

const Req = () => <span style={{ color: '#e53935', marginLeft: 2 }}>*</span>

function Field({ label, icon, required, error, children }: {
  label: string; icon: string; required?: boolean; error?: string; children: React.ReactNode
}) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
      <label style={{ fontSize: 12, fontWeight: 600, color: '#374151', display: 'flex', alignItems: 'center', gap: 5 }}>
        <i className={`fa-solid ${icon}`} style={{ color: brand.primary, fontSize: 11 }} />
        {label}{required && <Req />}
      </label>
      {children}
      {error && (
        <span style={{ fontSize: 11, color: '#dc2626', display: 'flex', alignItems: 'center', gap: 4 }}>
          <i className="fa-solid fa-circle-exclamation" style={{ fontSize: 10 }} />{error}
        </span>
      )}
    </div>
  )
}

function SectionTitle({ icon, label }: { icon: string; label: string }) {
  return (
    <div style={secTitleSt}>
      <i className={`fa-solid ${icon}`} style={{ marginRight: 8, color: brand.primary }} />
      <span dangerouslySetInnerHTML={{ __html: label }} />
    </div>
  )
}

const Divider = () => <div style={{ height: 1, background: '#f0f4f8', margin: '10px 0 14px' }} />

// ─── Styles ───────────────────────────────────────────────────────────────────

const challanBadge: React.CSSProperties = {
  width: 22, height: 22, borderRadius: 5,
  background: 'linear-gradient(135deg,#7c3aed,#a855f7)',
  color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center',
  fontSize: 10, fontWeight: 800,
}

const pill = (bg: string, color: string): React.CSSProperties => ({
  display: 'inline-block', padding: '2px 9px', borderRadius: 20, background: bg, color, fontSize: 12, fontWeight: 600,
})
const iconBtn = (color: string): React.CSSProperties => ({
  width: 32, height: 32, background: color + '15', border: `1px solid ${color}35`,
  borderRadius: 7, color, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 13,
})

const thStyle: React.CSSProperties      = { padding: '12px 14px', textAlign: 'left', color: '#fff', fontWeight: 600, fontSize: 12, whiteSpace: 'nowrap' }
const tdStyle: React.CSSProperties      = { padding: '11px 14px', fontSize: 13, color: '#1e293b', borderBottom: '1px solid #eee' }
const sectionBox: React.CSSProperties   = { border: '1.5px solid #e2e8f0', borderRadius: 10, padding: '14px 16px', background: '#fff' }
const secTitleSt: React.CSSProperties   = { fontSize: 14, fontWeight: 700, color: '#1e293b', display: 'flex', alignItems: 'center' }
const grid2: React.CSSProperties        = { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }
const inputSt: React.CSSProperties      = { padding: '9px 12px', border: '1.5px solid #e2e8f0', borderRadius: 8, fontSize: 13, color: '#1e293b', outline: 'none', background: '#fafbfc', boxSizing: 'border-box', width: '100%' }
const errInputSt: React.CSSProperties   = { borderColor: '#fca5a5', background: '#fff5f5' }
const challanBoxSt: React.CSSProperties = { border: '1.5px solid #e2e8f0', borderRadius: 8, overflow: 'hidden', marginBottom: 8, background: '#fafbfc' }
const matThSt: React.CSSProperties      = { padding: '7px 10px', background: '#f1f5f9', color: '#64748b', fontWeight: 700, textAlign: 'left', fontSize: 11, borderBottom: '1.5px solid #e2e8f0' }
const matTdSt: React.CSSProperties      = { padding: '5px 6px' }
const tblInputSt: React.CSSProperties   = { padding: '6px 8px', border: '1.5px solid #e2e8f0', borderRadius: 6, fontSize: 12, color: '#1e293b', outline: 'none', background: '#fff', width: '100%', boxSizing: 'border-box' }
const removeSt: React.CSSProperties     = { background: '#fee2e2', border: 'none', borderRadius: 6, color: '#dc2626', fontSize: 11, cursor: 'pointer', padding: '4px 10px', fontWeight: 600 }
const removeSmSt: React.CSSProperties   = { background: '#fee2e2', border: 'none', borderRadius: 5, color: '#e53935', fontSize: 11, cursor: 'pointer', padding: '3px 8px', fontWeight: 600 }
const addSmBtn = (c: string): React.CSSProperties => ({ padding: '4px 12px', background: c + '18', border: `1px solid ${c}40`, borderRadius: 6, color: c, fontSize: 12, fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center' })
const addPOBtnSt: React.CSSProperties   = { width: '100%', marginTop: 14, padding: '12px', background: '#f0f9ff', border: '2px dashed #7dd3fc', borderRadius: 10, color: '#0284c7', fontSize: 14, fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }
const primaryBtn: React.CSSProperties   = { display: 'flex', alignItems: 'center', padding: '10px 20px', backgroundColor: brand.primary, color: '#fff', border: 'none', borderRadius: 8, fontSize: 14, fontWeight: 600, cursor: 'pointer', boxShadow: '0 2px 8px rgba(3,82,131,0.3)' }
const cancelBtnSt: React.CSSProperties  = { padding: '10px 22px', background: '#fff', border: '1.5px solid #e2e8f0', borderRadius: 8, color: '#64748b', fontSize: 14, fontWeight: 600, cursor: 'pointer', display: 'inline-flex', alignItems: 'center' }
const saveBtnSt: React.CSSProperties    = { padding: '10px 24px', background: 'linear-gradient(135deg,#00c896,#00a070)', border: 'none', borderRadius: 8, color: '#fff', fontSize: 14, fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', boxShadow: '0 4px 14px rgba(0,200,150,0.35)' }
const deleteBtnSt: React.CSSProperties  = { padding: '10px 22px', background: 'linear-gradient(135deg,#e53935,#b71c1c)', border: 'none', borderRadius: 8, color: '#fff', fontSize: 14, fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', boxShadow: '0 4px 14px rgba(229,57,53,0.35)' }
const overlayStyle: React.CSSProperties = { position: 'fixed', inset: 0, zIndex: 500, backgroundColor: 'rgba(0,0,0,0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }