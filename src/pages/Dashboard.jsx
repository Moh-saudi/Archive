import { useState, useEffect } from 'react'
import { getStats, getMonthlyStats } from '../lib/db'
import {
  Inbox, Send, FileText, Clock, CheckCircle, Archive, AlertCircle, TrendingUp
} from 'lucide-react'

const MONTHS_AR = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر']

export default function Dashboard() {
  const [stats, setStats] = useState(null)
  const [chartData, setChartData] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    Promise.all([
      getStats().catch(() => ({
        total: 0, incoming: 0, outgoing: 0, pending: 0,
        processed: 0, archived: 0, urgent: 0,
      })),
      getMonthlyStats(6).catch(() => [])
    ])
      .then(([statsData, chartDataVals]) => {
        setStats(statsData)
        setChartData(chartDataVals)
      })
      .finally(() => setLoading(false))
  }, [])

  const statCards = [
    { label: 'إجمالي المستندات', value: stats?.total, icon: FileText, color: '#9b59b6', colorRgb: '155,89,182' },
    { label: 'المراسلات الواردة', value: stats?.incoming, icon: Inbox, color: '#1a6eb5', colorRgb: '26,110,181' },
    { label: 'المراسلات الصادرة', value: stats?.outgoing, icon: Send, color: '#c0392b', colorRgb: '192,57,43' },
    { label: 'قيد المعالجة', value: stats?.pending, icon: Clock, color: '#f39c12', colorRgb: '243,156,18' },
    { label: 'تمت المعالجة', value: stats?.processed, icon: CheckCircle, color: '#27ae60', colorRgb: '39,174,96' },
    { label: 'المؤرشفة', value: stats?.archived, icon: Archive, color: '#7f8c8d', colorRgb: '127,140,141' },
    { label: 'عاجل', value: stats?.urgent, icon: AlertCircle, color: '#e74c3c', colorRgb: '231,76,60' },
  ]

  const maxVal = Math.max(...chartData.flatMap(d => [d.incoming, d.outgoing]), 1)

  if (loading) {
    return (
      <div className="page-content">
        <div className="loading-overlay">
          <span className="spinner spinner-lg" />
          <p>جاري تحميل البيانات...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="page-content">
      {/* عنوان الصفحة */}
      <div className="page-header">
        <h1>
          <TrendingUp size={22} color="var(--primary-light)" />
          لوحة <span>التحكم</span>
        </h1>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>
            {new Date().toLocaleDateString('ar-EG', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </span>
          <span className="badge badge-processed">إدارة الصحة الواحدة</span>
        </div>
      </div>

      {/* بطاقات الإحصائيات */}
      <div className="stats-grid">
        {statCards.map((card) => (
          <div
            key={card.label}
            className="stat-card"
            style={{ '--stat-color': card.color, '--stat-color-rgb': card.colorRgb }}
          >
            <div className="stat-icon" style={{ background: `rgba(${card.colorRgb}, 0.12)` }}>
              <card.icon size={22} color={card.color} />
            </div>
            <div className="stat-info">
              <div className="stat-value">{card.value ?? '—'}</div>
              <div className="stat-label">{card.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* الرسم البياني */}
      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-header">
          <div className="card-title">
            <TrendingUp size={18} color="var(--primary-light)" />
            نشاط المراسلات (آخر 6 أشهر)
          </div>
          <div style={{ display: 'flex', gap: 16, fontSize: 12, color: 'var(--text-muted)' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <span style={{ width: 10, height: 10, borderRadius: 2, background: '#1a6eb5', display: 'inline-block' }} />
              وارد
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <span style={{ width: 10, height: 10, borderRadius: 2, background: '#c0392b', display: 'inline-block' }} />
              صادر
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 20, alignItems: 'flex-end', height: 200, padding: '0 8px 0' }}>
          {chartData.map((d) => (
            <div key={d.month} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, height: '100%', justifyContent: 'flex-end' }}>
              <div style={{ display: 'flex', gap: 4, alignItems: 'flex-end', height: '85%', width: '100%', justifyContent: 'center' }}>
                <div
                  className="chart-bar"
                  style={{
                    height: `${(d.incoming / maxVal) * 100}%`,
                    background: 'linear-gradient(180deg, #2980b9, #1a6eb5)',
                    flex: 1,
                    maxWidth: 20,
                    borderRadius: '4px 4px 0 0',
                    position: 'relative',
                    minHeight: 4,
                  }}
                >
                  <span className="chart-tooltip">{d.incoming} وارد</span>
                </div>
                <div
                  className="chart-bar"
                  style={{
                    height: `${(d.outgoing / maxVal) * 100}%`,
                    background: 'linear-gradient(180deg, #e74c3c, #c0392b)',
                    flex: 1,
                    maxWidth: 20,
                    borderRadius: '4px 4px 0 0',
                    position: 'relative',
                    minHeight: 4,
                  }}
                >
                  <span className="chart-tooltip">{d.outgoing} صادر</span>
                </div>
              </div>
              <span style={{ fontSize: 10, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>{d.month}</span>
            </div>
          ))}
        </div>
      </div>

      {/* معلومات سريعة */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        <div className="card">
          <div className="card-header">
            <div className="card-title">
              <Clock size={16} color="var(--gold)" />
              المعالجة المطلوبة
            </div>
          </div>
          <div style={{ fontSize: 48, fontWeight: 800, color: 'var(--gold)', textAlign: 'center', padding: '20px 0' }}>
            {stats?.pending ?? 0}
          </div>
          <p style={{ textAlign: 'center', fontSize: 13, color: 'var(--text-muted)' }}>
            مستند قيد المعالجة
          </p>
        </div>
        <div className="card">
          <div className="card-header">
            <div className="card-title">
              <AlertCircle size={16} color="var(--status-urgent)" />
              المستندات العاجلة
            </div>
          </div>
          <div style={{ fontSize: 48, fontWeight: 800, color: 'var(--status-urgent)', textAlign: 'center', padding: '20px 0' }}>
            {stats?.urgent ?? 0}
          </div>
          <p style={{ textAlign: 'center', fontSize: 13, color: 'var(--text-muted)' }}>
            تحتاج إلى اتخاذ إجراء فوري
          </p>
        </div>
      </div>
    </div>
  )
}
