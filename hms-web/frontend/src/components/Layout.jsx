import { useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import api from '../api'
import ChatWidget from './Chatwidget'

export const COLORS = {
  primary:      '#1A73E8',
  primaryDark:  '#1558B0',
  sidebar:      '#1A3C6E',
  sidebarHover: '#2E5FA3',
  bg:           '#EAF2FB',
  panel:        '#FFFFFF',
  text:         '#1C2B4A',
  subtext:      '#5F7FA6',
  border:       '#C5D8F0',
}

function PasswordModal({ onClose }) {
  const [form, setForm] = useState({ current: '', next: '', confirm: '' })
  const [msg,  setMsg]  = useState('')
  const [err,  setErr]  = useState('')

  const f = k => ({ value: form[k], onChange: e => setForm(p => ({ ...p, [k]: e.target.value })) })

  async function submit() {
    setErr(''); setMsg('')
    if (!form.current || !form.next || !form.confirm) { setErr('All fields are required.'); return }
    if (form.next !== form.confirm) { setErr('New passwords do not match.'); return }
    if (form.next.length < 6)       { setErr('New password must be at least 6 characters.'); return }
    try {
      const res = await api.post('/auth/change-password', {
        current_password: form.current,
        new_password:     form.next,
      })
      setMsg(res.data.message)
      setForm({ current: '', next: '', confirm: '' })
    } catch (e) {
      setErr(e.response?.data?.detail || 'Error changing password.')
    }
  }

  const inputStyle = {
    width: '100%', padding: '8px 10px', border: `1px solid ${COLORS.border}`,
    borderRadius: 8, fontSize: 13, boxSizing: 'border-box', marginBottom: 10,
  }

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ background: 'white', borderRadius: 14, padding: 28, width: 360, boxShadow: '0 8px 32px rgba(0,0,0,0.18)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <p style={{ fontWeight: 'bold', fontSize: 15, color: COLORS.text, margin: 0 }}>Change Password</p>
          <button onClick={onClose} style={{ background: 'none', border: 'none', fontSize: 18, cursor: 'pointer', color: COLORS.subtext }}>✕</button>
        </div>

        {['current', 'next', 'confirm'].map((k, i) => (
          <div key={k}>
            <label style={{ fontSize: 12, color: COLORS.subtext, display: 'block', marginBottom: 4 }}>
              {['Current Password', 'New Password', 'Confirm New Password'][i]}
            </label>
            <input type="password" {...f(k)} style={inputStyle} />
          </div>
        ))}

        {err && <p style={{ color: '#D32F2F', fontSize: 13, margin: '4px 0 8px' }}>{err}</p>}
        {msg && <p style={{ color: '#2E7D32', fontSize: 13, margin: '4px 0 8px' }}>{msg}</p>}

        <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
          <button onClick={onClose}
            style={{ flex: 1, padding: '8px 0', borderRadius: 8, border: `1px solid ${COLORS.border}`, background: 'white', fontSize: 13, cursor: 'pointer', color: COLORS.text }}>
            Cancel
          </button>
          <button onClick={submit}
            style={{ flex: 1, padding: '8px 0', borderRadius: 8, border: 'none', background: COLORS.primary, color: 'white', fontSize: 13, cursor: 'pointer', fontWeight: 'bold' }}>
            Change Password
          </button>
        </div>
      </div>
    </div>
  )
}

export default function Layout({ role, employeeId, navItems, children }) {
  const navigate   = useNavigate()
  const location   = useLocation()
  const [showPw, setShowPw] = useState(false)
  const staffName  = localStorage.getItem('hms_name') || ''

  function logout() {
    localStorage.clear()
    navigate('/login')
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh' }}>

      {showPw && <PasswordModal onClose={() => setShowPw(false)} />}

      {/* Top nav */}
      <nav style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 24px', height: 55, backgroundColor: COLORS.primary, flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ color: 'white', fontWeight: 'bold', fontSize: 15 }}>🏥 Hospital Management System</span>
          <span style={{ color: '#BDD7F5', fontSize: 13 }}>
            {staffName && <span style={{ color: 'white', fontWeight: '600' }}>{staffName}</span>}
            {staffName && ' · '}
            {role} Portal | ID: {employeeId}
          </span>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button onClick={() => setShowPw(true)}
            style={{ color: 'white', fontSize: 13, padding: '6px 14px', borderRadius: 6, backgroundColor: 'rgba(255,255,255,0.15)', border: '1px solid rgba(255,255,255,0.3)', cursor: 'pointer' }}>
            🔑 Password
          </button>
          <button onClick={logout}
            style={{ color: 'white', fontSize: 13, padding: '6px 16px', borderRadius: 6, backgroundColor: COLORS.primaryDark, border: 'none', cursor: 'pointer' }}>
            ⏻ Logout
          </button>
        </div>
      </nav>

      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>

        {/* Sidebar */}
        <aside style={{ width: 200, backgroundColor: COLORS.sidebar, flexShrink: 0, display: 'flex', flexDirection: 'column', paddingTop: 16 }}>
          <p style={{ color: '#7FA8D0', fontSize: 11, fontWeight: 'bold', padding: '0 20px 12px' }}>MENU</p>
          {navItems.map(({ label, path }) => (
            <button key={path} onClick={() => navigate(path)}
              style={{
                textAlign: 'left', padding: '10px 20px', fontSize: 13, color: 'white', border: 'none', cursor: 'pointer',
                backgroundColor: location.pathname === path ? COLORS.sidebarHover : 'transparent',
              }}>
              {label}
            </button>
          ))}
        </aside>

        {/* Main content */}
        <main style={{ flex: 1, overflowY: 'auto', padding: 24, backgroundColor: COLORS.bg }}>
          {children}
        </main>
      </div>

      {/* Status bar */}
      <div style={{ height: 28, display: 'flex', alignItems: 'center', padding: '0 16px', backgroundColor: '#D6E8FA', color: COLORS.subtext, fontSize: 12, flexShrink: 0 }}>
        {new Date().toLocaleTimeString()} — {role} Portal
      </div>

      <ChatWidget />
    </div>
  )
}