import { useState } from 'react'
import { useAuth } from '../contexts/AuthContext'
import toast from 'react-hot-toast'
import { LogIn, Eye, EyeOff, Shield } from 'lucide-react'

export default function LoginPage() {
  const { login, loginWithGoogle } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!email || !password) {
      toast.error('يرجى إدخال البريد الإلكتروني وكلمة المرور')
      return
    }
    setLoading(true)
    try {
      await login(email, password)
      toast.success('تم تسجيل الدخول بنجاح')
    } catch (err) {
      const messages = {
        'auth/invalid-credential': 'البريد الإلكتروني أو كلمة المرور غير صحيحة',
        'auth/user-not-found': 'لا يوجد مستخدم بهذا البريد الإلكتروني',
        'auth/wrong-password': 'كلمة المرور غير صحيحة',
        'auth/too-many-requests': 'تم تجاوز عدد المحاولات المسموح بها، يرجى المحاولة لاحقاً',
        'auth/network-request-failed': 'خطأ في الاتصال بالشبكة',
        'auth/email-already-in-use': 'البريد الإلكتروني مستخدم بالفعل',
        'auth/weak-password': 'كلمة المرور ضعيفة جداً',
      }
      toast.error(messages[err.code] || err.message || 'حدث خطأ في تسجيل الدخول')
    } finally {
      setLoading(false)
    }
  }

  const handleGoogleLogin = async () => {
    setLoading(true)
    try {
      await loginWithGoogle()
      toast.success('تم تسجيل الدخول بواسطة Google بنجاح')
    } catch (err) {
      console.error(err)
      if (err.code !== 'auth/popup-closed-by-user') {
        toast.error('حدث خطأ أثناء تسجيل الدخول بواسطة Google')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="login-page">
      <div className="login-bg" />
      <div className="login-bg-grid" />

      <div className="login-card">
        {/* رأس الكارد - باللون الأسود الداكن */}
        <div className="login-card-header">
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 12 }}>
            <img
              src="/logo.png"
              alt="شعار وزارة الصحة والسكان"
              style={{
                width: 90,
                height: 90,
                objectFit: 'contain',
                filter: 'drop-shadow(0 4px 8px rgba(0,0,0,0.3))',
              }}
            />
          </div>
          <h1>إدارة الصحة الواحدة</h1>
          <p style={{ fontSize: '13px', color: '#e2e8f0', fontWeight: 600, marginBottom: '6px' }}>
            وزارة الصحة والسكان — قطاع الطب الوقائي
          </p>
          <p style={{ fontSize: '11px', color: '#94a3b8' }}>
            نظام إدارة الوارد والصادر
          </p>
        </div>

        {/* جسم الكارد - باللون الأبيض/الفاتح */}
        <div className="login-card-body">
          <div className="login-divider" style={{ marginTop: 0 }}>
            <span><Shield size={12} style={{ display: 'inline', marginLeft: 4 }} />بوابة الدخول الآمن</span>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label" htmlFor="login-email">
                البريد الإلكتروني
              </label>
              <input
                id="login-email"
                type="email"
                className="form-input"
                placeholder="example@mohp.gov.eg"
                value={email}
                onChange={e => setEmail(e.target.value)}
                autoComplete="email"
                dir="ltr"
                style={{ textAlign: 'left' }}
              />
            </div>

            <div className="form-group" style={{ position: 'relative' }}>
              <label className="form-label" htmlFor="login-password">
                كلمة المرور
              </label>
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                className="form-input"
                placeholder="••••••••"
                value={password}
                onChange={e => setPassword(e.target.value)}
                autoComplete="current-password"
                style={{ paddingLeft: 44 }}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                style={{
                  position: 'absolute',
                  left: 12,
                  bottom: 10,
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  color: '#64748b',
                  padding: 0,
                }}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>

            <button
              type="submit"
              className="btn btn-login-submit"
              style={{ width: '100%', justifyContent: 'center', marginTop: 8 }}
              disabled={loading}
            >
              {loading ? (
                <span className="spinner" />
              ) : (
                <>
                  <LogIn size={18} />
                  تسجيل الدخول
                </>
              )}
            </button>
          </form>

          {/* زر جوجل للدخول */}
          <div className="login-social-divider">
            <span>أو يمكنك الدخول عبر</span>
          </div>

          <div style={{ display: 'flex', justifyContent: 'center', marginTop: 8 }}>
            <button
              type="button"
              onClick={handleGoogleLogin}
              className="btn-google-logo-only"
              title="تسجيل الدخول باستخدام Google"
              disabled={loading}
            >
              <svg viewBox="0 0 24 24" width="22" height="22">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
              </svg>
            </button>
          </div>

          <p className="login-secure-footer" style={{ marginTop: 28 }}>
            نظام مؤمَّن ومشفَّر — جميع الإجراءات محفوظة ومسجلة
          </p>
        </div>
      </div>
    </div>
  )
}
