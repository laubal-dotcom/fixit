import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { useAuth } from './context/AuthContext'
import Layout from './components/Layout'
import Login from './pages/Login'
import Register from './pages/Register'
import Dashboard from './pages/Dashboard'
import Reports from './pages/Reports'
import ReportNew from './pages/ReportNew'
import ReportDetail from './pages/ReportDetail'
import Facilities from './pages/Facilities'
import FacilityDetail from './pages/FacilityDetail'
import FacilityForm from './pages/FacilityForm'
import Categories from './pages/Categories'
import Technicians from './pages/Technicians'
import Monthly from './pages/Monthly'
import Scan from './pages/Scan'
import { Spinner } from './components/ui'

function RequireAuth({ children, roles }) {
  const { session, profile, loading } = useAuth()
  const location = useLocation()
  if (loading) return <div className="min-h-screen flex items-center justify-center"><Spinner className="w-12 h-12" /></div>
  if (!session) return <Navigate to="/login" state={{ from: location }} replace />
  if (roles && !roles.includes(profile?.role)) return <Navigate to="/dashboard" replace />
  return children
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route
        element={
          <RequireAuth>
            <Layout />
          </RequireAuth>
        }
      >
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/reports" element={<Reports />} />
        <Route path="/reports/new" element={<ReportNew />} />
        <Route path="/report/new" element={<ReportNew />} />
        <Route path="/reports/:id" element={<ReportDetail />} />
        <Route path="/facilities" element={<Facilities />} />
        <Route path="/facilities/new" element={<RequireAuth roles={['admin']}><FacilityForm /></RequireAuth>} />
        <Route path="/facilities/:id" element={<FacilityDetail />} />
        <Route path="/scan" element={<Scan />} />
        <Route path="/monthly" element={<Monthly />} />
        <Route path="/categories" element={<RequireAuth roles={['admin']}><Categories /></RequireAuth>} />
        <Route path="/technicians" element={<RequireAuth roles={['admin']}><Technicians /></RequireAuth>} />
      </Route>
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  )
}
