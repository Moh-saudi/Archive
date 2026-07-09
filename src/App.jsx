import { useEffect, useState } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import { getStats, seedDepartments, seedParties } from './lib/db'

import Sidebar from './components/Sidebar'
import LoginPage from './pages/LoginPage'
import Dashboard from './pages/Dashboard'
import IncomingPage from './pages/IncomingPage'
import OutgoingPage from './pages/OutgoingPage'
import SearchPage from './pages/SearchPage'
import ArchivePage from './pages/ArchivePage'
import ReportsPage from './pages/ReportsPage'
import SettingsPage from './pages/SettingsPage'
import UsersPage from './pages/UsersPage'

// ===== حماية المسارات =====
function ProtectedRoute({ children }) {
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <div className="loading-overlay" style={{ minHeight: '100vh' }}>
        <span className="spinner spinner-lg" />
        <p>جاري التحقق من الهوية...</p>
      </div>
    )
  }

  if (!user) return <Navigate to="/login" replace />
  return children
}

// ===== هيكل التطبيق المحمي =====
function AppLayout() {
  const [stats, setStats] = useState(null)
  const { isAdmin } = useAuth()

  useEffect(() => {
    // تهيئة الأقسام والجهات عند أول تشغيل
    seedDepartments().catch(() => {})
    seedParties().catch(() => {})

    // جلب الإحصائيات للشارات في الشريط الجانبي
    getStats().then(setStats).catch(() => {})

    const interval = setInterval(() => {
      getStats().then(setStats).catch(() => {})
    }, 60_000) // تحديث كل دقيقة

    return () => clearInterval(interval)
  }, [])

  return (
    <div className="app-layout">
      <Sidebar stats={stats} />
      <main className="main-content">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/incoming" element={<IncomingPage />} />
          <Route path="/outgoing" element={<OutgoingPage />} />
          <Route path="/search" element={<SearchPage />} />
          <Route path="/archive" element={<ArchivePage />} />
          <Route path="/reports" element={<ReportsPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          {isAdmin && <Route path="/users" element={<UsersPage />} />}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  )
}

// ===== التطبيق الرئيسي =====
function AppRoutes() {
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <div className="loading-overlay" style={{ minHeight: '100vh' }}>
        <span className="spinner spinner-lg" />
      </div>
    )
  }

  return (
    <Routes>
      <Route
        path="/login"
        element={user ? <Navigate to="/" replace /> : <LoginPage />}
      />
      <Route
        path="/*"
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      />
    </Routes>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
        <Toaster
          position="bottom-left"
          toastOptions={{
            className: 'toast-container',
            duration: 3500,
            style: {
              background: 'var(--bg-card)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border)',
              fontFamily: "'Cairo', sans-serif",
              fontSize: '14px',
              direction: 'rtl',
            },
            success: {
              iconTheme: { primary: '#27ae60', secondary: 'white' },
            },
            error: {
              iconTheme: { primary: '#e74c3c', secondary: 'white' },
            },
          }}
        />
      </AuthProvider>
    </BrowserRouter>
  )
}
