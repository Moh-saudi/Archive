import { useState, useEffect, useCallback } from 'react'
import { subscribeToDocuments, deleteDocument, DOC_TYPES } from '../lib/db'
import DocumentCard from '../components/DocumentCard'
import DocumentModal from '../components/DocumentModal'
import DocumentViewModal from '../components/DocumentViewModal'
import ConfirmDialog from '../components/ConfirmDialog'
import Header from '../components/Header'
import toast from 'react-hot-toast'
import { Plus, Inbox } from 'lucide-react'
import Fuse from 'fuse.js'

export default function IncomingPage() {
  const [docs, setDocs] = useState([])
  const [filtered, setFiltered] = useState([])
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [priorityFilter, setPriorityFilter] = useState('')
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [viewDoc, setViewDoc] = useState(null)
  const [editDoc, setEditDoc] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)

  useEffect(() => {
    setLoading(true)
    const unsub = subscribeToDocuments((data) => {
      setDocs(data.filter(d => d.type === DOC_TYPES.INCOMING))
      setLoading(false)
    }, { type: DOC_TYPES.INCOMING })
    return () => unsub()
  }, [])

  useEffect(() => {
    let result = docs
    if (statusFilter) result = result.filter(d => d.status === statusFilter)
    if (priorityFilter) result = result.filter(d => d.priority === priorityFilter)
    if (search.trim()) {
      const fuse = new Fuse(result, {
        keys: ['subject', 'sender', 'recipient', 'docNumber', 'notes'],
        threshold: 0.4,
      })
      result = fuse.search(search).map(r => r.item)
    }
    setFiltered(result)
  }, [docs, search, statusFilter, priorityFilter])

  const handleDelete = useCallback(async () => {
    if (!deleteTarget) return
    try {
      await deleteDocument(deleteTarget.id)
      toast.success('تم حذف المستند')
    } catch {
      toast.error('فشل حذف المستند')
    } finally {
      setDeleteTarget(null)
    }
  }, [deleteTarget])

  return (
    <>
      <Header
        title="المراسلات"
        subtitle="الوارد"
        onSearch={setSearch}
        searchValue={search}
        onNewDoc={() => setModalOpen(true)}
      />

      <div className="page-content">
        <div className="filter-bar">
          <div className="filter-bar-title">
            <Inbox size={22} color="var(--accent-light)" />
            الوارد
            <span className="filter-bar-count">({filtered.length} مستند)</span>
          </div>

          <div className="filter-group">
            {['', 'pending', 'processed', 'archived'].map(s => (
              <button key={s} className={`filter-chip ${statusFilter === s ? 'active' : ''}`}
                onClick={() => setStatusFilter(s)}>
                {s === '' ? 'الكل' : s === 'pending' ? 'قيد المعالجة' : s === 'processed' ? 'تمت المعالجة' : 'مؤرشف'}
              </button>
            ))}
          </div>

          <div className="filter-group">
            {['', 'urgent', 'confidential'].map(p => (
              <button key={p} className={`filter-chip ${priorityFilter === p ? 'active' : ''}`}
                onClick={() => setPriorityFilter(p)}>
                {p === '' ? 'كل الأولويات' : p === 'urgent' ? '🔴 عاجل' : '🔒 سري'}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="loading-overlay">
            <span className="spinner spinner-lg" />
            <p>جاري التحميل...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="empty-state">
            <Inbox size={64} className="empty-state-icon" />
            <h3>{search ? 'لا توجد نتائج' : 'لا توجد مستندات واردة'}</h3>
            <p>{search ? 'جرب تغيير مصطلح البحث' : 'اضغط على "مستند جديد" لإضافة أول مستند وارد'}</p>
            {!search && (
              <button className="btn btn-primary" onClick={() => setModalOpen(true)}>
                <Plus size={16} /> إضافة مستند وارد
              </button>
            )}
          </div>
        ) : (
          <div className="doc-list">
            {filtered.map(doc => (
              <DocumentCard key={doc.id} doc={doc}
                onView={setViewDoc}
                onEdit={(d) => { setEditDoc(d); setModalOpen(true) }}
                onDelete={setDeleteTarget}
              />
            ))}
          </div>
        )}
      </div>

      <DocumentModal isOpen={modalOpen} onClose={() => { setModalOpen(false); setEditDoc(null) }}
        editDoc={editDoc} defaultType="incoming" />
      <DocumentViewModal isOpen={!!viewDoc} doc={viewDoc} onClose={() => setViewDoc(null)}
        onEdit={(d) => { setViewDoc(null); setEditDoc(d); setModalOpen(true) }} />
      <ConfirmDialog
        isOpen={!!deleteTarget}
        title="حذف المستند"
        message={`هل أنت متأكد من حذف المستند "${deleteTarget?.subject}"؟ لا يمكن التراجع عن هذا الإجراء.`}
        confirmLabel="حذف"
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </>
  )
}
