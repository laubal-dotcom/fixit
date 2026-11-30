import { useEffect, useRef, useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../lib/supabase'
import { ROLE_LABEL, fmtDateTime } from '../lib/utils'

const NAV = [
  { to: '/dashboard', icon: '📊', label: 'Dashboard' },
  { to: '/reports', icon: '📋', label: 'Laporan' },
  { to: '/reports/new', icon: '➕', label: 'Laporan Baru' },
  { to: '/facilities', icon: '🏢', label: 'Fasilitas' },
  { to: '/scan', icon: '📷', label: 'Scan QR' },
  { to: '/monthly', icon: '📅', label: 'Laporan Bulanan' },
  { to: '/categories', icon: '🏷️', label: 'Kategori', adminOnly: true },
  { to: '/technicians', icon: '👷', label: 'Teknisi', adminOnly: true },
]

export default function Layout() {
  const { profile, signOut } = useAuth()
  const navigate = useNavigate()
  const [notifOpen, setNotifOpen] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [notifs, setNotifs] = useState([])
  const [unread, setUnread] = useState(0)
  const ref = useRef(null)

  const loadNotifs = async () => {
    if (!profile) return
    const { data } = await supabase
      .from('notifications')
      .select('*, reports(report_number)')
      .eq('user_id', profile.id)
      .order('created_at', { ascending: false })
      .limit(20)
    setNotifs(data || [])
    setUnread((data || []).filter((n) => !n.is_read).length)
  }

  useEffect(() => {
    loadNotifs()
    const ch = supabase
      .channel('notif-' + profile?.id)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications', filter: `user_id=eq.${profile?.id}` }, loadNotifs)
      .subscribe()
    return () => supabase.removeChannel(ch)
  }, [profile?.id])

  useEffect(() => {
    const h = (e) => notifOpen && ref.current && !ref.current.contains(e.target) && setNotifOpen(false)
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [notifOpen])

  const markAllRead = async () => {
    await supabase.from('notifications').update({ is_read: true }).eq('user_id', profile.id).eq('is_read', false)
    loadNotifs()
  }

  const sidebar = (
    <div className="flex flex-col h-full">
      <div className="px-6 py-5 border-b border-navy-800">
        <div className="flex items-center gap-2">
          <span className="text-2xl">🔧</span>
          <div>
            <p className="text-white font-bold text-lg leading-none">FixIt</p>
            <p className="text-navy-300 text-xs mt-1">Facility Maintenance</p>
          </div>
        </div>
      </div>
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {NAV.filter((n) => !n.adminOnly || profile?.role === 'admin').map((n) => (
          <NavLink
            key={n.to}
            to={n.to}
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                isActive ? 'bg-orange-500 text-white' : 'text-navy-200 hover:bg-navy-800 hover:text-white'
              }`
            }
          >
            <span className="text-base">{n.icon}</span> {n.label}
          </NavLink>
        ))}
      </nav>
      <div className="px-4 py-4 border-t border-navy-800">
        <p className="text-xs text-navy-400 px-2">{profile?.full_name}</p>
        <p className="text-xs text-orange-400 px-2 mb-2">{ROLE_LABEL[profile?.role]}</p>
        <button
          onClick={async () => { await signOut(); navigate('/login') }}
          className="w-full text-left px-3 py-2 rounded-lg text-sm text-navy-200 hover:bg-navy-800 hover:text-white"
        >
          🚪 Keluar
        </button>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen flex">
      {/* Desktop sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 bg-navy-900 fixed inset-y-0 z-30">{sidebar}</aside>
      {/* Mobile sidebar */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-40">
          <div className="absolute inset-0 bg-navy-950/60" onClick={() => setMobileOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-64 bg-navy-900">{sidebar}</aside>
        </div>
      )}

      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 bg-white/90 backdrop-blur border-b border-slate-200 px-4 lg:px-8 h-16 flex items-center gap-4">
          <button className="lg:hidden text-2xl text-navy-800" onClick={() => setMobileOpen(true)}>☰</button>
          <div className="flex-1" />
          <div className="relative" ref={ref}>
            <button onClick={() => setNotifOpen(!notifOpen)} className="relative p-2 rounded-lg hover:bg-slate-100">
              <span className="text-xl">🔔</span>
              {unread > 0 && (
                <span className="absolute -top-0.5 -right-0.5 bg-orange-500 text-white text-[10px] font-bold rounded-full min-w-[18px] h-[18px] flex items-center justify-center px-1">
                  {unread}
                </span>
              )}
            </button>
            {notifOpen && (
              <div className="absolute right-0 mt-2 w-80 bg-white rounded-xl shadow-xl border border-slate-200 overflow-hidden">
                <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
                  <p className="font-semibold text-sm text-navy-900">Notifikasi</p>
                  <button onClick={markAllRead} className="text-xs text-orange-500 hover:underline">Tandai dibaca</button>
                </div>
                <div className="max-h-96 overflow-y-auto">
                  {notifs.length === 0 && <p className="text-sm text-slate-400 text-center py-8">Belum ada notifikasi</p>}
                  {notifs.map((n) => (
                    <div key={n.id} className={`px-4 py-3 border-b border-slate-50 ${n.is_read ? 'opacity-60' : ''}`}>
                      <p className="text-sm text-slate-700">{n.message}</p>
                      {n.reports && <p className="text-xs text-slate-400 mt-0.5">{n.reports.report_number}</p>}
                      <p className="text-[10px] text-slate-400 mt-1">{fmtDateTime(n.created_at)}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
          <div className="hidden sm:flex items-center gap-3 pl-3 border-l border-slate-200">
            <div className="w-9 h-9 rounded-full bg-navy-800 text-white flex items-center justify-center font-bold text-sm">
              {profile?.full_name?.[0]?.toUpperCase()}
            </div>
            <div className="leading-tight">
              <p className="text-sm font-medium text-navy-900">{profile?.full_name}</p>
              <p className="text-xs text-slate-400">{ROLE_LABEL[profile?.role]}</p>
            </div>
          </div>
        </header>
        <main className="flex-1 p-4 lg:p-8 max-w-[1400px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
