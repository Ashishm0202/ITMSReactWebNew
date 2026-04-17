import React, { useEffect, useRef, useState } from 'react'
import { brand } from '../theme/colors'
import { ConfigFormApi } from '../services/Api'
import axiosCon from '../services/AxiosConnection'

const ApplicationID = import.meta.env.VITE_APP_ID

interface WorkflowM {
  id: string
  name: string
  description: string
}

export interface ConfigFormM {
  id?: string | number
  name: string
  description?: string
  workFlowId?: string | null
  createdOn?: string
  createdBy?: string
}

interface Props {
  initialData?: ConfigFormM | null
  onClose: () => void
  onSuccess: () => void
}

export default function ConfigFormModal({ initialData, onClose, onSuccess }: Props) {
  const isEdit = !!initialData?.id

  const [form, setForm] = useState<ConfigFormM>({
    name: '',
    description: '',
    workFlowId: null,
    ...initialData,
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [workflows, setWorkflows] = useState<WorkflowM[]>([])
  const [selectedWorkflow, setSelectedWorkflow] = useState<WorkflowM | null>(null)
  const [wfSearch, setWfSearch] = useState('')
  const [wfOpen, setWfOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const wfRef = useRef<HTMLDivElement>(null)

  /* Load workflows */
  useEffect(() => {
    axiosCon
      .getWithHeaders('/WorkflowMaster/ACT', { appid: ApplicationID ?? '' })
      .then((data: WorkflowM[]) => {
        setWorkflows(data ?? [])
        if (initialData?.workFlowId) {
          const found = (data ?? []).find((w) => w.id === initialData.workFlowId)
          if (found) {
            setSelectedWorkflow(found)
            setWfSearch(`${found.name} (${found.description})`)
          }
        }
      })
      .catch(() => setWorkflows([]))
  }, [])

  /* Close dropdown on outside click */
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (wfRef.current && !wfRef.current.contains(e.target as Node)) {
        setWfOpen(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const filteredWorkflows = workflows.filter((w) =>
    `${w.name} ${w.description}`.toLowerCase().includes(wfSearch.toLowerCase())
  )

  const selectWorkflow = (w: WorkflowM) => {
    setSelectedWorkflow(w)
    setForm((f) => ({ ...f, workFlowId: w.id }))
    setWfSearch(`${w.name} (${w.description})`)
    setWfOpen(false)
  }

  const clearWorkflow = () => {
    setSelectedWorkflow(null)
    setForm((f) => ({ ...f, workFlowId: null }))
    setWfSearch('')
  }

  const validate = () => {
    const e: Record<string, string> = {}
    if (!form.name?.trim()) e.name = 'Name is required.'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleSubmit = async () => {
    if (!validate()) return
    setSubmitting(true)
    setSubmitError(null)
    try {
      await ConfigFormApi.save(form)
      onSuccess()
      onClose()
    } catch {
      setSubmitError('Failed to save. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    /* Backdrop */
    <div style={styles.backdrop} onClick={(e) => { if (e.target === e.currentTarget) onClose() }}>
      {/* Modal */}
      <div style={styles.modal}>
        {/* Header */}
        <div style={styles.modalHeader}>
          <span style={{ fontWeight: 700, fontSize: 16 }}>
            {isEdit ? 'Edit Config Form' : 'Add Config Form'}
          </span>
          <button onClick={onClose} style={styles.closeBtn} title="Close">
            <i className="fa-solid fa-xmark" />
          </button>
        </div>

        {/* Body */}
        <div style={styles.modalBody}>
          {submitError && (
            <div style={styles.errorBanner}>
              <i className="fa-solid fa-triangle-exclamation" style={{ marginRight: 8 }} />
              {submitError}
            </div>
          )}

          {/* Name */}
          <div style={styles.field}>
            <label style={styles.label}>
              Name <span style={{ color: brand.error }}>*</span>
            </label>
            <input
              style={{ ...styles.input, ...(errors.name ? styles.inputError : {}) }}
              value={form.name}
              onChange={(e) => {
                setForm((f) => ({ ...f, name: e.target.value }))
                if (errors.name) setErrors((er) => ({ ...er, name: '' }))
              }}
              placeholder="Enter form name"
            />
            {errors.name && <span style={styles.errorText}>{errors.name}</span>}
          </div>

          {/* Description */}
          <div style={styles.field}>
            <label style={styles.label}>Description</label>
            <textarea
              style={styles.textarea}
              value={form.description ?? ''}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              placeholder="Enter description"
              rows={3}
            />
          </div>

          {/* Approval Workflow Autocomplete */}
          <div style={styles.field} ref={wfRef}>
            <label style={styles.label}>Approval Workflow</label>
            <div style={{ position: 'relative' }}>
              <input
                style={styles.input}
                value={wfSearch}
                onChange={(e) => {
                  setWfSearch(e.target.value)
                  setWfOpen(true)
                  if (!e.target.value) clearWorkflow()
                }}
                onFocus={() => setWfOpen(true)}
                placeholder="Search workflow…"
                autoComplete="off"
              />
              {selectedWorkflow && (
                <button
                  onClick={clearWorkflow}
                  style={styles.clearBtn}
                  title="Clear"
                  type="button"
                >
                  <i className="fa-solid fa-xmark" style={{ fontSize: 11 }} />
                </button>
              )}
              {wfOpen && filteredWorkflows.length > 0 && (
                <div style={styles.dropdown}>
                  {filteredWorkflows.map((w) => (
                    <div
                      key={w.id}
                      style={{
                        ...styles.dropdownItem,
                        backgroundColor: selectedWorkflow?.id === w.id ? '#eef5ff' : '#fff',
                      }}
                      onMouseDown={() => selectWorkflow(w)}
                    >
                      <div style={{ fontWeight: 600, fontSize: 13 }}>{w.name}</div>
                      <div style={{ fontSize: 12, color: brand.textSecondary }}>{w.description}</div>
                    </div>
                  ))}
                </div>
              )}
              {wfOpen && filteredWorkflows.length === 0 && wfSearch && (
                <div style={styles.dropdown}>
                  <div style={{ padding: '10px 14px', fontSize: 13, color: brand.textSecondary }}>
                    No workflows found.
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div style={styles.modalFooter}>
          <button onClick={onClose} style={styles.cancelBtn} disabled={submitting}>
            Cancel
          </button>
          <button onClick={handleSubmit} style={styles.submitBtn} disabled={submitting}>
            {submitting ? (
              <>
                <i className="fa-solid fa-circle-notch fa-spin" style={{ marginRight: 6 }} />
                Saving…
              </>
            ) : (
              <>
                <i className="fa-solid fa-check" style={{ marginRight: 6 }} />
                Submit
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}

const styles: Record<string, React.CSSProperties> = {
  backdrop: {
    position: 'fixed',
    inset: 0,
    backgroundColor: 'rgba(0,0,0,0.45)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
    padding: 16,
  },
  modal: {
    backgroundColor: '#fff',
    borderRadius: 12,
    width: '100%',
    maxWidth: 520,
    boxShadow: '0 8px 32px rgba(0,0,0,0.18)',
    display: 'flex',
    flexDirection: 'column',
    maxHeight: '90vh',
  },
  modalHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '16px 20px',
    borderBottom: '1px solid #eee',
    color: brand.primary,
  },
  closeBtn: {
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    fontSize: 18,
    color: brand.textSecondary,
    padding: 4,
    borderRadius: 4,
    lineHeight: 1,
  },
  modalBody: {
    padding: '20px',
    overflowY: 'auto',
    flex: 1,
  },
  modalFooter: {
    display: 'flex',
    justifyContent: 'flex-end',
    gap: 10,
    padding: '14px 20px',
    borderTop: '1px solid #eee',
  },
  field: {
    marginBottom: 18,
  },
  label: {
    display: 'block',
    fontSize: 13,
    fontWeight: 600,
    color: brand.textPrimary,
    marginBottom: 6,
  },
  input: {
    width: '100%',
    padding: '9px 12px',
    border: '1px solid #ccc',
    borderRadius: 6,
    fontSize: 14,
    outline: 'none',
    boxSizing: 'border-box',
    transition: 'border-color 0.15s',
  },
  inputError: {
    borderColor: brand.error,
  },
  textarea: {
    width: '100%',
    padding: '9px 12px',
    border: '1px solid #ccc',
    borderRadius: 6,
    fontSize: 14,
    outline: 'none',
    resize: 'vertical',
    boxSizing: 'border-box',
    fontFamily: 'inherit',
  },
  errorText: {
    fontSize: 12,
    color: brand.error,
    marginTop: 4,
    display: 'block',
  },
  errorBanner: {
    backgroundColor: '#fff3f3',
    border: '1px solid #ffcccc',
    color: brand.error,
    borderRadius: 6,
    padding: '10px 14px',
    fontSize: 13,
    marginBottom: 16,
  },
  dropdown: {
    position: 'absolute',
    top: '100%',
    left: 0,
    right: 0,
    backgroundColor: '#fff',
    border: '1px solid #ddd',
    borderRadius: 6,
    boxShadow: '0 4px 16px rgba(0,0,0,0.12)',
    zIndex: 10,
    maxHeight: 220,
    overflowY: 'auto',
    marginTop: 2,
  },
  dropdownItem: {
    padding: '9px 14px',
    cursor: 'pointer',
    borderBottom: '1px solid #f0f0f0',
  },
  clearBtn: {
    position: 'absolute',
    right: 10,
    top: '50%',
    transform: 'translateY(-50%)',
    background: '#e0e0e0',
    border: 'none',
    borderRadius: '50%',
    width: 18,
    height: 18,
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 0,
    color: '#555',
  },
  cancelBtn: {
    padding: '8px 20px',
    backgroundColor: '#f5f5f5',
    color: brand.textPrimary,
    border: '1px solid #ddd',
    borderRadius: 6,
    fontSize: 14,
    cursor: 'pointer',
    fontWeight: 500,
  },
  submitBtn: {
    padding: '8px 20px',
    backgroundColor: '#43a047',
    color: '#fff',
    border: 'none',
    borderRadius: 6,
    fontSize: 14,
    cursor: 'pointer',
    fontWeight: 600,
    display: 'inline-flex',
    alignItems: 'center',
  },
}
