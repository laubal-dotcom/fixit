import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { Card, Badge, Select, Input, Button, EmptyState, Spinner } from '../components/ui'
import { STATUSES, statusLabel, statusColor, priorityLabel, priorityColor, fmtDate, ROLE_LABEL } from '../lib/utils'

export default function Reports() {
  const [reports, setReports] = useState([])
  const [facilities, setFacilities] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [f, setF] = useState({ status: '', facility: '', category: '', priority: '', q: '', from: '', to: '' })

  const load = async () => {
    setLoading(true)
    let q = supabase
      .from('reports')
      .select('*, facilities(name, code), categories(name), profiles!reports_reporter_id_fkey(full_name)')
      .order('created_at', { ascending: false })
      .limit(300)
    const { data } = await q
    setReports(data || [])
    setLoading(false)
  }

  useEffect(() => {
    load()
    supabase.from('facilities').select('id, name, code').eq('is_active', true).then(({ data }) => setFacilities(data || []))
    supabase.from('categories').select('*').order('name').then(({ data }) => setCategories(data || []))
  }, [])

  const filtered = useMemo(() => reports.filter((r) => {
    if (f.status && r.status !== f.status) return false
    if (f.facility && r.facility_id !== f.facility) return false
    if (f.category && r.category_id !== f.category) return false
    if (f.priority && r.priority !== f.priority) return false
    if (f.from && new Date(r.created_at) < new Date(f.from)) return false
    if (f.to && new Date(r.created_at) > new Date(f.to + 'T23:59:59')) return false
    if (f.q) {
      const s = f.q.toLowerCase()
      if (!(`${r.title} ${r.description} ${r.report_number}`.toLowerCase().includes(s))) return false
    }
    return true
  }), [reports, f])

  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Laporan Kerusakan</h1>
          <p className="text-sm text-slate-500">{filtered.length} laporan ditemukan</p>
        </div>
        <Link to="/reports/new" className="bg-orange-500 hover:bg-orange-600 text-white text-sm font-medium px-4 py-2.5 rounded-lg">+ Laporan Baru</Link>
      </div>

      <Card className="p-4">
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3">
          <Input placeholder="🔍 Cari laporan..." value={f.q} onChange={set('q')} />
          <Select value={f.status} onChange={set('status')}>
            <option value="">Semua Status</option>
            {STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </Select>
          <Select value={f.facility} onChange={set('facility')}>
            <option value="">Semua Fasilitas</option>
            {facilities.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
          </Select>
          <Select value={f.category} onChange={set('category')}>
            <option value="">Semua Kategori</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </Select>
          <Select value={f.priority} onChange={set('priority')}>
            <option value="">Semua Prioritas</option>
            {Object.entries({ low: 'Rendah', medium: 'Sedang', high: 'Tinggi', urgent: 'Mendesak' }).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </Select>
          <Input type="date" value={f.from} onChange={set('from')} title="Dari tanggal" />
          <Input type="date" value={f.to} onChange={set('to')} title="Sampai tanggal" />
        </div>
        {(f.status || f.facility || f.category || f.priority || f.q || f.from || f.to) && (
          <Button variant="ghost" className="mt-3 text-xs" onClick={() => setF({ status: '', facility: '', category: '', priority: '', q: '', from: '', to: '' })}>
            ✕ Reset filter
          </Button>
        )}
      </Card>

      <Card>
        {loading ? (
          <div className="flex justify-center py-16"><Spinner className="w-10 h-10" /></div>
        ) : filtered.length === 0 ? (
          <EmptyState icon="📋" title="Tidak ada laporan" subtitle="Coba ubah filter atau buat laporan baru" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-slate-400 uppercase border-b border-slate-100">
                  <th className="px-5 py-3 font-medium">No. Laporan</th>
                  <th className="px-3 py-3 font-medium">Judul</th>
                  <th className="px-3 py-3 font-medium hidden md:table-cell">Fasilitas</th>
                  <th className="px-3 py-3 font-medium hidden lg:table-cell">Pelapor</th>
                  <th className="px-3 py-3 font-medium">Prioritas</th>
                  <th className="px-3 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium text-right">Tanggal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {filtered.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50">
                    <td className="px-5 py-3">
                      <Link to={`/reports/${r.id}`} className="font-mono text-xs text-orange-600 hover:underline">{r.report_number}</Link>
                    </td>
                    <td className="px-3 py-3">
                      <Link to={`/reports/${r.id}`} className="font-medium text-navy-900 hover:text-orange-600">{r.title}</Link>
                      {r.description && <p className="text-xs text-slate-400 truncate max-w-[220px]">{r.description}</p>}
                    </td>
                    <td className="px-3 py-3 text-slate-600 hidden md:table-cell">{r.facilities?.name}</td>
                    <td className="px-3 py-3 text-slate-600 hidden lg:table-cell">{r.profiles?.full_name}</td>
                    <td className="px-3 py-3"><Badge className={priorityColor(r.priority)}>{priorityLabel(r.priority)}</Badge></td>
                    <td className="px-3 py-3"><Badge className={statusColor(r.status)}>{statusLabel(r.status)}</Badge></td>
                    <td className="px-5 py-3 text-right text-slate-500 whitespace-nowrap">{fmtDate(r.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  )
}
