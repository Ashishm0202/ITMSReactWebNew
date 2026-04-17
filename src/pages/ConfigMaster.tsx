import React, { useState } from 'react'
import { brand } from '../theme/colors'
import { ConfigFormApi } from '../services/Api'
import ConfigFormModal, { type ConfigFormM } from '../components/ConfigFormModal'
import ConfigDefinition from '../components/ConfigDefinition'
import { useCachedFetch } from '../hooks/useCachedFetch'

interface ConfigFormRow extends ConfigFormM {
  id: string | number
  formName?: string
  createdOn?: string
  createdBy?: string
}

type ModalMode = 'add' | 'edit' | null

export default function ConfigMaster() {
  const { data: rawData, loading, error, refresh } = useCachedFetch<ConfigFormRow[]>(
    'config-master',
    () => ConfigFormApi.getAll()
  )
  const data: ConfigFormRow[] = rawData ?? []

  const [modalMode, setModalMode] = useState<ModalMode>(null)
  const [selectedRow, setSelectedRow] = useState<ConfigFormRow | null>(null)
  const [deletingId, setDeletingId] = useState<string | number | null>(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | number | null>(null)
  const [definitionRow, setDefinitionRow] = useState<ConfigFormRow | null>(null)

  const handleAdd = () => {
    setSelectedRow(null)
    setModalMode('add')
  }

  const handleEdit = (row: ConfigFormRow) => {
    setSelectedRow(row)
    setModalMode('edit')
  }

  const handleDeleteConfirm = async () => {
    if (confirmDeleteId == null) return
    setDeletingId(confirmDeleteId)
    setConfirmDeleteId(null)
    try {
      await ConfigFormApi.delete(confirmDeleteId)
      refresh()
    } catch {
      // error handled by useCachedFetch
    } finally {
      setDeletingId(null)
    }
  }

  const formatDate = (val?: string) => {
    if (!val) return '—'
    const d = new Date(val)
    return isNaN(d.getTime()) ? val : d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
  }

  const getDisplayName = (row: ConfigFormRow) =>
    row.formName || row.name || '—'

  return (
    <div style={{ padding: 24 }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: brand.primary }}>
            Config Master
          </h2>
          <p style={{ margin: '4px 0 0', fontSize: 14, color: brand.textSecondary }}>
            Manage configuration forms and approval workflows
          </p>
        </div>
        <button onClick={handleAdd} style={addBtnStyle}>
          <i className="fa-solid fa-plus" style={{ marginRight: 7 }} />
          Add Config Form
        </button>
      </div>

      {/* Table card */}
      <div style={cardStyle}>
        {loading ? (
          <div style={centerStyle}>
            <i className="fa-solid fa-circle-notch fa-spin" style={{ fontSize: 28, marginBottom: 12, display: 'block' }} />
            Loading config forms…
          </div>
        ) : error ? (
          <div style={{ ...centerStyle, color: brand.error }}>
            <i className="fa-solid fa-triangle-exclamation" style={{ fontSize: 28, marginBottom: 12, display: 'block' }} />
            {error}
          </div>
        ) : data.length === 0 ? (
          <div style={centerStyle}>
            <i className="fa-solid fa-file-circle-question" style={{ fontSize: 28, marginBottom: 12, display: 'block' }} />
            No config forms found.
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ backgroundColor: brand.primary }}>
                  <th style={thStyle}>#</th>
                  <th style={thStyle}>Form Name</th>
                  <th style={thStyle}>Description</th>
                  <th style={thStyle}>Created On</th>
                  <th style={thStyle}>Created By</th>
                  <th style={{ ...thStyle, textAlign: 'center' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {data.map((row, index) => (
                  <tr
                    key={row.id ?? index}
                    style={{
                      backgroundColor: index % 2 === 0 ? '#fff' : '#f9fbff',
                      transition: 'background-color 0.15s',
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#eef5ff')}
                    onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = index % 2 === 0 ? '#fff' : '#f9fbff')}
                  >
                    <td style={tdStyle}>{index + 1}</td>
                    <td style={{ ...tdStyle, fontWeight: 500 }}>{getDisplayName(row)}</td>
                    <td style={{ ...tdStyle, color: brand.textSecondary }}>{row.description || '—'}</td>
                    <td style={tdStyle}>{formatDate(row.createdOn)}</td>
                    <td style={tdStyle}>{row.createdBy || '—'}</td>
                    <td style={{ ...tdStyle, textAlign: 'center' }}>
                      <div style={{ display: 'flex', gap: 6, justifyContent: 'center', flexWrap: 'wrap' }}>
                        {/* Edit */}
                        <button
                          onClick={() => handleEdit(row)}
                          style={actionBtn(brand.primary)}
                          title="Edit"
                        >
                          <i className="fa-solid fa-pen-to-square" style={{ marginRight: 5 }} />
                          Edit
                        </button>

                        {/* Delete */}
                        <button
                          onClick={() => setConfirmDeleteId(row.id)}
                          style={actionBtn('#e53935')}
                          title="Delete"
                          disabled={deletingId === row.id}
                        >
                          {deletingId === row.id ? (
                            <i className="fa-solid fa-circle-notch fa-spin" style={{ marginRight: 5 }} />
                          ) : (
                            <i className="fa-solid fa-trash" style={{ marginRight: 5 }} />
                          )}
                          Delete
                        </button>

                        {/* Definition */}
                        <button
                          onClick={() => setDefinitionRow(row)}
                          style={actionBtn(brand.secondary)}
                          title="Definition"
                        >
                          <i className="fa-solid fa-book-open" style={{ marginRight: 5 }} />
                          Definition
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Modal */}
      {modalMode !== null && (
        <ConfigFormModal
          initialData={modalMode === 'edit' ? selectedRow : null}
          onClose={() => setModalMode(null)}
          onSuccess={refresh}
        />
      )}

      {/* Definition Panel */}
      {definitionRow !== null && (
        <ConfigDefinition
          head={{ ...definitionRow, id: String(definitionRow.id) }}
          onClose={() => setDefinitionRow(null)}
        />
      )}

      {/* Delete Confirm Dialog */}
      {confirmDeleteId !== null && (
        <div style={backdropStyle} onClick={(e) => { if (e.target === e.currentTarget) setConfirmDeleteId(null) }}>
          <div style={confirmBoxStyle}>
            <div style={{ textAlign: 'center', marginBottom: 16 }}>
              <i className="fa-solid fa-triangle-exclamation" style={{ fontSize: 36, color: '#e53935' }} />
            </div>
            <p style={{ textAlign: 'center', fontSize: 15, fontWeight: 600, margin: '0 0 6px', color: brand.textPrimary }}>
              Delete Config Form?
            </p>
            <p style={{ textAlign: 'center', fontSize: 13, color: brand.textSecondary, margin: '0 0 20px' }}>
              This action cannot be undone.
            </p>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
              <button onClick={() => setConfirmDeleteId(null)} style={cancelBtnStyle}>
                Cancel
              </button>
              <button onClick={handleDeleteConfirm} style={deleteBtnStyle}>
                <i className="fa-solid fa-trash" style={{ marginRight: 6 }} />
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

/* ── styles ── */

const cardStyle: React.CSSProperties = {
  backgroundColor: '#fff',
  borderRadius: 10,
  boxShadow: '0 2px 10px rgba(0,0,0,0.08)',
  overflow: 'hidden',
}

const centerStyle: React.CSSProperties = {
  padding: 40,
  textAlign: 'center',
  color: brand.textSecondary,
}

const thStyle: React.CSSProperties = {
  padding: '12px 16px',
  textAlign: 'left',
  color: '#fff',
  fontWeight: 600,
  fontSize: 13,
  whiteSpace: 'nowrap',
}

const tdStyle: React.CSSProperties = {
  padding: '11px 16px',
  fontSize: 14,
  color: brand.textPrimary,
  borderBottom: '1px solid #eee',
}

const addBtnStyle: React.CSSProperties = {
  padding: '9px 18px',
  backgroundColor: brand.primary,
  color: '#fff',
  border: 'none',
  borderRadius: 8,
  fontSize: 14,
  fontWeight: 600,
  cursor: 'pointer',
  display: 'inline-flex',
  alignItems: 'center',
  whiteSpace: 'nowrap',
}

const actionBtn = (bg: string): React.CSSProperties => ({
  padding: '5px 11px',
  backgroundColor: bg,
  color: '#fff',
  border: 'none',
  borderRadius: 6,
  fontSize: 12,
  cursor: 'pointer',
  display: 'inline-flex',
  alignItems: 'center',
  whiteSpace: 'nowrap',
})

const backdropStyle: React.CSSProperties = {
  position: 'fixed',
  inset: 0,
  backgroundColor: 'rgba(0,0,0,0.45)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  zIndex: 1000,
  padding: 16,
}

const confirmBoxStyle: React.CSSProperties = {
  backgroundColor: '#fff',
  borderRadius: 12,
  padding: 28,
  width: 320,
  boxShadow: '0 8px 32px rgba(0,0,0,0.18)',
}

const cancelBtnStyle: React.CSSProperties = {
  padding: '8px 22px',
  backgroundColor: '#f5f5f5',
  color: brand.textPrimary,
  border: '1px solid #ddd',
  borderRadius: 6,
  fontSize: 14,
  cursor: 'pointer',
  fontWeight: 500,
}

const deleteBtnStyle: React.CSSProperties = {
  padding: '8px 22px',
  backgroundColor: '#e53935',
  color: '#fff',
  border: 'none',
  borderRadius: 6,
  fontSize: 14,
  cursor: 'pointer',
  fontWeight: 600,
  display: 'inline-flex',
  alignItems: 'center',
}
