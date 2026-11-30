import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { Card, CardHeader, StatCard, Badge, BarChart, DonutChart, Spinner, EmptyState } from '../components/ui'
import { STATUSES, statusLabel, statusColor, fmtDate, fmtDuration, avgResolutionHours, priorityColor, priorityLabel } from '../lib/utils'

export default function Dashboard() {
  const { profile } = useAuth()
  const [reports, setReports] = useState([])
  const [facilities, setFacilities] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    ;(async () => {
      // RLS scopes the rows automatically per role
      const { data } = await supabase
        .from('reports')
        .select('*, facilities(name, code), categories(name), profiles!reports_reporter_id_fkey(full_name)')
        .order('created_at', { ascending: false })
        .limit(500)
      setReports(data || [])
      const { data: facs } = await supabase.from('facilities').select('id, name, code').eq('is_active', true)
      setFacilities(facs || [])
      setLoading(false)
    })()
  }, [])

  const stats = useMemo(() => {
    const open = reports.filter((r) => !['completed', 'rejected'].includes(r.status))
    const done = reports.filter((r) => r.status === 'completed')
    const avgH = avgResolutionHours(reports)
    const monthStart = new Date(); monthStart.setDate(1); monthStart.setHours(0,0,0,0)
    const thisMonth = reports.filter((r) => new Date(r.created_at) >= monthStart)
    return { open: open.length, done: done.length, avgH, thisMonth: thisMonth.length, total: reports.length }
  }, [reports])

  const statusData = useMemo(() => {
    const counts = {}
    reports.forEach((r) => (counts[r.status] = (counts[r.status] || 0) + 1))
    const colors = { pending: '#f59e0b', verified: '#0ea5e9', assigned: '#6366f1', in_progress: '#f97316', repaired: '#10b981', completed: '#059669', rejected: '#f43f5e' }
    return STATUSES.filter((s) => counts[s.value]).map((s) => ({ label: s.label, value: counts[s.value], color: colors[s.value] }))
  }, [reports])

  // last 6 months bar chart
  const monthlyData = useMemo(() => {
    const months = []
    for (let i = 5; i >= 0; i--) {
      const d = new Date(); d.setMonth(d.getMonth() - i); d.setDate(1)
      months.push({ key: `${d.getFullYear()}-${d.getMonth()}`, label: d.toLocaleDateString('id-ID', { month: 'short' }) })
    }
    return months.map((m) => ({
      label: m.label,
      value: reports.filter((r) => { const d = new Date(r.created_at); return `${d.getFullYear()}-${d.getMonth()}` === m.key }).length,
    }))
  }, [reports])

  // top broken facilities
  const topFacilities = useMemo(() => {
    const counts = {}
    reports.forEach((r) => { const n = r.facilities?.name || '-'; counts[n] = (counts[n] || 0) + 1 })
    return Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 5)
  }, [reports])

  const recent = reports.slice(0, 6)
  const isTech = profile?.role === 'technician'

  if (loading) return <div className="flex justify-center py-24"><Spinner className="w-10 h-10" /></div>

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Dashboard</h1>
          <p className="text-sm text-slate-500">{new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
        </div>
        <Link to="/reports/new" className="bg-orange-500 hover:bg-orange-600 text-white text-sm font-medium px-4 py-2.5 rounded-lg">
          + Laporan Baru
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard icon="📋" label="Total Laporan" value={stats.total} accent="navy" />
        <StatCard icon="⏳" label="Laporan Aktif" value={stats.open} accent="orange" />
        <StatCard icon="✅" label="Selesai" value={stats.done} accent="green" />
        <StatCard icon="⚡" label="Waktu Rata-rata" value={stats.avgH != null ? fmtDuration(stats.avgH * 3600000) : '-'} sub="perbaikan selesai" accent="blue" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2">
          <CardHeader title="Laporan 6 Bulan Terakhir" subtitle="Jumlah laporan masuk per bulan" />
          <div className="px-5 pb-5"><BarChart data={monthlyData} /></div>
        </Card>
        <Card>
          <CardHeader title="Status Laporan" />
          <div className="px-5 pb-5">
            {statusData.length ? <DonutChart data={statusData} /> : <EmptyState icon="📊" title="Belum ada data" />}
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card>
          <CardHeader title="Fasilitas Paling Sering Rusak" subtitle="Berdasarkan jumlah laporan" />
          <div className="px-5 pb-5 space-y-3">
            {topFacilities.length === 0 && <p className="text-sm text-slate-400">Belum ada data</p>}
            {topFacilities.map(([name, count], i) => (
              <div key={name} className="flex items-center gap-3">
                <span className="w-6 h-6 rounded-full bg-navy-100 text-navy-700 text-xs font-bold flex items-center justify-center">{i + 1}</span>
                <span className="text-sm text-slate-700 flex-1 truncate">{name}</span>
                <Badge className="bg-orange-100 text-orange-700">{count}x</Badge>
              </div>
            ))}
          </div>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader title="Laporan Terbaru" action={<Link to="/reports" className="text-sm text-orange-500 hover:underline">Lihat semua →</Link>} />
          <div className="divide-y divide-slate-100">
            {recent.length === 0 && <EmptyState icon="📋" title="Belum ada laporan" subtitle="Buat laporan kerusakan pertama Anda" />}
            {recent.map((r) => (
              <Link key={r.id} to={`/reports/${r.id}`} className="flex items-center gap-4 px-5 py-3 hover:bg-slate-50">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-navy-900 truncate">{r.title}</p>
                  <p className="text-xs text-slate-400">{r.report_number} · {r.facilities?.name} · {fmtDate(r.created_at)}</p>
                </div>
                {r.priority !== 'medium' && <Badge className={priorityColor(r.priority)}>{priorityLabel(r.priority)}</Badge>}
                <Badge className={statusColor(r.status)}>{statusLabel(r.status)}</Badge>
              </Link>
            ))}
          </div>
        </Card>
      </div>

      {!isTech && facilities.length > 0 && (
        <Card>
          <CardHeader title="Fasilitas Tersedia" subtitle="Scan QR code di lokasi untuk langsung membuat laporan" />
          <div className="px-5 pb-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {facilities.slice(0, 6).map((f) => (
              <Link key={f.id} to={`/facilities/${f.id}`} className="border border-slate-200 rounded-lg p-3 hover:border-orange-300 hover:bg-orange-50/50 transition-colors">
                <p className="text-sm font-medium text-navy-900">{f.name}</p>
                <p className="text-xs text-slate-400">{f.code}</p>
              </Link>
            ))}
          </div>
        </Card>
      )}
    </div>
  )
}
