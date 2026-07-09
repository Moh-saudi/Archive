import { Search, Bell, Plus, Menu, Sun, Moon } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'

export default function Header({ title, subtitle, onSearch, searchValue, onNewDoc, showNewBtn = true }) {
  const { theme, changeTheme } = useAuth()

  return (
    <header className="header">
      <div className="header-title">
        {title}
        {subtitle && <span> — {subtitle}</span>}
      </div>

      {onSearch !== undefined && (
        <div className="header-search">
          <Search size={16} className="search-icon" />
          <input
            type="search"
            placeholder="بحث سريع..."
            value={searchValue}
            onChange={e => onSearch(e.target.value)}
            id="header-search-input"
          />
        </div>
      )}

      <div className="header-actions" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <button
          type="button"
          className="btn btn-ghost btn-icon"
          onClick={() => changeTheme(theme === 'light' ? 'dark' : 'light')}
          title={theme === 'light' ? 'تفعيل الوضع الداكن' : 'تفعيل الوضع الفاتح'}
          style={{ width: 36, height: 36, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '50%' }}
        >
          {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
        </button>

        {showNewBtn && onNewDoc && (
          <button
            className="btn btn-primary btn-sm"
            onClick={onNewDoc}
            id="btn-new-document"
          >
            <Plus size={16} />
            مستند جديد
          </button>
        )}
      </div>
    </header>
  )
}
