import { supabase, BUCKET } from './supabase'

export const STATUSES = [
  { value: 'pending',     label: 'Menunggu',     color: 'bg-amber-100 text-amber-700' },
  { value: 'verified',    label: 'Diverifikasi', color: 'bg-sky-100 text-sky-700' },
  { value: 'assigned',    label: 'Ditugaskan',   color: 'bg-indigo-100 text-indigo-700' },
  { value: 'in_progress', label: 'Diperbaiki',   color: 'bg-orange-100 text-orange-700' },
  { value: 'repaired',    label: 'Selesai Diperbaiki', color: 'bg-emerald-100 text-emerald-700' },
  { value: 'completed',   label: 'Selesai',      color: 'bg-emerald-600 text-white' },
  { value: 'rejected',    label: 'Ditolak',      color: 'bg-rose-100 text-rose-700' },
]

export const statusLabel = (s) => STATUSES.find((x) => x.value === s)?.label ?? s
export const statusColor = (s) => STATUSES.find((x) => x.value === s)?.color ?? 'bg-slate-100 text-slate-600'

export const PRIORITIES = {
  low:    { label: 'Rendah',    color: 'bg-slate-100 text-slate-600' },
  medium: { label: 'Sedang',    color: 'bg-sky-100 text-sky-700' },
  high:   { label: 'Tinggi',    color: 'bg-orange-100 text-orange-700' },
  urgent: { label: 'Mendesak',  color: 'bg-rose-100 text-rose-700' },
}
export const priorityLabel = (p) => PRIORITIES[p]?.label ?? p
export const priorityColor = (p) => PRIORITIES[p]?.color ?? 'bg-slate-100 text-slate-600'

export const ROLE_LABEL = { admin: 'Admin', reporter: 'Pelapor', technician: 'Teknisi' }
export const ROLE_COLOR = {
  admin: 'bg-navy-800 text-white',
  reporter: 'bg-sky-100 text-sky-700',
  technician: 'bg-orange-100 text-orange-700',
}

export function fmtDate(d) {
  if (!d) return '-'
  return new Date(d).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
}
export function fmtDateTime(d) {
  if (!d) return '-'
  return new Date(d).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
}
export function fmtDuration(ms) {
  if (ms == null || ms < 0) return '-'
  const h = Math.floor(ms / 3600000), m = Math.floor((ms % 3600000) / 60000)
  if (h >= 24) return `${Math.floor(h / 24)}h ${h % 24}j`
  return h > 0 ? `${h}j ${m}m` : `${m}m`
}

export const avgResolutionHours = (reports) => {
  const done = reports.filter((r) => r.completed_at && r.created_at)
  if (!done.length) return null
  const ms = done.reduce((a, r) => a + (new Date(r.completed_at) - new Date(r.created_at)), 0)
  return ms / done.length / 3600000
}

// Upload a file to Supabase Storage, return {name,url}
export async function uploadPhoto(file, folder = 'reports') {
  const ext = file.name.split('.').pop()
  const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`
  const { error } = await supabaseUpload(path, file)
  if (error) throw error
  const { data } = supabasePublicUrl(path)
  return { name: file.name, url: data.publicUrl }
}

async function supabaseUpload(path, file) {
  return supabase.storage.from(BUCKET).upload(path, file, { upsert: false })
}
function supabasePublicUrl(path) {
  return supabase.storage.from(BUCKET).getPublicUrl(path)
}
