import React, { useState } from 'react'
import { brand } from '../theme/colors'
import UserScreen from './UserScreen'

/* ── Sidebar item definition ─────────────────────────────────────── */

interface SidebarItem {
  key: string
  label: string
  icon: string
  component: React.ReactNode
}

/* ── Placeholder child screens ───────────────────────────────────── */

function PlaceholderView({ title }: { title: string }) {
  return (
    <div style={{ padding: 32 }}>
      <h3 style={{ margin: '0 0 8px', fontSize: 20, fontWeight: 700, color: brand.primary }}>{title}</h3>
      <p style={{ margin: 0, fontSize: 14, color: brand.textSecondary }}>
        Content for <strong>{title}</strong> will appear here.
      </p>
    </div>
  )
}

const SIDEBAR_ITEMS: SidebarItem[] = [
  {
    key: 'general',
    label: 'General',
    icon: 'gear',
    component: <PlaceholderView title="General" />,
  },
  {
    key: 'users',
    label: 'User Config',
    icon: 'user-gear',
    component: <UserScreen />,
  },
  {
    key: 'roles',
    label: 'Roles & Access',
    icon: 'shield-halved',
    component: <PlaceholderView title="Roles & Access" />,
  },
  {
    key: 'notifications',
    label: 'Notifications',
    icon: 'bell',
    component: <PlaceholderView title="Notifications" />,
  },
  {
    key: 'api',
    label: 'API Settings',
    icon: 'plug',
    component: <PlaceholderView title="API Settings" />,
  },
]

/* ── Main screen ──────────────────────────────────────────────────── */

const SIDEBAR_WIDTH = 220

export default function AmsConfigScreen() {
  const [activeKey, setActiveKey] = useState(SIDEBAR_ITEMS[0].key)

  const activeItem = SIDEBAR_ITEMS.find((item) => item.key === activeKey) ?? SIDEBAR_ITEMS[0]

  return (
    <div style={{ display: 'flex', height: '100%', overflow: 'hidden' }}>

      {/* ── Inner sidebar (fixed, non-collapsing) ── */}
      <div style={{
        width: SIDEBAR_WIDTH,
        minWidth: SIDEBAR_WIDTH,
        backgroundColor: brand.primaryDark,
        display: 'flex',
        flexDirection: 'column',
        borderRight: '1px solid rgba(255,255,255,0.1)',
        overflowY: 'auto',
        flexShrink: 0,
      }}>
        {/* Sidebar header */}
        <div style={{
          padding: '20px 16px 16px',
          borderBottom: '1px solid rgba(255,255,255,0.15)',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{
              width: 34, height: 34, borderRadius: 8,
              backgroundColor: 'rgba(255,255,255,0.15)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <i className="fa-solid fa-sliders" style={{ color: '#fff', fontSize: 15 }} />
            </div>
            <div>
              <div style={{ color: '#fff', fontWeight: 700, fontSize: 14 }}>AMS Config</div>
              <div style={{ color: 'rgba(255,255,255,0.6)', fontSize: 11 }}>Configuration panel</div>
            </div>
          </div>
        </div>

        {/* Nav items */}
        <nav style={{ flex: 1, padding: '12px 8px' }}>
          {SIDEBAR_ITEMS.map((item) => {
            const isActive = item.key === activeKey
            return (
              <button
                key={item.key}
                onClick={() => setActiveKey(item.key)}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: '10px 12px',
                  marginBottom: 2,
                  background: isActive ? 'rgba(255,255,255,0.15)' : 'none',
                  border: 'none',
                  borderRadius: 8,
                  color: isActive ? '#FFD54F' : 'rgba(255,255,255,0.85)',
                  cursor: 'pointer',
                  textAlign: 'left',
                  fontSize: 14,
                  fontWeight: isActive ? 600 : 400,
                  transition: 'background 0.15s',
                  boxSizing: 'border-box',
                }}
                onMouseEnter={(e) => {
                  if (!isActive) e.currentTarget.style.background = 'rgba(255,255,255,0.08)'
                }}
                onMouseLeave={(e) => {
                  if (!isActive) e.currentTarget.style.background = 'none'
                }}
              >
                {isActive && (
                  <div style={{ width: 3, height: 18, backgroundColor: '#FFD54F', borderRadius: 2, marginRight: -2, flexShrink: 0 }} />
                )}
                <i
                  className={`fa-solid fa-${item.icon}`}
                  style={{ width: 16, textAlign: 'center', fontSize: 14, flexShrink: 0 }}
                />
                <span>{item.label}</span>
              </button>
            )
          })}
        </nav>
      </div>

      {/* ── Content outlet ── */}
      <div style={{
        flex: 1,
        overflowY: 'auto',
        backgroundColor: brand.background,
      }}>
        {/* Content header strip */}
        <div style={{
          padding: '14px 24px',
          backgroundColor: '#fff',
          borderBottom: '1px solid #eee',
          display: 'flex',
          alignItems: 'center',
          gap: 10,
        }}>
          <i
            className={`fa-solid fa-${activeItem.icon}`}
            style={{ color: brand.primary, fontSize: 16 }}
          />
          <span style={{ fontWeight: 700, fontSize: 16, color: brand.primary }}>
            {activeItem.label}
          </span>
        </div>

        {/* Rendered child */}
        {activeItem.component}
      </div>
    </div>
  )
}
