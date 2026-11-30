import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { Card, Badge, Button, Modal, Input, Select, EmptyState, Spinner } from '../components/ui'
import { ROLE_LABEL, ROLE_COLOR, fmtDate } from '../lib/utils'

export default function Technicians() {
  const [techs, setTechs] = useState([])
  const [allUsers, setAllUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState({ id: '', role: 'technician' })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const load = async () => {
    const { data } = await supabase.from('profiles').select('*').order('full_name')
    setAllUsers(data || [])
    setTechs((data || []).filter((u) => u.role === 'technician'))
    setLoading(false)
  }
  useEffect(() => { load() }, [])

  const promote = async (user) => {
    setBusy(true); setError('')
    const { error } = await supabase.from('profiles').update({ role: form.role }).eq('id', user.id)
    setBusy(false)
    if (error) return setError(error.message)
    setOpen(false); load()
  }

  const candidates = allUsers.filter((u) => u.role !== 'admin')

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Manajemen Teknisi</h1>
          <p className="text-sm text-slate-500">{techs.length} teknisi terdaftar · {allUsers.length} total pengguna</p>
        </div>
        <Button onClick={() => setOpen(true)}>+ Jadikan Teknisi</Button>
      </div>

      {loading ? <div className="flex justify-center py-16"><Spinner className="w-10 h-10" /></div> : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {techs.map((t) => (
            <Card key={t.id} className="p-5">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-full bg-orange-100 text-orange-600 flex items-center justify-center font-bold text-lg">
                  {t.full_name?.[0]?.toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-navy-900 truncate">{t.full_name}</p>
                  <p className="text-xs text-slate-400">{t.phone || '—'}</p>
                </div>
                <Badge className={ROLE_COLOR[t.role]}>{ROLE_LABEL[t.role]}</Badge>
              </div>
              <p className="text-xs text-slate-400 mt-3">Bergabung {fmtDate(t.created_at)}</p>
            </Card>
          ))}
          {techs.length === 0 && <Card className="col-span-full"><EmptyState icon="👷" title="Belum ada teknisi" subtitle="Promosikan pengguna menjadi teknisi" /></Card>}
        </div>
      )}

      <Card>
        <div className="px-5 pt-5 pb-2"><h3 className="font-semibold text-navy-900">Semua Pengguna</h3></div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-slate-400 uppercase border-b border-slate-100">
                <th className="px-5 py-3 font-medium">Nama</th>
                <th className="px-3 py-3 font-medium">Role</th>
                <th className="px-3 py-3 font-medium hidden md:table-cell">Telepon</th>
                <th className="px-5 py-3 font-medium text-right">Bergabung</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {allUsers.map((u) => (
                <tr key={u.id} className="hover:bg-slate-50">
                  <td className="px-5 py-3 font-medium text-navy-900">{u.full_name}</td>
                  <td className="px-3 py-3"><Badge className={ROLE_COLOR[u.role]}>{ROLE_LABEL[u.role]}</Badge></td>
                  <td className="px-3 py-3 text-slate-500 hidden md:table-cell">{u.phone || '-'}</td>
                  <td className="px-5 py-3 text-right text-slate-500">{fmtDate(u.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal open={open} onClose={() => setOpen(false)} title="Ubah Role Pengguna">
        <div className="space-y-4">
          <Select label="Pilih Pengguna *" value={form.id} onChange={(e) => setForm({ ...form, id: e.target.value })}>
            <option value="">— Pilih pengguna —</option>
            {candidates.map((u) => <option key={u.id} value={u.id}>{u.full_name} ({u.role})</option>)}
          </Select>
          <Select label="Role Baru" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
            <option value="technician">Teknisi</option>
            <option value="reporter">Pelapor</option>
          </Select>
          {error && <p className="text-sm text-rose-500">{error}</p>}
          <div className="flex gap-3">
            <Button className="flex-1" disabled={busy || !form.id} onClick={() => promote(candidates.find((c) => c.id === form.id))}>
              {busy ? 'Menyimpan...' : 'Simpan'}
            </Button>
            <Button variant="ghost" onClick={() => setOpen(false)}>Batal</Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
