import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { Card, Button, Input, Modal, EmptyState, Spinner } from '../components/ui'

export default function Categories() {
  const { profile } = useAuth()
  const isAdmin = profile?.role === 'admin'
  const [cats, setCats] = useState([])
  const [loading, setLoading] = useState(true)
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState({ name: '', description: '', icon: '🔧' })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const load = async () => {
    const { data } = await supabase.from('categories').select('*, facilities(count)').order('name')
    setCats(data || [])
    setLoading(false)
  }
  useEffect(() => { load() }, [])

  const ICONS = ['🔧', '⚡', '🚿', '🏢', '🪑', '❄️', '🔒', '🛠️', '💡', '🚪', '🪟', '🧹']

  const save = async (e) => {
    e.preventDefault(); setBusy(true); setError('')
    const { error } = await supabase.from('categories').insert({ name: form.name.trim(), description: form.description.trim(), icon: form.icon })
    setBusy(false)
    if (error) return setError(error.message)
    setOpen(false); setForm({ name: '', description: '', icon: '🔧' }); load()
  }

  const remove = async (c) => {
    if (!confirm(`Hapus kategori "${c.name}"?`)) return
    const { error } = await supabase.from('categories').delete().eq('id', c.id)
    if (error) alert(error.message)
    else load()
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Kategori Kerusakan</h1>
          <p className="text-sm text-slate-500">{cats.length} kategori terdaftar</p>
        </div>
        {isAdmin && <Button onClick={() => setOpen(true)}>+ Kategori Baru</Button>}
      </div>

      {loading ? <div className="flex justify-center py-16"><Spinner className="w-10 h-10" /></div> : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {cats.map((c) => (
            <Card key={c.id} className="p-5">
              <div className="flex items-start justify-between">
                <span className="text-3xl">{c.icon}</span>
                {isAdmin && <button onClick={() => remove(c)} className="text-slate-300 hover:text-rose-500 text-lg">×</button>}
              </div>
              <p className="font-semibold text-navy-900 mt-2">{c.name}</p>
              <p className="text-sm text-slate-500 mt-1">{c.description || '-'}</p>
            </Card>
          ))}
          {cats.length === 0 && <Card className="col-span-full"><EmptyState icon="🏷️" title="Belum ada kategori" /></Card>}
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="Kategori Baru">
        <form onSubmit={save} className="space-y-4">
          <Input label="Nama *" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="cth: Elektrikal" />
          <div>
            <span className="block text-sm font-medium text-slate-700 mb-2">Ikon</span>
            <div className="flex flex-wrap gap-2">
              {ICONS.map((i) => (
                <button key={i} type="button" onClick={() => setForm({ ...form, icon: i })}
                  className={`w-10 h-10 rounded-lg text-xl flex items-center justify-center border-2 ${form.icon === i ? 'border-orange-400 bg-orange-50' : 'border-slate-200 hover:border-slate-300'}`}>
                  {i}
                </button>
              ))}
            </div>
          </div>
          <Input label="Deskripsi" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          {error && <p className="text-sm text-rose-500">{error}</p>}
          <div className="flex gap-3">
            <Button type="submit" className="flex-1" disabled={busy}>{busy ? 'Menyimpan...' : 'Simpan'}</Button>
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Batal</Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
