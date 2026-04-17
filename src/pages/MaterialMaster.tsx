import React, { useState, useEffect } from 'react'
import { brand } from '../theme/colors'
import { MaterialApi } from '../services/Api'
import { MaterialM } from '../types/MaterialM'
import { useData } from '../context/DataProvider'

// ─── Style Helpers ────────────────────────────────────────────────────────────

const primaryBtn: React.CSSProperties = {
  background: brand.primary,
  color: '#fff',
  border: 'none',
  borderRadius: 8,
  padding: '9px 18px',
  fontWeight: 700,
  fontSize: 13,
  cursor: 'pointer',
  display: 'flex',
  alignItems: 'center',
  gap: 6,
  transition: 'opacity .15s',
}

const cancelBtnSt: React.CSSProperties = {
  background: '#f1f5f9',
  color: '#475569',
  border: '1px solid #e2e8f0',
  borderRadius: 8,
  padding: '8px 18px',
  fontWeight: 600,
  fontSize: 13,
  cursor: 'pointer',
}

const deleteBtnSt: React.CSSProperties = {
  background: 'linear-gradient(90deg,#e53935,#b71c1c)',
  color: '#fff',
  border: 'none',
  borderRadius: 8,
  padding: '8px 18px',
  fontWeight: 700,
  fontSize: 13,
  cursor: 'pointer',
}

const revertBtnSt: React.CSSProperties = {
  background: 'linear-gradient(90deg,#27714b,#1a5e3a)',
  color: '#fff',
  border: 'none',
  borderRadius: 8,
  padding: '8px 18px',
  fontWeight: 700,
  fontSize: 13,
  cursor: 'pointer',
}

const overlayStyle: React.CSSProperties = {
  position: 'fixed',
  inset: 0,
  background: 'rgba(0,0,0,0.45)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  zIndex: 1000,
  padding: 16,
}

const thStyle: React.CSSProperties = {
  padding: '12px 14px',
  color: '#fff',
  fontWeight: 700,
  fontSize: 12,
  textAlign: 'left',
  whiteSpace: 'nowrap',
  letterSpacing: 0.4,
}

const tdStyle: React.CSSProperties = {
  padding: '11px 14px',
  fontSize: 13,
  color: '#1e293b',
  borderBottom: '1px solid #f1f5f9',
  verticalAlign: 'middle',
}

const iconBtn = (color: string): React.CSSProperties => ({
  background: color + '18',
  border: `1px solid ${color}30`,
  borderRadius: 6,
  padding: '5px 9px',
  cursor: 'pointer',
  color,
  fontSize: 12,
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  transition: 'background .15s',
})

const inputStyle: React.CSSProperties = {
  width: '100%',
  border: '1.5px solid #e2e8f0',
  borderRadius: 8,
  padding: '9px 12px',
  fontSize: 13,
  color: '#1e293b',
  outline: 'none',
  background: '#f8fafc',
  boxSizing: 'border-box',
}

const labelStyle: React.CSSProperties = {
  fontSize: 12,
  fontWeight: 700,
  color: brand.textSecondary,
  marginBottom: 5,
  display: 'block',
  letterSpacing: 0.3,
  textTransform: 'uppercase',
}

// ─── Modal Wrapper ────────────────────────────────────────────────────────────

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div style={overlayStyle} onClick={e => { if (e.target === e.currentTarget) onClose() }}>
      <div style={{ background: '#fff', borderRadius: 14, width: '100%', maxWidth: 540, boxShadow: '0 12px 40px rgba(0,0,0,0.22)', overflow: 'hidden', maxHeight: '90vh', display: 'flex', flexDirection: 'column' }}>
        {/* Header */}
        <div style={{ background: `linear-gradient(90deg, ${brand.primary}, ${brand.primaryDark})`, padding: '16px 22px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 36, height: 36, borderRadius: 8, background: 'rgba(255,255,255,0.18)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <i className="fa-solid fa-box-open" style={{ color: '#fff', fontSize: 15 }} />
            </div>
            <span style={{ color: '#fff', fontWeight: 700, fontSize: 16 }}>{title}</span>
          </div>
          <button onClick={onClose} style={{ background: 'rgba(255,255,255,0.15)', border: 'none', borderRadius: 6, width: 30, height: 30, cursor: 'pointer', color: '#fff', fontSize: 15, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <i className="fa-solid fa-xmark" />
          </button>
        </div>
        {/* Body */}
        <div style={{ padding: 24, overflowY: 'auto', flex: 1 }}>
          {children}
        </div>
      </div>
    </div>
  )
}

// ─── Empty Form ───────────────────────────────────────────────────────────────

const emptyForm = (): MaterialM => ({
  materialCode: '',
  materialName: '',
  description: '',
  status: 0,
})

// ─── Material Form ────────────────────────────────────────────────────────────

interface MaterialFormProps {
  initial: MaterialM | null
  saving: boolean
  onSave: (data: MaterialM) => void
  onClose: () => void
}

function MaterialForm({ initial, saving, onSave, onClose }: MaterialFormProps) {
  const [form, setForm] = useState<MaterialM>(initial ?? emptyForm())
  const [errors, setErrors] = useState<Record<string, string>>({})

  const set = (field: keyof MaterialM, value: string) =>
    setForm(prev => ({ ...prev, [field]: value }))

  const validate = () => {
    const e: Record<string, string> = {}
    if (!form.materialCode?.trim()) e.materialCode = 'Material Code is required'
    if (!form.materialName?.trim()) e.materialName = 'Material Name is required'
    return e
  }

  const handleSubmit = () => {
    const e = validate()
    if (Object.keys(e).length) { setErrors(e); return }
    onSave(form)
  }

  return (
    <div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
        {/* Material Code */}
        <div>
          <label style={labelStyle}>Material Code <span style={{ color: '#e53935' }}>*</span></label>
          <input
            style={{ ...inputStyle, borderColor: errors.materialCode ? '#e53935' : '#e2e8f0' }}
            value={form.materialCode ?? ''}
            onChange={e => { set('materialCode', e.target.value); setErrors(p => ({ ...p, materialCode: '' })) }}
            placeholder="e.g. MAT-001"
          />
          {errors.materialCode && <span style={{ fontSize: 11, color: '#e53935', marginTop: 3, display: 'block' }}>{errors.materialCode}</span>}
        </div>

        {/* Material Name */}
        <div>
          <label style={labelStyle}>Material Name <span style={{ color: '#e53935' }}>*</span></label>
          <input
            style={{ ...inputStyle, borderColor: errors.materialName ? '#e53935' : '#e2e8f0' }}
            value={form.materialName ?? ''}
            onChange={e => { set('materialName', e.target.value); setErrors(p => ({ ...p, materialName: '' })) }}
            placeholder="e.g. Steel Rod"
          />
          {errors.materialName && <span style={{ fontSize: 11, color: '#e53935', marginTop: 3, display: 'block' }}>{errors.materialName}</span>}
        </div>
      </div>

      {/* Description */}
      <div style={{ marginBottom: 20 }}>
        <label style={labelStyle}>Material Description</label>
        <textarea
          style={{ ...inputStyle, resize: 'vertical', minHeight: 72 } as React.CSSProperties}
          value={form.description ?? ''}
          onChange={e => set('description', e.target.value)}
          placeholder="Optional description…"
        />
      </div>

      {/* Actions */}
      <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', borderTop: '1px solid #f1f5f9', paddingTop: 16 }}>
        <button onClick={onClose} style={cancelBtnSt} disabled={saving}>
          <i className="fa-solid fa-xmark" style={{ marginRight: 6 }} />Cancel
        </button>
        <button onClick={handleSubmit} style={{ ...primaryBtn, opacity: saving ? 0.7 : 1 }} disabled={saving}>
          {saving
            ? <><i className="fa-solid fa-circle-notch fa-spin" style={{ marginRight: 6 }} />Saving…</>
            : <><i className="fa-solid fa-floppy-disk" style={{ marginRight: 6 }} />{initial?.id ? 'Update' : 'Save'} Material</>
          }
        </button>
      </div>
    </div>
  )
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function WithMaterial() {
  const { currentUser } = useData()
  const currentUserName = (currentUser as any)?.userName ?? (currentUser as any)?.name ?? 'System'

  const [rows, setRows]             = useState<MaterialM[]>([])
  const [loading, setLoading]       = useState(true)
  const [apiError, setApiError]     = useState<string | null>(null)
  const [saving, setSaving]         = useState(false)
  const [search, setSearch]         = useState('')

  // Dialog state
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editRow, setEditRow]       = useState<MaterialM | null>(null)

  // Delete / Revert confirm state
  const [confirmTarget, setConfirmTarget]   = useState<MaterialM | null>(null)
  const [confirmAction, setConfirmAction]   = useState<'delete' | 'revert' | null>(null)

  // ── Fetch ──────────────────────────────────────────────────────────────────

  const fetchAll = async () => {
    setLoading(true)
    setApiError(null)
    try {
      const data = await MaterialApi.getAll()
      setRows(Array.isArray(data) ? data : [])
    } catch (err) {
      console.error('Fetch error:', err)
      setApiError('Failed to load materials. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchAll() }, [])

  // ── Save (Insert / Update) ─────────────────────────────────────────────────

  const handleSave = async (form: MaterialM) => {
    setSaving(true)
    try {
      const payload: MaterialM = {
        ...form,
        status: 0,
        updatedBy: currentUserName,
        ...(form.id ? {} : { createdBy: currentUserName }),
      }
      await MaterialApi.save(payload)
      await fetchAll()
      setDialogOpen(false)
      setEditRow(null)
    } catch (err) {
      console.error('Save error:', err)
      setApiError('Failed to save material. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  // ── Delete (status → 1) ────────────────────────────────────────────────────

  const handleDelete = async () => {
    if (!confirmTarget) return
    try {
      await MaterialApi.save({ ...confirmTarget, status: 1, updatedBy: currentUserName })
      await fetchAll()
    } catch (err) {
      console.error('Delete error:', err)
      setApiError('Failed to delete material.')
    } finally {
      setConfirmTarget(null)
      setConfirmAction(null)
    }
  }

  // ── Revert (status → 0) ────────────────────────────────────────────────────

  const handleRevert = async () => {
    if (!confirmTarget) return
    try {
      await MaterialApi.save({ ...confirmTarget, status: 0, updatedBy: currentUserName })
      await fetchAll()
    } catch (err) {
      console.error('Revert error:', err)
      setApiError('Failed to revert material.')
    } finally {
      setConfirmTarget(null)
      setConfirmAction(null)
    }
  }

  // ── Filter ─────────────────────────────────────────────────────────────────

  const filtered = rows.filter(r =>
    (r.materialCode ?? '').toLowerCase().includes(search.toLowerCase()) ||
    (r.materialName ?? '').toLowerCase().includes(search.toLowerCase()) ||
    (r.description  ?? '').toLowerCase().includes(search.toLowerCase())
  )

  const activeCount   = rows.filter(r => (r.status ?? 0) === 0).length
  const inactiveCount = rows.filter(r => (r.status ?? 0) === 1).length

  const fmtDate = (d?: string) => {
    if (!d) return '—'
    try { return new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) }
    catch { return d }
  }

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <div style={{ padding: 24, background: '#f4f6f9', minHeight: '100vh' }}>

      {/* ── Page Header ── */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: brand.primary, display: 'flex', alignItems: 'center', gap: 10 }}>
            <i className="fa-solid fa-box-open" style={{ fontSize: 20 }} />
            Material Master
          </h2>
          <p style={{ margin: '4px 0 0', fontSize: 13, color: brand.textSecondary }}>
            Manage material catalogue — add, edit, and control material status
          </p>
        </div>
        <button onClick={() => { setEditRow(null); setDialogOpen(true) }} style={primaryBtn}>
          <i className="fa-solid fa-plus" />
          Add Material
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
          { label: 'Total Materials',    value: rows.length,    icon: 'fa-boxes-stacked',  color: brand.primary },
          { label: 'Active Materials',   value: activeCount,    icon: 'fa-circle-check',   color: '#27714b' },
          { label: 'Inactive Materials', value: inactiveCount,  icon: 'fa-circle-xmark',   color: '#e53935' },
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

        {/* Search + Refresh bar */}
        <div style={{ padding: '14px 16px', borderBottom: '1px solid #f0f0f0', display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <i className="fa-solid fa-magnifying-glass" style={{ color: brand.textSecondary, fontSize: 14 }} />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search by code, name or description…"
            style={{ border: 'none', outline: 'none', fontSize: 14, color: '#1e293b', background: 'transparent', flex: 1, minWidth: 180 }}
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
            <div style={{ fontWeight: 600, fontSize: 14 }}>Loading materials…</div>
          </div>
        ) : rows.length === 0 ? (
          <div style={{ padding: 60, textAlign: 'center', color: brand.textSecondary }}>
            <i className="fa-solid fa-box-open" style={{ fontSize: 40, marginBottom: 14, display: 'block', opacity: 0.3, color: brand.primary }} />
            <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 6, color: '#1e293b' }}>No materials found</div>
            <div style={{ fontSize: 13, marginBottom: 20 }}>Click "Add Material" to create your first entry.</div>
            <button onClick={() => { setEditRow(null); setDialogOpen(true) }} style={{ ...primaryBtn, margin: '0 auto' }}>
              <i className="fa-solid fa-plus" /> Add Material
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
                  {['#', 'Material Code', 'Material Name', 'Description', 'Created On', 'Updated By', 'Status', 'Actions'].map(h => (
                    <th key={h} style={{ ...thStyle, textAlign: h === 'Actions' ? 'center' : 'left' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((row, index) => {
                  const isDeleted = (row.status ?? 0) === 1
                  return (
                    <tr
                      key={row.id ?? index}
                      style={{ backgroundColor: isDeleted ? '#fff8f8' : index % 2 === 0 ? '#fff' : '#f9fbff' }}
                      onMouseEnter={e => (e.currentTarget.style.backgroundColor = isDeleted ? '#fff0f0' : '#eef5ff')}
                      onMouseLeave={e => (e.currentTarget.style.backgroundColor = isDeleted ? '#fff8f8' : index % 2 === 0 ? '#fff' : '#f9fbff')}
                    >
                      <td style={{ ...tdStyle, color: brand.textSecondary, fontWeight: 600, width: 40 }}>{index + 1}</td>

                      <td style={{ ...tdStyle, fontWeight: 700, color: brand.primary }}>
                        <i className="fa-solid fa-barcode" style={{ marginRight: 6, fontSize: 11 }} />
                        {row.materialCode || <span style={{ color: '#94a3b8', fontStyle: 'italic', fontWeight: 400 }}>—</span>}
                      </td>

                      <td style={{ ...tdStyle, fontWeight: 600 }}>
                        {row.materialName || <span style={{ color: '#94a3b8', fontStyle: 'italic', fontWeight: 400 }}>—</span>}
                      </td>

                      <td style={{ ...tdStyle, maxWidth: 240 }}>
                        <span style={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: brand.textSecondary, fontSize: 12 }}>
                          {row.description || '—'}
                        </span>
                      </td>

                      <td style={{ ...tdStyle, fontSize: 12, color: brand.textSecondary, whiteSpace: 'nowrap' }}>
                        <i className="fa-regular fa-calendar" style={{ marginRight: 5 }} />
                        {fmtDate(row.createdOn)}
                      </td>

                      <td style={{ ...tdStyle, fontSize: 12, color: brand.textSecondary }}>
                        {row.updatedBy
                          ? <span><i className="fa-solid fa-user-pen" style={{ marginRight: 5 }} />{row.updatedBy}</span>
                          : <span style={{ color: '#cbd5e1' }}>—</span>}
                      </td>

                      <td style={tdStyle}>
                        {isDeleted ? (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '3px 10px', borderRadius: 20, background: '#fee2e2', color: '#dc2626', fontWeight: 700, fontSize: 11 }}>
                            <i className="fa-solid fa-circle-xmark" style={{ fontSize: 9 }} />Inactive
                          </span>
                        ) : (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '3px 10px', borderRadius: 20, background: '#dcfce7', color: '#16a34a', fontWeight: 700, fontSize: 11 }}>
                            <i className="fa-solid fa-circle-check" style={{ fontSize: 9 }} />Active
                          </span>
                        )}
                      </td>

                      <td style={{ ...tdStyle, textAlign: 'center' }}>
                        <div style={{ display: 'flex', gap: 6, justifyContent: 'center', flexWrap: 'wrap' }}>
                          {/* Edit — always visible */}
                          <button
                            onClick={() => { setEditRow(row); setDialogOpen(true) }}
                            title="Edit"
                            style={iconBtn(brand.primary)}
                            disabled={isDeleted}
                          >
                            <i className="fa-solid fa-pen-to-square" />
                          </button>

                          {/* Delete or Revert based on status */}
                          {isDeleted ? (
                            <button
                              onClick={() => { setConfirmTarget(row); setConfirmAction('revert') }}
                              title="Revert / Activate"
                              style={iconBtn('#27714b')}
                            >
                              <i className="fa-solid fa-rotate-left" />
                            </button>
                          ) : (
                            <button
                              onClick={() => { setConfirmTarget(row); setConfirmAction('delete') }}
                              title="Delete / Deactivate"
                              style={iconBtn('#e53935')}
                            >
                              <i className="fa-solid fa-trash" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>

            {/* Footer */}
            <div style={{ padding: '10px 16px', borderTop: '1px solid #f0f0f0', fontSize: 12, color: brand.textSecondary, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
              <span>Showing <strong>{filtered.length}</strong> of <strong>{rows.length}</strong> materials</span>
              <button onClick={fetchAll} style={{ background: 'none', border: 'none', cursor: 'pointer', color: brand.primary, fontSize: 12, fontWeight: 600 }}>
                <i className="fa-solid fa-rotate-right" style={{ marginRight: 4 }} />Refresh
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ── Add / Edit Dialog ── */}
      {dialogOpen && (
        <Modal
          title={editRow ? `Edit Material — ${editRow.materialCode ?? ''}` : 'Add New Material'}
          onClose={() => { setDialogOpen(false); setEditRow(null) }}
        >
          <MaterialForm
            initial={editRow}
            saving={saving}
            onSave={handleSave}
            onClose={() => { setDialogOpen(false); setEditRow(null) }}
          />
        </Modal>
      )}

      {/* ── Delete Confirm ── */}
      {confirmAction === 'delete' && confirmTarget && (
        <div style={overlayStyle} onClick={e => { if (e.target === e.currentTarget) { setConfirmTarget(null); setConfirmAction(null) } }}>
          <div style={{ background: '#fff', borderRadius: 14, width: '100%', maxWidth: 430, boxShadow: '0 12px 40px rgba(0,0,0,0.25)', overflow: 'hidden' }}>
            <div style={{ background: 'linear-gradient(90deg,#e53935,#b71c1c)', padding: '16px 20px', display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{ width: 38, height: 38, borderRadius: '50%', background: 'rgba(255,255,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <i className="fa-solid fa-triangle-exclamation" style={{ color: '#fff', fontSize: 18 }} />
              </div>
              <span style={{ color: '#fff', fontWeight: 700, fontSize: 16 }}>Confirm Delete</span>
            </div>
            <div style={{ padding: '22px 24px 12px' }}>
              <p style={{ margin: '0 0 14px', fontSize: 15, color: '#1e293b', fontWeight: 500 }}>
                Are you sure you want to deactivate this material?
              </p>
              <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 9, padding: '12px 16px' }}>
                <div style={{ fontSize: 14, color: '#7f1d1d', fontWeight: 700, marginBottom: 4 }}>
                  <i className="fa-solid fa-barcode" style={{ marginRight: 7 }} />{confirmTarget.materialCode}
                </div>
                <div style={{ fontSize: 12, color: '#991b1b' }}>{confirmTarget.materialName}</div>
              </div>
              <p style={{ fontSize: 12, color: '#64748b', margin: '10px 0 0' }}>
                <i className="fa-solid fa-circle-info" style={{ marginRight: 5 }} />
                The material will be marked <strong>Inactive</strong> (status = 1). You can revert it anytime.
              </p>
            </div>
            <div style={{ padding: '12px 24px 20px', display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
              <button onClick={() => { setConfirmTarget(null); setConfirmAction(null) }} style={cancelBtnSt}>
                <i className="fa-solid fa-xmark" style={{ marginRight: 6 }} />Cancel
              </button>
              <button onClick={handleDelete} style={deleteBtnSt}>
                <i className="fa-solid fa-trash" style={{ marginRight: 6 }} />Yes, Deactivate
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Revert Confirm ── */}
      {confirmAction === 'revert' && confirmTarget && (
        <div style={overlayStyle} onClick={e => { if (e.target === e.currentTarget) { setConfirmTarget(null); setConfirmAction(null) } }}>
          <div style={{ background: '#fff', borderRadius: 14, width: '100%', maxWidth: 430, boxShadow: '0 12px 40px rgba(0,0,0,0.25)', overflow: 'hidden' }}>
            <div style={{ background: 'linear-gradient(90deg,#27714b,#1a5e3a)', padding: '16px 20px', display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{ width: 38, height: 38, borderRadius: '50%', background: 'rgba(255,255,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <i className="fa-solid fa-rotate-left" style={{ color: '#fff', fontSize: 18 }} />
              </div>
              <span style={{ color: '#fff', fontWeight: 700, fontSize: 16 }}>Confirm Revert</span>
            </div>
            <div style={{ padding: '22px 24px 12px' }}>
              <p style={{ margin: '0 0 14px', fontSize: 15, color: '#1e293b', fontWeight: 500 }}>
                Reactivate this material?
              </p>
              <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 9, padding: '12px 16px' }}>
                <div style={{ fontSize: 14, color: '#14532d', fontWeight: 700, marginBottom: 4 }}>
                  <i className="fa-solid fa-barcode" style={{ marginRight: 7 }} />{confirmTarget.materialCode}
                </div>
                <div style={{ fontSize: 12, color: '#166534' }}>{confirmTarget.materialName}</div>
              </div>
              <p style={{ fontSize: 12, color: '#64748b', margin: '10px 0 0' }}>
                <i className="fa-solid fa-circle-info" style={{ marginRight: 5 }} />
                The material will be marked <strong>Active</strong> (status = 0) again.
              </p>
            </div>
            <div style={{ padding: '12px 24px 20px', display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
              <button onClick={() => { setConfirmTarget(null); setConfirmAction(null) }} style={cancelBtnSt}>
                <i className="fa-solid fa-xmark" style={{ marginRight: 6 }} />Cancel
              </button>
              <button onClick={handleRevert} style={revertBtnSt}>
                <i className="fa-solid fa-rotate-left" style={{ marginRight: 6 }} />Yes, Reactivate
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
