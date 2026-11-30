import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabase'
import { Card, CardHeader, Badge, Select, Button, Spinner, EmptyState } from '../components/ui'
import { statusLabel, statusColor, fmtDate, fmtDuration } from '../lib/utils'

export default function Monthly() {
  const [reports, setReports] = useState([])
  const [loading, setLoading] = useState(true)
  const now = new Date()
  const [month, setMonth] = useState(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`)

  useEffect(() => {
    ;(async () => {
      const { data } = await supabase
        .from('reports')
        .select('*, facilities(name), categories(name), profiles!reports_reporter_id_fkey(full_name)')
        .order('created_at', { ascending: false })
        .limit(1000)
      setReports(data || [])
      setLoading(false)
    })()
  }, [])

  const [y, m] = month.split('-').map(Number)
  const monthReports = useMemo(() => reports.filter((r) => {
    const d = new Date(r.created_at)
    return d.getFullYear() === y && d.getMonth() + 1 === m
  }), [reports, y, m])

  const stats = useMemo(() => {
    const completed = monthReports.filter((r) => r.status === 'completed')
    const durations = completed.filter((r) => r.completed_at).map((r) => new Date(r.completed_at) - new Date(r.created_at))
    const avg = durations.length ? durations.reduce((a, b) => a + b, 0) / durations.length : null
    const byStatus = {}
    monthReports.forEach((r) => (byStatus[r.status] = (byStatus[r.status] || 0) + 1))
    const byFacility = {}
    monthReports.forEach((r) => { const n = r.facilities?.name || '-'; byFacility[n] = (byFacility[n] || 0) + 1 })
    return { total: monthReports.length, completed: completed.length, avg, byStatus, byFacility }
  }, [monthReports])

  const monthLabel = new Date(y, m - 1).toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })

  const exportCsv = () => {
    const rows = [['No.Laporan', 'Judul', 'Fasilitas', 'Kategori', 'Pelapor', 'Prioritas', 'Status', 'Dibuat', 'Selesai', 'Durasi (jam)']]
    monthReports.forEach((r) => {
      const dur = r.completed_at && r.created_at ? ((new Date(r.completed_at) - new Date(r.created_at)) / 3600000).toFixed(1) : ''
      rows.push([r.report_number, r.title, r.facilities?.name, r.categories?.name, r.profiles?.full_name, r.priority, r.status,
        new Date(r.created_at).toLocaleDateString('id-ID'), r.completed_at ? new Date(r.completed_at).toLocaleDateString('id-ID') : '', dur])
    })
    const csv = rows.map((r) => r.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\n')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv' }))
    a.download = `laporan-${month}.csv`
    a.click()
  }

  // month options: last 24 months
  const options = useMemo(() => {
    const arr = []
    for (let i = 0; i < 24; i++) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
      arr.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`)
    }
    return arr
  }, [])

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Laporan Bulanan</h1>
          <p className="text-sm text-slate-500">Rekap laporan periode {monthLabel}</p>
        </div>
        <div className="flex gap-3">
          <Select value={month} onChange={(e) => setMonth(e.target.value)} className="w-44">
            {options.map((o) => {
              const [yy, mm] = o.split('-')
              return <option key={o} value={o}>{new Date(yy, mm - 1).toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })}</option>
            })}
          </Select>
          <Button variant="navy" onClick={exportCsv} disabled={!monthReports.length}>⬇ Export CSV</Button>
        </div>
      </div>

      {loading ? <div className="flex justify-center py-16"><Spinner className="w-10 h-10" /></div> : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="p-5"><p className="text-sm text-slate-500">Total Laporan</p><p className="text-2xl font-bold text-navy-900">{stats.total}</p></Card>
            <Card className="p-5"><p className="text-sm text-slate-500">Selesai</p><p className="text-2xl font-bold text-emerald-600">{stats.completed}</p></Card>
            <Card className="p-5"><p className="text-sm text-slate-500">Belum Selesai</p><p className="text-2xl font-bold text-orange-500">{stats.total - stats.completed}</p></Card>
            <Card className="p-5"><p className="text-sm text-slate-500">Rata-rata Penyelesaian</p><p className="text-2xl font-bold text-navy-900">{stats.avg != null ? fmtDuration(stats.avg) : '-'}</p></Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card>
              <CardHeader title="Per Status" />
              <div className="px-5 pb-5 space-y-2">
                {Object.keys(stats.byStatus).length === 0 && <p className="text-sm text-slate-400">Tidak ada laporan pada periode ini</p>}
                {Object.entries(stats.byStatus).sort((a, b) => b[1] - a[1]).map(([s, n]) => (
                  <div key={s} className="flex items-center gap-3">
                    <Badge className={statusColor(s)}>{statusLabel(s)}</Badge>
                    <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full bg-orange-500 rounded-full" style={{ width: `${(n / stats.total) * 100}%` }} />
                    </div>
                    <span className="text-sm font-medium text-navy-900 w-8 text-right">{n}</span>
                  </div>
                ))}
              </div>
            </Card>
            <Card>
              <CardHeader title="Per Fasilitas" />
              <div className="px-5 pb-5 space-y-2">
                {Object.keys(stats.byFacility).length === 0 && <p className="text-sm text-slate-400">Tidak ada laporan pada periode ini</p>}
                {Object.entries(stats.byFacility).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([n, c]) => (
                  <div key={n} className="flex items-center gap-3">
                    <span className="text-sm text-slate-600 flex-1 truncate">{n}</span>
                    <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full bg-navy-700 rounded-full" style={{ width: `${(c / stats.total) * 100}%` }} />
                    </div>
                    <span className="text-sm font-medium text-navy-900 w-8 text-right">{c}</span>
                  </div>
                ))}
              </div>
            </Card>
          </div>

          <Card>
            <CardHeader title={`Detail Laporan — ${monthLabel}`} />
            {monthReports.length === 0 ? <EmptyState icon="📅" title="Tidak ada laporan pada periode ini" /> : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-xs text-slate-400 uppercase border-b border-slate-100">
                      <th className="px-5 py-3 font-medium">No. Laporan</th>
                      <th className="px-3 py-3 font-medium">Judul</th>
                      <th className="px-3 py-3 font-medium hidden md:table-cell">Fasilitas</th>
                      <th className="px-3 py-3 font-medium hidden lg:table-cell">Pelapor</th>
                      <th className="px-3 py-3 font-medium">Status</th>
                      <th className="px-3 py-3 font-medium hidden sm:table-cell">Durasi</th>
                      <th className="px-5 py-3 font-medium text-right">Tanggal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {monthReports.map((r) => (
                      <tr key={r.id} className="hover:bg-slate-50">
                        <td className="px-5 py-3 font-mono text-xs text-orange-600">{r.report_number}</td>
                        <td className="px-3 py-3 font-medium text-navy-900">{r.title}</td>
                        <td className="px-3 py-3 text-slate-600 hidden md:table-cell">{r.facilities?.name}</td>
                        <td className="px-3 py-3 text-slate-600 hidden lg:table-cell">{r.profiles?.full_name}</td>
                        <td className="px-3 py-3"><Badge className={statusColor(r.status)}>{statusLabel(r.status)}</Badge></td>
                        <td className="px-3 py-3 text-slate-500 hidden sm:table-cell">
                          {r.completed_at ? fmtDuration(new Date(r.completed_at) - new Date(r.created_at)) : '—'}
                        </td>
                        <td className="px-5 py-3 text-right text-slate-500">{fmtDate(r.created_at)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </>
      )}
    </div>
  )
}
