import { useState, useEffect, useCallback } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import toast from 'react-hot-toast'
import {
  Users, UserPlus, Edit2, ShieldCheck, ShieldOff,
  X, Loader2, User, Mail, Lock, Building, Tag
} from 'lucide-react'
import {
  getUsers, createUserViaRest, createUserProfile,
  updateUserProfile, toggleUserStatus, USER_ROLES
} from '../lib/db'
import Header from '../components/Header'
import ConfirmDialog from '../components/ConfirmDialog'
import { useAuth } from '../contexts/AuthContext'

// ===== Validation =====
const userSchema = z.object({
  name: z.string().min(2, 'الاسم مطلوب (حرفان على الأقل)'),
  email: z.string().email('بريد إلكتروني غير صالح'),
  password: z.string().min(6, 'كلمة المرور 6 أحرف على الأقل'),
  department: z.string().min(2, 'القسم مطلوب'),
  role: z.enum(['admin', 'user', 'viewer']),
})

const editSchema = z.object({
  name: z.string().min(2, 'الاسم مطلوب'),
  department: z.string().min(2, 'القسم مطلوب'),
  role: z.enum(['admin', 'user', 'viewer']),
})

const ROLE_LABELS = { admin: 'مدير النظام', user: 'موظف', viewer: 'قارئ فقط' }
const ROLE_COLORS = { admin: 'badge-urgent', user: 'badge-processed', viewer: 'badge-archived' }

const DEPARTMENTS = [
  'إدارة الصحة الواحدة',
]

// ===== Modal إضافة مستخدم =====
function AddUserModal({ isOpen, onClose, onDone }) {
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(userSchema),
    defaultValues: { role: 'user', department: 'إدارة الصحة الواحدة' },
  })

  const onSubmit = async (data) => {
    try {
      const uid = await createUserViaRest(data.email, data.password)
      await createUserProfile(uid, {
        name: data.name,
        email: data.email,
        department: data.department,
        role: data.role,
      })
      toast.success(`تم إنشاء حساب "${data.name}" بنجاح`)
      reset()
      onDone()
      onClose()
    } catch (err) {
      toast.error(err.message || 'فشل إنشاء الحساب')
    }
  }

  if (!isOpen) return null

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <h2 className="modal-title"><UserPlus size={20} color="var(--primary-light)" /> إضافة مستخدم جديد</h2>
          <button className="btn btn-ghost btn-sm btn-icon" onClick={onClose}><X size={18} /></button>
        </div>
        <form onSubmit={handleSubmit(onSubmit)}>
          <div className="modal-body">
            <div className="form-row">
              <div className="form-group">
                <label className="form-label" htmlFor="u-name">الاسم الكامل <span className="required">*</span></label>
                <input id="u-name" className="form-input" placeholder="محمد أحمد" {...register('name')} />
                {errors.name && <p className="form-error">{errors.name.message}</p>}
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="u-dept">القسم <span className="required">*</span></label>
                <select id="u-dept" className="form-select" {...register('department')}>
                  {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="u-email">البريد الإلكتروني <span className="required">*</span></label>
              <input id="u-email" className="form-input" type="email" placeholder="name@mohp.gov.eg"
                dir="ltr" style={{ textAlign: 'left' }} {...register('email')} />
              {errors.email && <p className="form-error">{errors.email.message}</p>}
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label" htmlFor="u-pass">كلمة المرور <span className="required">*</span></label>
                <input id="u-pass" className="form-input" type="password" placeholder="••••••••" {...register('password')} />
                {errors.password && <p className="form-error">{errors.password.message}</p>}
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="u-role">الصلاحية <span className="required">*</span></label>
                <select id="u-role" className="form-select" {...register('role')}>
                  <option value="admin">مدير النظام</option>
                  <option value="user">موظف</option>
                  <option value="viewer">قارئ فقط</option>
                </select>
              </div>
            </div>
            <div className="search-results-info">
              <ShieldCheck size={14} />
              المستخدم الجديد سيتمكن من تسجيل الدخول فوراً بعد الإنشاء
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-ghost" onClick={onClose}>إلغاء</button>
            <button type="submit" className="btn btn-primary" disabled={isSubmitting} id="btn-add-user">
              {isSubmitting ? <><Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} /> جاري الإنشاء...</> : <><UserPlus size={16} /> إنشاء الحساب</>}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ===== Modal تعديل مستخدم =====
function EditUserModal({ isOpen, targetUser, onClose, onDone }) {
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(editSchema),
    values: targetUser ? {
      name: targetUser.name,
      department: targetUser.department,
      role: targetUser.role,
    } : {},
  })

  const onSubmit = async (data) => {
    try {
      await updateUserProfile(targetUser.uid, data)
      toast.success('تم تحديث بيانات المستخدم')
      onDone()
      onClose()
    } catch {
      toast.error('فشل تحديث البيانات')
    }
  }

  if (!isOpen || !targetUser) return null

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal" style={{ maxWidth: 480 }}>
        <div className="modal-header">
          <h2 className="modal-title"><Edit2 size={20} color="var(--accent-light)" /> تعديل مستخدم</h2>
          <button className="btn btn-ghost btn-sm btn-icon" onClick={onClose}><X size={18} /></button>
        </div>
        <form onSubmit={handleSubmit(onSubmit)}>
          <div className="modal-body">
            <div className="form-group">
              <label className="form-label" htmlFor="eu-name">الاسم الكامل</label>
              <input id="eu-name" className="form-input" {...register('name')} />
              {errors.name && <p className="form-error">{errors.name.message}</p>}
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="eu-dept">القسم</label>
              <select id="eu-dept" className="form-select" {...register('department')}>
                {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="eu-role">الصلاحية</label>
              <select id="eu-role" className="form-select" {...register('role')}>
                <option value="admin">مدير النظام</option>
                <option value="user">موظف</option>
                <option value="viewer">قارئ فقط</option>
              </select>
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-ghost" onClick={onClose}>إلغاء</button>
            <button type="submit" className="btn btn-accent" disabled={isSubmitting} id="btn-save-user">
              {isSubmitting ? <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} /> : 'حفظ التعديلات'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ===== الصفحة الرئيسية =====
export default function UsersPage() {
  const { user: currentUser, isAdmin } = useAuth()
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [addOpen, setAddOpen] = useState(false)
  const [editTarget, setEditTarget] = useState(null)
  const [toggleTarget, setToggleTarget] = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const data = await getUsers()
      setUsers(data)
    } catch (err) {
      toast.error('فشل تحميل المستخدمين')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  const handleToggle = async () => {
    if (!toggleTarget) return
    try {
      await toggleUserStatus(toggleTarget.uid, !toggleTarget.isActive)
      toast.success(toggleTarget.isActive ? 'تم تعطيل الحساب' : 'تم تفعيل الحساب')
      load()
    } catch {
      toast.error('فشلت العملية')
    } finally {
      setToggleTarget(null)
    }
  }

  return (
    <>
      <Header title="إدارة المستخدمين" showNewBtn={false} />

      <div className="page-content">
        <div className="filter-bar">
          <div className="filter-bar-title">
            <Users size={22} color="var(--accent-light)" />
            المستخدمون
            <span className="filter-bar-count">({users.length} حساب)</span>
          </div>
          {isAdmin && (
            <button className="btn btn-primary" onClick={() => setAddOpen(true)} id="btn-open-add-user">
              <UserPlus size={16} /> إضافة مستخدم
            </button>
          )}
        </div>

        {loading ? (
          <div className="loading-overlay"><span className="spinner spinner-lg" /><p>جاري التحميل...</p></div>
        ) : users.length === 0 ? (
          <div className="empty-state">
            <Users size={64} className="empty-state-icon" />
            <h3>لا يوجد مستخدمون</h3>
            <p>اضغط على "إضافة مستخدم" لإنشاء أول حساب</p>
          </div>
        ) : (
          <div className="archive-table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>المستخدم</th>
                  <th>القسم</th>
                  <th>الصلاحية</th>
                  <th>الحالة</th>
                  <th>تاريخ الإنشاء</th>
                  {isAdmin && <th>الإجراءات</th>}
                </tr>
              </thead>
              <tbody>
                {users.map(u => {
                  const initials = u.name?.split(' ').map(w => w[0]).slice(0, 2).join('') || '؟'
                  const isCurrent = u.uid === currentUser?.uid
                  const createdDate = u.createdAt?.toDate
                    ? u.createdAt.toDate().toLocaleDateString('ar-EG')
                    : u.createdAt?.split('T')[0] || '—'

                  return (
                    <tr key={u.uid}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <div className="user-avatar" style={{ width: 36, height: 36, fontSize: 13 }}>{initials}</div>
                          <div>
                            <div className="table-doc-subject">
                              {u.name}
                              {isCurrent && <span className="badge badge-incoming" style={{ marginRight: 8, fontSize: 10 }}>أنت</span>}
                            </div>
                            <div className="table-doc-number">{u.email}</div>
                          </div>
                        </div>
                      </td>
                      <td style={{ fontSize: 13 }}>{u.department || '—'}</td>
                      <td><span className={`badge ${ROLE_COLORS[u.role] || 'badge-archived'}`}>{ROLE_LABELS[u.role] || u.role}</span></td>
                      <td>
                        {u.isActive !== false
                          ? <span className="badge badge-processed">نشط</span>
                          : <span className="badge badge-archived">معطّل</span>
                        }
                      </td>
                      <td style={{ fontSize: 12, color: 'var(--text-muted)' }}>{createdDate}</td>
                      {isAdmin && (
                        <td onClick={e => e.stopPropagation()}>
                          <div style={{ display: 'flex', gap: 6 }}>
                            <button className="btn btn-ghost btn-sm btn-icon" title="تعديل"
                              onClick={() => setEditTarget(u)}>
                              <Edit2 size={14} />
                            </button>
                            {!isCurrent && (
                              <button
                                className={u.isActive !== false ? 'btn btn-danger btn-sm btn-icon' : 'btn btn-accent btn-sm btn-icon'}
                                title={u.isActive !== false ? 'تعطيل' : 'تفعيل'}
                                onClick={() => setToggleTarget(u)}
                              >
                                {u.isActive !== false ? <ShieldOff size={14} /> : <ShieldCheck size={14} />}
                              </button>
                            )}
                          </div>
                        </td>
                      )}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* صناديق الصلاحيات */}
        <div className="info-box-grid" style={{ marginTop: 24 }}>
          <div className="info-box" style={{ '--info-box-color': '#e74c3c' }}>
            <div className="info-box-label">مدير النظام</div>
            <div className="info-box-value">يمكنه إضافة/تعديل/حذف المستندات والمستخدمين</div>
          </div>
          <div className="info-box" style={{ '--info-box-color': '#27ae60' }}>
            <div className="info-box-label">موظف</div>
            <div className="info-box-value">يمكنه إضافة وتعديل المستندات فقط</div>
          </div>
          <div className="info-box">
            <div className="info-box-label">قارئ فقط</div>
            <div className="info-box-value">يمكنه العرض والبحث فقط، لا يمكنه التعديل</div>
          </div>
        </div>
      </div>

      <AddUserModal isOpen={addOpen} onClose={() => setAddOpen(false)} onDone={load} />
      <EditUserModal isOpen={!!editTarget} targetUser={editTarget}
        onClose={() => setEditTarget(null)} onDone={load} />
      <ConfirmDialog
        isOpen={!!toggleTarget}
        title={toggleTarget?.isActive !== false ? 'تعطيل الحساب' : 'تفعيل الحساب'}
        message={`هل تريد ${toggleTarget?.isActive !== false ? 'تعطيل' : 'تفعيل'} حساب "${toggleTarget?.name}"؟`}
        confirmLabel={toggleTarget?.isActive !== false ? 'تعطيل' : 'تفعيل'}
        danger={toggleTarget?.isActive !== false}
        onConfirm={handleToggle}
        onCancel={() => setToggleTarget(null)}
      />
    </>
  )
}
