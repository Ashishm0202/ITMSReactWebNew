import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useData } from '../context/DataProvider'
import { getWorkflowTaskData, getWorkflowTimeline } from '../services/Api'
import { WorkflowTaskAssigned, WorkflowStepTimeline } from '../types/Workflow'
import { useCachedFetch } from '../hooks/useCachedFetch'
import { brand } from '../theme/colors'

const formatDateTime = (dateStr: Date | string) => {
  const dt = new Date(dateStr)
  const day = dt.getDate().toString().padStart(2, '0')
  const month = dt.toLocaleString('en-IN', { month: 'short' })
  const year = dt.getFullYear()
  const time = dt.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  })
  return `${day} ${month} ${year} ${time}`
}

const statusLabel = (s: number | null) => ({ 0: 'Pending', 1: 'In Progress', 2: 'Completed', 3: 'Completed' }[s ?? -1] ?? 'Unknown')
const statusColor = (s: number | null) => ({ 0: '#f59e0b', 1: '#3b82f6', 2: '#22c55e', 3: '#22c55e' }[s ?? -1] ?? '#94a3b8')
const statusBg    = (s: number | null) => ({ 0: '#fef3c7', 1: '#dbeafe', 2: '#dcfce7', 3: '#dcfce7' }[s ?? -1] ?? '#f3f4f6')

export default function ApprovalScreen() {
  const [search, setSearch] = useState('')
  const [timelineDialog, setTimelineDialog] = useState(false)
  const [timelineData, setTimelineData] = useState<WorkflowStepTimeline[] | null>(null)
  const [timelineLoading, setTimelineLoading] = useState(false)
  const [timelineError, setTimelineError] = useState<string | null>(null)

  const { currentUser } = useData()

  const openTimeline = async (instanceId: string) => {
    setTimelineData(null)
    setTimelineError(null)
    setTimelineDialog(true)
    setTimelineLoading(true)
    try {
      const res = await getWorkflowTimeline(instanceId)
      setTimelineData(res ?? [])
    } catch {
      setTimelineError('Failed to load timeline.')
    } finally {
      setTimelineLoading(false)
    }
  }
  const navigate = useNavigate()

  const userId = currentUser?.userID
  const { data: rawData, loading, error, refresh: fetchData } = useCachedFetch<WorkflowTaskAssigned[]>(
    `approval-tasks:${userId ?? ''}`,
    () => getWorkflowTaskData(userId!),
    { noCache: true, skip: !userId }
  )
  const workFlowData = rawData ?? []

  const filtered = workFlowData.filter((row) => {
    const q = search.toLowerCase()
    return (
      row.workFlowName?.toLowerCase().includes(q) ||
      row.documentName?.toLowerCase().includes(q) ||
      row.initiatedBy?.toLowerCase().includes(q)
    )
  })

  return (
    <div className="mp-page">
      <style>{`
        .ap-search-wrap {
          display: flex; align-items: center;
          background: #fff; border: 1px solid #e2e8f0;
          border-radius: 8px; padding: 8px 12px;
          flex: 1; min-width: 180px;
        }
        .ap-search-input {
          border: none; outline: none; font-size: 13.5px;
          color: #1e293b; background: transparent; width: 100%;
        }
          .mp-approval-controls{
          
            display: flex; align-items: center; gap: 12px;}
        @media (max-width: 600px) {
          .ap-search-wrap { min-width: 0; }
          .ap-timeline-dialog { width: 95vw !important; }
        }
      `}</style>

      {/* Header */}
      <div className="mp-approval-header">
        <div>
          <h2 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: '#132840' }}>
            <i className="fa-solid fa-circle-check" style={{ marginRight: 10, color: brand.primary }} />
            Approval Tasks
          </h2>
          <p style={{ margin: '4px 0 0', fontSize: 13.5, color: brand.textSecondary }}>
            {workFlowData.length} workflow task{workFlowData.length !== 1 ? 's' : ''} assigned to you
          </p>
        </div>
        <div className="mp-approval-controls">
          <div className="ap-search-wrap">
            <i className="fa-solid fa-magnifying-glass" style={{ color: '#94a3b8', marginRight: 8, fontSize: 13, flexShrink: 0 }} />
            <input
              type="text"
              placeholder="Search task, document, initiator…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="ap-search-input"
            />
            {search && (
              <button onClick={() => setSearch('')} style={clearBtnStyle}>
                <i className="fa-solid fa-xmark" />
              </button>
            )}

            
          </div>
          <button onClick={fetchData} style={refreshBtnStyle} disabled={loading}>
            <i className={`fa-solid fa-rotate-right${loading ? ' fa-spin' : ''}`} style={{ marginRight: 6 }} />
            Refresh
          </button>
          
        </div>
      </div>

      {/* Table card */}
      <div style={cardStyle}>
        {/* Gradient header bar */}
        <div style={{ background: `linear-gradient(90deg, #132840, ${brand.primary})`, padding: '13px 20px', display: 'flex' }}>
          <span style={{ color: '#fff', fontWeight: 600, fontSize: 14 }}>Task List</span>
          {!loading && <span style={{ marginLeft: 10, background: 'rgba(255,255,255,0.15)', color: '#fff', fontSize: 11, fontWeight: 600, padding: '2px 10px', borderRadius: 20 }}>{filtered.length}</span>}
        </div>

        {loading ? (
          <div style={centerStyle}>
            <i className="fa-solid fa-circle-notch fa-spin" style={{ fontSize: 28, marginBottom: 12, display: 'block', color: brand.primary }} />
            Loading tasks…
          </div>
        ) : error ? (
          <div style={{ ...centerStyle, color: brand.error }}>
            <i className="fa-solid fa-triangle-exclamation" style={{ fontSize: 28, marginBottom: 12, display: 'block' }} />
            {error}
            <br />
            <button onClick={fetchData} style={{ ...refreshBtnStyle, marginTop: 12 }}>Retry</button>
          </div>
        ) : filtered.length === 0 ? (
          <div style={centerStyle}>
            <i className="fa-solid fa-inbox" style={{ fontSize: 32, marginBottom: 12, display: 'block', color: '#cbd5e1' }} />
            {search ? 'No matching tasks found.' : 'No pending approval tasks.'}
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ backgroundColor: '#f8faff', borderBottom: '2px solid #e8eef7' }}>
                  <th style={thStyle}>#</th>
                  <th style={thStyle}>Workflow</th>
                  <th style={thStyle}>Document</th>
                  <th style={thStyle}>Initiated By</th>
                  <th style={thStyle}>Assigned On</th>
                  <th style={{ ...thStyle, textAlign: 'center' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((row, index) => (
                  <tr
                    key={row.instanceId ?? index}
                    style={{ backgroundColor: index % 2 === 0 ? '#fff' : '#fafbff', transition: 'background 0.15s' }}
                    onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#f0f4ff')}
                    onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = index % 2 === 0 ? '#fff' : '#fafbff')}
                  >
                    <td style={{ ...tdStyle, color: '#94a3b8', width: 40 }}>{index + 1}</td>
                    <td style={{ ...tdStyle, fontWeight: 600, color: '#132840' }}>{row.workFlowName || '—'}</td>
                    <td style={{ ...tdStyle, color: brand.textSecondary }}>{row.documentName || '—'}</td>
                    <td style={tdStyle}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div style={{ width: 28, height: 28, borderRadius: '50%', background: '#e8eef7', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                          <i className="fa-solid fa-user" style={{ fontSize: 11, color: brand.primary }} />
                        </div>
                        <span>{row.initiatedBy || '—'}</span>
                      </div>
                    </td>
                    <td style={{ ...tdStyle, fontSize: 13, color: brand.textSecondary }}>{formatDateTime(row.createdOn)}</td>
                    <td style={{ ...tdStyle, textAlign: 'center' }}>
                      <div style={{ display: 'flex', gap: 6, justifyContent: 'center' }}>
                        <button
                          onClick={() => navigate(`/tableviewrender?instanceId=${row.instanceId}`)}
                          style={approveBtn}
                          title="Approve"
                        >
                          <i className="fa-solid fa-circle-check" style={{ marginRight: 5 }} />
                          Approve
                        </button>
                        <button
                          onClick={() => openTimeline(row.workFlowInstanceId)}
                          style={timelineBtn}
                          title="Timeline"
                        >
                          <i className="fa-solid fa-timeline" style={{ marginRight: 5 }} />
                          Timeline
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

      {/* Timeline Dialog */}
      {timelineDialog && (
        <div style={backdropStyle} onClick={(e) => { if (e.target === e.currentTarget) setTimelineDialog(false) }}>
          <div className="ap-timeline-dialog" style={{ ...dialogBoxStyle, width: 480, maxHeight: '80vh', display: 'flex', flexDirection: 'column' }}>
            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16, flexShrink: 0 }}>
              <h3 style={{ margin: 0, color: brand.primary, fontSize: 17 }}>
                <i className="fa-solid fa-timeline" style={{ marginRight: 8 }} />
                Workflow Timeline
              </h3>
              <button onClick={() => setTimelineDialog(false)} style={iconBtnStyle}>
                <i className="fa-solid fa-xmark" />
              </button>
            </div>

            {/* Body */}
            <div style={{ overflowY: 'auto', flex: 1 }}>
              {timelineLoading ? (
                <div style={{ textAlign: 'center', padding: 40, color: brand.textSecondary }}>
                  <i className="fa-solid fa-circle-notch fa-spin" style={{ fontSize: 28, marginBottom: 10, display: 'block' }} />
                  Loading timeline…
                </div>
              ) : timelineError ? (
                <div style={{ textAlign: 'center', padding: 32, color: brand.error }}>
                  <i className="fa-solid fa-triangle-exclamation" style={{ fontSize: 28, marginBottom: 10, display: 'block' }} />
                  {timelineError}
                </div>
              ) : !timelineData?.length ? (
                <div style={{ textAlign: 'center', padding: 32, color: brand.textSecondary }}>
                  <i className="fa-solid fa-inbox" style={{ fontSize: 28, marginBottom: 10, display: 'block' }} />
                  No timeline history found.
                </div>
              ) : (
                <div style={{ paddingRight: 4 }}>
                  {timelineData.map((item, i) => (
                    <div key={i} style={{ display: 'flex', gap: 14, marginBottom: 4 }}>
                      {/* Line + dot */}
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flexShrink: 0 }}>
                        <div style={{
                          width: 14, height: 14, borderRadius: '50%', flexShrink: 0, marginTop: 4,
                          backgroundColor: statusColor(item.stepStatus),
                          boxShadow: `0 0 0 3px ${statusBg(item.stepStatus)}`,
                        }} />
                        {i < timelineData.length - 1 && (
                          <div style={{ width: 2, flex: 1, backgroundColor: '#e2e8f0', marginTop: 4 }} />
                        )}
                      </div>
                      {/* Card */}
                      <div style={{
                        flex: 1, borderRadius: 10, padding: '12px 14px', marginBottom: 12,
                        backgroundColor: statusBg(item.stepStatus),
                        border: `1px solid ${statusColor(item.stepStatus)}30`,
                        boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
                      }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                          <span style={{ fontWeight: 700, fontSize: 13.5, color: '#1e293b' }}>{item.stepName}</span>
                          <span style={{
                            fontSize: 11, fontWeight: 600, padding: '2px 10px', borderRadius: 20,
                            backgroundColor: statusColor(item.stepStatus), color: '#fff',
                          }}>
                            {statusLabel(item.stepStatus)}
                          </span>
                        </div>
                        <div style={{ fontSize: 12, color: '#64748b', lineHeight: 1.8 }}>
                          <div><b>Started:</b> {item.stepStartedOn || '—'}</div>
                          {item.actionTime && <>
                            <div><b>Action By:</b> {item.actionBy || '—'}</div>
                            <div><b>Action Time:</b> {item.actionTime}</div>
                            <div><b>Action:</b> {statusLabel(item.actionStatus)}</div>
                          </>}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Footer */}
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 12, flexShrink: 0 }}>
              <button onClick={() => setTimelineDialog(false)} style={primaryBtnStyle}>Close</button>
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
  marginTop: 20,
}

const centerStyle: React.CSSProperties = {
  padding: 48,
  textAlign: 'center',
  color: brand.textSecondary,
  fontSize: 15,
}

const thStyle: React.CSSProperties = {
  padding: '12px 16px',
  textAlign: 'left',
  color: '#475569',
  fontWeight: 600,
  fontSize: 12,
  whiteSpace: 'nowrap',
  textTransform: 'uppercase',
  letterSpacing: '0.4px',
}

const tdStyle: React.CSSProperties = {
  padding: '11px 16px',
  fontSize: 14,
  color: brand.textPrimary,
  borderBottom: '1px solid #eee',
}

const refreshBtnStyle: React.CSSProperties = {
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

const approveBtn: React.CSSProperties = {
  padding: '5px 13px',
  backgroundColor: '#27714b',
  color: '#fff',
  border: 'none',
  borderRadius: 6,
  fontSize: 12,
  fontWeight: 600,
  cursor: 'pointer',
  display: 'inline-flex',
  alignItems: 'center',
  whiteSpace: 'nowrap',
}

const timelineBtn: React.CSSProperties = {
  padding: '5px 13px',
  backgroundColor: '#1a5276',
  color: '#fff',
  border: 'none',
  borderRadius: 6,
  fontSize: 12,
  fontWeight: 600,
  cursor: 'pointer',
  display: 'inline-flex',
  alignItems: 'center',
  whiteSpace: 'nowrap',
}


const clearBtnStyle: React.CSSProperties = {
  background: 'none',
  border: 'none',
  cursor: 'pointer',
  color: brand.textSecondary,
  padding: 4,
}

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

const dialogBoxStyle: React.CSSProperties = {
  backgroundColor: '#fff',
  borderRadius: 12,
  padding: 24,
  width: 360,
  boxShadow: '0 8px 32px rgba(0,0,0,0.18)',
}

const primaryBtnStyle: React.CSSProperties = {
  padding: '8px 24px',
  backgroundColor: brand.primary,
  color: '#fff',
  border: 'none',
  borderRadius: 6,
  fontSize: 14,
  fontWeight: 600,
  cursor: 'pointer',
}

const iconBtnStyle: React.CSSProperties = {
  background: 'none',
  border: 'none',
  cursor: 'pointer',
  color: brand.textSecondary,
  fontSize: 18,
  padding: 4,
  display: 'flex',
  alignItems: 'center',
}
