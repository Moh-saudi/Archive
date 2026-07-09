import { useState, useEffect, useCallback } from 'react'
import { fetchDocuments, updateDocument } from '../lib/db'
import DocumentViewModal from '../components/DocumentViewModal'
import DocumentModal from '../components/DocumentModal'
import ConfirmDialog from '../components/ConfirmDialog'
import Header from '../components/Header'
import { deleteDocument } from '../lib/db'
import toast from 'react-hot-toast'
import { Archive, RotateCcw, Trash2 } from 'lucide-react'
import { format } from 'date-fns'
import { ar } from 'date-fns/locale'

function fmtDate(ts) {
  if (!ts) return '—'
  const d = ts.toDate ? ts.toDate() : new Date(ts)
  return format(d, 'dd/MM/yyyy', { locale: ar })
}

const TYPE_LABELS = { incoming: 'وارد', outgoing: 'صادر' }

export default function ArchivePage() {
  const [docs, setDocs] = useState([])
  const [loading, setLoading] = useState(true)
  const [viewDoc, setViewDoc] = useState(null)
  const [editDoc, setEditDoc] = useState(null)
  const [modalOpen, setModalOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    const all = await fetchDocuments({ status: 'archived' })
    setDocs(all)
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  const restore = useCallback(async (doc) => {
    try {
      await updateDocument(doc.id, { status: 'pending' })
      toast.success('تم استعادة المستند')
      load()
    } catch {
      toast.error('فشلت الاستعادة')
    }
  }, [load])

  const handleDelete = useCallback(async () => {
    if (!deleteTarget) return
    try {
      await deleteDocument(deleteTarget.id)
      toast.success('تم الحذف النهائي')
      load()
    } catch {
      toast.error('فشل الحذف')
    } finally {
      setDeleteTarget(null)
    }
  }, [deleteTarget, load])

  return (
    <>
      <Header title="الأرشيف" showNewBtn={false} />

      <div className="page-content">
        <div className="filter-bar">
          <div className="filter-bar-title">
            <Archive size={22} color="var(--text-muted)" />
            الأرشيف
            <span className="filter-bar-count">({docs.length} مستند)</span>
          </div>
        </div>

        {loading ? (
          <div className="loading-overlay">
            <span className="spinner spinner-lg" />
            <p>جاري التحميل...</p>
          </div>
        ) : docs.length === 0 ? (
          <div className="empty-state">
            <Archive size={64} className="empty-state-icon" />
            <h3>الأرشيف فارغ</h3>
            <p>المستندات المؤرشفة ستظهر هنا</p>
          </div>
        ) : (
          <div className="archive-table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>رقم المستند</th>
                  <th>الموضوع</th>
                  <th>النوع</th>
                  <th>الجهة</th>
                  <th>تاريخ الأرشفة</th>
                  <th>الإجراءات</th>
                </tr>
              </thead>
              <tbody>
                {docs.map(doc => (
                  <tr key={doc.id} onClick={() => setViewDoc(doc)}>
                    <td>
                      <span className="doc-number">#{doc.docNumber || doc.id.slice(-6)}</span>
                    </td>
                    <td>
                      <div className="table-doc-subject">{doc.subject}</div>
                      <div className="table-doc-number">{doc.department || '—'}</div>
                    </td>
                    <td>
                      <span className={`badge badge-${doc.type}`}>{TYPE_LABELS[doc.type]}</span>
                    </td>
                    <td style={{ fontSize: 13 }}>{doc.sender}</td>
                    <td style={{ fontSize: 13, color: 'var(--text-muted)' }}>{fmtDate(doc.updatedAt)}</td>
                    <td onClick={e => e.stopPropagation()}>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button className="btn btn-ghost btn-sm btn-icon" title="استعادة"
                          onClick={() => restore(doc)}>
                          <RotateCcw size={14} />
                        </button>
                        <button className="btn btn-danger btn-sm btn-icon" title="حذف نهائي"
                          onClick={() => setDeleteTarget(doc)}>
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <DocumentViewModal isOpen={!!viewDoc} doc={viewDoc} onClose={() => setViewDoc(null)}
        onEdit={(d) => { setViewDoc(null); setEditDoc(d); setModalOpen(true) }} />
      <DocumentModal isOpen={modalOpen} onClose={() => { setModalOpen(false); setEditDoc(null) }}
        editDoc={editDoc} />
      <ConfirmDialog
        isOpen={!!deleteTarget}
        title="حذف نهائي"
        message={`سيتم حذف "${deleteTarget?.subject}" نهائياً ولا يمكن استرجاعه. هل تريد المتابعة؟`}
        confirmLabel="حذف نهائي"
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </>
  )
}
