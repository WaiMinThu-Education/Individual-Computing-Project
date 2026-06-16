import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../api'

export default function Login() {
  const [employeeId, setEmployeeId] = useState('')
  const [password, setPassword]     = useState('')
  const [error, setError]           = useState('')
  const [loading, setLoading]       = useState(false)
  const navigate = useNavigate()

  async function handleLogin(e) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const res = await api.post('/auth/login', {
        employee_id: employeeId,
        password,
      })
      localStorage.setItem('hms_token', res.data.access_token)
      localStorage.setItem('hms_role',  res.data.role)
      localStorage.setItem('hms_eid',   res.data.employee_id)
      localStorage.setItem('hms_name',  res.data.name || '')

      const role = res.data.role
      if (role === 'Nurse')         navigate('/nurse')
      else if (role === 'Doctor')        navigate('/doctor')
      else if (role === 'Receptionist')  navigate('/receptionist')
      else if (role === 'Pharmacist')    navigate('/pharmacist')
      else if (role === 'Management')    navigate('/management')
    } catch (err) {
      setError(err.response?.data?.detail || 'Login failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ minHeight:'100vh', display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', backgroundColor:'#EAF2FB' }}>

      <div style={{ background:'white', borderRadius:16, padding:40, width:'100%', maxWidth:400, border:'1.5px solid #C5D8F0' }}>

        <div style={{ textAlign:'center', marginBottom:32 }}>
          <div style={{ fontSize:48, marginBottom:12 }}>🏥</div>
          <h1 style={{ fontSize:20, fontWeight:'bold', color:'#1C2B4A', margin:0 }}>Hospital Management System</h1>
          <p style={{ fontSize:13, color:'#5F7FA6', marginTop:4 }}>Staff Portal — Authorised Access Only</p>
        </div>

        <hr style={{ borderColor:'#C5D8F0', marginBottom:24 }} />

        <form onSubmit={handleLogin}>
          <div style={{ marginBottom:16 }}>
            <label style={{ display:'block', fontSize:13, fontWeight:'600', color:'#1C2B4A', marginBottom:6 }}>Employee ID</label>
            <input
              type="text" value={employeeId} onChange={e => setEmployeeId(e.target.value)}
              placeholder="e.g. E001" required
              style={{ width:'100%', padding:'10px 12px', borderRadius:8, border:'1px solid #C5D8F0', backgroundColor:'#F0F6FF', color:'#1C2B4A', fontSize:14, boxSizing:'border-box', outline:'none' }}
            />
          </div>

          <div style={{ marginBottom:20 }}>
            <label style={{ display:'block', fontSize:13, fontWeight:'600', color:'#1C2B4A', marginBottom:6 }}>Password</label>
            <input
              type="password" value={password} onChange={e => setPassword(e.target.value)}
              placeholder="••••••••" required
              style={{ width:'100%', padding:'10px 12px', borderRadius:8, border:'1px solid #C5D8F0', backgroundColor:'#F0F6FF', color:'#1C2B4A', fontSize:14, boxSizing:'border-box', outline:'none' }}
            />
          </div>

          {error && (
            <p style={{ backgroundColor:'#FDECEA', color:'#D32F2F', padding:'8px 12px', borderRadius:8, fontSize:13, textAlign:'center', marginBottom:16 }}>{error}</p>
          )}

          <button type="submit" disabled={loading}
            style={{ width:'100%', padding:'12px', borderRadius:8, backgroundColor: loading ? '#5F7FA6' : '#1A73E8', color:'white', fontWeight:'bold', fontSize:14, border:'none', cursor:'pointer' }}>
            {loading ? 'Logging in…' : 'Log In'}
          </button>
        </form>

        <div style={{ marginTop:24, backgroundColor:'#EAF2FB', borderRadius:8, padding:12, fontSize:12, color:'#5F7FA6' }}>
          <p style={{ fontWeight:'600', marginBottom:8, color:'#1C2B4A' }}>Testing — click to auto-fill</p>
          {[
            { id:'E001', pw:'nurse123',  role:'Nurse',        name:'Sarah Chen' },
            { id:'E002', pw:'doctor123', role:'Doctor',       name:'Dr. James Wilson' },
            { id:'E003', pw:'recep123',  role:'Receptionist', name:'Maria Rodriguez' },
            { id:'E004', pw:'pharma123', role:'Pharmacist',   name:'David Park' },
            { id:'E005', pw:'mgmt123',   role:'Management',   name:'Linda Thompson' },
          ].map(c => (
            <div key={c.id}
              onClick={() => { setEmployeeId(c.id); setPassword(c.pw) }}
              style={{
                display:'flex', justifyContent:'space-between', alignItems:'center',
                padding:'5px 8px', marginBottom:4, borderRadius:6, cursor:'pointer',
                backgroundColor:'white', border:'1px solid #C5D8F0',
              }}
              onMouseEnter={e => e.currentTarget.style.backgroundColor='#D6E8FA'}
              onMouseLeave={e => e.currentTarget.style.backgroundColor='white'}
            >
              <span style={{ fontWeight:'600', color:'#1C2B4A' }}>{c.name}</span>
              <span style={{ color:'#5F7FA6' }}>{c.id} / {c.pw} · {c.role}</span>
            </div>
          ))}
        </div>
      </div>

      <p style={{ marginTop:24, fontSize:12, color:'#5F7FA6' }}>© 2026 Hospital Management System — Internal Use Only</p>
    </div>
  )
}