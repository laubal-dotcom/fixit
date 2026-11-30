import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { Card, Input, Select, Textarea, Button } from '../components/ui'
import { useEffect } from 'react'

export default function FacilityForm() {
  const navigate = useNavigate()
  const [categories, setCategories] = useState([])
  const [form, setForm] = useState({ name: '', code: '', category_id: '', location: '', description: '' })
  const [errors, setErrors] = useState({})
  const [serverError, setServerError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    supabase.from('categories').select('*').order('name').then(({ data }) => setCategories(data || []))
  }, [])

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    const errs = {}
    if (!form.name.trim()) errs.name = 'Nama wajib diisi'
    if (!form.code.trim()) errs.code = 'Kode wajib diisi'
    if (!form.location.trim()) errs.location = 'Lokasi wajib diisi'
    setErrors(errs)
    if (Object.keys(errs).length) return

    setSaving(true); setServerError('')
    const { data, error } = await supabase.from('facilities').insert({
      name: form.name.trim(), code: form.code.trim().toUpperCase(),
      category_id: form.category_id || null, location: form.location.trim(), description: form.description.trim(),
    }).select('id').single()
    setSaving(false)
    if (error) return setServerError(error.message)
    navigate(`/facilities/${data.id}`)
  }

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <div>
        <Link to="/facilities" className="text-sm text-slate-400 hover:text-orange-500">← Kembali</Link>
        <h1 className="text-2xl font-bold text-navy-900 mt-1">Tambah Fasilitas</h1>
      </div>
      <form onSubmit={submit}>
        <Card className="p-6 space-y-5">
          <div className="grid grid-cols-2 gap-4">
            <Input label="Nama Fasilitas *" value={form.name} onChange={set('name')} error={errors.name} placeholder="cth: Gedung C - Lantai 3" />
            <Input label="Kode *" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} error={errors.code} placeholder="FAC-006" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Select label="Kategori" value={form.category_id} onChange={set('category_id')}>
              <option value="">— Tanpa kategori —</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.icon} {c.name}</option>)}
            </Select>
            <Input label="Lokasi *" value={form.location} onChange={set('location')} error={errors.location} placeholder="Alamat / lantai / ruangan" />
          </div>
          <Textarea label="Deskripsi" value={form.description} onChange={set('description')} placeholder="Detail fasilitas (opsional)" />
          {serverError && <p className="text-sm text-rose-500 bg-rose-50 rounded-lg px-3 py-2">{serverError}</p>}
          <div className="flex gap-3">
            <Button type="submit" className="flex-1" disabled={saving}>{saving ? 'Menyimpan...' : 'Simpan Fasilitas'}</Button>
            <Link to="/facilities"><Button type="button" variant="ghost">Batal</Button></Link>
          </div>
        </Card>
      </form>
    </div>
  )
}
