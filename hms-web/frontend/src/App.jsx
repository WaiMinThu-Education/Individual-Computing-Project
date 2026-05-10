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

function PlaceholderPage({ role }) {
  return (
    <div style={{ minHeight:'100vh', display:'flex', alignItems:'center', justifyContent:'center', backgroundColor:'#EAF2FB' }}>
      <div style={{ textAlign:'center', background:'white', borderRadius:16, padding:48, border:'1px solid #C5D8F0' }}>
        <p style={{ fontSize:48, marginBottom:16 }}>🚧</p>
        <h1 style={{ color:'#1C2B4A', fontSize:20, fontWeight:'bold', marginBottom:8 }}>{role} Dashboard</h1>
        <p style={{ color:'#5F7FA6', fontSize:14 }}>Coming soon.</p>
        <button onClick={() => { localStorage.clear(); window.location.href = '/login' }}
          style={{ marginTop:24, padding:'8px 20px', borderRadius:8, background:'#1A73E8', color:'white', border:'none', cursor:'pointer', fontWeight:'bold' }}>
          Back to Login
        </button>
      </div>
    </div>
  )
}

export default function App() {
  return (
   <BrowserRouter>
  <Routes>
    <Route path="/"             element={<Navigate to="/login" replace />} />
    <Route path="/login"        element={<Login />} />
    <Route path="/nurse/*"      element={<PrivateRoute allowedRoles={['Nurse','HeadNurse']}><NurseDashboard /></PrivateRoute>} />
    <Route path="/doctor/*"     element={<PrivateRoute allowedRoles={['Doctor']}><DoctorDashboard /></PrivateRoute>} />
    <Route path="*"             element={<Navigate to="/login" replace />} />
    <Route path="/receptionist/*" element={<PrivateRoute allowedRoles={['Receptionist']}><ReceptionistDashboard /></PrivateRoute>} />
    <Route path="/pharmacist/*" element={<PrivateRoute allowedRoles={['Pharmacist']}><PharmacistDashboard /></PrivateRoute>} />
    <Route path="/management/*" element={<PrivateRoute allowedRoles={['Management']}><ManagementDashboard /></PrivateRoute>} />
  </Routes>
</BrowserRouter>  
  )
}