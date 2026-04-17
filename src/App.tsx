import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AlertProvider } from './context/AlertContext'
import { DataProvider, useData } from './context/DataProvider'
import LoginPage from './pages/Login'
import DashboardLayout from './navigation/SidebarNavigation'

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { currentUser } = useData()
  if (!currentUser) return <Navigate to="/login" replace />
  return <>{children}</>
}

function PublicRoute({ children }: { children: React.ReactNode }) {
  const { currentUser } = useData()
  if (currentUser) return <Navigate to="/" replace />
  return <>{children}</>
}

function AppRoutes() {
  return (
    <Routes>
      <Route
        path="/login"
        element={
          <PublicRoute>
            <LoginPage />
          </PublicRoute>
        }
      />
      <Route
        path="/*"
        element={
          <ProtectedRoute>
            <DashboardLayout />
          </ProtectedRoute>
        }
      />
    </Routes>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AlertProvider>
        <DataProvider>
          <AppRoutes />
        </DataProvider>
      </AlertProvider>
    </BrowserRouter>
  )
}
