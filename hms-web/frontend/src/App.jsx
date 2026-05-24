import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Login from './pages/Login'
import NurseDashboard from './pages/NurseDashboard'
import DoctorDashboard from './pages/DoctorDashboard'
import ReceptionistDashboard from './pages/ReceptionistDashboard'
import PharmacistDashboard from './pages/PharmacistDashboard'
import ManagementDashboard from './pages/ManagementDashboard'

function PrivateRoute({ children, allowedRoles }) {
  const token = localStorage.getItem('hms_token')
  const role  = localStorage.getItem('hms_role')
  if (!token) return <Navigate to="/login" replace />
  if (allowedRoles && !allowedRoles.includes(role)) return <Navigate to="/login" replace />
  return children
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/"               element={<Navigate to="/login" replace />} />
        <Route path="/login"          element={<Login />} />
        <Route path="/nurse/*"        element={<PrivateRoute allowedRoles={['Nurse', 'HeadNurse']}><NurseDashboard /></PrivateRoute>} />
        <Route path="/doctor/*"       element={<PrivateRoute allowedRoles={['Doctor']}><DoctorDashboard /></PrivateRoute>} />
        <Route path="/receptionist/*" element={<PrivateRoute allowedRoles={['Receptionist']}><ReceptionistDashboard /></PrivateRoute>} />
        <Route path="/pharmacist/*"   element={<PrivateRoute allowedRoles={['Pharmacist']}><PharmacistDashboard /></PrivateRoute>} />
        <Route path="/management/*"   element={<PrivateRoute allowedRoles={['Management']}><ManagementDashboard /></PrivateRoute>} />

        {/* catch-all must always be last */}
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  )
}