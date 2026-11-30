import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    setLoading(false)
    if (error) return setError(error.message === 'Invalid login credentials' ? 'Email atau password salah' : error.message)
    navigate('/dashboard')
  }

  return (
    <div className="min-h-screen flex">
      <div className="hidden lg:flex flex-1 bg-navy-900 items-center justify-center p-12">
        <div className="max-w-md text-white">
          <div className="text-5xl mb-6">🔧</div>
          <h1 className="text-4xl font-bold mb-4">FixIt</h1>
          <p className="text-navy-200 text-lg leading-relaxed">
            Smart Facility Maintenance Management System. Laporkan kerusakan, pantau perbaikan, dan kelola fasilitas dalam satu platform.
          </p>
          <div className="mt-10 grid grid-cols-3 gap-4 text-center">
            {[['📋', 'Laporan Digital'], ['👷', 'Penugasan Teknisi'], ['📊', 'Statistik Real-time']].map(([i, t]) => (
              <div key={t} className="bg-navy-800 rounded-xl p-4">
                <div className="text-2xl mb-2">{i}</div>
                <p className="text-xs text-navy-200">{t}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="flex-1 flex items-center justify-center p-6 bg-slate-50">
        <div className="w-full max-w-sm">
          <div className="lg:hidden text-center mb-8">
            <span className="text-4xl">🔧</span>
            <h1 className="text-2xl font-bold text-navy-900 mt-2">FixIt</h1>
          </div>
          <h2 className="text-xl font-bold text-navy-900 mb-1">Masuk ke akun Anda</h2>
          <p className="text-sm text-slate-500 mb-6">Kelola laporan kerusakan fasilitas dengan mudah</p>
          <form onSubmit={submit} className="space-y-4">
            <label className="block">
              <span className="block text-sm font-medium text-slate-700 mb-1">Email</span>
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
                placeholder="nama@email.com" />
            </label>
            <label className="block">
              <span className="block text-sm font-medium text-slate-700 mb-1">Password</span>
              <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
                placeholder="••••••••" />
            </label>
            {error && <p className="text-sm text-rose-500 bg-rose-50 rounded-lg px-3 py-2">{error}</p>}
            <button disabled={loading}
              className="w-full bg-orange-500 hover:bg-orange-600 disabled:opacity-50 text-white font-medium py-2.5 rounded-lg text-sm transition-colors">
              {loading ? 'Masuk...' : 'Masuk'}
            </button>
          </form>
          <p className="text-sm text-slate-500 mt-6 text-center">
            Belum punya akun? <Link to="/register" className="text-orange-500 font-medium hover:underline">Daftar sebagai pelapor</Link>
          </p>
          <div className="mt-8 bg-white border border-slate-200 rounded-xl p-4">
            <p className="text-xs font-semibold text-slate-500 mb-2">AKUN DEMO</p>
            <div className="text-xs text-slate-600 space-y-1 font-mono">
              <p>admin@fixit.demo / Admin123!</p>
              <p>reporter@fixit.demo / Reporter123!</p>
              <p>technician@fixit.demo / Tech123!</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
