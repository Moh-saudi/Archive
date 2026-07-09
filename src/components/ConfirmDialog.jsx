import { AlertTriangle } from 'lucide-react'

/**
 * نافذة تأكيد الحذف / العمليات الحرجة — مكوّن مشترك
 */
export default function ConfirmDialog({ isOpen, title, message, onConfirm, onCancel, confirmLabel = 'تأكيد', danger = true }) {
  if (!isOpen) return null

  return (
    <div className="confirm-overlay" onClick={e => e.target === e.currentTarget && onCancel()}>
      <div className="confirm-box">
        <div className="confirm-icon">
          <AlertTriangle size={28} color="var(--primary-light)" />
        </div>
        <div className="confirm-title">{title}</div>
        <div className="confirm-message">{message}</div>
        <div className="confirm-actions">
          <button className="btn btn-ghost" onClick={onCancel}>
            إلغاء
          </button>
          <button
            className={danger ? 'btn btn-danger' : 'btn btn-primary'}
            onClick={onConfirm}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
