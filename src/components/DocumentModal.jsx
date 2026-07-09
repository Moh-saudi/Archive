import { useState, useRef, useCallback, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import toast from 'react-hot-toast'
import imageCompression from 'browser-image-compression'
import { X, Upload, FileText, Trash2, Loader2 } from 'lucide-react'
import { addDocument, updateDocument, DOC_TYPES, DOC_STATUS, DOC_PRIORITY, getParties, addParty, getUsers } from '../lib/db'
import { uploadToR2, generateFilePath } from '../lib/r2'
import { useAuth } from '../contexts/AuthContext'

// ===== Validation Schema =====
const schema = z.object({
  type: z.enum(['incoming', 'outgoing']),
  docNumber: z.string().min(1, 'رقم المستند مطلوب'),
  subject: z.string().min(3, 'الموضوع مطلوب (3 أحرف على الأقل)'),
  sender: z.string().min(2, 'الجهة المُرسِلة مطلوبة'),
  recipient: z.string().min(2, 'الجهة المُستقبِلة مطلوبة'),
  department: z.string().optional(),
  status: z.enum(['pending', 'processed', 'archived']),
  priority: z.enum(['normal', 'urgent', 'confidential']),
  docDate: z.string().min(1, 'تاريخ المستند مطلوب'),
  notes: z.string().optional(),
  responsible: z.string().optional(),
  assignedTo: z.string().optional(),
  letterType: z.string().optional(),
})

// ===== File Item =====
function FileItem({ file, progress, onRemove }) {
  const sizeMB = (file.size / 1024 / 1024).toFixed(2)
  return (
    <div className="upload-file-item">
      <FileText size={18} color="var(--accent)" />
      <div className="upload-file-info">
        <div className="upload-file-name">{file.name}</div>
        <div className="upload-file-size">{sizeMB} ميغابايت</div>
        {progress !== undefined && (
          <div className="upload-progress">
            <div className="upload-progress-bar" style={{ width: `${progress}%` }} />
          </div>
        )}
      </div>
      {progress === undefined && (
        <button
          type="button"
          className="btn btn-danger btn-sm btn-icon"
          onClick={onRemove}
        >
          <Trash2 size={14} />
        </button>
      )}
    </div>
  )
}

// ===== Main Modal =====
export default function DocumentModal({ isOpen, onClose, editDoc, defaultType }) {
  const { user, userProfile } = useAuth()
  const [files, setFiles] = useState([])
  const [uploading, setUploading] = useState(false)
  const [progress, setProgress] = useState({})
  const [dragOver, setDragOver] = useState(false)
  const [parties, setParties] = useState([])
  const [users, setUsers] = useState([])
  const fileRef = useRef()

  useEffect(() => {
    if (isOpen) {
      getParties().then(setParties).catch(() => {})
      getUsers().then(setUsers).catch(() => {})
    }
  }, [isOpen])

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: editDoc ? {
      type: editDoc.type,
      docNumber: editDoc.docNumber,
      subject: editDoc.subject,
      sender: editDoc.sender,
      recipient: editDoc.recipient,
      department: editDoc.department,
      status: editDoc.status,
      priority: editDoc.priority,
      docDate: editDoc.docDate,
      notes: editDoc.notes,
      responsible: editDoc.responsible || '',
      assignedTo: editDoc.assignedTo || '',
      letterType: editDoc.letterType || 'خطاب',
    } : {
      type: defaultType || DOC_TYPES.INCOMING,
      status: DOC_STATUS.PENDING,
      priority: DOC_PRIORITY.NORMAL,
      docDate: new Date().toISOString().split('T')[0],
      department: 'إدارة الصحة الواحدة',
      responsible: '',
      assignedTo: '',
      letterType: 'خطاب',
    },
  })

  const docType = watch('type')

  const handleFileSelect = useCallback(async (selectedFiles) => {
    const validTypes = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document']
    const maxSize = 20 * 1024 * 1024 // 20 MB

    const valid = []
    for (const file of selectedFiles) {
      if (!validTypes.includes(file.type)) {
        toast.error(`نوع الملف غير مدعوم: ${file.name}`)
        continue
      }
      if (file.size > maxSize) {
        toast.error(`حجم الملف كبير جداً: ${file.name}`)
        continue
      }

      // ضغط الصور
      if (file.type.startsWith('image/')) {
        try {
          const compressed = await imageCompression(file, {
            maxSizeMB: 2,
            maxWidthOrHeight: 1920,
            useWebWorker: true,
          })
          valid.push(compressed)
        } catch {
          valid.push(file)
        }
      } else {
        valid.push(file)
      }
    }

    setFiles(prev => [...prev, ...valid])
  }, [])

  const onDrop = useCallback((e) => {
    e.preventDefault()
    setDragOver(false)
    handleFileSelect(Array.from(e.dataTransfer.files))
  }, [handleFileSelect])

  const onSubmit = async (data) => {
    setUploading(true)
    try {
      // رفع المرفقات
      const docId = editDoc?.id || `doc_${Date.now()}`
      const attachments = editDoc?.attachments ? [...editDoc.attachments] : []

      for (const file of files) {
        const path = generateFilePath(docId, file.name)
        const url = await uploadToR2(file, path, (pct) => {
          setProgress(prev => ({ ...prev, [file.name]: pct }))
        })
        attachments.push({ name: file.name, url, size: file.size, path })
      }

      // حفظ الجهات تلقائياً في قاعدة البيانات إذا لم تكن موجودة
      if (data.sender?.trim()) {
        await addParty(data.sender, 'both')
      }
      if (data.recipient?.trim()) {
        await addParty(data.recipient, 'both')
      }

      const docData = {
        ...data,
        attachments,
      }

      if (editDoc) {
        docData.createdBy = editDoc.createdBy || user?.uid
        docData.createdByName = editDoc.createdByName || userProfile?.name || user?.email
        docData.updatedBy = user?.uid
        docData.updatedByName = userProfile?.name || user?.email
        await updateDocument(editDoc.id, docData)
        toast.success('تم تحديث المستند بنجاح')
      } else {
        docData.createdBy = user?.uid
        docData.createdByName = userProfile?.name || user?.email
        await addDocument(docData)
        toast.success('تمت إضافة المستند بنجاح')
      }

      reset()
      setFiles([])
      setProgress({})
      onClose()
    } catch (err) {
      console.error(err)
      toast.error('حدث خطأ أثناء الحفظ')
    } finally {
      setUploading(false)
    }
  }

  const handleClose = () => {
    if (!isSubmitting && !uploading) {
      reset()
      setFiles([])
      setProgress({})
      onClose()
    }
  }

  if (!isOpen) return null

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && handleClose()}>
      <div className="modal" role="dialog" aria-modal="true">
        {/* Header */}
        <div className="modal-header">
          <h2 className="modal-title">
            <FileText size={20} color="var(--primary-light)" />
            {editDoc ? 'تعديل المستند' : 'إضافة مستند جديد'}
          </h2>
          <button className="btn btn-ghost btn-sm btn-icon" onClick={handleClose}>
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit(onSubmit)}>
          <div className="modal-body">
            {/* نوع المستند */}
            <div className="tab-bar" style={{ marginBottom: 20 }}>
              <label style={{ flex: 1 }}>
                <input type="radio" value="incoming" {...register('type')} style={{ display: 'none' }} />
                <span className={`tab-item tab-incoming ${docType === 'incoming' ? 'active' : ''}`} style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                  📥 وارد
                </span>
              </label>
              <label style={{ flex: 1 }}>
                <input type="radio" value="outgoing" {...register('type')} style={{ display: 'none' }} />
                <span className={`tab-item tab-outgoing ${docType === 'outgoing' ? 'active' : ''}`} style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                  📤 صادر
                </span>
              </label>
            </div>

            {/* الصف الأول */}
            <div className="form-row">
              <div className="form-group">
                <label className="form-label" htmlFor="doc-number">
                  رقم المستند <span className="required">*</span>
                </label>
                <input
                  id="doc-number"
                  className="form-input"
                  placeholder="مثال: 2024/001"
                  {...register('docNumber')}
                />
                {errors.docNumber && <p className="form-error">{errors.docNumber.message}</p>}
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="doc-date">
                  تاريخ المستند <span className="required">*</span>
                </label>
                <input
                  id="doc-date"
                  type="date"
                  className="form-input"
                  {...register('docDate')}
                />
                {errors.docDate && <p className="form-error">{errors.docDate.message}</p>}
              </div>
            </div>

            {/* الموضوع */}
            <div className="form-group">
              <label className="form-label" htmlFor="doc-subject">
                موضوع المستند <span className="required">*</span>
              </label>
              <input
                id="doc-subject"
                className="form-input"
                placeholder="أدخل موضوع المستند..."
                {...register('subject')}
              />
              {errors.subject && <p className="form-error">{errors.subject.message}</p>}
            </div>

            {/* المُرسِل والمستقبِل */}
            <div className="form-row">
              <div className="form-group">
                <label className="form-label" htmlFor="doc-sender">
                  الجهة المُرسِلة <span className="required">*</span>
                </label>
                <div style={{ display: 'flex', gap: 6 }}>
                  <input
                    id="doc-sender"
                    className="form-input"
                    list="senders-list"
                    placeholder={docType === 'incoming' ? 'الجهة الخارجية' : 'الإدارة المُرسِلة'}
                    {...register('sender')}
                    style={{ flex: 1 }}
                  />
                  <button
                    type="button"
                    className="btn btn-accent btn-sm"
                    title="إضافة جهة جديدة"
                    onClick={async () => {
                      const val = watch('sender')
                      if (val?.trim()) {
                        await addParty(val, 'both')
                        toast.success('تم تسجيل الجهة بنجاح')
                        getParties().then(setParties).catch(() => {})
                      } else {
                        toast.error('يرجى كتابة الاسم أولاً')
                      }
                    }}
                    style={{ padding: '0 12px', fontSize: 16, fontWeight: 'bold' }}
                  >
                    +
                  </button>
                </div>
                {errors.sender && <p className="form-error">{errors.sender.message}</p>}
                <datalist id="senders-list">
                  {parties.map(p => (
                    <option key={p.id || p.name} value={p.name} />
                  ))}
                </datalist>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="doc-recipient">
                  الجهة المُستقبِلة <span className="required">*</span>
                </label>
                <div style={{ display: 'flex', gap: 6 }}>
                  <input
                    id="doc-recipient"
                    className="form-input"
                    list="recipients-list"
                    placeholder={docType === 'outgoing' ? 'الجهة الخارجية' : 'الإدارة المستقبِلة'}
                    {...register('recipient')}
                    style={{ flex: 1 }}
                  />
                  <button
                    type="button"
                    className="btn btn-accent btn-sm"
                    title="إضافة جهة جديدة"
                    onClick={async () => {
                      const val = watch('recipient')
                      if (val?.trim()) {
                        await addParty(val, 'both')
                        toast.success('تم تسجيل الجهة بنجاح')
                        getParties().then(setParties).catch(() => {})
                      } else {
                        toast.error('يرجى كتابة الاسم أولاً')
                      }
                    }}
                    style={{ padding: '0 12px', fontSize: 16, fontWeight: 'bold' }}
                  >
                    +
                  </button>
                </div>
                {errors.recipient && <p className="form-error">{errors.recipient.message}</p>}
                <datalist id="recipients-list">
                  {parties.map(p => (
                    <option key={p.id || p.name} value={p.name} />
                  ))}
                </datalist>
              </div>
            </div>

            {/* الحالة والأولوية */}
            <div className="form-row">
              <div className="form-group">
                <label className="form-label" htmlFor="doc-status">الحالة</label>
                <select id="doc-status" className="form-select" {...register('status')}>
                  <option value="pending">قيد المعالجة</option>
                  <option value="processed">تمت المعالجة</option>
                  <option value="archived">مؤرشف</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="doc-priority">الأولوية</label>
                <select id="doc-priority" className="form-select" {...register('priority')}>
                  <option value="normal">عادي</option>
                  <option value="urgent">عاجل</option>
                  <option value="confidential">سري</option>
                </select>
              </div>
            </div>

            {/* القسم ونوع الخطاب */}
            <div className="form-row">
              <div className="form-group">
                <label className="form-label" htmlFor="doc-department">القسم / الإدارة</label>
                <input
                  id="doc-department"
                  className="form-input"
                  readOnly
                  {...register('department')}
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="doc-letter-type">نوع الخطاب / المعاملة</label>
                <select id="doc-letter-type" className="form-select" {...register('letterType')}>
                  <option value="خطاب">خطاب رسمي</option>
                  <option value="دعوة">دعوة</option>
                  <option value="استعجال">خطاب استعجال</option>
                  <option value="قرار">قرار</option>
                  <option value="منشور">منشور دوري</option>
                  <option value="تقرير">تقرير</option>
                  <option value="مذكرة">مذكرة عرض</option>
                  <option value="أخرى">أخرى</option>
                </select>
              </div>
            </div>

            {/* المسؤول والموظف الموكل إليه */}
            <div className="form-row">
              <div className="form-group">
                <label className="form-label" htmlFor="doc-responsible">المسؤول عن الملف</label>
                <select id="doc-responsible" className="form-select" {...register('responsible')}>
                  <option value="">-- اختر المسؤول --</option>
                  {users.map(u => (
                    <option key={u.uid} value={u.name}>{u.name} ({u.department || 'موظف'})</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="doc-assigned-to">الموظف الموكل إليه للعمل عليه</label>
                <select id="doc-assigned-to" className="form-select" {...register('assignedTo')}>
                  <option value="">-- اختر الموظف --</option>
                  {users.map(u => (
                    <option key={u.uid} value={u.name}>{u.name} ({u.department || 'موظف'})</option>
                  ))}
                </select>
              </div>
            </div>

            {/* الملاحظات */}
            <div className="form-group">
              <label className="form-label" htmlFor="doc-notes">ملاحظات</label>
              <textarea
                id="doc-notes"
                className="form-textarea"
                placeholder="أي تفاصيل إضافية..."
                rows={3}
                {...register('notes')}
              />
            </div>

            {/* منطقة الرفع */}
            <div
              className={`upload-zone ${dragOver ? 'drag-over' : ''}`}
              onDrop={onDrop}
              onDragOver={e => { e.preventDefault(); setDragOver(true) }}
              onDragLeave={() => setDragOver(false)}
              onClick={() => fileRef.current?.click()}
            >
              <input
                ref={fileRef}
                type="file"
                style={{ display: 'none' }}
                multiple
                accept=".pdf,.jpg,.jpeg,.png,.webp,.doc,.docx"
                onChange={e => handleFileSelect(Array.from(e.target.files))}
              />
              <Upload size={48} className="upload-icon" />
              <p className="upload-text">اسحب الملفات هنا أو اضغط للاختيار</p>
              <p className="upload-hint">PDF، صور، Word — حتى 20 ميغابايت لكل ملف</p>
            </div>

            {/* قائمة الملفات */}
            {files.length > 0 && (
              <div className="upload-file-list" style={{ marginTop: 12 }}>
                {files.map((file, i) => (
                  <FileItem
                    key={`${file.name}-${i}`}
                    file={file}
                    progress={progress[file.name]}
                    onRemove={() => setFiles(prev => prev.filter((_, j) => j !== i))}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="modal-footer">
            <button
              type="button"
              className="btn btn-ghost"
              onClick={handleClose}
              disabled={isSubmitting || uploading}
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={isSubmitting || uploading}
              id="btn-submit-document"
            >
              {(isSubmitting || uploading) ? (
                <><Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} /> جاري الحفظ...</>
              ) : (
                editDoc ? 'حفظ التعديلات' : 'إضافة المستند'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
