import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Html5Qrcode } from 'html5-qrcode'
import { Card, Button, Spinner } from '../components/ui'

export default function Scan() {
  const [scanning, setScanning] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState('')
  const scannerRef = useRef(null)
  const navigate = useNavigate()

  const start = async () => {
    setError(''); setResult(''); setScanning(true)
    try {
      const scanner = new Html5Qrcode('qr-reader')
      scannerRef.current = scanner
      await scanner.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 220, height: 220 } },
        async (text) => {
          setResult(text)
          await scanner.stop().catch(() => {})
          setScanning(false)
          // QR payload is a path like /report/new?facility=<id> — open it
          const path = text.startsWith('http') ? new URL(text).pathname + new URL(text).search : text
          if (path.startsWith('/report/new')) navigate(path)
          else setError('QR code bukan milik FixIt: ' + text)
        },
        () => {}
      )
    } catch (e) {
      setScanning(false)
      setError('Tidak dapat mengakses kamera: ' + e.message)
    }
  }

  const stop = async () => {
    await scannerRef.current?.stop().catch(() => {})
    setScanning(false)
  }

  useEffect(() => () => { scannerRef.current?.stop().catch(() => {}) }, [])

  return (
    <div className="max-w-xl mx-auto space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">Scan QR Code Fasilitas</h1>
        <p className="text-sm text-slate-500">Arahkan kamera ke QR code yang terpasang di fasilitas untuk langsung membuat laporan kerusakan.</p>
      </div>

      <Card className="p-6">
        <div id="qr-reader" className="rounded-xl overflow-hidden bg-slate-900 min-h-[280px] flex items-center justify-center">
          {!scanning && <p className="text-slate-400 text-sm p-8 text-center">Kamera nonaktif. Klik tombol di bawah untuk mulai scan.</p>}
        </div>
        {error && <p className="text-sm text-rose-500 mt-3">{error}</p>}
        {result && <p className="text-sm text-emerald-600 mt-3">✅ Terdeteksi: {result}</p>}
        <div className="flex gap-3 mt-4">
          {!scanning ? (
            <Button className="flex-1" onClick={start}>📷 Mulai Scan</Button>
          ) : (
            <Button variant="danger" className="flex-1" onClick={stop}>⏹️ Berhenti</Button>
          )}
        </div>
        <p className="text-xs text-slate-400 mt-4 text-center">
          💡 Tips: Anda juga bisa scan QR code langsung dengan kamera HP — tautan akan terbuka di browser.
        </p>
      </Card>
    </div>
  )
}
