import { useCallback, useEffect, useMemo, useState } from 'react'
import { brand } from '../theme/colors'
import {
  Modal, PageHeader, HeaderBtn, TableCard,
  MasterPageCss, thStyle, tdStyle, actionBtnStyle,
} from '../components/MasterPageLayout'
import UserForm from '../pages/UserForm'
import UserService from '../services/UserService'
import type { UserM } from '../Models/UserM'

/* ── Status badge (0=Active, 1=Inactive) ───────────────────────────── */

function UserStatusBadge({ status }: { status?: number }) {
  const isActive = status === 0
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 5,
      padding: '3px 10px', borderRadius: 20,
      fontSize: 12, fontWeight: 600,
      color:           isActive ? '#065f46' : '#7f1d1d',
      backgroundColor: isActive ? '#d1fae5' : '#fee2e2',
    }}>
      <span style={{
        width: 6, height: 6, borderRadius: '50%', flexShrink: 0,
        backgroundColor: isActive ? '#10b981' : '#ef4444',
      }} />
      {isActive ? 'Active' : 'Inactive'}
    </span>
  )
}

/* ── Status-toggle confirmation dialog ─────────────────────────────── */

function StatusConfirm({
  user, onConfirm, onCancel, saving,
}: {
  user: UserM
  onConfirm: () => void
  onCancel: () => void
  saving: boolean
}) {
  const willDeactivate = user.status === 0
  const color = willDeactivate ? '#dc2626' : '#059669'
  const icon  = willDeactivate ? 'fa-user-slash' : 'fa-user-check'
  const label = willDeactivate ? 'Deactivate' : 'Activate'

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
            width: 48, height: 48, borderRadius: 12, flexShrink: 0,
            backgroundColor: willDeactivate ? '#fee2e2' : '#d1fae5',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <i className={`fa-solid ${icon}`} style={{ color, fontSize: 22 }} />
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: 16, color: '#1a1a2e' }}>
              {label} User?
            </div>
            <div style={{ fontSize: 12.5, color: '#64748b', marginTop: 2 }}>
              This action can be reverted later.
            </div>
          </div>
        </div>

        <p style={{ fontSize: 14, color: '#374151', margin: '0 0 24px', lineHeight: 1.6 }}>
          Are you sure you want to {label.toLowerCase()}{' '}
          <strong>"{user.name || user.username}"</strong>?
        </p>

        <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
          <button
            onClick={onCancel}
            disabled={saving}
            style={{ padding: '9px 20px', borderRadius: 8, border: '1px solid #e2e8f0', backgroundColor: '#fff', fontSize: 13.5, cursor: 'pointer', fontWeight: 500 }}
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={saving}
            style={{
              padding: '9px 20px', borderRadius: 8, border: 'none',
              backgroundColor: color, color: '#fff',
              fontSize: 13.5, fontWeight: 700, cursor: 'pointer',
              display: 'flex', alignItems: 'center', gap: 6,
            }}
          >
            {saving
              ? <><i className="fa-solid fa-circle-notch fa-spin" />Saving…</>
              : <><i className={`fa-solid ${icon}`} />{label}</>
            }
          </button>
        </div>
      </div>
    </div>
  )
}

/* ── Main component ────────────────────────────────────────────────── */

export default function UserList() {
  const [users,    setUsers]    = useState<UserM[]>([])
  const [loading,  setLoading]  = useState(false)
  const [search,   setSearch]   = useState('')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [selected,   setSelected]   = useState<UserM | null>(null)
  const [statusTarget, setStatusTarget] = useState<UserM | null>(null)
  const [savingStatus, setSavingStatus] = useState(false)

  const fetchUsers = useCallback(async () => {
    setLoading(true)
    try {
      const data = await UserService.getAll()
      setUsers(data)
      console.log('Fetched users:', data)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchUsers() }, [fetchUsers])

  const filtered = useMemo(() => {
    const q = search.toLowerCase()
    return users.filter((u) =>
      (u.username ?? '').toLowerCase().includes(q) ||
      (u.name     ?? '').toLowerCase().includes(q) ||
      (u.email    ?? '').toLowerCase().includes(q) ||
      (u.mobileNo ?? '').toLowerCase().includes(q)
    )
  }, [users, search])

  const openAdd  = () => { setSelected({});     setDialogOpen(true) }
  const openEdit = (u: UserM) => { setSelected({ ...u }); setDialogOpen(true) }

  const handleSave = (saved: UserM) => {
    setUsers((prev) => {
      const idx = prev.findIndex((u) => u.id === saved.id)
      return idx >= 0 ? prev.map((u, i) => (i === idx ? saved : u)) : [saved, ...prev]
    })
    setDialogOpen(false)
  }

  const handleConfirmStatus = async () => {
    if (!statusTarget?.id) return
    setSavingStatus(true)
    try {
      const updated = { ...statusTarget, status: statusTarget.status === 0 ? 1 : 0 }
      const ok = await UserService.save(updated)
      if (ok) fetchUsers()
    } finally {
      setSavingStatus(false)
      setStatusTarget(null)
    }
  }

  return (
    <div className="mp-page">
      <MasterPageCss />

      <PageHeader
        icon="fa-users"
        title="User List"
        subtitle={`${users.length} user${users.length !== 1 ? 's' : ''} registered`}
      >
        <HeaderBtn label="Refresh" icon="fa-rotate-right" onClick={fetchUsers} color="#475569" />
        <HeaderBtn label="Add User" icon="fa-user-plus" onClick={openAdd} />
      </PageHeader>

      {/* Search bar */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        marginBottom: 16, gap: 12, flexWrap: 'wrap',
      }}>
        <span style={{ fontSize: 13, color: brand.textSecondary }}>
          Showing <strong>{filtered.length}</strong> of <strong>{users.length}</strong> users
        </span>
        <div style={{ position: 'relative' }}>
          <i className="fa-solid fa-magnifying-glass" style={{
            position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)',
            color: '#94a3b8', fontSize: 13,
          }} />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, email, mobile…"
            style={{
              paddingLeft: 36, paddingRight: 12, paddingTop: 9, paddingBottom: 9,
              fontSize: 13.5, border: '1px solid #e2e8f0', borderRadius: 8,
              outline: 'none', width: 260, color: '#1a1a2e', backgroundColor: '#fff',
              boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
            }}
          />
        </div>
      </div>

      {/* Table */}
      <div style={{ backgroundColor: '#fff', borderRadius: 12, boxShadow: '0 1px 4px rgba(0,0,0,0.07)', overflow: 'hidden' }}>
        <TableCard
          loading={loading}
          empty={!loading && filtered.length === 0}
          emptyIcon="fa-users"
          emptyText={search ? 'No users match your search.' : 'No users found.'}
        >
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: `linear-gradient(90deg, ${brand.primaryDark}, ${brand.primary})` }}>
                  <th style={thStyle} className="mp-hide-sm">#</th>
                  <th style={thStyle}>Username</th>
                  <th style={thStyle} className="mp-hide-sm">Full Name</th>
                  <th style={thStyle}>Email</th>
                  <th style={thStyle} className="mp-hide-sm">Mobile</th>
                  <th style={thStyle} className="mp-hide-sm">Type</th>
                  <th style={thStyle}>Status</th>
                  <th style={{ ...thStyle, textAlign: 'center' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((user, index) => (
                  <tr
                    key={user.id ?? index}
                    style={{ backgroundColor: index % 2 === 0 ? '#fff' : '#fafbff' }}
                    onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#f0f4ff')}
                    onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = index % 2 === 0 ? '#fff' : '#fafbff')}
                  >
                    <td style={{ ...tdStyle, color: '#94a3b8', width: 48 }} className="mp-hide-sm">
                      {index + 1}
                    </td>
                    <td style={{ ...tdStyle, fontWeight: 600, color: brand.primaryDark }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div style={{
                          width: 30, height: 30, borderRadius: '50%', flexShrink: 0,
                          background: `linear-gradient(135deg, ${brand.primaryDark}, ${brand.primary})`,
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          color: '#fff', fontWeight: 700, fontSize: 12,
                        }}>
                          {(user.name || user.username || 'U').charAt(0).toUpperCase()}
                        </div>
                        {user.username}
                      </div>
                    </td>
                    <td style={tdStyle} className="mp-hide-sm">{user.name || '—'}</td>
                    <td style={tdStyle}>{user.email || '—'}</td>
                    <td style={tdStyle} className="mp-hide-sm">{user.mobileNo || '—'}</td>
                    <td style={tdStyle} className="mp-hide-sm">
                      {user.userType ? (
                        <span style={{
                          display: 'inline-block', padding: '2px 8px', borderRadius: 4,
                          fontSize: 11.5, fontWeight: 600, backgroundColor: '#f1f5f9', color: '#475569',
                          letterSpacing: 0.3,
                        }}>
                          {user.userType}
                        </span>
                      ) : '—'}
                    </td>
                    <td style={tdStyle}>
                      <UserStatusBadge status={user.status} />
                    </td>
                   
                    <td style={{ ...tdStyle, textAlign: 'center' }}>
                      <div style={{ display: 'flex', gap: 6, justifyContent: 'center', alignItems: 'center' }}>
                        <button
                          onClick={() => openEdit(user)}
                          style={actionBtnStyle(brand.primary)}
                          title="Edit"
                        >
                          <i className="fa-solid fa-pen-to-square" /> Edit
                        </button>
                        <button
                          onClick={() => setStatusTarget(user)}
                          style={actionBtnStyle(user.status === 0 ? '#dc2626' : '#059669')}
                          title={user.status === 0 ? 'Deactivate' : 'Activate'}
                        >
                          <i className={`fa-solid ${user.status === 0 ? 'fa-user-slash' : 'fa-user-check'}`} />
                          {user.status === 0 ? 'Deactivate' : 'Activate'}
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

      {/* Add / Edit dialog */}
      {dialogOpen && (
        <Modal
          title={selected?.id ? 'Edit User' : 'Add User'}
          icon={selected?.id ? 'fa-pen-to-square' : 'fa-user-plus'}
          onClose={() => setDialogOpen(false)}
        >
          <UserForm
            user={selected ?? {}}
            onSave={handleSave}
            onCancel={() => setDialogOpen(false)}
          />
        </Modal>
      )}

      {/* Activate / Deactivate confirmation */}
      {statusTarget && (
        <StatusConfirm
          user={statusTarget}
          saving={savingStatus}
          onConfirm={handleConfirmStatus}
          onCancel={() => setStatusTarget(null)}
        />
      )}
    </div>
  )
}
