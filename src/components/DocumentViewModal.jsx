import { format } from 'date-fns'
import { ar } from 'date-fns/locale'
import { X, FileText, Download, Paperclip, Clock, User, Building, Inbox, Send } from 'lucide-react'

const TYPE_LABELS = { incoming: 'وارد', outgoing: 'صادر' }
const STATUS_LABELS = { pending: 'قيد المعالجة', processed: 'تمت المعالجة', archived: 'مؤرشف' }
const PRIORITY_LABELS = { normal: 'عادي', urgent: 'عاجل', confidential: 'سري' }

function formatDate(ts) {
  if (!ts) return '—'
  const date = ts.toDate ? ts.toDate() : new Date(ts)
  return format(date, 'EEEE، dd MMMM yyyy', { locale: ar })
}

export default function DocumentViewModal({ isOpen, doc, onClose, onEdit }) {
  if (!isOpen || !doc) return null
  const isIncoming = doc.type === 'incoming'

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal" style={{ maxWidth: 720 }}>
        <div className="modal-header">
          <h2 className="modal-title">
            {isIncoming
              ? <Inbox size={20} color="var(--accent-light)" />
              : <Send size={20} color="var(--primary-light)" />}
            تفاصيل المستند
          </h2>
          <button className="btn btn-ghost btn-sm btn-icon" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          {/* رأس التفاصيل */}
          <div className="doc-detail-header">
            <span className="doc-number">#{doc.docNumber || doc.id?.slice(-6)}</span>
            <span className={`badge badge-${doc.type}`}>{TYPE_LABELS[doc.type]}</span>
            <span className={`badge badge-${doc.status}`}>{STATUS_LABELS[doc.status]}</span>
            <span className={`badge badge-${doc.priority}`}>{PRIORITY_LABELS[doc.priority]}</span>
            <span className="doc-detail-meta">
              <Clock size={12} />
              {formatDate(doc.createdAt)}
            </span>
          </div>

          {/* الموضوع */}
          <h3 className="doc-detail-subject">{doc.subject}</h3>

          {/* الجهات */}
          <div className="info-box-grid">
            <div className="info-box" style={{ '--info-box-color': 'var(--accent)' }}>
              <div className="info-box-label">الجهة المُرسِلة</div>
              <div className="info-box-value">
                <User size={14} color="var(--accent)" />
                {doc.sender}
              </div>
            </div>
            <div className="info-box" style={{ '--info-box-color': 'var(--primary)' }}>
              <div className="info-box-label">الجهة المُستقبِلة</div>
              <div className="info-box-value">
                <Building size={14} color="var(--primary)" />
                {doc.recipient}
              </div>
            </div>
          </div>

          {/* القسم وتاريخ المستند ونوع الخطاب */}
          <div className="info-box-grid" style={{ marginBottom: 16 }}>
            {doc.department && (
              <div className="info-box">
                <div className="info-box-label">القسم / الإدارة</div>
                <div className="info-box-value">{doc.department}</div>
              </div>
            )}
            {doc.letterType && (
              <div className="info-box">
                <div className="info-box-label">نوع الخطاب / المعاملة</div>
                <div className="info-box-value" style={{ fontWeight: 600, color: 'var(--primary-light)' }}>{doc.letterType}</div>
              </div>
            )}
            {doc.docDate && (
              <div className="info-box">
                <div className="info-box-label">تاريخ المستند</div>
                <div className="info-box-value"><Clock size={14} />{doc.docDate}</div>
              </div>
            )}
          </div>

          {/* المسؤول والموظف الموكل إليه */}
          {(doc.responsible || doc.assignedTo) && (
            <div className="info-box-grid" style={{ marginBottom: 16 }}>
              {doc.responsible && (
                <div className="info-box" style={{ '--info-box-color': 'var(--gold)' }}>
                  <div className="info-box-label">المسؤول عن الملف</div>
                  <div className="info-box-value">{doc.responsible}</div>
                </div>
              )}
              {doc.assignedTo && (
                <div className="info-box" style={{ '--info-box-color': 'var(--status-processed)' }}>
                  <div className="info-box-label">الموظف الموكل إليه للعمل عليه</div>
                  <div className="info-box-value">{doc.assignedTo}</div>
                </div>
              )}
            </div>
          )}

          {/* الملاحظات */}
          {doc.notes && (
            <div className="doc-detail-notes">
              <div className="doc-detail-notes-label">الملاحظات</div>
              {doc.notes}
            </div>
          )}

          {/* المرفقات */}
          {doc.attachments?.length > 0 && (
            <div>
              <div className="search-results-info">
                <Paperclip size={12} />
                المرفقات ({doc.attachments.length})
              </div>
              <div className="upload-file-list">
                {doc.attachments.map((att, i) => (
                  <div key={i} className="upload-file-item">
                    <FileText size={18} color="var(--accent)" />
                    <div className="upload-file-info">
                      <div className="upload-file-name">{att.name}</div>
                      {att.size && (
                        <div className="upload-file-size">
                          {(att.size / 1024 / 1024).toFixed(2)} ميغابايت
                        </div>
                      )}
                    </div>
                    {att.url && (
                      <a href={att.url} target="_blank" rel="noopener noreferrer"
                        className="btn btn-accent btn-sm" onClick={e => e.stopPropagation()}>
                        <Download size={14} /> تحميل
                      </a>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="doc-detail-footer">
            أُنشئ بواسطة: {doc.createdByName || '—'} &nbsp;|&nbsp; {formatDate(doc.createdAt)}
          </div>
        </div>

        <div className="modal-footer">
          <button className="btn btn-ghost" onClick={onClose}>إغلاق</button>
          <button className="btn btn-primary" onClick={() => { onClose(); onEdit?.(doc) }}>
            تعديل المستند
          </button>
        </div>
      </div>
    </div>
  )
}
