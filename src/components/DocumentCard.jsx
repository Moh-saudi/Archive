import { format } from 'date-fns'
import { ar } from 'date-fns/locale'
import { Eye, Edit2, Trash2, Paperclip, Clock, User, Building } from 'lucide-react'

const TYPE_LABELS = { incoming: 'وارد', outgoing: 'صادر' }
const STATUS_LABELS = { pending: 'قيد المعالجة', processed: 'تمت المعالجة', archived: 'مؤرشف' }
const PRIORITY_LABELS = { normal: 'عادي', urgent: 'عاجل', confidential: 'سري' }

function formatDate(ts) {
  if (!ts) return '—'
  const date = ts.toDate ? ts.toDate() : new Date(ts)
  return format(date, 'dd MMM yyyy', { locale: ar })
}

export default function DocumentCard({ doc, onView, onEdit, onDelete }) {
  const isIncoming = doc.type === 'incoming'

  return (
    <div className={`doc-card ${doc.type}`} onClick={() => onView?.(doc)}>
      <div className="doc-card-header">
        <span className="doc-number">#{doc.docNumber || doc.id?.slice(-6)}</span>
        <span className="doc-subject">{doc.subject}</span>
        <div className="doc-actions" onClick={e => e.stopPropagation()}>
          <button
            className="btn btn-ghost btn-sm btn-icon"
            onClick={() => onView?.(doc)}
            title="عرض"
          >
            <Eye size={14} />
          </button>
          <button
            className="btn btn-ghost btn-sm btn-icon"
            onClick={() => onEdit?.(doc)}
            title="تعديل"
          >
            <Edit2 size={14} />
          </button>
          <button
            className="btn btn-danger btn-sm btn-icon"
            onClick={() => onDelete?.(doc)}
            title="حذف"
          >
            <Trash2 size={14} />
          </button>
        </div>
      </div>

      <div className="doc-meta">
        <span className={`badge badge-${doc.type}`}>
          {TYPE_LABELS[doc.type]}
        </span>
        <span className={`badge badge-${doc.status}`}>
          {STATUS_LABELS[doc.status]}
        </span>
        <span className={`badge badge-${doc.priority}`}>
          {PRIORITY_LABELS[doc.priority]}
        </span>
        {doc.letterType && (
          <span className="badge" style={{ background: 'var(--bg-input)', border: '1px solid var(--border)', color: 'var(--text-secondary)', fontWeight: 600 }}>
            📝 {doc.letterType}
          </span>
        )}

        <span className="doc-meta-item">
          <User size={12} />
          {isIncoming ? doc.sender : doc.recipient}
        </span>

        {doc.department && (
          <span className="doc-meta-item">
            <Building size={12} />
            {doc.department}
          </span>
        )}

        {doc.assignedTo && (
          <span className="doc-meta-item" title="الموظف الموكل إليه للعمل عليه" style={{ color: 'var(--status-processed)', fontWeight: 600 }}>
            👤 موكل إلى: {doc.assignedTo}
          </span>
        )}

        <span className="doc-meta-item" style={{ marginRight: 'auto' }}>
          <User size={12} style={{ opacity: 0.7 }} />
          سجّله: {doc.createdByName || '—'}
        </span>

        <span className="doc-meta-item">
          <Clock size={12} />
          {formatDate(doc.createdAt)}
        </span>

        {doc.attachments?.length > 0 && (
          <span className="doc-meta-item">
            <Paperclip size={12} />
            {doc.attachments.length} مرفق
          </span>
        )}
      </div>
    </div>
  )
}
