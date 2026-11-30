import { useEffect } from 'react'

export function Card({ className = '', children }) {
  return <div className={`bg-white rounded-xl border border-slate-200 shadow-sm ${className}`}>{children}</div>
}

export function CardHeader({ title, subtitle, action }) {
  return (
    <div className="flex items-start justify-between px-5 pt-5 pb-3">
      <div>
        <h3 className="font-semibold text-navy-900">{title}</h3>
        {subtitle && <p className="text-sm text-slate-500 mt-0.5">{subtitle}</p>}
      </div>
      {action}
    </div>
  )
}

export function StatCard({ icon, label, value, sub, accent = 'orange' }) {
  const colors = {
    orange: 'bg-orange-50 text-orange-600',
    navy: 'bg-navy-50 text-navy-700',
    green: 'bg-emerald-50 text-emerald-600',
    red: 'bg-rose-50 text-rose-600',
    blue: 'bg-sky-50 text-sky-600',
  }
  return (
    <Card className="p-5 flex items-center gap-4">
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-2xl ${colors[accent]}`}>{icon}</div>
      <div>
        <p className="text-sm text-slate-500">{label}</p>
        <p className="text-2xl font-bold text-navy-900">{value}</p>
        {sub && <p className="text-xs text-slate-400 mt-0.5">{sub}</p>}
      </div>
    </Card>
  )
}

export function Badge({ className = '', children }) {
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${className}`}>
      {children}
    </span>
  )
}

export function Button({ variant = 'primary', className = '', ...props }) {
  const v = {
    primary: 'bg-orange-500 hover:bg-orange-600 text-white',
    navy: 'bg-navy-800 hover:bg-navy-700 text-white',
    ghost: 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200',
    danger: 'bg-rose-500 hover:bg-rose-600 text-white',
    success: 'bg-emerald-600 hover:bg-emerald-700 text-white',
  }
  return (
    <button
      className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${v[variant]} ${className}`}
      {...props}
    />
  )
}

export function Input({ label, error, className = '', ...props }) {
  return (
    <label className="block">
      {label && <span className="block text-sm font-medium text-slate-700 mb-1">{label}</span>}
      <input
        className={`w-full px-3 py-2 rounded-lg border text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-orange-400 ${
          error ? 'border-rose-400' : 'border-slate-300'
        } ${className}`}
        {...props}
      />
      {error && <span className="text-xs text-rose-500 mt-1 block">{error}</span>}
    </label>
  )
}

export function Select({ label, children, className = '', ...props }) {
  return (
    <label className="block">
      {label && <span className="block text-sm font-medium text-slate-700 mb-1">{label}</span>}
      <select className={`w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-orange-400 ${className}`} {...props}>
        {children}
      </select>
    </label>
  )
}

export function Textarea({ label, ...props }) {
  return (
    <label className="block">
      {label && <span className="block text-sm font-medium text-slate-700 mb-1">{label}</span>}
      <textarea className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400" rows={4} {...props} />
    </label>
  )
}

export function Modal({ open, onClose, title, children, wide }) {
  useEffect(() => {
    if (!open) return
    const h = (e) => e.key === 'Escape' && onClose?.()
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/50" onClick={onClose}>
      <div
        className={`bg-white rounded-2xl shadow-2xl w-full ${wide ? 'max-w-2xl' : 'max-w-md'} max-h-[90vh] overflow-y-auto`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <h3 className="font-semibold text-navy-900">{title}</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 text-xl leading-none">×</button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  )
}

export function EmptyState({ icon = '📭', title, subtitle, action }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="text-5xl mb-3">{icon}</div>
      <p className="font-medium text-slate-700">{title}</p>
      {subtitle && <p className="text-sm text-slate-400 mt-1">{subtitle}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function Spinner({ className = '' }) {
  return <div className={`animate-spin rounded-full border-2 border-orange-400 border-t-transparent ${className}`} />
}

// Simple SVG bar chart: data = [{label, value}]
export function BarChart({ data, height = 180, color = '#f97316' }) {
  const max = Math.max(...data.map((d) => d.value), 1)
  const w = 100 / Math.max(data.length, 1)
  return (
    <svg viewBox={`0 0 100 ${height / 4}`} className="w-full" preserveAspectRatio="none" style={{ height }}>
      {data.map((d, i) => {
        const h = (d.value / max) * 80
        return (
          <g key={i}>
            <rect x={i * w + w * 0.2} y={100 - h} width={w * 0.6} height={h} rx="1.5" fill={color} opacity={d.value ? 1 : 0.15} />
            <text x={i * w + w * 0.5} y={98} textAnchor="middle" fontSize="4" fill="#64748b">{d.label}</text>
            {d.value > 0 && (
              <text x={i * w + w * 0.5} y={100 - h - 2} textAnchor="middle" fontSize="4" fill="#0d1b33" fontWeight="bold">{d.value}</text>
            )}
          </g>
        )
      })}
    </svg>
  )
}

// Simple SVG donut chart: data = [{label, value, color}]
export function DonutChart({ data, size = 160 }) {
  const total = data.reduce((a, d) => a + d.value, 0) || 1
  const r = 15.9155
  let acc = 0
  return (
    <div className="flex items-center gap-5">
      <svg viewBox="0 0 42 42" style={{ width: size, height: size }}>
        <circle cx="21" cy="21" r={r} fill="none" stroke="#e2e8f0" strokeWidth="4" />
        {data.map((d, i) => {
          const pct = (d.value / total) * 100
          const el = (
            <circle
              key={i} cx="21" cy="21" r={r} fill="none"
              stroke={d.color} strokeWidth="4"
              strokeDasharray={`${pct} ${100 - pct}`}
              strokeDashoffset={25 - acc}
            />
          )
          acc += pct
          return el
        })}
        <text x="21" y="20" textAnchor="middle" fontSize="7" fontWeight="bold" fill="#0d1b33">{total}</text>
        <text x="21" y="26" textAnchor="middle" fontSize="3" fill="#64748b">laporan</text>
      </svg>
      <div className="space-y-1.5">
        {data.map((d, i) => (
          <div key={i} className="flex items-center gap-2 text-sm">
            <span className="w-3 h-3 rounded-sm" style={{ background: d.color }} />
            <span className="text-slate-600">{d.label}</span>
            <span className="font-medium text-navy-900 ml-auto pl-4">{d.value}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
