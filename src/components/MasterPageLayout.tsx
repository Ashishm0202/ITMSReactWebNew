import React from 'react'
import { brand } from '../theme/colors'

/* ── Responsive CSS (inject once per page) ──────────────────────── */

export function MasterPageCss() {
  return (
    <style>{`
      .mp-page {
        padding: 24px 28px;
        background-color: #f0f4f9;
        min-height: 100vh;
        box-sizing: border-box;
      }
      .mp-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 22px;
        background: #fff;
        border-radius: 12px;
        padding: 18px 24px;
        box-shadow: 0 1px 4px rgba(0,0,0,0.07);
        border-left: 4px solid ${brand.primary};
        gap: 14px;
        flex-wrap: wrap;
      }
      .mp-header-left {
        display: flex;
        align-items: center;
        gap: 14px;
        flex: 1;
        min-width: 0;
      }
      .mp-header-btns {
        display: flex;
        gap: 10px;
        flex-wrap: wrap;
      }
      .mp-header-btn {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 10px 18px;
        color: #fff;
        border: none;
        border-radius: 8px;
        font-size: 13px;
        font-weight: 600;
        cursor: pointer;
        transition: opacity 0.15s;
        white-space: nowrap;
      }
      .mp-header-btn:hover { opacity: 0.88; }
      .mp-approval-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 20px;
        flex-wrap: wrap;
        gap: 12px;
      }
      .mp-approval-controls {
        display: flex;
        gap: 10px;
        align-items: center;
        flex-wrap: wrap;
      }
      /* table utility classes */
      .mp-table-wrap { overflow-x: auto; -webkit-overflow-scrolling: touch; }
      .mp-table { width: 100%; border-collapse: collapse; }
      .mp-hide-sm { /* visible by default */ }

      @media (max-width: 768px) {
        .mp-page { padding: 14px 12px; }
        .mp-header { padding: 14px 16px; gap: 10px; }
        .mp-header-left h2 { font-size: 16px !important; }
        .mp-header-btn { padding: 8px 12px; font-size: 12px; gap: 6px; }
        .mp-header-btns { gap: 8px; }
        .mp-hide-sm { display: none !important; }
        .mp-approval-controls { width: 100%; }
        .mp-approval-controls input { min-width: 0; width: 100%; }
        .ap-timeline-dialog { width: 95vw !important; }
      }

      @media (max-width: 480px) {
        .mp-page { padding: 10px 8px; }
        .mp-header { border-radius: 10px; }
        .mp-header-btn span.mp-btn-label { display: none; }
        .mp-header-btn { padding: 8px 10px; }
      }
    `}</style>
  )
}

/* ── Shared Modal ───────────────────────────────────────────────── */

export function Modal({ title, onClose, children, icon }: {
  title: string
  onClose: () => void
  children: React.ReactNode
  icon?: string
}) {
  return (
    <div
      style={{
        position: 'fixed', inset: 0, zIndex: 500,
        backgroundColor: 'rgba(0,16,64,0.55)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: 16, backdropFilter: 'blur(2px)',
      }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
    >
      <div style={{
        backgroundColor: '#fff', borderRadius: 16,
        width: '100%', maxWidth: 720, maxHeight: '92vh',
        display: 'flex', flexDirection: 'column',
        boxShadow: '0 24px 64px rgba(0,0,0,0.28)',
        overflow: 'hidden',
        margin: '0 4px',
      }}>
        {/* Header */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '18px 24px',
          background: `linear-gradient(135deg, ${brand.primaryDark} 0%, ${brand.primary} 100%)`,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {icon && (
              <div style={{
                width: 34, height: 34, borderRadius: 8,
                backgroundColor: 'rgba(255,255,255,0.15)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <i className={`fa-solid ${icon}`} style={{ color: '#fff', fontSize: 15 }} />
              </div>
            )}
            <span style={{ fontWeight: 700, fontSize: 16, color: '#fff' }}>{title}</span>
          </div>
          <button
            onClick={onClose}
            style={{
              background: 'rgba(255,255,255,0.15)', border: '1px solid rgba(255,255,255,0.2)',
              color: '#fff', width: 32, height: 32, borderRadius: 8,
              cursor: 'pointer', fontSize: 15,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              transition: 'background 0.15s',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(255,255,255,0.25)')}
            onMouseLeave={(e) => (e.currentTarget.style.background = 'rgba(255,255,255,0.15)')}
          >
            <i className="fa-solid fa-xmark" />
          </button>
        </div>
        {/* Body */}
        <div style={{ flex: 1, overflowY: 'auto', padding: 24 }}>
          {children}
        </div>
      </div>
    </div>
  )
}

/* ── Status badge ───────────────────────────────────────────────── */

export function StatusBadge({ status }: { status?: number }) {
  const cfg: Record<number, { label: string; color: string; bg: string; dot: string }> = {
    0: { label: 'Pending',  color: '#92400e', bg: '#fef3c7', dot: '#f59e0b' },
    1: { label: 'Approved', color: '#065f46', bg: '#d1fae5', dot: '#10b981' },
    2: { label: 'Rejected', color: '#7f1d1d', bg: '#fee2e2', dot: '#ef4444' },
    3: { label: 'Inactive', color: '#374151', bg: '#f3f4f6', dot: '#9ca3af' },
  }
  const c = status != null ? (cfg[status] ?? { label: String(status), color: '#374151', bg: '#f3f4f6', dot: '#9ca3af' })
            : { label: '—', color: '#374151', bg: '#f3f4f6', dot: '#9ca3af' }
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 5,
      padding: '3px 10px', borderRadius: 20,
      fontSize: 12, fontWeight: 600, color: c.color, backgroundColor: c.bg,
    }}>
      <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: c.dot, flexShrink: 0 }} />
      {c.label}
    </span>
  )
}

/* ── Page header ────────────────────────────────────────────────── */

export function PageHeader({ icon, title, subtitle, children }: {
  icon: string
  title: string
  subtitle: string
  children?: React.ReactNode
}) {
  return (
    <div className="mp-header">
      <div className="mp-header-left">
        <div style={{
          width: 44, height: 44, borderRadius: 10,
          background: `linear-gradient(135deg, ${brand.primaryDark}, ${brand.primary})`,
          display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
        }}>
          <i className={`fa-solid ${icon}`} style={{ color: '#fff', fontSize: 18 }} />
        </div>
        <div style={{ minWidth: 0 }}>
          <h2 style={{ margin: 0, fontSize: 19, fontWeight: 700, color: brand.primaryDark, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{title}</h2>
          <p style={{ margin: '2px 0 0', fontSize: 13, color: brand.textSecondary }}>{subtitle}</p>
        </div>
      </div>
      <div className="mp-header-btns">{children}</div>
    </div>
  )
}

/* ── Header button ──────────────────────────────────────────────── */

export function HeaderBtn({ label, icon, onClick, color = brand.primary }: {
  label: string
  icon: string
  onClick: () => void
  color?: string
}) {
  return (
    <button
      onClick={onClick}
      className="mp-header-btn"
      style={{ backgroundColor: color, boxShadow: `0 2px 8px ${color}55` }}
      title={label}
    >
      <i className={`fa-solid ${icon}`} />
      <span className="mp-btn-label">{label}</span>
    </button>
  )
}

/* ── Table container ────────────────────────────────────────────── */

export function TableCard({ loading, error, empty, emptyIcon, emptyText, children }: {
  loading?: boolean
  error?: string | null
  empty?: boolean
  emptyIcon?: string
  emptyText?: string
  children: React.ReactNode
}) {
  if (loading) return (
    <div style={centeredState}>
      <i className="fa-solid fa-circle-notch fa-spin" style={{ fontSize: 32, color: brand.primary, marginBottom: 12, display: 'block' }} />
      <span style={{ color: brand.textSecondary, fontSize: 14 }}>Loading…</span>
    </div>
  )
  if (error) return (
    <div style={centeredState}>
      <div style={{ width: 56, height: 56, borderRadius: '50%', backgroundColor: '#fee2e2', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 12px' }}>
        <i className="fa-solid fa-triangle-exclamation" style={{ fontSize: 24, color: brand.error }} />
      </div>
      <span style={{ color: brand.error, fontSize: 14 }}>{error}</span>
    </div>
  )
  if (empty) return (
    <div style={centeredState}>
      <div style={{ width: 56, height: 56, borderRadius: '50%', backgroundColor: '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 12px' }}>
        <i className={`fa-solid ${emptyIcon ?? 'fa-inbox'}`} style={{ fontSize: 24, color: '#94a3b8' }} />
      </div>
      <span style={{ color: brand.textSecondary, fontSize: 14 }}>{emptyText ?? 'No records found.'}</span>
    </div>
  )
  return <>{children}</>
}

const centeredState: React.CSSProperties = {
  padding: '56px 24px', textAlign: 'center',
  backgroundColor: '#fff', borderRadius: 12,
  boxShadow: '0 1px 4px rgba(0,0,0,0.07)',
}

/* ── Shared table styles ────────────────────────────────────────── */

export const thStyle: React.CSSProperties = {
  padding: '13px 16px', textAlign: 'left',
  color: '#fff', fontWeight: 600, fontSize: 13, whiteSpace: 'nowrap',
  borderBottom: '2px solid rgba(255,255,255,0.15)',
}

export const tdStyle: React.CSSProperties = {
  padding: '12px 16px', fontSize: 13.5,
  color: '#1a1a2e', borderBottom: '1px solid #f1f5f9',
  verticalAlign: 'middle',
}

export const actionBtnStyle = (color: string): React.CSSProperties => ({
  display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 5,
  padding: '6px 14px', borderRadius: 6,
  border: `1.5px solid ${color}33`,
  backgroundColor: `${color}10`,
  color, fontSize: 12.5, fontWeight: 600, cursor: 'pointer',
  transition: 'background 0.15s, border-color 0.15s',
  whiteSpace: 'nowrap',
  lineHeight: 1,
  height: 30,
})

/* ── Delete confirmation dialog ─────────────────────────────────── */

export function DeleteConfirm({ name, deleting, onConfirm, onCancel }: {
  name: string
  deleting: boolean
  onConfirm: () => void
  onCancel: () => void
}) {
  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 600,
      backgroundColor: 'rgba(0,16,64,0.55)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      backdropFilter: 'blur(2px)',
    }}>
      <div style={{
        backgroundColor: '#fff', borderRadius: 16, padding: '32px 32px 28px',
        maxWidth: 400, width: '90%', boxShadow: '0 24px 64px rgba(0,0,0,0.28)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 18 }}>
          <div style={{
            width: 48, height: 48, borderRadius: 12,
            backgroundColor: '#fee2e2', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
          }}>
            <i className="fa-solid fa-triangle-exclamation" style={{ color: '#dc2626', fontSize: 22 }} />
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: 16, color: '#1a1a2e' }}>Confirm Delete</div>
            <div style={{ fontSize: 12.5, color: '#64748b', marginTop: 2 }}>This action cannot be undone.</div>
          </div>
        </div>
        <p style={{ fontSize: 14, color: '#374151', margin: '0 0 24px', lineHeight: 1.6 }}>
          Are you sure you want to delete <strong>"{name}"</strong>?
        </p>
        <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
          <button
            onClick={onCancel}
            disabled={deleting}
            style={{ padding: '9px 20px', borderRadius: 8, border: '1px solid #e2e8f0', backgroundColor: '#fff', fontSize: 13.5, cursor: 'pointer', fontWeight: 500 }}
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={deleting}
            style={{
              padding: '9px 20px', borderRadius: 8, border: 'none',
              backgroundColor: '#dc2626', color: '#fff',
              fontSize: 13.5, fontWeight: 700, cursor: 'pointer',
              display: 'flex', alignItems: 'center', gap: 6,
            }}
          >
            {deleting ? <><i className="fa-solid fa-circle-notch fa-spin" />Deleting…</> : <><i className="fa-solid fa-trash" />Delete</>}
          </button>
        </div>
      </div>
    </div>
  )
}
