import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
  ReactNode,
} from 'react'
import { LoginApi, NavigationApi, NavigationConfig, UserApi } from '../services/Api'
import { LoginPayload, LoginResponse } from '../types/Login'
import { Navigation, NavigationConfigType } from '../types/Navigation'
import { extractMessages } from '../utils/errorHandler'
import { useAlert } from './AlertContext'
import { cache } from '../utils/cache'
import { session } from '../utils/session'
import { UserData } from '@/types/UserData'

const USER_POLL_INTERVAL_MS = 5 * 60 * 1000 // 5 minutes
const TOKEN_CHECK_INTERVAL_MS = 60 * 1000 // 1 minute
const NAV_TTL = 30 * 60 * 1000 // 30 minutes — nav data rarely changes

function validateToken(token: string): boolean {
  try {
    const payload = JSON.parse(atob(token.split('.')[1]))
    return payload?.exp ? Date.now() < payload.exp * 1000 : false
  } catch {
    return false
  }
}

function getTokenExpiry(token: string): number | null {
  try {
    const payload = JSON.parse(atob(token.split('.')[1]))
    return payload?.exp ? payload.exp * 1000 : null
  } catch {
    return null
  }
}

const USER_CHANGE_FIELDS: (keyof LoginResponse)[] = [
  'userType',
  'permissions',
  'name',
  'email',
]

function hasUserDataChanged(stored: LoginResponse, fresh: UserData): boolean {
  return USER_CHANGE_FIELDS.some((key) => stored[key] !== (fresh as any)[key])
}

interface DataContextType {
  currentUser: LoginResponse | null
  isOnline: boolean
  onLogin: (username: string, password: string) => Promise<LoginResponse>
  logout: () => void
  navigationTrigger: () => Promise<void>
  navigationList: Navigation[]
  getNavigationConfig: (roleId: string) => Promise<void>
  navigationConfigList: NavigationConfigType[]
}

const DataContext = createContext<DataContextType | undefined>(undefined)

export const useData = (): DataContextType => {
  const context = useContext(DataContext)
  if (!context) {
    throw new Error('useData must be used within a DataProvider')
  }
  return context
}

const AppId = import.meta.env.VITE_APP_ID

export const DataProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [isInitializing, setIsInitializing] = useState(true)
  const [currentUser, setCurrentUser] = useState<LoginResponse | null>(null)
  const [navigationList, setNavigationList] = useState<Navigation[]>([])
  const [navigationConfigList, setNavigationConfigList] = useState<NavigationConfigType[]>([])
  const [forceLogout, setForceLogout] = useState(false)
  const [sessionExpired, setSessionExpired] = useState(false)
  const [isOnline, setIsOnline] = useState(navigator.onLine)
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const tokenRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const { showAlert } = useAlert()

  // Load persisted session and cached data from Dexie on mount
  useEffect(() => {
    const init = async () => {
      const stored = await session.get<LoginResponse>('currentUser')
      if (stored) {
        setCurrentUser(stored)
        const navList =
          (await cache.get<Navigation[]>('navigation-list')) ??
          (await cache.getStale<Navigation[]>('navigation-list'))
        if (navList) setNavigationList(navList)
        if (stored.roleId) {
          const navConfig =
            (await cache.get<NavigationConfigType[]>(`navigation-config:${stored.roleId}`)) ??
            (await cache.getStale<NavigationConfigType[]>(`navigation-config:${stored.roleId}`))
          if (navConfig) setNavigationConfigList(navConfig)
        }
      }
      setIsInitializing(false)
    }
    init()
  }, [])

  // Track network connectivity
  useEffect(() => {
    const goOnline = () => setIsOnline(true)
    const goOffline = () => setIsOnline(false)
    window.addEventListener('online', goOnline)
    window.addEventListener('offline', goOffline)
    return () => {
      window.removeEventListener('online', goOnline)
      window.removeEventListener('offline', goOffline)
    }
  }, [])

  // When network reconnects, re-validate the stored token
  useEffect(() => {
    if (!isOnline || !currentUser?.token) return
    if (!validateToken(currentUser.token)) {
      setSessionExpired(true)
    }
  }, [isOnline])

  // Verify stored token and user still exist on app load (online only)
  useEffect(() => {
    if (!currentUser?.userID) return

    // Offline: trust the stored session — skip server verification
    if (!navigator.onLine) return

    if (!validateToken(currentUser.token)) {
      setSessionExpired(true)
      return
    }

    const verifyUser = async () => {
      try {
        const fresh: UserData = await UserApi.getById(currentUser.userID)
        if (!fresh?.id) {
          showAlert('Your account no longer exists. Please log in again.', 'error')
          logout()
        }
      } catch {
        // Only force logout on network errors if we're actually online
        if (navigator.onLine) {
          showAlert('Unable to verify your session. Please log in again.', 'error')
          logout()
        }
      }
    }

    verifyUser()
  }, [])

  // Poll token expiry every minute — skip check when offline
  useEffect(() => {
    if (!currentUser?.token) return

    const checkToken = () => {
      // Do not expire the session while offline — user can't do anything about it
      if (!navigator.onLine) return
      const expiry = getTokenExpiry(currentUser.token)
      if (expiry === null || Date.now() >= expiry) {
        setSessionExpired(true)
        if (tokenRef.current) clearInterval(tokenRef.current)
      }
    }

    tokenRef.current = setInterval(checkToken, TOKEN_CHECK_INTERVAL_MS)
    return () => {
      if (tokenRef.current) clearInterval(tokenRef.current)
    }
  }, [currentUser?.token])

  // Poll for user data changes every 5 minutes — skip when offline
  useEffect(() => {
    if (!currentUser) return

    const checkUserChanges = async () => {
      // Skip background poll when offline — no network, no point
      if (!navigator.onLine) return
      try {
        const fresh: UserData = await UserApi.getById(currentUser?.userID)
        if (hasUserDataChanged(currentUser, fresh)) {
          setForceLogout(true)
          if (pollRef.current) clearInterval(pollRef.current)
        }
      } catch {
        // silently ignore network errors during background polling
      }
    }

    pollRef.current = setInterval(checkUserChanges, USER_POLL_INTERVAL_MS)
    return () => {
      if (pollRef.current) clearInterval(pollRef.current)
    }
  }, [currentUser])

  const handleApiError = (error: any) => {
    const messages = extractMessages(error)
    messages.forEach((msg) => showAlert(msg, 'error'))
  }

  const onLogin = async (username: string, password: string): Promise<LoginResponse> => {
    const payload: LoginPayload = {
      applicationId: AppId || '',
      username,
      password,
      identityCode: '',
      ipAddress: '',
      macAddress: null,
    }

    try {
      const response = await LoginApi.post(payload)
      const data: LoginResponse = response

      if (!response?.userID) {
        showAlert('Invalid credentials. Please check your username and password.', 'error')
        throw new Error('Invalid credentials')
      }

      if (!response?.token || !validateToken(response.token)) {
        showAlert('Authentication failed. Invalid or expired token.', 'error')
        throw new Error('Invalid token')
      }

      setCurrentUser(response)
      setNavigationConfigList([]) // clear previous role's config before new one loads
      await session.set('currentUser', response)
      cache.clearExpired() // housekeeping — prune truly dead entries on login

      return data
    } catch (err: any) {
      if (err.message !== 'Invalid credentials' && err.message !== 'Invalid token') {
        handleApiError(err)
      }
      throw err
    }
  }

  const navigationTrigger = async (): Promise<void> => {
    const cached = await cache.get<Navigation[]>('navigation-list')
    if (cached) {
      setNavigationList(cached)
      return
    }
    // Offline: serve stale cache if available
    if (!navigator.onLine) {
      const stale = await cache.getStale<Navigation[]>('navigation-list')
      if (stale) { setNavigationList(stale); return }
      return
    }
    try {
      const res = await NavigationApi.getAll()
      await cache.set('navigation-list', res, NAV_TTL)
      setNavigationList(res)
    } catch (error: any) {
      console.log('navigation list error', error)
      // Offline fallback for mid-flight failure
      if (!navigator.onLine) {
        const stale = await cache.getStale<Navigation[]>('navigation-list')
        if (stale) { setNavigationList(stale); return }
      }
      handleApiError(error)
      throw error
    }
  }

  const getNavigationConfig = async (roleId: string): Promise<void> => {
    const cacheKey = `navigation-config:${roleId}`
    const cached = await cache.get<NavigationConfigType[]>(cacheKey)
    if (cached) {
      setNavigationConfigList(cached)
      return
    }
    // Offline: serve stale cache if available
    if (!navigator.onLine) {
      const stale = await cache.getStale<NavigationConfigType[]>(cacheKey)
      if (stale) { setNavigationConfigList(stale); return }
      return
    }
    try {
      const res = await NavigationConfig.getAll(roleId)
      await cache.set(cacheKey, res, NAV_TTL)
      setNavigationConfigList(res)
    } catch (error: any) {
      console.log('navigation config list error', error)
      if (!navigator.onLine) {
        const stale = await cache.getStale<NavigationConfigType[]>(cacheKey)
        if (stale) { setNavigationConfigList(stale); return }
      }
      handleApiError(error)
      throw error
    }
  }

  const logout = () => {
    setForceLogout(false)
    setSessionExpired(false)
    setCurrentUser(null)
    cache.clearAll()
    session.remove('currentUser')
    localStorage.clear()
    setNavigationList([])
    setNavigationConfigList([])
  }

  const value: DataContextType = {
    currentUser,
    isOnline,
    onLogin,
    logout,
    navigationTrigger,
    navigationList,
    getNavigationConfig,
    navigationConfigList,
  }

  if (isInitializing) return null

  return (
    <DataContext.Provider value={value}>
      {children}
      {/* Offline indicator banner */}
      {!isOnline && (
        <div style={styles.offlineBanner}>
          <i className="fa-solid fa-wifi" style={{ marginRight: 8, opacity: 0.7 }} />
          You're offline — showing cached data
        </div>
      )}
      {forceLogout && (
        <div style={styles.overlay}>
          <div style={styles.dialog}>
            <h3 style={styles.title}>Session Changed</h3>
            <p style={styles.message}>
              Your account details have been updated. Please log in again to continue.
            </p>
            <button style={styles.button} onClick={logout}>
              Logout
            </button>
          </div>
        </div>
      )}
      {sessionExpired && (
        <div style={styles.overlay}>
          <div style={styles.dialog}>
            <h3 style={styles.title}>Session Expired</h3>
            <p style={styles.message}>
              Your session has expired. Please log in again to continue.
            </p>
            <button style={styles.button} onClick={logout}>
              Logout
            </button>
          </div>
        </div>
      )}
    </DataContext.Provider>
  )
}

const styles: Record<string, React.CSSProperties> = {
  offlineBanner: {
    position: 'fixed',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#333',
    color: '#fff',
    textAlign: 'center',
    padding: '10px 16px',
    fontSize: 13,
    fontWeight: 500,
    zIndex: 9998,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  overlay: {
    position: 'fixed',
    inset: 0,
    backgroundColor: 'rgba(0,0,0,0.55)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 9999,
  },
  dialog: {
    background: '#fff',
    borderRadius: '8px',
    padding: '32px 28px',
    maxWidth: '360px',
    width: '100%',
    boxShadow: '0 8px 32px rgba(0,0,0,0.18)',
    textAlign: 'center',
  },
  title: {
    margin: '0 0 12px',
    fontSize: '18px',
    fontWeight: 600,
    color: '#1a1a1a',
  },
  message: {
    margin: '0 0 24px',
    fontSize: '14px',
    color: '#555',
    lineHeight: 1.5,
  },
  button: {
    backgroundColor: '#d32f2f',
    color: '#fff',
    border: 'none',
    borderRadius: '6px',
    padding: '10px 32px',
    fontSize: '14px',
    fontWeight: 600,
    cursor: 'pointer',
  },
}
