import { NavLink, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import toast from 'react-hot-toast'
import {
  LayoutDashboard,
  Inbox,
  Send,
  Search,
  Archive,
  BarChart3,
  Settings,
  LogOut,
  Users,
  FileText,
  AlertCircle,
} from 'lucide-react'

const navItems = [
  {
    section: 'الرئيسية',
    items: [
      { to: '/', icon: LayoutDashboard, label: 'لوحة التحكم' },
    ],
  },
  {
    section: 'المراسلات',
    items: [
      { to: '/incoming', icon: Inbox, label: 'الوارد', badgeKey: 'pending' },
      { to: '/outgoing', icon: Send, label: 'الصادر' },
    ],
  },
  {
    section: 'الأدوات',
    items: [
      { to: '/search', icon: Search, label: 'البحث المتقدم' },
      { to: '/archive', icon: Archive, label: 'الأرشيف' },
      { to: '/reports', icon: BarChart3, label: 'التقارير' },
    ],
  },
  {
    section: 'الإدارة',
    items: [
      { to: '/settings', icon: Settings, label: 'الإعدادات' },
      { to: '/users', icon: Users, label: 'إدارة المستخدمين', adminOnly: true },
    ],
  },
]

export default function Sidebar({ stats }) {
  const { user, userProfile, logout, isAdmin } = useAuth()
  const navigate = useNavigate()

  const handleLogout = async () => {
    try {
      await logout()
      navigate('/login')
      toast.success('تم تسجيل الخروج')
    } catch {
      toast.error('حدث خطأ في تسجيل الخروج')
    }
  }

  const initials = (userProfile?.name || user?.email || 'م')
    .split(' ')
    .map(w => w[0])
    .slice(0, 2)
    .join('')

  return (
    <aside className="sidebar">
      {/* الشعار */}
      <div className="sidebar-logo">
        <img
          src="/logo.png"
          alt="شعار وزارة الصحة والسكان"
          width={48}
          height={48}
          style={{ borderRadius: '50%', objectFit: 'contain', flexShrink: 0, filter: 'drop-shadow(0 2px 6px rgba(0,0,0,0.4))' }}
        />
        <div className="sidebar-logo-text" style={{ gap: '2px' }}>
          <span style={{ fontSize: '13px', fontWeight: 800, color: 'var(--primary-light)' }}>إدارة الصحة الواحدة</span>
          <span style={{ fontSize: '9px', color: 'var(--text-secondary)', fontWeight: 600 }}>قطاع الطب الوقائي</span>
          <span style={{ fontSize: '9px', color: 'var(--text-muted)' }}>وزارة الصحة والسكان</span>
        </div>
      </div>

      {/* القائمة */}
      <nav className="sidebar-nav">
        {navItems.map((section) => {
          const visibleItems = section.items.filter(item => !item.adminOnly || isAdmin)
          if (visibleItems.length === 0) return null

          return (
            <div key={section.section} className="nav-section">
              <div className="nav-section-title">{section.section}</div>
              {visibleItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  className={({ isActive }) =>
                    `nav-item ${isActive ? 'active' : ''}`
                  }
                >
                  <item.icon size={18} className="nav-icon" />
                  {item.label}
                  {item.badgeKey && stats?.[item.badgeKey] > 0 && (
                    <span className="nav-badge">{stats[item.badgeKey]}</span>
                  )}
                </NavLink>
              ))}
            </div>
          )
        })}
      </nav>

      {/* معلومات المستخدم */}
      <div className="sidebar-footer">
        <div className="user-info" onClick={handleLogout} title="اضغط لتسجيل الخروج">
          <div className="user-avatar">{initials}</div>
          <div className="user-details">
            <div className="user-name">{userProfile?.name || user?.email}</div>
            <div className="user-role">{userProfile?.department || 'موظف'}</div>
          </div>
          <LogOut size={16} color="var(--text-muted)" />
        </div>
      </div>
    </aside>
  )
}
