import {
  collection,
  doc,
  addDoc,
  updateDoc,
  getDocs,
  getDoc,
  setDoc,
  query,
  where,
  orderBy,
  serverTimestamp,
  onSnapshot,
  limit,
  deleteField,
} from 'firebase/firestore'
import { db } from './firebase'

// ===== ثوابت =====
export const COLLECTIONS = {
  DOCUMENTS: 'documents',
  USERS: 'users',
  DEPARTMENTS: 'departments',
  AUDIT_LOG: 'audit_log',
  SETTINGS: 'settings',
}

export const DOC_TYPES = {
  INCOMING: 'incoming',
  OUTGOING: 'outgoing',
}

export const DOC_STATUS = {
  PENDING: 'pending',
  PROCESSED: 'processed',
  ARCHIVED: 'archived',
}

export const DOC_PRIORITY = {
  NORMAL: 'normal',
  URGENT: 'urgent',
  CONFIDENTIAL: 'confidential',
}

export const USER_ROLES = {
  ADMIN: 'admin',
  USER: 'user',
  VIEWER: 'viewer',
}

// ===== إدارة المستندات =====

export async function addDocument(data) {
  const ref = await addDoc(collection(db, COLLECTIONS.DOCUMENTS), {
    ...data,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    isDeleted: false,
  })
  return ref.id
}

export async function updateDocument(id, data) {
  const ref = doc(db, COLLECTIONS.DOCUMENTS, id)
  await updateDoc(ref, { ...data, updatedAt: serverTimestamp() })
}

export async function deleteDocument(id) {
  const ref = doc(db, COLLECTIONS.DOCUMENTS, id)
  await updateDoc(ref, { isDeleted: true, deletedAt: serverTimestamp() })
}

export async function getDocument(id) {
  const ref = doc(db, COLLECTIONS.DOCUMENTS, id)
  const snap = await getDoc(ref)
  if (!snap.exists()) return null
  return { id: snap.id, ...snap.data() }
}

export async function fetchDocuments({ type, status, priority, searchText } = {}) {
  let q = query(
    collection(db, COLLECTIONS.DOCUMENTS),
    where('isDeleted', '==', false),
    orderBy('createdAt', 'desc'),
    limit(200)
  )
  if (type) q = query(q, where('type', '==', type))
  if (status) q = query(q, where('status', '==', status))
  if (priority) q = query(q, where('priority', '==', priority))

  const snap = await getDocs(q)
  const docs = snap.docs.map(d => ({ id: d.id, ...d.data() }))

  if (searchText?.trim()) {
    const term = searchText.toLowerCase()
    return docs.filter(d =>
      d.subject?.toLowerCase().includes(term) ||
      d.sender?.toLowerCase().includes(term) ||
      d.recipient?.toLowerCase().includes(term) ||
      d.docNumber?.toLowerCase().includes(term) ||
      d.notes?.toLowerCase().includes(term)
    )
  }
  return docs
}

export function subscribeToDocuments(callback, filters = {}) {
  let q = query(
    collection(db, COLLECTIONS.DOCUMENTS),
    where('isDeleted', '==', false),
    orderBy('createdAt', 'desc'),
    limit(200)
  )
  if (filters.type) q = query(q, where('type', '==', filters.type))
  if (filters.status) q = query(q, where('status', '==', filters.status))

  return onSnapshot(q, (snap) => {
    const docs = snap.docs.map(d => ({ id: d.id, ...d.data() }))
    callback(docs)
  })
}

// ===== إحصائيات =====
export async function getStats() {
  const snap = await getDocs(
    query(collection(db, COLLECTIONS.DOCUMENTS), where('isDeleted', '==', false))
  )
  const docs = snap.docs.map(d => d.data())
  return {
    total: docs.length,
    incoming: docs.filter(d => d.type === DOC_TYPES.INCOMING).length,
    outgoing: docs.filter(d => d.type === DOC_TYPES.OUTGOING).length,
    pending: docs.filter(d => d.status === DOC_STATUS.PENDING).length,
    processed: docs.filter(d => d.status === DOC_STATUS.PROCESSED).length,
    archived: docs.filter(d => d.status === DOC_STATUS.ARCHIVED).length,
    urgent: docs.filter(d => d.priority === DOC_PRIORITY.URGENT).length,
  }
}

/**
 * إحصائيات شهرية حقيقية من Firestore — للرسم البياني
 */
export async function getMonthlyStats(monthsCount = 6) {
  const snap = await getDocs(
    query(collection(db, COLLECTIONS.DOCUMENTS), where('isDeleted', '==', false))
  )
  const docs = snap.docs.map(d => d.data())

  const now = new Date()
  const result = []

  for (let i = monthsCount - 1; i >= 0; i--) {
    const date = new Date(now.getFullYear(), now.getMonth() - i, 1)
    const yr = date.getFullYear()
    const mo = date.getMonth()

    const monthDocs = docs.filter(d => {
      const ts = d.createdAt?.toDate ? d.createdAt.toDate() : new Date(d.createdAt || 0)
      return ts.getFullYear() === yr && ts.getMonth() === mo
    })

    result.push({
      month: date.toLocaleDateString('ar-EG', { month: 'short', year: '2-digit' }),
      incoming: monthDocs.filter(d => d.type === DOC_TYPES.INCOMING).length,
      outgoing: monthDocs.filter(d => d.type === DOC_TYPES.OUTGOING).length,
      total: monthDocs.length,
    })
  }
  return result
}

// ===== سجل التدقيق =====
export async function logAction(action, docId, userId, details = {}) {
  await addDoc(collection(db, COLLECTIONS.AUDIT_LOG), {
    action, docId, userId, details,
    timestamp: serverTimestamp(),
  })
}

// ===== إدارة المستخدمين =====

/**
 * جلب كل المستخدمين من Firestore
 */
export async function getUsers() {
  const snap = await getDocs(
    query(collection(db, COLLECTIONS.USERS), orderBy('createdAt', 'desc'))
  )
  return snap.docs.map(d => ({ uid: d.id, ...d.data() }))
}

/**
 * إنشاء مستخدم جديد عبر Firebase REST API (لا يؤثر على الجلسة الحالية)
 */
export async function createUserViaRest(email, password) {
  const apiKey = import.meta.env.VITE_FIREBASE_API_KEY
  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, returnSecureToken: true }),
    }
  )
  const data = await res.json()
  if (data.error) {
    const msgs = {
      EMAIL_EXISTS: 'البريد الإلكتروني مسجل بالفعل',
      WEAK_PASSWORD: 'كلمة المرور ضعيفة (6 أحرف على الأقل)',
      INVALID_EMAIL: 'البريد الإلكتروني غير صالح',
    }
    throw new Error(msgs[data.error.message] || data.error.message)
  }
  return data.localId // uid
}

/**
 * حفظ ملف تعريفي للمستخدم في Firestore
 */
export async function createUserProfile(uid, profile) {
  await setDoc(doc(db, COLLECTIONS.USERS, uid), {
    ...profile,
    isActive: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })
}

/**
 * تحديث ملف تعريفي لمستخدم
 */
export async function updateUserProfile(uid, data) {
  const ref = doc(db, COLLECTIONS.USERS, uid)
  await updateDoc(ref, { ...data, updatedAt: serverTimestamp() })
}

/**
 * تعطيل/تفعيل مستخدم (حذف ناعم)
 */
export async function toggleUserStatus(uid, isActive) {
  const ref = doc(db, COLLECTIONS.USERS, uid)
  await updateDoc(ref, { isActive, updatedAt: serverTimestamp() })
}

// ===== الإعدادات =====

/**
 * جلب إعدادات المستخدم
 */
export async function getUserSettings(uid) {
  const ref = doc(db, COLLECTIONS.SETTINGS, uid)
  const snap = await getDoc(ref)
  if (!snap.exists()) return null
  return snap.data()
}

/**
 * حفظ إعدادات المستخدم في Firestore
 */
export async function saveUserSettings(uid, settings) {
  const ref = doc(db, COLLECTIONS.SETTINGS, uid)
  await setDoc(ref, {
    ...settings,
    updatedAt: serverTimestamp(),
  }, { merge: true })
}

// ===== الأقسام =====
export async function getDepartments() {
  const snap = await getDocs(collection(db, COLLECTIONS.DEPARTMENTS))
  return snap.docs.map(d => ({ id: d.id, ...d.data() }))
}

export async function seedDepartments() {
  const departments = [
    'إدارة الصحة الواحدة',
  ]
  const snap = await getDocs(collection(db, COLLECTIONS.DEPARTMENTS))
  if (snap.empty) {
    for (const name of departments) {
      await addDoc(collection(db, COLLECTIONS.DEPARTMENTS), { name })
    }
  }
}

// ===== الجهات (المرسلة والمستقبلة) =====
export async function getParties() {
  const snap = await getDocs(collection(db, 'parties'))
  return snap.docs.map(d => ({ id: d.id, ...d.data() }))
}

export async function addParty(name, type = 'both') {
  // التحقق من التكرار
  const snap = await getDocs(collection(db, 'parties'))
  const exists = snap.docs.some(d => d.data().name?.trim() === name.trim())
  if (exists) return { name }

  const ref = await addDoc(collection(db, 'parties'), {
    name: name.trim(),
    type,
    createdAt: serverTimestamp(),
  })
  return { id: ref.id, name, type }
}

export async function seedParties() {
  const defaultParties = [
    { name: 'منظمة الصحة العالمية', type: 'both' },
    { name: 'منظمة الأغذية والزراعة (الفاو)', type: 'both' },
    { name: 'المنظمة العالمية لصحة الحيوان', type: 'both' },
    { name: 'وزارة البيئة', type: 'both' },
    { name: 'وزارة الزراعة واستصلاح الأراضي', type: 'both' },
    { name: 'الهيئة القومية لسلامة الغذاء', type: 'both' },
    { name: 'قطاع الطب الوقائي', type: 'both' },
  ]
  const snap = await getDocs(collection(db, 'parties'))
  if (snap.empty) {
    for (const p of defaultParties) {
      await addDoc(collection(db, 'parties'), p)
    }
  }
}
