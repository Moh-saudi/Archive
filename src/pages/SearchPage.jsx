import { useState, useEffect } from 'react'
import { fetchDocuments } from '../lib/db'
import DocumentCard from '../components/DocumentCard'
import DocumentViewModal from '../components/DocumentViewModal'
import DocumentModal from '../components/DocumentModal'
import Header from '../components/Header'
import Fuse from 'fuse.js'
import { Search, FileText } from 'lucide-react'

const TYPE_OPTS = [
  { value: '', label: 'الكل' },
  { value: 'incoming', label: '📥 وارد' },
  { value: 'outgoing', label: '📤 صادر' },
]
const STATUS_OPTS = [
  { value: '', label: 'كل الحالات' },
  { value: 'pending', label: 'قيد المعالجة' },
  { value: 'processed', label: 'تمت المعالجة' },
  { value: 'archived', label: 'مؤرشف' },
]
const PRIORITY_OPTS = [
  { value: '', label: 'كل الأولويات' },
  { value: 'normal', label: 'عادي' },
  { value: 'urgent', label: '🔴 عاجل' },
  { value: 'confidential', label: '🔒 سري' },
]

export default function SearchPage() {
  const [allDocs, setAllDocs] = useState([])
  const [results, setResults] = useState([])
  const [query, setQuery] = useState('')
  const [typeFilter, setTypeFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [priorityFilter, setPriorityFilter] = useState('')
  const [loading, setLoading] = useState(false)
  const [searched, setSearched] = useState(false)
  const [viewDoc, setViewDoc] = useState(null)
  const [editDoc, setEditDoc] = useState(null)
  const [modalOpen, setModalOpen] = useState(false)

  // تحميل كل المستندات مرة واحدة
  useEffect(() => {
    fetchDocuments().then(setAllDocs)
  }, [])

  // بحث فوري عند تغيير أي فلتر
  useEffect(() => {
    if (!query.trim() && !typeFilter && !statusFilter && !priorityFilter) {
      setResults([])
      setSearched(false)
      return
    }

    setLoading(true)
    setSearched(true)

    let pool = allDocs
    if (typeFilter) pool = pool.filter(d => d.type === typeFilter)
    if (statusFilter) pool = pool.filter(d => d.status === statusFilter)
    if (priorityFilter) pool = pool.filter(d => d.priority === priorityFilter)

    if (query.trim()) {
      const fuse = new Fuse(pool, {
        keys: [
          { name: 'subject', weight: 0.4 },
          { name: 'sender', weight: 0.2 },
          { name: 'recipient', weight: 0.2 },
          { name: 'docNumber', weight: 0.15 },
          { name: 'notes', weight: 0.05 },
        ],
        threshold: 0.35,
        includeScore: true,
      })
      pool = fuse.search(query).map(r => r.item)
    }

    setResults(pool)
    setLoading(false)
  }, [query, typeFilter, statusFilter, priorityFilter, allDocs])

  return (
    <>
      <Header title="البحث المتقدم" showNewBtn={false} />

      <div className="page-content">
        <div className="search-page-header">
          <h1 className="page-header" style={{ marginBottom: 16 }}>
            <Search size={22} color="var(--primary-light)" />
            البحث في <span style={{ color: 'var(--primary-light)' }}>المستندات</span>
          </h1>

          {/* حقل البحث */}
          <div className="search-input-wrap">
            <span className="search-input-icon"><Search size={20} /></span>
            <input
              id="search-main-input"
              type="search"
              placeholder="ابحث بالموضوع، رقم المستند، الجهة المُرسِلة أو المستقبِلة..."
              value={query}
              onChange={e => setQuery(e.target.value)}
              autoFocus
            />
          </div>

          {/* الفلاتر */}
          <div className="search-filters">
            {TYPE_OPTS.map(o => (
              <button key={o.value} className={`filter-chip ${typeFilter === o.value ? 'active' : ''}`}
                onClick={() => setTypeFilter(o.value)}>{o.label}</button>
            ))}

            <span style={{ width: 1, height: 20, background: 'var(--border)', margin: '0 4px' }} />

            {STATUS_OPTS.map(o => (
              <button key={o.value} className={`filter-chip ${statusFilter === o.value ? 'active' : ''}`}
                onClick={() => setStatusFilter(o.value)}>{o.label}</button>
            ))}

            <span style={{ width: 1, height: 20, background: 'var(--border)', margin: '0 4px' }} />

            {PRIORITY_OPTS.map(o => (
              <button key={o.value} className={`filter-chip ${priorityFilter === o.value ? 'active' : ''}`}
                onClick={() => setPriorityFilter(o.value)}>{o.label}</button>
            ))}
          </div>
        </div>

        {/* النتائج */}
        {loading ? (
          <div className="loading-overlay">
            <span className="spinner spinner-lg" />
            <p>جاري البحث...</p>
          </div>
        ) : !searched ? (
          <div className="empty-state">
            <Search size={64} className="empty-state-icon" />
            <h3>ابدأ البحث</h3>
            <p>اكتب كلمة بحث أو اختر فلتراً لعرض النتائج</p>
          </div>
        ) : results.length === 0 ? (
          <div className="empty-state">
            <FileText size={64} className="empty-state-icon" />
            <h3>لا توجد نتائج</h3>
            <p>لم نجد مستندات تطابق بحثك، جرب كلمات مختلفة</p>
          </div>
        ) : (
          <>
            <div className="search-results-info">
              <Search size={14} />
              تم العثور على <strong>{results.length}</strong> نتيجة
              {query && <> لـ «<strong>{query}</strong>»</>}
            </div>
            <div className="doc-list">
              {results.map(doc => (
                <DocumentCard key={doc.id} doc={doc}
                  onView={setViewDoc}
                  onEdit={(d) => { setEditDoc(d); setModalOpen(true) }}
                />
              ))}
            </div>
          </>
        )}
      </div>

      <DocumentViewModal isOpen={!!viewDoc} doc={viewDoc} onClose={() => setViewDoc(null)}
        onEdit={(d) => { setViewDoc(null); setEditDoc(d); setModalOpen(true) }} />
      <DocumentModal isOpen={modalOpen} onClose={() => { setModalOpen(false); setEditDoc(null) }}
        editDoc={editDoc} />
    </>
  )
}
