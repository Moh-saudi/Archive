import { useState, useEffect } from 'react'
import { getStats } from '../lib/db'
import Header from '../components/Header'
import { BarChart3, Inbox, Send, Clock, CheckCircle, Archive, AlertCircle, FileText } from 'lucide-react'

export default function ReportsPage() {
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getStats()
      .then(setStats)
      .catch(() => setStats({ total: 0, incoming: 0, outgoing: 0, pending: 0, processed: 0, archived: 0, urgent: 0 }))
      .finally(() => setLoading(false))
  }, [])

  const pct = (val) => stats?.total > 0 ? Math.round((val / stats.total) * 100) : 0

  const barRows = [
    { label: 'قيد المعالجة', value: stats?.pending, color: '#f39c12' },
    { label: 'تمت المعالجة', value: stats?.processed, color: '#27ae60' },
    { label: 'مؤرشف', value: stats?.archived, color: '#7f8c8d' },
  ]

  const typeRows = [
    { label: 'وارد', value: stats?.incoming, color: '#1a6eb5' },
    { label: 'صادر', value: stats?.outgoing, color: '#c0392b' },
  ]

  if (loading) return (
    <><Header title="التقارير" showNewBtn={false} />
      <div className="page-content"><div className="loading-overlay"><span className="spinner spinner-lg" /><p>جاري التحميل...</p></div></div>
    </>
  )

  return (
    <>
      <Header title="التقارير والإحصائيات" showNewBtn={false} />

      <div className="page-content">
        <div className="filter-bar">
          <div className="filter-bar-title">
            <BarChart3 size={22} color="var(--primary-light)" />
            التقارير
            <span className="filter-bar-count">والإحصائيات</span>
          </div>
        </div>

        {/* الأرقام الكبيرة */}
        <div className="report-grid">
          <div className="report-card">
            <div className="report-card-title"><FileText size={16} color="var(--text-muted)" /> إجمالي المستندات</div>
            <div className="report-big-number" style={{ color: '#9b59b6' }}>{stats?.total}</div>
            <div className="report-label">مستند في قاعدة البيانات</div>
          </div>
          <div className="report-card">
            <div className="report-card-title"><Inbox size={16} color="#1a6eb5" /> المراسلات الواردة</div>
            <div className="report-big-number" style={{ color: '#1a6eb5' }}>{stats?.incoming}</div>
            <div className="report-label">{pct(stats?.incoming)}% من الإجمالي</div>
          </div>
          <div className="report-card">
            <div className="report-card-title"><Send size={16} color="#c0392b" /> المراسلات الصادرة</div>
            <div className="report-big-number" style={{ color: '#c0392b' }}>{stats?.outgoing}</div>
            <div className="report-label">{pct(stats?.outgoing)}% من الإجمالي</div>
          </div>
          <div className="report-card">
            <div className="report-card-title"><AlertCircle size={16} color="#e74c3c" /> المستندات العاجلة</div>
            <div className="report-big-number" style={{ color: '#e74c3c' }}>{stats?.urgent}</div>
            <div className="report-label">تحتاج إجراءً فورياً</div>
          </div>
        </div>

        {/* الحالات */}
        <div className="report-grid">
          <div className="report-card">
            <div className="report-card-title"><Clock size={16} /> توزيع الحالات</div>
            {barRows.map(row => (
              <div key={row.label} className="report-bar-row">
                <span className="report-bar-label">{row.label}</span>
                <div className="report-bar-track">
                  <div className="report-bar-fill"
                    style={{ width: `${pct(row.value)}%`, background: row.color }} />
                </div>
                <span className="report-bar-value">{row.value}</span>
              </div>
            ))}
          </div>

          <div className="report-card">
            <div className="report-card-title"><BarChart3 size={16} /> توزيع النوع</div>
            {typeRows.map(row => (
              <div key={row.label} className="report-bar-row">
                <span className="report-bar-label">{row.label}</span>
                <div className="report-bar-track">
                  <div className="report-bar-fill"
                    style={{ width: `${pct(row.value)}%`, background: row.color }} />
                </div>
                <span className="report-bar-value">{row.value}</span>
              </div>
            ))}
          </div>

          <div className="report-card">
            <div className="report-card-title"><CheckCircle size={16} color="#27ae60" /> معدل الإنجاز</div>
            <div className="report-big-number" style={{ color: '#27ae60' }}>
              {stats?.total > 0 ? Math.round(((stats.processed + stats.archived) / stats.total) * 100) : 0}%
            </div>
            <div className="report-label">نسبة المستندات المُعالجة والمؤرشفة</div>
            <div className="progress-bar-wrap" style={{ marginTop: 16 }}>
              <div className="progress-bar-fill"
                style={{
                  width: `${stats?.total > 0 ? ((stats.processed + stats.archived) / stats.total) * 100 : 0}%`,
                  background: 'linear-gradient(90deg, #27ae60, #2ecc71)',
                }} />
            </div>
          </div>
        </div>

        {/* ملاحظة */}
        <div className="search-results-info">
          <BarChart3 size={14} />
          البيانات محدّثة في الوقت الفعلي من قاعدة بيانات Firebase
        </div>
      </div>
    </>
  )
}
