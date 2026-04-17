import React, { useEffect, useMemo, useState } from 'react'
import { Routes, Route, useNavigate, useLocation } from 'react-router-dom'
import { useData } from '../context/DataProvider'
import { Navigation } from '../types/Navigation'
import { brand } from '../theme/colors'
import Home from '../pages/Home'
import VehicleMaster from '../pages/VehicleMaster'
import DriverMaster from '../pages/DriverMaster'
import TransporterMaster from '../pages/TransporterMaster'
import ConfigMaster from '../pages/ConfigMaster'
import ApprovalScreen from '../pages/ApprovalScreen'
import TableViewRender from '../pages/TableViewRender'
import UserScreen from '../pages/UserScreen'
import AmsConfigScreen from '../pages/AmsConfigScreen'
import GPEnteryMaster from '../pages/GPEntryMaster'
import Loading from '../pages/Loading'
import Unloading from '../pages/Unloading'
import Exit from '../pages/Exit'
import ForceExit from '../pages/ForceExit'
import WithMaterial from '../pages/MaterialMaster'
import LocationMaster from '../pages/LocationMaster'
import UserList from '../pages/UserList'
import whitelogo from '../assets/images/whitelogo.png'
import Dashboard from '../pages/Dashboard'
import GPTimeline from '../pages/GPTimeline'

/* ─── page registry ────────────────────────────────────────────── */
const PAGE_REGISTRY: Record<string, React.ReactElement> = {
  vehiclemaster: <VehicleMaster />,
  drivermaster: <DriverMaster />,
  transportermaster: <TransporterMaster />,
  configmaster: <ConfigMaster />,
  parivahan: <ApprovalScreen />,
  // taskassigned: <ApprovalScreen />,
  gpentrymaster: <GPEnteryMaster />,
  workflow: <ApprovalScreen/>,
  usermanagement: <UserScreen />,
  amsconfig: <AmsConfigScreen />,
  loading: <Loading />,
  unloading: <Unloading />,
  exit: <Exit/>,
  forceexit: <ForceExit/>,
  materialmaster: <WithMaterial/>,
  locationmaster: <LocationMaster/>,
  userlist:<UserList/>,
  dashboardgp: <Dashboard/>,
  gptimeline: <GPTimeline/>,
}

/* ─── helpers ─────────────────────────────────────────────────── */

const normalizeRouteKey = (page: string) =>
  page.toLowerCase().replace(/\s+/g, '').replace(/[^a-z0-9]/g, '')

/** Prefer nav.path if set, else normalise nav.page */
const getRouteKey = (nav: { path?: string; page: string }) => {
  const p = nav.path?.trim()
  return p ? p.toLowerCase().replace(/[^a-z0-9]/g, '') : normalizeRouteKey(nav.page)
}

/* Map of lowercased keywords → FA icon name (fallback when DB has emoji/letters) */
const ICON_MAP: Record<string, string> = {
  'force exit':        'circle-xmark',
  forceexit:           'circle-xmark',
  'user master':       'users',
  usermaster:          'users',
  'user list':         'users',
  userlist:            'users',
  usermanagement:      'user-gear',
  'user management':   'user-gear',
  'material master':   'boxes-stacked',
  materialmaster:      'boxes-stacked',
  exit:                'door-open',
  loading:             'truck-ramp-box',
  unloading:           'truck-arrow-right',
  'transporter master':'truck',
  transportermaster:   'truck',
  'ams config':        'sliders',
  amsconfig:           'sliders',
  'gp entry master':   'clipboard-list',
  gpentrymaster:       'clipboard-list',
  'safety nogo':       'shield-halved',
  safetynogo:          'shield-halved',
  'plant master':      'industry',
  plantmaster:         'industry',
  'vehicle master':    'truck-front',
  vehiclemaster:       'truck-front',
  'location master':   'location-dot',
  locationmaster:      'location-dot',
  'driver master':     'id-card',
  drivermaster:        'id-card',
  parivahan:           'car',
  workflow:            'diagram-project',
  home:                'house',
  configmaster:        'gear',
  'config master':     'gear',
  dashboard:           'gauge',
}

/**
 * Resolve a FA icon name from whatever the backend sends.
 * 1. Extract from a proper FA class string (e.g. "fa-solid fa-truck")
 * 2. If it looks like a plain valid FA name (lowercase ascii, no emoji), use it
 * 3. Fall back to the display-name/page-name map
 * 4. Default to "grip-dots-vertical"
 */
const resolveNavIcon = (iconClass: string | undefined, displayName: string): string => {
  // 1. Try to pull an fa-* token from a class string
  if (iconClass?.includes('fa-')) {
    const token = iconClass
      .split(/\s+/)
      .find(c => c.startsWith('fa-') && !['fa-solid','fa-brands','fa-regular','fa-light','fa-thin','fa-duotone'].includes(c))
    if (token) return token.replace('fa-', '')
  }

  // 2. Plain ASCII word that looks like a valid FA icon slug (no emoji, no single char)
  if (iconClass && /^[a-z][a-z0-9-]+$/.test(iconClass)) return iconClass

  // 3. Name-based map — try display name then page/route key
  const key = (displayName || '').toLowerCase().trim()
  if (ICON_MAP[key]) return ICON_MAP[key]
  const slug = key.replace(/\s+/g, '')
  if (ICON_MAP[slug]) return ICON_MAP[slug]

  return 'grip-dots-vertical'
}

/* ─── tooltip CSS ──────────────────────────────────────────────── */

const TOOLTIP_CSS = `
  .sb-tip {
    position: relative;
  }
  .sb-tip .sb-tip-label {
    position: absolute;
    left: calc(100% + 14px);
    top: 50%;
    transform: translateY(-50%) translateX(-8px);
    background: #1c1c2e;
    color: #fff;
    padding: 6px 12px;
    border-radius: 7px;
    font-size: 12.5px;
    font-weight: 500;
    white-space: nowrap;
    pointer-events: none;
    opacity: 0;
    z-index: 9999;
    box-shadow: 0 6px 20px rgba(0,0,0,0.35);
    letter-spacing: 0.2px;
    transition: opacity 0.18s ease, transform 0.18s ease;
  }
  .sb-tip .sb-tip-label::before {
    content: '';
    position: absolute;
    right: 100%;
    top: 50%;
    transform: translateY(-50%);
    border: 6px solid transparent;
    border-right-color: #1c1c2e;
  }
  .sb-tip:hover .sb-tip-label {
    opacity: 1;
    transform: translateY(-50%) translateX(0);
  }
`

/* ─── sidebar constants & styles ──────────────────────────────── */

const COLLAPSED_WIDTH = 60
const EXPANDED_WIDTH = 260

const S = {
  layout: {
    display: 'flex',
    height: '100vh',
    overflow: 'hidden',
  } as React.CSSProperties,

  sidebar: (open: boolean, isMobile: boolean): React.CSSProperties => ({
    width: open ? EXPANDED_WIDTH : (isMobile ? 0 : COLLAPSED_WIDTH),
    minWidth: open ? EXPANDED_WIDTH : (isMobile ? 0 : COLLAPSED_WIDTH),
    backgroundColor: brand.primary,
    display: 'flex',
    flexDirection: 'column',
    overflowY: 'auto',
    overflowX: 'hidden',
    transition: 'width 0.25s ease, min-width 0.25s ease',
    flexShrink: 0,
  }),

  overlay: (open: boolean): React.CSSProperties => ({
    display: open ? 'block' : 'none',
    position: 'fixed',
    inset: 0,
    backgroundColor: 'rgba(0,0,0,0.35)',
    zIndex: 100,
  }),

  header: {
    height: 56,
    backgroundColor: brand.surface,
    display: 'flex',
    alignItems: 'center',
    padding: '0 16px',
    gap: 12,
    flexShrink: 0,
    boxShadow: '0 2px 6px rgba(0,0,0,0.15)',
  } as React.CSSProperties,

  content: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
  } as React.CSSProperties,

  main: {
    flex: 1,
    overflowY: 'auto',
    backgroundColor: brand.background,
  } as React.CSSProperties,
}

/* ─── sidebar inner ────────────────────────────────────────────── */

function SidebarContent({ onClose, open }: { onClose: () => void; open: boolean }) {
  const { currentUser, logout, navigationList, navigationConfigList } = useData()
  const navigate = useNavigate()
  const location = useLocation()

  const [expandedParents, setExpandedParents] = useState<Record<string, boolean>>({})

  const configMap = useMemo(() => {
    if (!navigationConfigList?.length) return new Map()
    return new Map(navigationConfigList.map((cfg) => [cfg.navigationID, cfg]))
  }, [navigationConfigList])

  const orderedList = useMemo(() => {
    if (!navigationList?.length || !configMap.size) return []
    return [...navigationList]
      .filter((item) => configMap.get(item.id)?.isGranted === true)
      .sort((a, b) => {
        const oA = configMap.get(a.id)?.pageOrder ?? 0
        const oB = configMap.get(b.id)?.pageOrder ?? 0
        return oA - oB
      })
  }, [navigationList, configMap])

  const grouped = useMemo(() => {
    const map: Record<string, Navigation[]> = {}
    orderedList.forEach((item) => {
      const pid = item.parentId ?? 'root'
      if (!map[pid]) map[pid] = []
      map[pid].push(item)
    })
    return map
  }, [orderedList])

  const activeRoute = location.pathname.replace('/', '')

  useEffect(() => {
    Object.entries(grouped).forEach(([parentId, children]) => {
      if (children.some((c) => getRouteKey(c) === activeRoute)) {
        setExpandedParents((prev) => ({ ...prev, [parentId]: true }))
      }
    })
  }, [activeRoute])

  const toggle = (id: string) =>
    setExpandedParents((prev) => ({ ...prev, [id]: !prev[id] }))

  const navTo = (route: string) => {
    navigate(`/${route}`)
    if (window.innerWidth < 768) onClose()
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <style>{TOOLTIP_CSS}</style>

      {/* ── Brand / Logo section ── */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: open ? 'flex-start' : 'center',
        gap: 10,
        padding: open ? '16px 16px 12px' : '16px 0 12px',
        flexShrink: 0,
      }}>
        <img
          src={whitelogo}
          alt="Unilever"
          style={{
            height: open ? 38 : 32,
            width: 'auto',
            objectFit: 'contain',
            flexShrink: 0,
            transition: 'height 0.25s ease',
          }}
          onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }}
        />
        {open && (
          <div style={{ overflow: 'hidden', borderLeft: '1px solid rgba(255,255,255,0.25)', paddingLeft: 10 }}>
            <div style={{ color: '#fff', fontWeight: 700, fontSize: 14, letterSpacing: 0.5, whiteSpace: 'nowrap' }}>
              ITMS
            </div>
            <div style={{ color: 'rgba(255,255,255,0.5)', fontSize: 10, whiteSpace: 'nowrap', letterSpacing: 0.3 }}>
              Integrated Transport System
            </div>
          </div>
        )}
      </div>

      <div style={{ height: 1, backgroundColor: 'rgba(255,255,255,0.15)', margin: open ? '0 16px 10px' : '0 10px 10px', flexShrink: 0 }} />

      {/* Nav items */}
      <div style={{ flex: 1, overflowY: 'auto', overflowX: 'hidden', padding: '4px 0' }}>
        {grouped['root']?.length > 0 ? (
          grouped['root'].map((parent) => {
            const children = grouped[parent.id] || []
            const hasChildren = children.length > 0
            const parentRoute = getRouteKey(parent)
            const isParentActive = parentRoute === activeRoute
            const isExpanded = open && expandedParents[parent.id]
            const displayName = parent.displayName?.trim() || parent.page || 'Menu'
            const iconName = resolveNavIcon(parent.iconClass || parent.icon, displayName)

            const handleParentClick = () => {
              if (!open) {
                const firstChild = children[0]
                navTo(firstChild ? getRouteKey(firstChild) : parentRoute)
              } else if (hasChildren) {
                toggle(parent.id)
              } else {
                navTo(parentRoute)
              }
            }

            return (
              <div key={parent.id}>
                {/* Tooltip wrapper — only in collapsed mode */}
                <div
                  className={!open ? 'sb-tip' : undefined}
                  style={{ position: 'relative' }}
                >
                  {!open && <span className="sb-tip-label">{displayName}</span>}
                  <button
                    onClick={handleParentClick}
                    style={{
                      width: open ? 'calc(100% - 16px)' : `${COLLAPSED_WIDTH - 8}px`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: open ? 'space-between' : 'center',
                      padding: open ? '10px 14px' : '10px 0',
                      background: isParentActive ? 'rgba(255,255,255,0.12)' : 'none',
                      border: 'none',
                      borderLeft: open && isParentActive ? '3px solid rgba(255,255,255,0.7)' : '3px solid transparent',
                      color: '#fff',
                      cursor: 'pointer',
                      textAlign: 'left' as const,
                      borderRadius: 6,
                      margin: open ? '1px 8px' : '1px 4px',
                      boxSizing: 'border-box' as const,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: open ? 10 : 0 }}>
                      <i
                        className={`fa-solid fa-${iconName}`}
                        style={{
                          width: 16,
                          textAlign: 'center',
                          fontSize: open ? 14 : 15,
                          color: isParentActive ? '#fff' : 'rgba(255,255,255,0.7)',
                        }}
                      />
                      {open && <span style={{ fontSize: 13.5, fontWeight: isParentActive ? 600 : 400, color: isParentActive ? '#fff' : 'rgba(255,255,255,0.8)' }}>{displayName}</span>}
                    </div>
                    {open && hasChildren && (
                      <i className={`fa-solid fa-chevron-${isExpanded ? 'up' : 'down'}`} style={{ fontSize: 11, color: 'rgba(255,255,255,0.5)' }} />
                    )}
                  </button>
                </div>

                {/* Children — only visible when expanded */}
                {isExpanded && children.map((child) => {
                  const childRoute = getRouteKey(child)
                  const isChildActive = childRoute === activeRoute
                  const childName = child.displayName?.trim() || child.page || 'Item'
                  const childIcon = resolveNavIcon(child.iconClass || child.icon, childName)
                  return (
                    <button
                      key={child.id}
                      onClick={() => navTo(childRoute)}
                      style={{
                        width: 'calc(100% - 16px)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        padding: '9px 16px 9px 40px',
                        background: isChildActive ? 'rgba(255,255,255,0.15)' : 'none',
                        border: 'none',
                        color: '#fff',
                        cursor: 'pointer',
                        textAlign: 'left',
                        borderRadius: 6,
                        margin: '0 8px',
                        boxSizing: 'border-box',
                      }}
                    >
                      {isChildActive && (
                        <div style={{ width: 4, height: 16, backgroundColor: '#FFD54F', borderRadius: 2 }} />
                      )}
                      <i className={`fa-solid fa-${childIcon}`} style={{ width: 14, textAlign: 'center', fontSize: 13 }} />
                      <span style={{ fontSize: 13 }}>{childName}</span>
                    </button>
                  )
                })}
              </div>
            )
          })
        ) : (
          open ? (
            <p style={{ color: 'rgba(255,255,255,0.6)', textAlign: 'center', fontSize: 13, padding: 16 }}>
              {navigationList.length === 0 ? 'Loading menu…' : 'No accessible menus'}
            </p>
          ) : null
        )}
      </div>

      <div style={{ height: 1, backgroundColor: 'rgba(255,255,255,0.15)', margin: open ? '8px 16px 0' : '8px 10px 0', flexShrink: 0 }} />

      {/* User profile */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: open ? 10 : 0,
        padding: open ? '12px 16px' : '12px 0',
        justifyContent: open ? 'flex-start' : 'center',
        flexShrink: 0,
      }}>
        <div className={!open ? 'sb-tip' : undefined} style={{ position: 'relative', flexShrink: 0 }}>
          {!open && <span className="sb-tip-label">{currentUser?.name || 'User'}</span>}
          <div style={{
            width: 34, height: 34, borderRadius: '50%',
            backgroundColor: 'rgba(255,255,255,0.2)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: '#fff', fontWeight: 700, fontSize: 13,
            border: '2px solid rgba(255,255,255,0.3)',
            flexShrink: 0,
          }}>
            {currentUser?.name?.charAt(0).toUpperCase() || 'U'}
          </div>
        </div>
        {open && (
          <div style={{ overflow: 'hidden', flex: 1 }}>
            <div style={{ color: '#fff', fontWeight: 600, fontSize: 13, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {currentUser?.name}
            </div>
            <div style={{ color: 'rgba(255,255,255,0.6)', fontSize: 11, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {currentUser?.email}
            </div>
          </div>
        )}
      </div>

      {/* Logout */}
      <div style={{ padding: open ? '0 16px 16px' : '0 6px 16px', flexShrink: 0 }}>
        <div className={!open ? 'sb-tip' : undefined} style={{ position: 'relative' }}>
          {!open && <span className="sb-tip-label">Logout</span>}
          <button
            onClick={logout}
            style={{
              width: '100%',
              padding: '9px 0',
              backgroundColor: 'rgba(229,57,53,0.85)',
              color: '#fff',
              border: '1px solid rgba(229,57,53,0.5)',
              borderRadius: 8,
              fontSize: 13.5,
              fontWeight: 600,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: open ? 8 : 0,
              transition: 'background 0.15s',
            }}
          >
            <i className="fa-solid fa-right-from-bracket" />
            {open && 'Logout'}
          </button>
        </div>
        {open && (
          <p style={{ color: 'rgba(255,255,255,0.4)', textAlign: 'center', fontSize: 10.5, marginTop: 12 }}>
            © {new Date().getFullYear()} <strong style={{ color: 'rgba(255,255,255,0.6)' }}>AON DIGICON LLP</strong>
          </p>
        )}
      </div>
    </div>
  )
}

/* ─── main layout ──────────────────────────────────────────────── */

export default function DashboardLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const { currentUser, navigationList, navigationConfigList, navigationTrigger, getNavigationConfig } = useData()
  const location = useLocation()

  const isMobile = window.innerWidth < 768

  useEffect(() => {
    if (!currentUser?.roleId) return
    navigationTrigger()
    getNavigationConfig(currentUser.roleId)
  }, [currentUser?.userID])

  const configMap = useMemo(() => {
    if (!navigationConfigList?.length) return new Map()
    return new Map(navigationConfigList.map((cfg) => [cfg.navigationID, cfg]))
  }, [navigationConfigList])

  const activeRoute = location.pathname.replace('/', '')
  const currentNav = navigationList.find((n) => getRouteKey(n) === activeRoute)
  const pageTitle = currentNav?.dashboardName || currentNav?.displayName || 'Dashboard'

  return (
    <div style={S.layout}>
      {isMobile && (
        <div style={S.overlay(sidebarOpen)} onClick={() => setSidebarOpen(false)} />
      )}

      <div style={isMobile
        ? { ...S.sidebar(sidebarOpen, true), position: 'fixed', top: 0, left: 0, height: '100vh', zIndex: 200 }
        : S.sidebar(sidebarOpen, false)
      }>
        {(!isMobile || sidebarOpen) && (
          <SidebarContent onClose={() => setSidebarOpen(false)} open={sidebarOpen} />
        )}
      </div>

      <div style={S.content}>
        <div style={S.header}>
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer', fontSize: 20, display: 'flex', alignItems: 'center' }}
          >
            <i className="fa-solid fa-bars" />
          </button>
          <span style={{ color: '#fff', fontWeight: 600, fontSize: 16, flex: 1 }}>
            {pageTitle}
          </span>
          <div style={{
            width: 34, height: 34, borderRadius: '50%',
            backgroundColor: 'rgba(255,255,255,0.25)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: '#fff', fontWeight: 700, fontSize: 14,
          }}>
            {currentUser?.name?.charAt(0).toUpperCase() || 'U'}
          </div>
        </div>

        <div style={S.main}>
          <Routes>
            <Route path="/" element={<Home />} />
            {navigationList
              .filter((nav) => configMap.get(nav.id)?.isGranted === true)
              .map((nav) => {
                const route = getRouteKey(nav)
                const page = PAGE_REGISTRY[route] ?? <Home />
                return <Route key={nav.id} path={`/${route}`} element={page} />
              })}
            <Route path="/tableviewrender" element={<TableViewRender />} />
            <Route path="*" element={<Home />} />
          </Routes>
        </div>
      </div>
    </div>
  )
}
