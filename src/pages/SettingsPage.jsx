import { useState, useEffect } from 'react'
import { useAuth } from '../contexts/AuthContext'
import Header from '../components/Header'
import ConfirmDialog from '../components/ConfirmDialog'
import toast from 'react-hot-toast'
import {
  Settings, User, Bell, Shield, Database, Palette, LogOut,
  Mail, Lock, Save, Info, Loader2
} from 'lucide-react'
import { getUserSettings, saveUserSettings } from '../lib/db'

function Toggle({ id, checked, onChange }) {
  return (
    <label className="toggle" htmlFor={id}>
      <input id={id} type="checkbox" checked={checked} onChange={e => onChange(e.target.checked)} />
      <span className="toggle-track" />
    </label>
  )
}

export default function SettingsPage() {
  const { user, userProfile, logout, theme, changeTheme } = useAuth()
  const [notifyNew, setNotifyNew] = useState(true)
  const [notifyUrgent, setNotifyUrgent] = useState(true)
  const [autoArchive, setAutoArchive] = useState(false)
  const [logoutConfirm, setLogoutConfirm] = useState(false)
  const [loading, setLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    if (!user) return
    setLoading(true)
    getUserSettings(user.uid)
      .then((settings) => {
        if (settings) {
          setNotifyNew(settings.notifyNew ?? true)
          setNotifyUrgent(settings.notifyUrgent ?? true)
          setAutoArchive(settings.autoArchive ?? false)
        }
      })
      .catch(() => {
        toast.error('فشل تحميل الإعدادات')
      })
      .finally(() => {
        setLoading(false)
      })
  }, [user])

  const handleSave = async () => {
    if (!user) return
    setIsSaving(true)
    try {
      await saveUserSettings(user.uid, {
        notifyNew,
        notifyUrgent,
        autoArchive,
        theme,
      })
      toast.success('تم حفظ الإعدادات بنجاح')
    } catch {
      toast.error('فشل حفظ الإعدادات')
    } finally {
      setIsSaving(false)
    }
  }

  const handleLogout = async () => {
    await logout()
    toast.success('تم تسجيل الخروج')
  }

  if (loading) {
    return (
      <>
        <Header title="الإعدادات" showNewBtn={false} />
        <div className="page-content">
          <div className="loading-overlay">
            <span className="spinner spinner-lg" />
            <p>جاري تحميل الإعدادات...</p>
          </div>
        </div>
      </>
    )
  }

  return (
    <>
      <Header title="الإعدادات" showNewBtn={false} />

      <div className="page-content">
        <div className="filter-bar">
          <div className="filter-bar-title">
            <Settings size={22} color="var(--text-muted)" />
            الإعدادات
          </div>
        </div>

        {/* معلومات الحساب */}
        <div className="settings-section">
          <div className="settings-section-header">
            <User size={18} color="var(--primary-light)" />
            معلومات الحساب
          </div>
          <div className="settings-section-body">
            <div className="form-row" style={{ marginBottom: 16 }}>
              <div className="form-group">
                <label className="form-label" htmlFor="set-name">الاسم الكامل</label>
                <input id="set-name" className="form-input" defaultValue={userProfile?.name || ''} readOnly />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="set-dept">القسم / الإدارة</label>
                <input id="set-dept" className="form-input" defaultValue={userProfile?.department || ''} readOnly />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="set-email">
                <Mail size={13} style={{ display: 'inline', marginLeft: 4 }} />
                البريد الإلكتروني
              </label>
              <input id="set-email" className="form-input" value={user?.email || ''} readOnly
                dir="ltr" style={{ textAlign: 'left' }} />
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label" htmlFor="set-role">الصلاحية</label>
              <input id="set-role" className="form-input"
                value={userProfile?.role === 'admin' ? 'مسؤول النظام' : 'مستخدم'} readOnly />
            </div>
          </div>
        </div>

        {/* الإشعارات */}
        <div className="settings-section">
          <div className="settings-section-header">
            <Bell size={18} color="var(--gold)" />
            الإشعارات
          </div>
          <div className="settings-section-body">
            <div className="settings-row">
              <div className="settings-row-info">
                <div className="settings-row-label">إشعار عند وصول مستند جديد</div>
                <div className="settings-row-desc">تلقّى تنبيهاً عند إضافة مستند وارد أو صادر</div>
              </div>
              <Toggle id="toggle-new" checked={notifyNew} onChange={setNotifyNew} />
            </div>
            <div className="settings-row">
              <div className="settings-row-info">
                <div className="settings-row-label">إشعار للمستندات العاجلة</div>
                <div className="settings-row-desc">تنبيه فوري للمستندات ذات الأولوية العاجلة</div>
              </div>
              <Toggle id="toggle-urgent" checked={notifyUrgent} onChange={setNotifyUrgent} />
            </div>
          </div>
        </div>

        {/* مظهر النظام */}
        <div className="settings-section">
          <div className="settings-section-header">
            <Palette size={18} color="var(--primary-light)" />
            مظهر النظام (المظهر العام)
          </div>
          <div className="settings-section-body">
            <div className="settings-row">
              <div className="settings-row-info">
                <div className="settings-row-label">المظهر الفاتح / الداكن</div>
                <div className="settings-row-desc">اختر المظهر العام للنظام للرؤية النهارية والليلية</div>
              </div>
              <select
                className="form-select"
                value={theme}
                onChange={e => changeTheme(e.target.value)}
                style={{ maxWidth: 160 }}
              >
                <option value="dark">وضع داكن (مظلم)</option>
                <option value="light">وضع فاتح (مضيء)</option>
              </select>
            </div>
          </div>
        </div>

        {/* إعدادات النظام */}
        <div className="settings-section">
          <div className="settings-section-header">
            <Database size={18} color="var(--accent-light)" />
            إعدادات النظام
          </div>
          <div className="settings-section-body">
            <div className="settings-row">
              <div className="settings-row-info">
                <div className="settings-row-label">الأرشفة التلقائية</div>
                <div className="settings-row-desc">نقل المستندات المعالجة تلقائياً للأرشيف بعد 90 يوماً</div>
              </div>
              <Toggle id="toggle-archive" checked={autoArchive} onChange={setAutoArchive} />
            </div>
            <div className="settings-row">
              <div className="settings-row-info">
                <div className="settings-row-label">حالة قاعدة البيانات</div>
                <div className="settings-row-desc">Firebase Firestore — اتصال نشط</div>
              </div>
              <div className="system-status">
                <span className="status-dot" />
                متصل
              </div>
            </div>
          </div>
        </div>

        <div className="settings-section">
          <div className="settings-section-header">
            <Info size={18} color="var(--text-muted)" />
            معلومات النظام
          </div>
          <div className="settings-section-body">
            <div className="settings-row">
              <div className="settings-row-info">
                <div className="settings-row-label">اسم الإدارة</div>
              </div>
              <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>إدارة الصحة الواحدة</span>
            </div>
            <div className="settings-row">
              <div className="settings-row-info">
                <div className="settings-row-label">القطاع</div>
              </div>
              <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>قطاع الطب الوقائي</span>
            </div>
            <div className="settings-row">
              <div className="settings-row-info">
                <div className="settings-row-label">الوزارة</div>
              </div>
              <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>وزارة الصحة والسكان</span>
            </div>
            <div className="settings-row">
              <div className="settings-row-info">
                <div className="settings-row-label">الإصدار</div>
              </div>
              <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>1.0.0</span>
            </div>
          </div>
        </div>


        {/* الأزرار */}
        <div style={{ display: 'flex', gap: 12, justifyContent: 'space-between' }}>
          <button className="btn btn-danger" onClick={() => setLogoutConfirm(true)}>
            <LogOut size={16} /> تسجيل الخروج
          </button>
          <button className="btn btn-primary" onClick={handleSave} disabled={isSaving}>
            {isSaving ? (
              <>
                <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} /> جاري الحفظ...
              </>
            ) : (
              <>
                <Save size={16} /> حفظ الإعدادات
              </>
            )}
          </button>
        </div>
      </div>

      <ConfirmDialog
        isOpen={logoutConfirm}
        title="تسجيل الخروج"
        message="هل تريد تسجيل الخروج من النظام؟"
        confirmLabel="خروج"
        onConfirm={handleLogout}
        onCancel={() => setLogoutConfirm(false)}
      />
    </>
  )
}
