import { useEffect, useState } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { Card, CardHeader, Badge, Button, Modal, Select, Textarea, Spinner, EmptyState } from '../components/ui'
import { STATUSES, statusLabel, statusColor, priorityLabel, priorityColor, fmtDate, fmtDateTime, fmtDuration, uploadPhoto } from '../lib/utils'

export default function ReportDetail() {
  const { id } = useParams()
  const { profile } = useAuth()
  const navigate = useNavigate()
  const [report, setReport] = useState(null)
  const [history, setHistory] = useState([])
  const [rating, setRating] = useState(null)
  const [technicians, setTechnicians] = useState([])
  const [loading, setLoading] = useState(true)

  // modals
  const [assignOpen, setAssignOpen] = useState(false)
  const [rejectOpen, setRejectOpen] = useState(false)
  const [repairOpen, setRepairOpen] = useState(false)
  const [noteOpen, setNoteOpen] = useState(false)
  const [rateOpen, setRateOpen] = useState(false)

  const [assignTech, setAssignTech] = useState('')
  const [assignNote, setAssignNote] = useState('')
  const [rejectReason, setRejectReason] = useState('')
  const [repairNote, setRepairNote] = useState('')
  const [repairPhotos, setRepairPhotos] = useState([])
  const [noteText, setNoteText] = useState('')
  const [rateScore, setRateScore] = useState(5)
  const [rateComment, setRateComment] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const isAdmin = profile?.role === 'admin'
  const isTech = profile?.role === 'technician' && report?.assigned_technician_id === profile.id
  const isReporter = report?.reporter_id === profile?.id

  const load = async () => {
    const { data } = await supabase
      .from('reports')
      .select('*, facilities(*), categories(*), profiles!reports_reporter_id_fkey(full_name), technician:profiles!reports_assigned_technician_id_fkey(full_name)')
      .eq('id', id)
      .single()
    setReport(data)
    const { data: h } = await supabase.from('repair_histories')
      .select('*, profiles!repair_histories_technician_id_fkey(full_name), actor:profiles!repair_histories_actor_id_fkey(full_name)')
      .eq('report_id', id).order('created_at', { ascending: true })
    setHistory(h || [])
    const { data: r } = await supabase.from('ratings').select('*').eq('report_id', id).maybeSingle()
    setRating(r)
    setLoading(false)
  }

  useEffect(() => {
    load()
    supabase.from('profiles').select('id, full_name').eq('role', 'technician').then(({ data }) => setTechnicians(data || []))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  const changeStatus = async (status, extra = {}) => {
    const patch = { status, ...extra }
    if (status === 'verified') patch.verified_at = new Date().toISOString()
    if (status === 'assigned') patch.assigned_at = new Date().toISOString()
    if (status === 'completed') patch.completed_at = new Date().toISOString()
    const { error } = await supabase.from('reports').update(patch).eq('id', id)
    if (error) return setError(error.message)
    await supabase.from('repair_histories').insert({
      report_id: id, technician_id: report.assigned_technician_id, actor_id: profile.id,
      from_status: report.status, to_status: status, action: 'status_change', note: extra.rejection_reason || null,
    })
    load()
  }

  const doAssign = async () => {
    if (!assignTech) return
    setBusy(true); setError('')
    const { error: e1 } = await supabase.from('reports').update({
      status: 'assigned', assigned_technician_id: assignTech, assigned_at: new Date().toISOString(),
    }).eq('id', id)
    if (e1) { setBusy(false); return setError(e1.message) }
    await supabase.from('assignments').insert({ report_id: id, technician_id: assignTech, assigned_by: profile.id, note: assignNote })
    await supabase.from('repair_histories').insert({
      report_id: id, technician_id: assignTech, actor_id: profile.id,
      from_status: report.status, to_status: 'assigned', action: 'status_change', note: assignNote || 'Ditugaskan ke teknisi',
    })
    setBusy(false); setAssignOpen(false); load()
  }

  const doReject = async () => {
    if (!rejectReason.trim()) return
    setBusy(true)
    await changeStatus('rejected', { rejection_reason: rejectReason.trim() })
    setBusy(false); setRejectOpen(false); setRejectReason('')
  }

  const addAfterPhotos = async (files) => {
    for (const file of Array.from(files)) {
      if (!file.type.startsWith('image/')) continue
      try {
        const uploaded = await uploadPhoto(file, 'repairs')
        setRepairPhotos((p) => [...p, uploaded])
      } catch (e) { setError(e.message) }
    }
  }

  const doRepair = async () => {
    setBusy(true); setError('')
    await supabase.from('repair_histories').insert({
      report_id: id, technician_id: profile.id, actor_id: profile.id,
      from_status: report.status, to_status: 'repaired', action: 'repair',
      note: repairNote, photos: repairPhotos,
    })
    const { error: e } = await supabase.from('reports').update({ status: 'repaired' }).eq('id', id)
    setBusy(false)
    if (e) return setError(e.message)
    setRepairOpen(false); setRepairNote(''); setRepairPhotos([]); load()
  }

  const doNote = async () => {
    if (!noteText.trim()) return
    setBusy(true)
    await supabase.from('repair_histories').insert({
      report_id: id, technician_id: report.assigned_technician_id, actor_id: profile.id,
      to_status: report.status, action: 'note', note: noteText.trim(),
    })
    setBusy(false); setNoteOpen(false); setNoteText(''); load()
  }

  const doRate = async () => {
    setBusy(true); setError('')
    const { error: e } = await supabase.from('ratings').insert({
      report_id: id, reporter_id: profile.id, technician_id: report.assigned_technician_id,
      score: rateScore, comment: rateComment,
    })
    setBusy(false)
    if (e) return setError(e.message)
    setRateOpen(false); load()
  }

  if (loading) return <div className="flex justify-center py-24"><Spinner className="w-10 h-10" /></div>
  if (!report) return <EmptyState icon="❓" title="Laporan tidak ditemukan" action={<Link to="/reports"><Button>Lihat semua laporan</Button></Link>} />

  const canVerify = isAdmin && report.status === 'pending'
  const canAssign = isAdmin && ['verified', 'pending'].includes(report.status)
  const canReject = isAdmin && !['completed', 'rejected'].includes(report.status)
  const canComplete = isAdmin && report.status === 'repaired'
  const canStart = isTech && report.status === 'assigned'
  const canRepair = isTech && ['assigned', 'in_progress'].includes(report.status)
  const canNote = isTech && ['assigned', 'in_progress', 'repaired'].includes(report.status)
  const canRate = isReporter && report.status === 'completed' && !rating

  return (
    <div className="max-w-5xl mx-auto space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link to="/reports" className="text-sm text-slate-400 hover:text-orange-500">← Kembali ke laporan</Link>
          <div className="flex items-center gap-3 mt-1 flex-wrap">
            <h1 className="text-2xl font-bold text-navy-900">{report.title}</h1>
            <Badge className={statusColor(report.status)}>{statusLabel(report.status)}</Badge>
            <Badge className={priorityColor(report.priority)}>{priorityLabel(report.priority)}</Badge>
          </div>
          <p className="text-sm text-slate-500 mt-1 font-mono">{report.report_number} · dibuat {fmtDateTime(report.created_at)}</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          {canVerify && <Button onClick={() => changeStatus('verified')}>✓ Verifikasi</Button>}
          {canAssign && <Button variant="navy" onClick={() => setAssignOpen(true)}>👷 Tugaskan Teknisi</Button>}
          {canReject && <Button variant="danger" onClick={() => setRejectOpen(true)}>✕ Tolak</Button>}
          {canComplete && <Button variant="success" onClick={() => changeStatus('completed')}>✅ Tandai Selesai</Button>}
          {canStart && <Button onClick={() => changeStatus('in_progress')}>🔧 Mulai Perbaikan</Button>}
          {canRepair && <Button onClick={() => setRepairOpen(true)}>🛠️ Selesai & Foto</Button>}
          {canNote && <Button variant="ghost" onClick={() => setNoteOpen(true)}>📝 Catatan</Button>}
          {canRate && <Button variant="ghost" onClick={() => setRateOpen(true)}>⭐ Beri Rating</Button>}
        </div>
      </div>

      {error && <p className="text-sm text-rose-500 bg-rose-50 rounded-lg px-4 py-3">{error}</p>}
      {report.status === 'rejected' && report.rejection_reason && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 text-sm rounded-xl px-4 py-3">
          <strong>Ditolak:</strong> {report.rejection_reason}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Main info */}
        <div className="lg:col-span-2 space-y-5">
          <Card className="p-6">
            <h3 className="font-semibold text-navy-900 mb-3">Detail Kerusakan</h3>
            <p className="text-sm text-slate-600 whitespace-pre-wrap">{report.description}</p>

            <div className="grid grid-cols-2 gap-4 mt-5 text-sm">
              <div><p className="text-xs text-slate-400">Fasilitas</p><p className="font-medium text-navy-900">{report.facilities?.name} <span className="text-slate-400">({report.facilities?.code})</span></p></div>
              <div><p className="text-xs text-slate-400">Lokasi</p><p className="font-medium text-navy-900">{report.facilities?.location}</p></div>
              <div><p className="text-xs text-slate-400">Kategori</p><p className="font-medium text-navy-900">{report.categories?.name || '-'}</p></div>
              <div><p className="text-xs text-slate-400">Pelapor</p><p className="font-medium text-navy-900">{report.profiles?.full_name}</p></div>
              {report.technician && <div><p className="text-xs text-slate-400">Teknisi Ditugaskan</p><p className="font-medium text-navy-900">{report.technician.full_name}</p></div>}
              {report.completed_at && <div><p className="text-xs text-slate-400">Waktu Penyelesaian</p><p className="font-medium text-emerald-600">{fmtDuration(new Date(report.completed_at) - new Date(report.created_at))}</p></div>}
            </div>

            {report.before_photos?.length > 0 && (
              <div className="mt-5">
                <p className="text-xs font-semibold text-slate-500 uppercase mb-2">Foto Sebelum Perbaikan</p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {report.before_photos.map((p, i) => (
                    <a key={i} href={p.url} target="_blank" rel="noreferrer">
                      <img src={p.url} alt={p.name} className="w-full h-32 object-cover rounded-lg border border-slate-200 hover:opacity-90" />
                    </a>
                  ))}
                </div>
              </div>
            )}
          </Card>

          {/* Timeline / history */}
          <Card>
            <CardHeader title="Riwayat Perbaikan & Catatan" subtitle="Semua perubahan status dan catatan teknisi" />
            <div className="px-6 pb-6">
              {history.length === 0 && <p className="text-sm text-slate-400">Belum ada riwayat</p>}
              <div className="space-y-0">
                {history.map((h, i) => (
                  <div key={h.id} className="flex gap-4">
                    <div className="flex flex-col items-center">
                      <div className={`w-3 h-3 rounded-full mt-1 ${h.to_status === 'rejected' ? 'bg-rose-500' : h.to_status === 'completed' ? 'bg-emerald-500' : 'bg-orange-500'}`} />
                      {i < history.length - 1 && <div className="w-px flex-1 bg-slate-200" />}
                    </div>
                    <div className="pb-5 flex-1">
                      <p className="text-sm text-slate-700">
                        <span className="font-medium">{h.action === 'note' ? 'Catatan' : h.action === 'repair' ? 'Perbaikan selesai' : `${statusLabel(h.from_status)} → ${statusLabel(h.to_status)}`}</span>
                        {h.profiles?.full_name && <span className="text-slate-400"> oleh {h.profiles.full_name}</span>}
                      </p>
                      {h.note && <p className="text-sm text-slate-600 mt-1 bg-slate-50 rounded-lg px-3 py-2">{h.note}</p>}
                      {h.photos?.length > 0 && (
                        <div className="flex gap-2 mt-2">
                          {h.photos.map((p, j) => <a key={j} href={p.url} target="_blank" rel="noreferrer"><img src={p.url} className="w-20 h-20 object-cover rounded-lg border border-slate-200" alt="" /></a>)}
                        </div>
                      )}
                      <p className="text-xs text-slate-400 mt-1">{fmtDateTime(h.created_at)}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </Card>
        </div>

        {/* Sidebar info */}
        <div className="space-y-5">
          <Card className="p-5">
            <h3 className="font-semibold text-navy-900 mb-3">Status Alur</h3>
            <div className="space-y-2">
              {STATUSES.map((s, i) => {
                const idx = STATUSES.findIndex((x) => x.value === report.status)
                const done = i <= idx || report.status === 'rejected'
                return (
                  <div key={s.value} className="flex items-center gap-2">
                    <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${done ? 'bg-orange-500 text-white' : 'bg-slate-100 text-slate-400'}`}>
                      {done ? '✓' : i + 1}
                    </div>
                    <span className={`text-sm ${done ? 'text-navy-900 font-medium' : 'text-slate-400'}`}>{s.label}</span>
                  </div>
                )
              })}
            </div>
          </Card>

          {rating && (
            <Card className="p-5">
              <h3 className="font-semibold text-navy-900 mb-2">⭐ Rating Pelapor</h3>
              <p className="text-2xl">{'★'.repeat(rating.score)}{'☆'.repeat(5 - rating.score)}</p>
              {rating.comment && <p className="text-sm text-slate-600 mt-2">"{rating.comment}"</p>}
            </Card>
          )}
        </div>
      </div>

      {/* Modals */}
      <Modal open={assignOpen} onClose={() => setAssignOpen(false)} title="Tugaskan Teknisi">
        <div className="space-y-4">
          <Select label="Pilih Teknisi *" value={assignTech} onChange={(e) => setAssignTech(e.target.value)}>
            <option value="">— Pilih teknisi —</option>
            {technicians.map((t) => <option key={t.id} value={t.id}>{t.full_name}</option>)}
          </Select>
          <Textarea label="Catatan penugasan" value={assignNote} onChange={(e) => setAssignNote(e.target.value)} placeholder="Instruksi tambahan untuk teknisi..." />
          <div className="flex gap-3">
            <Button className="flex-1" disabled={busy || !assignTech} onClick={doAssign}>{busy ? '...' : 'Tugaskan'}</Button>
            <Button variant="ghost" onClick={() => setAssignOpen(false)}>Batal</Button>
          </div>
        </div>
      </Modal>

      <Modal open={rejectOpen} onClose={() => setRejectOpen(false)} title="Tolak Laporan">
        <div className="space-y-4">
          <Textarea label="Alasan penolakan *" value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} placeholder="Jelaskan mengapa laporan ditolak..." />
          <div className="flex gap-3">
            <Button variant="danger" className="flex-1" disabled={busy || !rejectReason.trim()} onClick={doReject}>{busy ? '...' : 'Tolak Laporan'}</Button>
            <Button variant="ghost" onClick={() => setRejectOpen(false)}>Batal</Button>
          </div>
        </div>
      </Modal>

      <Modal open={repairOpen} onClose={() => setRepairOpen(false)} title="Selesaikan Perbaikan" wide>
        <div className="space-y-4">
          <Textarea label="Catatan perbaikan" value={repairNote} onChange={(e) => setRepairNote(e.target.value)} placeholder="Apa yang diperbaiki, spare part yang diganti, dll..." />
          <div>
            <span className="block text-sm font-medium text-slate-700 mb-1">Foto Setelah Perbaikan</span>
            <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 hover:border-orange-300 rounded-xl p-5 cursor-pointer">
              <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => { addAfterPhotos(e.target.files); e.target.value = '' }} />
              <span className="text-2xl mb-1">📷</span>
              <span className="text-sm text-slate-500">Upload foto dokumentasi</span>
            </label>
            {repairPhotos.length > 0 && (
              <div className="grid grid-cols-4 gap-2 mt-3">
                {repairPhotos.map((p, i) => <img key={i} src={p.url} className="w-full h-20 object-cover rounded-lg border border-slate-200" alt="" />)}
              </div>
            )}
          </div>
          <div className="flex gap-3">
            <Button className="flex-1" disabled={busy} onClick={doRepair}>{busy ? 'Menyimpan...' : 'Tandai Diperbaiki'}</Button>
            <Button variant="ghost" onClick={() => setRepairOpen(false)}>Batal</Button>
          </div>
        </div>
      </Modal>

      <Modal open={noteOpen} onClose={() => setNoteOpen(false)} title="Tambah Catatan">
        <div className="space-y-4">
          <Textarea label="Catatan untuk pelapor" value={noteText} onChange={(e) => setNoteText(e.target.value)} placeholder="Update progres perbaikan..." />
          <div className="flex gap-3">
            <Button className="flex-1" disabled={busy || !noteText.trim()} onClick={doNote}>{busy ? '...' : 'Simpan'}</Button>
            <Button variant="ghost" onClick={() => setNoteOpen(false)}>Batal</Button>
          </div>
        </div>
      </Modal>

      <Modal open={rateOpen} onClose={() => setRateOpen(false)} title="Beri Rating Perbaikan">
        <div className="space-y-4">
          <div>
            <span className="block text-sm font-medium text-slate-700 mb-2">Penilaian *</span>
            <div className="flex gap-1 text-3xl">
              {[1, 2, 3, 4, 5].map((s) => (
                <button key={s} type="button" onClick={() => setRateScore(s)} className={s <= rateScore ? 'text-amber-400' : 'text-slate-300'}>★</button>
              ))}
            </div>
          </div>
          <Textarea label="Komentar (opsional)" value={rateComment} onChange={(e) => setRateComment(e.target.value)} placeholder="Bagaimana kualitas perbaikan?" />
          <div className="flex gap-3">
            <Button className="flex-1" disabled={busy} onClick={doRate}>{busy ? '...' : 'Kirim Rating'}</Button>
            <Button variant="ghost" onClick={() => setRateOpen(false)}>Batal</Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
