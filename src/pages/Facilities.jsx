import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { Card, Badge, Button, Input, EmptyState, Spinner } from '../components/ui'

export default function Facilities() {
  const { profile } = useAuth()
  const isAdmin = profile?.role === 'admin'
  const [facilities, setFacilities] = useState([])
  const [categories, setCategories] = useState({})
  const [q, setQ] = useState('')
  const [loading, setLoading] = useState(true)

  const load = async () => {
    const { data } = await supabase.from('facilities').select('*, categories(name, icon)').order('code')
    setFacilities(data || [])
    setLoading(false)
  }
  useEffect(() => {
    load()
    supabase.from('categories').select('*').then(({ data }) => {
      setCategories(Object.fromEntries((data || []).map((c) => [c.id, c])))
    })
  }, [])

  const filtered = facilities.filter((f) =>
    !q || `${f.name} ${f.code} ${f.location}`.toLowerCase().includes(q.toLowerCase())
  )

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Fasilitas</h1>
          <p className="text-sm text-slate-500">{facilities.length} fasilitas terdaftar</p>
        </div>
        {isAdmin && <Link to="/facilities/new"><Button>+ Fasilitas Baru</Button></Link>}
      </div>

      <Input placeholder="🔍 Cari nama, kode, atau lokasi..." value={q} onChange={(e) => setQ(e.target.value)} className="max-w-md" />

      {loading ? (
        <div className="flex justify-center py-16"><Spinner className="w-10 h-10" /></div>
      ) : filtered.length === 0 ? (
        <Card><EmptyState icon="🏢" title="Fasilitas tidak ditemukan" /></Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((f) => (
            <Link key={f.id} to={`/facilities/${f.id}`}>
              <Card className={`p-5 h-full hover:shadow-md hover:border-orange-300 transition-all ${!f.is_active ? 'opacity-60' : ''}`}>
                <div className="flex items-start justify-between">
                  <div>
                    <p className="font-semibold text-navy-900">{f.name}</p>
                    <p className="text-xs font-mono text-slate-400">{f.code}</p>
                  </div>
                  <span className="text-2xl">{categories[f.category_id]?.icon || '🏢'}</span>
                </div>
                <p className="text-sm text-slate-500 mt-2">📍 {f.location}</p>
                {f.description && <p className="text-xs text-slate-400 mt-1 line-clamp-2">{f.description}</p>}
                <div className="flex items-center justify-between mt-4">
                  <Badge className={f.is_active ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}>
                    {f.is_active ? 'Aktif' : 'Nonaktif'}
                  </Badge>
                  <span className="text-xs text-orange-500">Lihat detail →</span>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
