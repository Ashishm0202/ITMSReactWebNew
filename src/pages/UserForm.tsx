import React, { useEffect, useRef, useState } from 'react'
import { brand } from '../theme/colors'
import type { UserM } from '../Models/UserM'
import type { RoleM } from '../Models/RoleM'
import UserService from '../services/UserService'

/* ── Design tokens ──────────────────────────────────────────────────── */

const T = {
  border:      '#e2e8f0',
  bg:          '#f8fafc',
  text:        '#1a1a2e',
  muted:       '#64748b',
  inputRadius: 8,
  sectionRadius: 10,
}

/* ── Shared input style ─────────────────────────────────────────────── */

const inputStyle = (hasIcon = false, disabled = false): React.CSSProperties => ({
  width: '100%',
  border: `1px solid ${T.border}`,
  borderRadius: T.inputRadius,
  padding: hasIcon ? '9px 12px 9px 36px' : '9px 12px',
  fontSize: 13.5,
  color: T.text,
  backgroundColor: disabled ? '#f1f5f9' : '#fff',
  outline: 'none',
  boxSizing: 'border-box',
  transition: 'border-color 0.15s, box-shadow 0.15s',
  opacity: disabled ? 0.7 : 1,
})

const labelStyle: React.CSSProperties = {
  display: 'block',
  fontSize: 11,
  fontWeight: 700,
  color: T.muted,
  textTransform: 'uppercase',
  letterSpacing: '0.06em',
  marginBottom: 6,
}

/* ── Section wrapper ────────────────────────────────────────────────── */

function Section({ icon, title, children }: {
  icon: string
  title: string
  children: React.ReactNode
}) {
  return (
    <div style={{ border: `1px solid ${T.border}`, borderRadius: T.sectionRadius }}>
      {/* Section header */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: 8,
        padding: '10px 14px',
        backgroundColor: T.bg,
        borderBottom: `1px solid ${T.border}`,
        borderRadius: `${T.sectionRadius}px ${T.sectionRadius}px 0 0`,
      }}>
        <div style={{
          width: 26, height: 26, borderRadius: 6,
          background: `linear-gradient(135deg, ${brand.primaryDark}, ${brand.primary})`,
          display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
        }}>
          <i className={`fa-solid ${icon}`} style={{ color: '#fff', fontSize: 11 }} />
        </div>
        <span style={{ fontSize: 12, fontWeight: 700, color: brand.primaryDark, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          {title}
        </span>
      </div>
      {/* Section body — no overflow:hidden so autocomplete dropdowns are not clipped */}
      <div style={{ padding: '16px 14px', display: 'flex', flexDirection: 'column', gap: 14 }}>
        {children}
      </div>
    </div>
  )
}

/* ── Field wrapper ──────────────────────────────────────────────────── */

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label style={labelStyle}>{label}</label>
      {children}
    </div>
  )
}

/* ── Icon input ─────────────────────────────────────────────────────── */

function IconInput({ icon, disabled, style: extra, ...props }: React.InputHTMLAttributes<HTMLInputElement> & { icon: string }) {
  const [focused, setFocused] = useState(false)
  return (
    <div style={{ position: 'relative' }}>
      <i className={`fa-solid ${icon}`} style={{
        position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)',
        color: focused ? brand.primary : '#94a3b8', fontSize: 13, pointerEvents: 'none',
        transition: 'color 0.15s',
      }} />
      <input
        {...props}
        disabled={disabled}
        style={{
          ...inputStyle(true, disabled),
          ...(focused ? { borderColor: brand.primary, boxShadow: `0 0 0 3px ${brand.primary}22` } : {}),
          ...extra,
        }}
        onFocus={(e) => { setFocused(true); props.onFocus?.(e) }}
        onBlur={(e)  => { setFocused(false); props.onBlur?.(e) }}
      />
    </div>
  )
}

/* ── Select ─────────────────────────────────────────────────────────── */

function StyledSelect({ children, ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  const [focused, setFocused] = useState(false)
  return (
    <div style={{ position: 'relative' }}>
      <select
        {...props}
        style={{
          ...inputStyle(false),
          appearance: 'none',
          paddingRight: 32,
          cursor: 'pointer',
          ...(focused ? { borderColor: brand.primary, boxShadow: `0 0 0 3px ${brand.primary}22` } : {}),
        }}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
      >
        {children}
      </select>
      <i className="fa-solid fa-chevron-down" style={{
        position: 'absolute', right: 11, top: '50%', transform: 'translateY(-50%)',
        color: '#94a3b8', fontSize: 11, pointerEvents: 'none',
      }} />
    </div>
  )
}

/* ── Autocomplete ───────────────────────────────────────────────────── */

interface AutocompleteProps<T> {
  label: string
  icon: string
  value: T | null
  toDisplay: (item: T) => string
  search: (q: string) => T[]
  onSelect: (item: T | null) => void
  renderItem: (item: T) => React.ReactNode
  placeholder?: string
}

function Autocomplete<T extends { id: string }>({
  label, icon, value, toDisplay, search, onSelect, renderItem, placeholder,
}: AutocompleteProps<T>) {
  const [inputText, setInputText] = useState(value ? toDisplay(value) : '')
  const [open, setOpen] = useState(false)
  const [focused, setFocused] = useState(false)
  const valueRef = useRef(value)
  useEffect(() => { valueRef.current = value }, [value])
  useEffect(() => { setInputText(value ? toDisplay(value) : '') }, [value?.id])

  const filtered = search(inputText)

  return (
    <Field label={label}>
      <div style={{ position: 'relative' }}>
        <i className={`fa-solid ${icon}`} style={{
          position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)',
          color: focused ? brand.primary : '#94a3b8', fontSize: 13, pointerEvents: 'none',
          transition: 'color 0.15s',
        }} />
        <input
          value={inputText}
          onChange={(e) => { setInputText(e.target.value); setOpen(true); if (!e.target.value) onSelect(null) }}
          onFocus={() => { setFocused(true); setOpen(true) }}
          onBlur={() => {
            setFocused(false)
            setTimeout(() => {
              setOpen(false)
              setInputText(valueRef.current ? toDisplay(valueRef.current) : '')
            }, 150)
          }}
          placeholder={placeholder ?? `Search ${label.toLowerCase()}…`}
          style={{
            ...inputStyle(true),
            paddingRight: 36,
            ...(focused ? { borderColor: brand.primary, boxShadow: `0 0 0 3px ${brand.primary}22` } : {}),
          }}
        />
        <div style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', display: 'flex', gap: 4 }}>
          {value ? (
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => { onSelect(null); setInputText('') }}
              style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: 2, fontSize: 11 }}
            >
              <i className="fa-solid fa-xmark" />
            </button>
          ) : (
            <i className="fa-solid fa-chevron-down" style={{ color: '#94a3b8', fontSize: 10, pointerEvents: 'none' }} />
          )}
        </div>

        {open && filtered.length > 0 && (
          <div style={{
            position: 'absolute', zIndex: 30, width: '100%', marginTop: 4,
            backgroundColor: '#fff', border: `1px solid ${T.border}`,
            borderRadius: 10, boxShadow: '0 8px 24px rgba(0,0,0,0.12)',
            maxHeight: 200, overflowY: 'auto',
          }}>
            {filtered.map((item) => {
              const isSel = value?.id?.toLowerCase() === item.id?.toLowerCase()
              return (
                <div
                  key={item.id}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => { onSelect(item); setInputText(toDisplay(item)); setOpen(false) }}
                  style={{
                    padding: '10px 14px',
                    cursor: 'pointer',
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8,
                    borderLeft: `3px solid ${isSel ? brand.primary : 'transparent'}`,
                    backgroundColor: isSel ? `${brand.primary}0d` : 'transparent',
                    transition: 'background 0.12s',
                  }}
                  onMouseEnter={(e) => { if (!isSel) (e.currentTarget as HTMLDivElement).style.backgroundColor = '#f8fafc' }}
                  onMouseLeave={(e) => { (e.currentTarget as HTMLDivElement).style.backgroundColor = isSel ? `${brand.primary}0d` : 'transparent' }}
                >
                  <div style={{ flex: 1, minWidth: 0 }}>{renderItem(item)}</div>
                  {isSel && <i className="fa-solid fa-check" style={{ color: brand.primary, fontSize: 11, flexShrink: 0 }} />}
                </div>
              )
            })}
          </div>
        )}
        {open && inputText.length > 0 && filtered.length === 0 && (
          <div style={{
            position: 'absolute', zIndex: 30, width: '100%', marginTop: 4,
            backgroundColor: '#fff', border: `1px solid ${T.border}`,
            borderRadius: 10, boxShadow: '0 8px 24px rgba(0,0,0,0.12)',
            padding: '12px 14px', fontSize: 13.5, color: T.muted,
          }}>
            No results found
          </div>
        )}
      </div>
    </Field>
  )
}

/* ── UserForm ────────────────────────────────────────────────────────── */

interface Props {
  user: UserM
  onSave: (u: UserM) => void
  onCancel: () => void
  identities?: string[]
}

const UserForm: React.FC<Props> = ({ user, onSave, onCancel, identities = [] }) => {
  const [form,           setForm]           = useState<UserM>({ userType: 'APPLICATION', ...user })
  const [loading,        setLoading]        = useState(false)
  const [processProfile, setProcessProfile] = useState(false)
  const [profileData,    setProfileData]    = useState<Record<string, string>>({})
  const [roles,          setRoles]          = useState<RoleM[]>([])

  const isEdit = !!form.id

  useEffect(() => {
    UserService.getRoles()
      .then((rl) => setRoles(rl))
      .catch(() => {})
  }, [])

  const selectedRole = roles.find((r) => r.id?.toLowerCase() === form.role?.toLowerCase()) ?? null

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target
    setForm((p) => ({ ...p, [name]: value }))
  }

  const handleCheckbox = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, checked } = e.target
    setForm((p) => ({ ...p, [name]: checked }))
  }

  const fetchProfile = async () => {
    if (!form.username) return
    setProcessProfile(true)
    try {
      const profile = await UserService.getProfile(form.username)
      setForm((p) => ({ ...p, profile }))
      try { setProfileData(JSON.parse(profile)) } catch { setProfileData({}) }
    } finally {
      setProcessProfile(false)
    }
  }

  const handleRoleChanged = (r: RoleM | null) => {
    setForm((p) => ({ ...p, role: r?.id }))
  }

  const handleSubmit = async (e: React.SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault()
    setLoading(true)
    try {
      const payload = form.userType === 'AD' ? { ...form, password: '' } : { ...form }
      onSave(await UserService.save(payload))
    } finally {
      setLoading(false)
    }
  }

  const showPassword = form.userType !== 'AD'
  const showProfile  = form.userType === 'AD' || form.userType === 'EXTERNAL'

  return (
    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>

      {/* ── Basic Info ───────────────────────────────────────────── */}
      <Section icon="fa-user" title="Basic Info">
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <Field label="Username *">
            <IconInput
              icon="fa-at"
              name="username"
              value={form.username ?? ''}
              onChange={handleChange}   
              required
            />
          </Field>
          <Field label="Full Name *">
            <IconInput
              icon="fa-id-badge"
              name="name"
              value={form.name ?? ''}
              onChange={handleChange}
              required
            />
          </Field>
        </div>
      </Section>

      {/* ── Credentials ─────────────────────────────────────────── */}
      {showPassword && (
        <Section icon="fa-lock" title="Credentials">
          <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', userSelect: 'none' }}>
            <input
              type="checkbox"
              name="changePassword"
              checked={form.changePassword ?? false}
              onChange={handleCheckbox}
              style={{ width: 16, height: 16, accentColor: brand.primary, cursor: 'pointer' }}
            />
            <span style={{ fontSize: 13.5, color: T.text }}>Change password</span>
          </label>
          {form.changePassword && (
            <Field label="New Password">
              <IconInput
                icon="fa-key"
                type="password"
                name="password"
                value={form.password ?? ''}
                onChange={handleChange}
                placeholder="Enter new password"
                autoComplete="new-password"
              />
            </Field>
          )}
        </Section>
      )}

      {/* ── AD Profile ──────────────────────────────────────────── */}
      {showProfile && (
        <Section icon="fa-id-card" title="Profile Data">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 13, color: T.muted, fontWeight: 600 }}>Fetched profile data</span>
            <button
              type="button"
              onClick={fetchProfile}
              disabled={!form.username || processProfile}
              style={{
                display: 'flex', alignItems: 'center', gap: 6,
                padding: '6px 14px', borderRadius: 6, border: 'none',
                backgroundColor: brand.primary, color: '#fff',
                fontSize: 12.5, fontWeight: 600, cursor: 'pointer',
                opacity: (!form.username || processProfile) ? 0.5 : 1,
              }}
            >
              <i className={`fa-solid ${processProfile ? 'fa-circle-notch fa-spin' : 'fa-cloud-arrow-down'}`} style={{ fontSize: 12 }} />
              {processProfile ? 'Fetching…' : 'Fetch Profile'}
            </button>
          </div>

          {form.profile && (
            <input
              value={form.profile}
              readOnly
              style={{ ...inputStyle(), color: T.muted, cursor: 'default', fontSize: 12.5 }}
            />
          )}

          {!processProfile && Object.keys(profileData).length > 0 && (
            <div style={{
              border: `1px solid ${T.border}`, borderRadius: 8,
              maxHeight: 160, overflowY: 'auto', fontSize: 13,
            }}>
              {Object.entries(profileData).map(([k, v]) => (
                <div
                  key={k}
                  style={{
                    display: 'flex', justifyContent: 'space-between', gap: 12,
                    padding: '7px 12px', borderBottom: `1px solid ${T.border}`,
                  }}
                >
                  <span style={{ fontWeight: 600, color: T.muted, flexShrink: 0 }}>{k}</span>
                  <span style={{ color: T.text, textAlign: 'right', wordBreak: 'break-all' }}>{v}</span>
                </div>
              ))}
            </div>
          )}
        </Section>
      )}

      {/* ── Contact ─────────────────────────────────────────────── */}
      <Section icon="fa-envelope" title="Contact">
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <Field label="Email *">
            <IconInput
              icon="fa-envelope"
              type="email"
              name="email"
              value={form.email ?? ''}
              onChange={handleChange}
              required
            />
          </Field>
          <Field label="Mobile">
            <IconInput
              icon="fa-mobile-screen"
              name="mobileNo"
              value={form.mobileNo ?? ''}
              onChange={handleChange}
              placeholder="10-digit number"
              pattern="[0-9]{10}"
            />
          </Field>
        </div>
      </Section>

      {/* ── Access & Role ────────────────────────────────────────── */}
      <Section icon="fa-shield-halved" title="Access & Role">
        {identities.length > 0 && (
          <Field label="Identity">
            <StyledSelect name="identityCode" value={form.identityCode ?? ''} onChange={handleChange}>
              <option value="">— Select identity —</option>
              {identities.map((i) => <option key={i} value={i}>{i}</option>)}
            </StyledSelect>
          </Field>
        )}

        <Autocomplete<RoleM>
          label="Role"
          icon="fa-user-shield"
          value={selectedRole}
          toDisplay={(r) => r.role ?? ''}
          placeholder="Search roles…"
          search={(q) => roles.filter((r) => (r.role ?? '').toUpperCase().includes(q.toUpperCase()))}
          onSelect={handleRoleChanged}
          renderItem={(r) => (
            <div style={{ fontSize: 13.5, fontWeight: 600, color: T.text }}>{r.role}</div>
          )}
        />
      </Section>

      {/* ── Actions ─────────────────────────────────────────────── */}
      <div style={{ display: 'flex', gap: 10, paddingTop: 4 }}>
        <button
          type="submit"
          disabled={loading}
          style={{
            flex: 1,
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
            padding: '11px 0',
            background: `linear-gradient(135deg, ${brand.primaryDark}, ${brand.primary})`,
            color: '#fff', border: 'none', borderRadius: 10,
            fontSize: 14, fontWeight: 700, cursor: loading ? 'not-allowed' : 'pointer',
            opacity: loading ? 0.7 : 1,
            boxShadow: `0 4px 14px ${brand.primary}55`,
            transition: 'opacity 0.15s',
          }}
        >
          <i className={`fa-solid ${loading ? 'fa-circle-notch fa-spin' : isEdit ? 'fa-floppy-disk' : 'fa-user-plus'}`} />
          {loading ? 'Saving…' : isEdit ? 'Update User' : 'Create User'}
        </button>
        <button
          type="button"
          onClick={onCancel}
          style={{
            flex: 1,
            padding: '11px 0',
            border: `1.5px solid ${T.border}`,
            backgroundColor: '#fff', color: T.muted,
            borderRadius: 10, fontSize: 14, fontWeight: 600,
            cursor: 'pointer', transition: 'background 0.15s',
          }}
          onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#f8fafc')}
          onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#fff')}
        >
          Cancel
        </button>
      </div>
    </form>
  )
}

export default UserForm
