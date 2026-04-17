import React, { useEffect, useState } from 'react'
import { brand } from '../theme/colors'
import { UserApi, UserRolesApi, RolesApi } from '../services/Api'
import { AllUserData, UserRole } from '../types/UserData'
import { useAlert } from '../context/AlertContext'
import { useData } from '../context/DataProvider'

type DialogMode = 'add' | 'edit'

const ApplicationId = import.meta.env.VITE_APP_ID;

const INITIAL_FORM: AllUserData = {
  applicationId: ApplicationId,
  identityCode: '',
  username: '',
  name: '',
  userType: '',
  password: '',
  email: '',
  mobileNo: '',
  profile: '',
  role: '',
  access: '',
  permissions: '',
  isUserPermission: false,
  changePassword: false,
  createdBy: '',
  lastUpdatedBy: '',
  lastLogin: '',
  status: 0,
}

export default function UserScreen() {
  const [users, setUsers] = useState<AllUserData[]>([])
  const [roleMap, setRoleMap] = useState<Record<string, string>>({})
  const [roles, setRoles] = useState<UserRole[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [dialogOpen, setDialogOpen] = useState(false)
  const [dialogMode, setDialogMode] = useState<DialogMode>('add')
  const [selectedUser, setSelectedUser] = useState<AllUserData | null>(null)
  const [form, setForm] = useState<AllUserData>(INITIAL_FORM)
  const [saving, setSaving] = useState(false)

  const [deleteTarget, setDeleteTarget] = useState<AllUserData | null>(null)
  const [deleting, setDeleting] = useState(false)

  const { showAlert } = useAlert()
  const { currentUser } = useData();
  

  const fetchUsers = async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await UserApi.getAll()
      const users: AllUserData[] = (data ?? []).map((u) => ({ ...INITIAL_FORM, ...u }))
      setUsers(users)

      // Resolve unique role IDs → role names in parallel
      const uniqueRoleIds = [...new Set(users.map((u) => u.role).filter(Boolean))]
      const entries = await Promise.all(
        uniqueRoleIds.map(async (roleId) => {
          try {
            const roleData = await UserRolesApi.getByRoleId(roleId)
            return [roleId, roleData?.role ?? roleId] as const
          } catch {
            return [roleId, roleId] as const
          }
        })
      )
      setRoleMap(Object.fromEntries(entries))
    } catch {
      setError('Failed to load users. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchUsers()
    RolesApi.getAll().then((data: UserRole[]) => setRoles(data ?? [])).catch(() => {})
  }, [])

  const openAdd = () => {
    setDialogMode('add')
    setSelectedUser(null)
    setForm(INITIAL_FORM)
    setDialogOpen(true)
  }

  const openEdit = (user: AllUserData) => {
    setDialogMode('edit')
    setSelectedUser(user)
    setForm({
      ...user,
      role: roles.find((r) => r.role === (roleMap[user.role] ?? user.role))?.id ?? user.role,
      userType: user.userType || '',
    })
    setDialogOpen(true)
  }

  const handleFormChange = (field: keyof AllUserData, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }))
  }

  const handleCheckboxChange = (field: keyof AllUserData, checked: boolean) => {
    setForm((prev) => ({ ...prev, [field]: checked }))
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      const payload: AllUserData = dialogMode === 'edit' && selectedUser
        ? { ...selectedUser, ...form }
        : { ...INITIAL_FORM, ...form }
      // TODO: wire up UserApi.create / UserApi.update once endpoints are available

      console.log(dialogMode === 'add' ? 'Creating user:' : 'Updating user:', JSON.stringify(payload))

      const res = await UserApi.post(payload);

      console.log(res);
      

      if (res) {
        showAlert(`User ${dialogMode === 'add' ? 'created' : 'updated'} successfully.`, 'success')
        setDialogOpen(false)
      }
      await fetchUsers();

    } catch {
      showAlert('Failed to save user. Please try again.', 'error')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      // TODO: wire up UserApi.delete once endpoint is available
      console.log('Deleting user:', deleteTarget.id)
      const res = await UserApi.post({ ...deleteTarget, status: 1 }); // Soft delete by setting status to 1 (Inactive)

      if (res.status === 200) {
        showAlert('User deleted successfully.', 'success')
        setDeleteTarget(null)
      }
      await fetchUsers()
    } finally {
      setDeleting(false)
    }
  }

  const statusLabel = (status?: number) => {
    if (status === 0) return <Badge color="#6cbb3d">Active</Badge>
    if (status === 1) return <Badge color="#ff5252">Inactive</Badge>
    return <Badge color="#9e9e9e">—</Badge>
  }

  return (
    <div style={{ padding: 24 }}>
      {/* ── Page header ── */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: brand.primary }}>
            User Management
          </h2>
          <p style={{ margin: '4px 0 0', fontSize: 14, color: brand.textSecondary }}>
            Manage application users
          </p>
        </div>

        <button onClick={openAdd} style={addBtnStyle}>
          <i className="fa-solid fa-plus" style={{ marginRight: 8 }} />
          Add User
        </button>
      </div>

      {/* ── Table card ── */}
      <div style={{
        backgroundColor: '#fff',
        borderRadius: 10,
        boxShadow: '0 2px 10px rgba(0,0,0,0.08)',
        overflow: 'hidden',
      }}>
        {loading ? (
          <div style={centerStyle}>
            <i className="fa-solid fa-circle-notch fa-spin" style={{ fontSize: 28, marginBottom: 12, display: 'block' }} />
            Loading users…
          </div>
        ) : error ? (
          <div style={{ ...centerStyle, color: brand.error }}>
            <i className="fa-solid fa-triangle-exclamation" style={{ fontSize: 28, marginBottom: 12, display: 'block' }} />
            {error}
          </div>
        ) : users.length === 0 ? (
          <div style={centerStyle}>
            <i className="fa-solid fa-users" style={{ fontSize: 28, marginBottom: 12, display: 'block' }} />
            No users found.
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ backgroundColor: brand.primary }}>
                  <th style={thStyle}>#</th>
                  <th style={thStyle}>Name</th>
                  <th style={thStyle}>Username</th>
                  <th style={thStyle}>Email</th>
                  <th style={thStyle}>Mobile</th>
                  <th style={thStyle}>User Type</th>
                  <th style={thStyle}>Role</th>
                  <th style={thStyle}>Created By</th>
                  <th style={thStyle}>Status</th>
                  <th style={{ ...thStyle, textAlign: 'center' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user, index) => (
                  <tr
                    key={user.id ?? index}
                    style={{ backgroundColor: index % 2 === 0 ? '#fff' : '#f9fbff' }}
                    onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#eef5ff')}
                    onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = index % 2 === 0 ? '#fff' : '#f9fbff')}
                  >
                    <td style={tdStyle}>{index + 1}</td>
                    <td style={{ ...tdStyle, fontWeight: 600 }}>{user.name}</td>
                    <td style={tdStyle}>{user.username}</td>
                    <td style={tdStyle}>{user.email}</td>
                    <td style={tdStyle}>{user.mobileNo}</td>
                    <td style={tdStyle}>{user.userType}</td>
                    <td style={tdStyle}>{roleMap[user.role] ?? user.role}</td>
                    <td style={tdStyle}>{user.createdBy}</td>
                    <td style={tdStyle}>{statusLabel(user.status)}</td>
                    <td style={{ ...tdStyle, textAlign: 'center' }}>
                      <div style={{ display: 'flex', gap: 8, justifyContent: 'center' }}>
                        <button onClick={() => openEdit(user)} style={editBtnStyle} title="Edit">
                          <i className="fa-solid fa-pen-to-square" style={{ marginRight: 5 }} />
                          Edit
                        </button>
                        <button onClick={() => setDeleteTarget(user)} style={deleteBtnStyle} title="Delete">
                          <i className="fa-solid fa-trash" style={{ marginRight: 5 }} />
                          Delete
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

      {/* ── Add / Edit Modal ── */}
      {dialogOpen && (
        <Modal
          title={dialogMode === 'add' ? 'Add User' : 'Edit User'}
          onClose={() => setDialogOpen(false)}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={rowStyle}>
              <FormField label="Name" required>
                <input
                  style={inputStyle}
                  value={form.name ?? ''}
                  onChange={(e) => handleFormChange('name', e.target.value)}
                  placeholder="Name"
                />
              </FormField>
              <FormField label="Username" required>
                <input
                  style={inputStyle}
                  value={form.username ?? ''}
                  onChange={(e) => handleFormChange('username', e.target.value)}
                  placeholder="Username"
                />
              </FormField>
            </div>
            <div style={rowStyle}>
              <FormField label="Password" required={dialogMode === 'add'}>
                <input
                  style={inputStyle}
                  type="password"
                  value={form.password ?? ''}
                  onChange={(e) => handleFormChange('password', e.target.value)}
                  placeholder={dialogMode === 'edit' ? 'Edit Password' : 'Password'}
                />
              </FormField>
              <FormField label="Email">
                <input
                  style={inputStyle}
                  type="email"
                  value={form.email ?? ''}
                  onChange={(e) => handleFormChange('email', e.target.value)}
                  placeholder="Email address"
                />
              </FormField>
            </div>
            <div style={rowStyle}>
              <FormField label="Mobile No.">
                <input
                  style={inputStyle}
                  value={form.mobileNo ?? ''}
                  onChange={(e) => handleFormChange('mobileNo', e.target.value)}
                  placeholder="Mobile number"
                />
              </FormField>
              <FormField label="User Type">
                <select
                  style={inputStyle}
                  value={form.userType ?? ''}
                  onChange={(e) => handleFormChange('userType', e.target.value)}
                >
                  <option value="">— Select User Type —</option>
                  <option value="AD">AD</option>
                  <option value="EXTERNAL">EXTERNAL</option>
                  <option value="APPLICATION">APPLICATION</option>
                </select>
              </FormField>
            </div>
            <div style={rowStyle}>
              <FormField label="Access Role">
                <input
                  style={inputStyle}
                  value={form.access ?? ''}
                  onChange={(e) => handleFormChange('access', e.target.value)}
                  placeholder="Access role"
                />
              </FormField>
              <FormField label="Role">
                <select
                  style={inputStyle}
                  value={form.role ?? ''}
                  onChange={(e) => handleFormChange('role', e.target.value)}
                >
                  <option value="">— Select Role —</option>
                  {roles.map((r) => (
                    <option key={r.id} value={r.id}>{r.role}</option>
                  ))}
                </select>
              </FormField>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <input
                id="chk-change-password"
                type="checkbox"
                checked={form.changePassword ?? false}
                onChange={(e) => handleCheckboxChange('changePassword', e.target.checked)}
                style={{ width: 16, height: 16, accentColor: brand.primary, cursor: 'pointer' }}
              />
              <label htmlFor="chk-change-password" style={{ fontSize: 14, color: brand.textPrimary, cursor: 'pointer', userSelect: 'none' }}>
                Change Password?
              </label>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, paddingTop: 8, borderTop: '1px solid #eee' }}>
              <button onClick={() => setDialogOpen(false)} style={cancelBtnStyle}>
                Cancel
              </button>
              <button onClick={handleSave} disabled={saving} style={saveBtnStyle}>
                {saving ? <i className="fa-solid fa-circle-notch fa-spin" style={{ marginRight: 6 }} /> : null}
                {dialogMode === 'add' ? 'Add User' : 'Save Changes'}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* ── Delete Confirmation Modal ── */}
      {deleteTarget && (
        <Modal title="Confirm Delete" onClose={() => setDeleteTarget(null)}>
          <div style={{ textAlign: 'center', padding: '8px 0 16px' }}>
            <i className="fa-solid fa-triangle-exclamation" style={{ fontSize: 40, color: brand.warning, marginBottom: 12, display: 'block' }} />
            <p style={{ margin: '0 0 6px', fontSize: 16, fontWeight: 600, color: brand.textPrimary }}>
              Delete user "{deleteTarget.name}"?
            </p>
            <p style={{ margin: 0, fontSize: 14, color: brand.textSecondary }}>
              This action cannot be undone.
            </p>
          </div>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 12, paddingTop: 8, borderTop: '1px solid #eee' }}>
            <button onClick={() => setDeleteTarget(null)} style={cancelBtnStyle}>
              Cancel
            </button>
            <button onClick={handleDelete} disabled={deleting} style={{ ...deleteBtnStyle, padding: '8px 20px', fontSize: 14 }}>
              {deleting ? <i className="fa-solid fa-circle-notch fa-spin" style={{ marginRight: 6 }} /> : null}
              Delete
            </button>
          </div>
        </Modal>
      )}
    </div>
  )
}

/* ── Sub-components ───────────────────────────────────────────────── */

function Badge({ color, children }: { color: string; children: React.ReactNode }) {
  return (
    <span style={{
      display: 'inline-block',
      padding: '3px 10px',
      borderRadius: 20,
      backgroundColor: color + '22',
      color,
      fontSize: 12,
      fontWeight: 600,
    }}>
      {children}
    </span>
  )
}

function FormField({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 5 }}>
      <label style={{ fontSize: 13, fontWeight: 600, color: brand.textSecondary }}>
        {label}{required && <span style={{ color: brand.error, marginLeft: 3 }}>*</span>}
      </label>
      {children}
    </div>
  )
}

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div
      style={{
        position: 'fixed', inset: 0, zIndex: 500,
        backgroundColor: 'rgba(0,0,0,0.45)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: 16,
      }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
    >
      <div style={{
        backgroundColor: '#fff',
        borderRadius: 14,
        width: '100%',
        maxWidth: 640,
        maxHeight: '90vh',
        display: 'flex',
        flexDirection: 'column',
        boxShadow: '0 8px 40px rgba(0,0,0,0.2)',
        overflow: 'hidden',
      }}>
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '16px 20px',
          borderBottom: '1px solid #eee',
          backgroundColor: brand.primary,
        }}>
          <span style={{ fontWeight: 700, fontSize: 16, color: '#fff' }}>{title}</span>
          <button
            onClick={onClose}
            style={{
              background: 'rgba(255,255,255,0.15)', border: 'none', color: '#fff',
              width: 32, height: 32, borderRadius: '50%',
              cursor: 'pointer', fontSize: 16,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}
          >
            <i className="fa-solid fa-xmark" />
          </button>
        </div>
        <div style={{ flex: 1, overflowY: 'auto', padding: 20 }}>
          {children}
        </div>
      </div>
    </div>
  )
}

/* ── Styles ───────────────────────────────────────────────────────── */

const thStyle: React.CSSProperties = {
  padding: '12px 16px', textAlign: 'left',
  color: '#fff', fontWeight: 600, fontSize: 13, whiteSpace: 'nowrap',
}

const tdStyle: React.CSSProperties = {
  padding: '11px 16px', fontSize: 14,
  color: brand.textPrimary, borderBottom: '1px solid #eee',
}

const centerStyle: React.CSSProperties = {
  padding: 40, textAlign: 'center', color: brand.textSecondary,
}

const rowStyle: React.CSSProperties = {
  display: 'flex', gap: 16,
}

const inputStyle: React.CSSProperties = {
  width: '100%', padding: '9px 12px', fontSize: 14,
  border: '1px solid #ddd', borderRadius: 8,
  outline: 'none', boxSizing: 'border-box',
  color: brand.textPrimary,
}

const addBtnStyle: React.CSSProperties = {
  display: 'flex', alignItems: 'center',
  padding: '10px 20px',
  backgroundColor: brand.primary,
  color: '#fff', border: 'none', borderRadius: 8,
  fontSize: 14, fontWeight: 600, cursor: 'pointer',
  boxShadow: '0 2px 8px rgba(3,82,131,0.3)',
}

const editBtnStyle: React.CSSProperties = {
  padding: '6px 12px', backgroundColor: brand.primary,
  color: '#fff', border: 'none', borderRadius: 6,
  fontSize: 13, cursor: 'pointer',
  display: 'inline-flex', alignItems: 'center',
}

const deleteBtnStyle: React.CSSProperties = {
  padding: '6px 12px', backgroundColor: '#ff5252',
  color: '#fff', border: 'none', borderRadius: 6,
  fontSize: 13, cursor: 'pointer',
  display: 'inline-flex', alignItems: 'center',
}

const saveBtnStyle: React.CSSProperties = {
  display: 'inline-flex', alignItems: 'center',
  padding: '9px 22px', backgroundColor: brand.primary,
  color: '#fff', border: 'none', borderRadius: 8,
  fontSize: 14, fontWeight: 600, cursor: 'pointer',
}

const cancelBtnStyle: React.CSSProperties = {
  padding: '9px 22px', backgroundColor: '#f5f5f5',
  color: brand.textSecondary, border: '1px solid #ddd', borderRadius: 8,
  fontSize: 14, cursor: 'pointer',
}
