import { useMemo, useState } from 'react'
import axios from 'axios'
import { brand } from '../theme/colors'
import FormRender from '../components/FormRender'
import { MasterM } from '../types/Master'
import { useCachedFetch } from '../hooks/useCachedFetch'
import { Modal, PageHeader, HeaderBtn, TableCard, StatusBadge, DeleteConfirm, MasterPageCss, thStyle, tdStyle, actionBtnStyle } from '../components/MasterPageLayout'

interface MasterItem {
  id: number
  vkey: string
  value: string
  dataValue?: string
  status?: number
  [key: string]: any
}

type DialogMode = 'add' | 'edit' | 'view' | 'parivahan'

const parseJson = (str?: string): Record<string, string> => {
  try { return str ? JSON.parse(str) : {} } catch { return {} }
}

const MASTER_API     = 'https://aonapps.in:6036/ITMSXDEV/api/Master/All'
const DRIVER_FORM_ID = 'F49F81CE-7FED-48E3-B1C9-D246C9EB584E'

export default function DriverMaster() {
  const { data: rawData, loading, error, refresh } = useCachedFetch<MasterItem[]>(
    'driver-master',
    async () => {
      const res = await axios.get<MasterItem[]>(MASTER_API)
      return res.data.filter((item) => item.vkey === 'Driver Register')
    }
  )
  const data = rawData ?? []

  const [search,        setSearch]        = useState('')
  const [dialogOpen,    setDialogOpen]    = useState(false)
  const [dialogMode,    setDialogMode]    = useState<DialogMode>('add')
  const [selectedItem,  setSelectedItem]  = useState<MasterItem | null>(null)
  const [deleteConfirm, setDeleteConfirm] = useState<MasterItem | null>(null)
  const [deleting,      setDeleting]      = useState(false)

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return data
    return data.filter((item) => {
      const dv = parseJson(item.dataValue)
      return (
        (item.value ?? '').toLowerCase().includes(q) ||
        (dv['DriverName'] ?? '').toLowerCase().includes(q) ||
        (dv['License Type'] ?? '').toLowerCase().includes(q) ||
        (item.createdBy ?? item.CreatedBy ?? '').toLowerCase().includes(q)
      )
    })
  }, [data, search])

  const handleDelete = async (item: MasterItem) => {
    setDeleting(true)
    try {
      await axios.post('https://aonapps.in:6036/ITMSXDEV/api/Master', { ...item, status: 3 })
    } catch { /* ignore */ } finally {
      setDeleting(false)
      setDeleteConfirm(null)
      refresh()
    }
  }

  const openDialog = (mode: DialogMode, item?: MasterItem) => {
    setDialogMode(mode)
    setSelectedItem(item ?? null)
    setDialogOpen(true)
  }

  const masterDataForForm: MasterM | null = selectedItem
    ? { id: String(selectedItem.id), vkey: selectedItem.vkey, value: selectedItem.value, dataValue: selectedItem.dataValue }
    : null

  const modalIcon  = dialogMode === 'parivahan' ? 'fa-id-badge' : dialogMode === 'edit' ? 'fa-pen-to-square' : dialogMode === 'view' ? 'fa-eye' : 'fa-plus'
  const modalTitle = dialogMode === 'add' ? 'Add Driver' : dialogMode === 'edit' ? 'Edit Driver' : dialogMode === 'parivahan' ? 'Add via Sarathi' : 'View Driver'

  return (
    <div className="mp-page">
      <MasterPageCss />
      <PageHeader icon="fa-id-card" title="Driver Master" subtitle={`${data.length} driver${data.length !== 1 ? 's' : ''} registered`}>
        <HeaderBtn label="Refresh" icon="fa-rotate-right" onClick={refresh} color="#475569" />
        <HeaderBtn label="Add via Sarathi" icon="fa-id-badge" onClick={() => openDialog('parivahan')} color="#6d28d9" />
        <HeaderBtn label="Add Driver" icon="fa-plus" onClick={() => openDialog('add')} />
      </PageHeader>

      {/* Search bar */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16, gap: 12, flexWrap: 'wrap' }}>
        <span style={{ fontSize: 13, color: brand.textSecondary }}>
          Showing <strong>{filtered.length}</strong> of <strong>{data.length}</strong> drivers
        </span>
        <div style={{ position: 'relative' }}>
          <i className="fa-solid fa-magnifying-glass" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8', fontSize: 13 }} />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search drivers…"
            style={{ paddingLeft: 36, paddingRight: 12, paddingTop: 9, paddingBottom: 9, fontSize: 13.5, border: '1px solid #e2e8f0', borderRadius: 8, outline: 'none', width: 240, color: '#1a1a2e', backgroundColor: '#fff', boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}
          />
        </div>
      </div>

      <div style={{ backgroundColor: '#fff', borderRadius: 12, boxShadow: '0 1px 4px rgba(0,0,0,0.07)', overflow: 'hidden' }}>
        <TableCard loading={loading} error={error} empty={filtered.length === 0} emptyIcon="fa-id-card-clip" emptyText={search ? 'No drivers match your search.' : 'No drivers registered yet.'}>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: `linear-gradient(90deg, ${brand.primaryDark}, ${brand.primary})` }}>
                  <th style={thStyle} className="mp-hide-sm">#</th>
                  <th style={thStyle}>Driver</th>
                  <th style={thStyle} className="mp-hide-sm">Licence Type</th>
                  <th style={thStyle}>Status</th>
                  <th style={thStyle} className="mp-hide-sm">Created By</th>
                  <th style={thStyle} className="mp-hide-sm">Created On</th>
                  <th style={{ ...thStyle, textAlign: 'center' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item, index) => (
                  <tr
                    key={item.id ?? index}
                    style={{ backgroundColor: index % 2 === 0 ? '#fff' : '#fafbff' }}
                    onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#f0f4ff')}
                    onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = index % 2 === 0 ? '#fff' : '#fafbff')}
                  >
                    <td style={{ ...tdStyle, color: '#94a3b8', width: 48 }} className="mp-hide-sm">{index + 1}</td>
                    <td style={tdStyle}>
                      {(() => { const dv = parseJson(item.dataValue); return (
                        <div>
                          <div style={{ fontWeight: 600, color: brand.primaryDark }}>{dv['DriverName'] || '—'}</div>
                          <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>{item.value}</div>
                        </div>
                      )})()}
                    </td>
                    <td style={tdStyle} className="mp-hide-sm">
                      {(() => { const dv = parseJson(item.dataValue); return dv['License Type'] ? (
                        <span style={{ display: 'inline-block', padding: '2px 8px', borderRadius: 4, fontSize: 11.5, fontWeight: 600, backgroundColor: '#f1f5f9', color: '#475569' }}>
                          {dv['License Type']}
                        </span>
                      ) : '—' })()}
                    </td>
                    <td style={tdStyle}><StatusBadge status={item.status} /></td>
                    <td style={tdStyle} className="mp-hide-sm">{item.createdBy ?? item.CreatedBy ?? '—'}</td>
                    <td style={tdStyle} className="mp-hide-sm">{item.createdOn ? new Date(item.createdOn).toLocaleDateString() : item.CreatedOn ? new Date(item.CreatedOn).toLocaleDateString() : '—'}</td>
                    <td style={{ ...tdStyle, textAlign: 'center' }}>
                      <div style={{ display: 'flex', gap: 6, justifyContent: 'center', alignItems: 'center' }}>
                        <button onClick={() => openDialog('view', item)} style={actionBtnStyle('#0891b2')} title="View">
                          <i className="fa-solid fa-eye" /> 
                        </button>
                        <button
                          onClick={() => openDialog('edit', item)}
                          style={{ ...actionBtnStyle(brand.primary), visibility: (item.status === 1 || item.status === 2) ? 'visible' : 'hidden' }}
                          title="Edit"
                        >
                          <i className="fa-solid fa-pen-to-square" />
                        </button>
                        <button
                          onClick={() => setDeleteConfirm(item)}
                          style={{ ...actionBtnStyle('#dc2626'), visibility: (item.status !== 0 && item.status !== 3) ? 'visible' : 'hidden' }}
                          title="Delete"
                        >
                          <i className="fa-solid fa-trash" /> 
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </TableCard>
      </div>

      {deleteConfirm && (
        <DeleteConfirm
          name={deleteConfirm.value || deleteConfirm.vkey}
          deleting={deleting}
          onConfirm={() => handleDelete(deleteConfirm)}
          onCancel={() => setDeleteConfirm(null)}
        />
      )}

      {dialogOpen && (
        <Modal title={modalTitle} icon={modalIcon} onClose={() => setDialogOpen(false)}>
          <FormRender
            formId={DRIVER_FORM_ID}
            masterData={masterDataForForm}
            view={dialogMode === 'view'}
            sarathiMode={dialogMode === 'parivahan'}
            onClose={() => setDialogOpen(false)}
            onSaved={() => { setDialogOpen(false); refresh() }}
          />
        </Modal>
      )}
    </div>
  )
}
