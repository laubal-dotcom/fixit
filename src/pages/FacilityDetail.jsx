import { useEffect, useState } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { QRCodeSVG } from 'qrcode.react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { Card, CardHeader, Badge, Button, Modal, Input, Select, Textarea, Spinner, EmptyState } from '../components/ui'
import { fmtDate, statusLabel, statusColor } from '../lib/utils'

export default function FacilityDetail() {
  const { id } = useParams()
  const { profile } = useAuth()
  const navigate = useNavigate()
  const isAdmin = profile?.role === 'admin'
  const [facility, setFacility] = useState(null)
  const [reports, setReports] = useState([])
  const [loading, setLoading] = useState(true)
  const [editOpen, setEditOpen] = useState(false)
  const [form, setForm] = useState({})
  const [categories, setCategories] = useState([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const load = async () => {
    const { data } = await supabase.from('facilities').select('*, categories(name, icon)').eq('id', id).single()
    setFacility(data)
    const { data: reps } = await supabase.from('reports').select('id, report_number, title, status, priority, created_at')
      .eq('facility_id', id).order('created_at', { ascending: false })
    setReports(reps || [])
    setLoading(false)
  }

  useEffect(() => {
    load()
    supabase.from('categories').select('*').order('name').then(({ data }) => setCategories(data || []))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  const qrUrl = `${window.location.origin}${facility?.qr_payload || `/report/new?facility=${id}`}`

  const save = async (e) => {
    e.preventDefault(); setBusy(true); setError('')
    const { error } = await supabase.from('facilities').update({
      name: form.name, code: form.code, category_id: form.category_id || null,
      location: form.location, description: form.description, is_active: form.is_active,
    }).eq('id', id)
    setBusy(false)
    if (error) return setError(error.message)
    setEditOpen(false); load()
  }

  const remove = async () => {
    if (!confirm('Nonaktifkan fasilitas ini?')) return
    await supabase.from('facilities').update({ is_active: false }).eq('id', id)
    navigate('/facilities')
  }

  if (loading) return <div className="flex justify-center py-24"><Spinner className="w-10 h-10" /></div>
  if (!facility) return <EmptyState icon="❓" title="Fasilitas tidak ditemukan" />

  const open = reports.filter((r) => !['completed', 'rejected'].includes(r.status)).length
  const done = reports.filter((r) => r.status === 'completed').length

  return (
    <div className="max-w-5xl mx-auto space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link to="/facilities" className="text-sm text-slate-400 hover:text-orange-500">← Kembali ke fasilitas</Link>
          <div className="flex items-center gap-3 mt-1">
            <h1 className="text-2xl font-bold text-navy-900">{facility.name}</h1>
            <Badge className={facility.is_active ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}>{facility.is_active ? 'Aktif' : 'Nonaktif'}</Badge>
          </div>
          <p className="text-sm text-slate-500 mt-1 font-mono">{facility.code} · {facility.categories?.name}</p>
        </div>
        <div className="flex gap-2">
          {isAdmin && <Button variant="ghost" onClick={() => { setForm({ ...facility }); setEditOpen(true) }}>✏️ Edit</Button>}
          {isAdmin && facility.is_active && <Button variant="danger" onClick={remove}>Nonaktifkan</Button>}
          <Link to={`/reports/new?facility=${facility.id}`}><Button>+ Buat Laporan</Button></Link>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 space-y-5">
          <Card className="p-6">
            <h3 className="font-semibold text-navy-900 mb-3">Informasi Fasilitas</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div><p className="text-xs text-slate-400">Lokasi</p><p className="font-medium text-navy-900">📍 {facility.location}</p></div>
              <div><p className="text-xs text-slate-400">Kategori</p><p className="font-medium text-navy-900">{facility.categories?.icon} {facility.categories?.name || '-'}</p></div>
              <div className="sm:col-span-2"><p className="text-xs text-slate-400">Deskripsi</p><p className="font-medium text-navy-900">{facility.description || '-'}</p></div>
              <div><p className="text-xs text-slate-400">Total Laporan</p><p className="font-medium text-navy-900">{reports.length} ({open} aktif, {done} selesai)</p></div>
            </div>
          </Card>

          <Card>
            <CardHeader title="Riwayat Laporan Fasilitas Ini" />
            <div className="divide-y divide-slate-100">
              {reports.length === 0 && <EmptyState icon="📋" title="Belum ada laporan untuk fasilitas ini" />}
              {reports.map((r) => (
                <Link key={r.id} to={`/reports/${r.id}`} className="flex items-center gap-4 px-5 py-3 hover:bg-slate-50">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-navy-900 truncate">{r.title}</p>
                    <p className="text-xs text-slate-400 font-mono">{r.report_number} · {fmtDate(r.created_at)}</p>
                  </div>
                  <Badge className={statusColor(r.status)}>{statusLabel(r.status)}</Badge>
                </Link>
              ))}
            </div>
          </Card>
        </div>

        {/* QR Code */}
        <Card className="p-6 text-center h-fit">
          <h3 className="font-semibold text-navy-900 mb-1">QR Code Fasilitas</h3>
          <p className="text-xs text-slate-400 mb-4">Cetak dan tempel di lokasi. Scan untuk langsung buat laporan.</p>
          <div className="bg-white border-2 border-slate-200 rounded-xl p-4 inline-block">
            <QRCodeSVG value={qrUrl} size={200} level="M" includeMargin={false} />
          </div>
          <p className="text-xs font-mono text-slate-400 mt-3 break-all">{qrUrl}</p>
          <Button variant="ghost" className="mt-4 w-full" onClick={() => window.print()}>🖨️ Cetak QR</Button>
        </Card>
      </div>

      <Modal open={editOpen} onClose={() => setEditOpen(false)} title="Edit Fasilitas" wide>
        <form onSubmit={save} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Input label="Nama *" required value={form.name || ''} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <Input label="Kode *" required value={form.code || ''} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Select label="Kategori" value={form.category_id || ''} onChange={(e) => setForm({ ...form, category_id: e.target.value })}>
              <option value="">— Tanpa kategori —</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.icon} {c.name}</option>)}
            </Select>
            <Input label="Lokasi *" required value={form.location || ''} onChange={(e) => setForm({ ...form, location: e.target.value })} />
          </div>
          <Textarea label="Deskripsi" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={!!form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} className="rounded" />
            Fasilitas aktif
          </label>
          {error && <p className="text-sm text-rose-500">{error}</p>}
          <div className="flex gap-3">
            <Button type="submit" className="flex-1" disabled={busy}>{busy ? 'Menyimpan...' : 'Simpan'}</Button>
            <Button type="button" variant="ghost" onClick={() => setEditOpen(false)}>Batal</Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
