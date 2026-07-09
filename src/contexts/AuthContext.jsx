import { createContext, useContext, useState, useEffect } from 'react'
import {
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  createUserWithEmailAndPassword,
  updateProfile,
  GoogleAuthProvider,
  signInWithPopup,
} from 'firebase/auth'
import { doc, getDoc, setDoc } from 'firebase/firestore'
import { auth, db } from '../lib/firebase'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [userProfile, setUserProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [theme, setTheme] = useState('dark')

  // ===== مشتقات مفيدة =====
  const isAdmin = userProfile?.role === 'admin'
  const isViewer = userProfile?.role === 'viewer'
  const canWrite = userProfile?.role === 'admin' || userProfile?.role === 'user'

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        setUser(firebaseUser)
        try {
          const profileRef = doc(db, 'users', firebaseUser.uid)
          const profileSnap = await getDoc(profileRef)
          if (profileSnap.exists()) {
            setUserProfile(profileSnap.data())
          } else {
            const defaultProfile = {
              name: firebaseUser.displayName || firebaseUser.email?.split('@')[0],
              email: firebaseUser.email,
              role: 'admin', // أول مستخدم يُعدّ مديراً تلقائياً
              department: 'إدارة الصحة الواحدة',
              isActive: true,
              createdAt: new Date().toISOString(),
            }
            await setDoc(profileRef, defaultProfile)
            setUserProfile(defaultProfile)
          }

          // جلب إعدادات الثيم وتطبيقه
          const settingsRef = doc(db, 'settings', firebaseUser.uid)
          const settingsSnap = await getDoc(settingsRef)
          if (settingsSnap.exists()) {
            const data = settingsSnap.data()
            const userTheme = data.theme || 'dark'
            setTheme(userTheme)
            document.body.classList.toggle('light', userTheme === 'light')
          } else {
            setTheme('dark')
            document.body.classList.remove('light')
          }
        } catch (err) {
          console.error('خطأ في جلب الملف التعريفي أو الإعدادات:', err)
        }
      } else {
        setUser(null)
        setUserProfile(null)
        setTheme('dark')
        document.body.classList.remove('light')
      }
      setLoading(false)
    })
    return () => unsubscribe()
  }, [])

  const login = async (email, password) => {
    return await signInWithEmailAndPassword(auth, email, password)
  }

  const logout = async () => {
    await signOut(auth)
  }

  const register = async (email, password, name, department = 'إدارة الصحة الواحدة', role = 'user') => {
    const result = await createUserWithEmailAndPassword(auth, email, password)
    await updateProfile(result.user, { displayName: name })
    await setDoc(doc(db, 'users', result.user.uid), {
      name, email, role, department,
      isActive: true,
      createdAt: new Date().toISOString(),
    })
    return result
  }

  /** تحديث ملف المستخدم الحالي في الذاكرة */
  const refreshProfile = async () => {
    if (!user) return
    const profileRef = doc(db, 'users', user.uid)
    const snap = await getDoc(profileRef)
    if (snap.exists()) setUserProfile(snap.data())
  }

  const changeTheme = async (newTheme) => {
    setTheme(newTheme)
    document.body.classList.toggle('light', newTheme === 'light')
    if (user) {
      try {
        await setDoc(doc(db, 'settings', user.uid), { theme: newTheme, updatedAt: new Date().toISOString() }, { merge: true })
      } catch (err) {
        console.error('فشل حفظ الثيم:', err)
      }
    }
  }

  const loginWithGoogle = async () => {
    const provider = new GoogleAuthProvider()
    return await signInWithPopup(auth, provider)
  }

  return (
    <AuthContext.Provider value={{
      user, userProfile, loading, theme,
      isAdmin, isViewer, canWrite,
      login, logout, register, refreshProfile, changeTheme, loginWithGoogle,
    }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
