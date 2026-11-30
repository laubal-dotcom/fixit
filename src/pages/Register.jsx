import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'

export default function Register() {
  const [form, setForm] = useState({ full_name: '', email: '', phone: '', password: '', confirm: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    if (form.password.length < 6) return setError('Password minimal 6 karakter')
    if (form.password !== form.confirm) return setError('Konfirmasi password tidak cocok')
    setLoading(true)
    const { error } = await supabase.auth.signUp({
      email: form.email,
      password: form.password,
      options: { data: { full_name: form.full_name, phone: form.phone } },
    })
    setLoading(false)
    if (error) return setError(error.message)
    navigate('/dashboard')
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-slate-50">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <span className="text-4xl">🔧</span>
          <h1 className="text-2xl font-bold text-navy-900 mt-2">FixIt</h1>
          <p className="text-sm text-slate-500 mt-1">Buat akun pelapor baru</p>
        </div>
        <form onSubmit={submit} className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 shadow-sm">
          <label className="block">
            <span className="block text-sm font-medium text-slate-700 mb-1">Nama lengkap</span>
            <input required value={form.full_name} onChange={set('full_name')}
              className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400" />
          </label>
          <label className="block">
            <span className="block text-sm font-medium text-slate-700 mb-1">Email</span>
            <input type="email" required value={form.email} onChange={set('email')}
              className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400" />
          </label>
          <label className="block">
            <span className="block text-sm font-medium text-slate-700 mb-1">No. telepon (opsional)</span>
            <input value={form.phone} onChange={set('phone')}
              className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400" />
          </label>
          <label className="block">
            <span className="block text-sm font-medium text-slate-700 mb-1">Password</span>
            <input type="password" required minLength={6} value={form.password} onChange={set('password')}
              className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400" />
          </label>
          <label className="block">
            <span className="block text-sm font-medium text-slate-700 mb-1">Konfirmasi password</span>
            <input type="password" required value={form.confirm} onChange={set('confirm')}
              className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400" />
          </label>
          {error && <p className="text-sm text-rose-500 bg-rose-50 rounded-lg px-3 py-2">{error}</p>}
          <button disabled={loading}
            className="w-full bg-orange-500 hover:bg-orange-600 disabled:opacity-50 text-white font-medium py-2.5 rounded-lg text-sm transition-colors">
            {loading ? 'Mendaftar...' : 'Daftar'}
          </button>
        </form>
        <p className="text-sm text-slate-500 mt-6 text-center">
          Sudah punya akun? <Link to="/login" className="text-orange-500 font-medium hover:underline">Masuk</Link>
        </p>
      </div>
    </div>
  )
}
