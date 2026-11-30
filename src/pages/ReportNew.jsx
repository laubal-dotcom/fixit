import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams, Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { Card, Input, Select, Textarea, Button, Spinner } from '../components/ui'
import { uploadPhoto } from '../lib/utils'

export default function ReportNew() {
  const { profile } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const prefillFacility = params.get('facility')

  const [facilities, setFacilities] = useState([])
  const [categories, setCategories] = useState([])
  const [form, setForm] = useState({ facility_id: prefillFacility || '', category_id: '', title: '', description: '', priority: 'medium' })
  const [photos, setPhotos] = useState([])
  const [errors, setErrors] = useState({})
  const [uploading, setUploading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [serverError, setServerError] = useState('')

  useEffect(() => {
    supabase.from('facilities').select('*').eq('is_active', true).order('name').then(({ data }) => setFacilities(data || []))
    supabase.from('categories').select('*').order('name').then(({ data }) => setCategories(data || []))
  }, [])

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const addPhotos = async (files) => {
    setUploading(true)
    try {
      for (const file of Array.from(files)) {
        if (!file.type.startsWith('image/')) continue
        const uploaded = await uploadPhoto(file)
        setPhotos((p) => [...p, uploaded])
      }
    } catch (e) {
      setServerError('Gagal mengupload foto: ' + e.message)
    } finally {
      setUploading(false)
    }
  }

  const validate = () => {
    const e = {}
    if (!form.facility_id) e.facility_id = 'Pilih fasilitas'
    if (!form.title.trim()) e.title = 'Judul wajib diisi'
    else if (form.title.trim().length < 5) e.title = 'Minimal 5 karakter'
    if (!form.description.trim()) e.description = 'Deskripsi wajib diisi'
    else if (form.description.trim().length < 10) e.description = 'Minimal 10 karakter'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const submit = async (e) => {
    e.preventDefault()
    setServerError('')
    if (!validate()) return
    setSaving(true)
    const { data, error } = await supabase
      .from('reports')
      .insert({
        facility_id: form.facility_id,
        category_id: form.category_id || null,
        reporter_id: profile.id,
        title: form.title.trim(),
        description: form.description.trim(),
        priority: form.priority,
        before_photos: photos,
      })
      .select('id')
      .single()
    setSaving(false)
    if (error) return setServerError(error.message)
    navigate(`/reports/${data.id}`)
  }

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">Laporan Kerusakan Baru</h1>
        <p className="text-sm text-slate-500">Lengkapi formulir di bawah untuk melaporkan kerusakan fasilitas</p>
      </div>

      {prefillFacility && facilities.length > 0 && (
        <div className="bg-orange-50 border border-orange-200 text-orange-700 text-sm rounded-xl px-4 py-3">
          📍 Melapor dari QR Code — fasilitas otomatis dipilih.
        </div>
      )}

      <form onSubmit={submit}>
        <Card className="p-6 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <Select label="Fasilitas *" value={form.facility_id} onChange={set('facility_id')}>
              <option value="">— Pilih fasilitas —</option>
              {facilities.map((f) => <option key={f.id} value={f.id}>{f.name} ({f.code})</option>)}
            </Select>
            {errors.facility_id && <p className="text-xs text-rose-500 -mt-3 md:col-span-2">{errors.facility_id}</p>}

            <Select label="Kategori" value={form.category_id} onChange={set('category_id')}>
              <option value="">— Pilih kategori —</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.icon} {c.name}</option>)}
            </Select>

            <Select label="Tingkat Prioritas" value={form.priority} onChange={set('priority')}>
              <option value="low">Rendah</option>
              <option value="medium">Sedang</option>
              <option value="high">Tinggi</option>
              <option value="urgent">Mendesak</option>
            </Select>
          </div>

          <Input label="Judul kerusakan *" placeholder="cth: Lampu koridor mati total" value={form.title} onChange={set('title')} error={errors.title} />
          <Textarea label="Deskripsi kerusakan *" placeholder="Jelaskan kerusakan, kapan mulai terjadi, dan dampaknya..." value={form.description} onChange={set('description')} />
          {errors.description && <p className="text-xs text-rose-500 -mt-3">{errors.description}</p>}

          <div>
            <span className="block text-sm font-medium text-slate-700 mb-1">Foto Kerusakan (sebelum perbaikan)</span>
            <label className={`flex flex-col items-center justify-center border-2 border-dashed rounded-xl p-6 cursor-pointer transition-colors ${uploading ? 'border-orange-300 bg-orange-50' : 'border-slate-300 hover:border-orange-300 hover:bg-orange-50/50'}`}>
              <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => { addPhotos(e.target.files); e.target.value = '' }} />
              {uploading ? <Spinner className="w-8 h-8" /> : <span className="text-3xl mb-2">📷</span>}
              <span className="text-sm text-slate-600">{uploading ? 'Mengupload...' : 'Klik untuk upload foto (bisa lebih dari satu)'}</span>
            </label>
            {photos.length > 0 && (
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-3 mt-3">
                {photos.map((p, i) => (
                  <div key={i} className="relative group">
                    <img src={p.url} alt={p.name} className="w-full h-20 object-cover rounded-lg border border-slate-200" />
                    <button type="button" onClick={() => setPhotos(photos.filter((_, j) => j !== i))}
                      className="absolute -top-2 -right-2 bg-rose-500 text-white rounded-full w-5 h-5 text-xs hidden group-hover:flex items-center justify-center">×</button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {serverError && <p className="text-sm text-rose-500 bg-rose-50 rounded-lg px-3 py-2">{serverError}</p>}

          <div className="flex gap-3 pt-2">
            <Button type="submit" disabled={saving || uploading} className="flex-1">
              {saving ? 'Mengirim...' : 'Kirim Laporan'}
            </Button>
            <Link to="/reports"><Button type="button" variant="ghost">Batal</Button></Link>
          </div>
        </Card>
      </form>
    </div>
  )
}
