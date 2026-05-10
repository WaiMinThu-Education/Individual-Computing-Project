import { useNavigate, useLocation } from 'react-router-dom'

export const COLORS = {
  primary: '#1A73E8',
  primaryDark: '#1558B0',
  sidebar: '#1A3C6E',
  sidebarHover: '#2E5FA3',
  bg: '#EAF2FB',
  panel: '#FFFFFF',
  text: '#1C2B4A',
  subtext: '#5F7FA6',
  border: '#C5D8F0',
}

export default function Layout({ role, employeeId, navItems, children }) {
  const navigate = useNavigate()
  const location = useLocation()

  function logout() {
    localStorage.clear()
    navigate('/login')
  }

  return (
    <div style={{ display:'flex', flexDirection:'column', height:'100vh' }}>

      {/* Top nav */}
      <nav style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'0 24px', height:55, backgroundColor: COLORS.primary, flexShrink:0 }}>
        <div style={{ display:'flex', alignItems:'center', gap:12 }}>
          <span style={{ color:'white', fontWeight:'bold', fontSize:15 }}>🏥 Hospital Management System</span>
          <span style={{ color:'#BDD7F5', fontSize:13 }}>{role} Portal | ID: {employeeId}</span>
        </div>
        <button onClick={logout}
          style={{ color:'white', fontSize:13, padding:'6px 16px', borderRadius:6, backgroundColor: COLORS.primaryDark, border:'none', cursor:'pointer' }}>
          ⏻ Logout
        </button>
      </nav>

      <div style={{ display:'flex', flex:1, overflow:'hidden' }}>

        {/* Sidebar */}
        <aside style={{ width:200, backgroundColor: COLORS.sidebar, flexShrink:0, display:'flex', flexDirection:'column', paddingTop:16 }}>
          <p style={{ color:'#7FA8D0', fontSize:11, fontWeight:'bold', padding:'0 20px 12px' }}>MENU</p>
          {navItems.map(({ label, path }) => (
            <button key={path} onClick={() => navigate(path)}
              style={{
                textAlign:'left', padding:'10px 20px', fontSize:13, color:'white', border:'none', cursor:'pointer',
                backgroundColor: location.pathname === path ? COLORS.sidebarHover : 'transparent'
              }}>
              {label}
            </button>
          ))}
        </aside>

        {/* Main content */}
        <main style={{ flex:1, overflowY:'auto', padding:24, backgroundColor: COLORS.bg }}>
          {children}
        </main>
      </div>

      {/* Status bar */}
      <div style={{ height:28, display:'flex', alignItems:'center', padding:'0 16px', backgroundColor:'#D6E8FA', color: COLORS.subtext, fontSize:12, flexShrink:0 }}>
        {new Date().toLocaleTimeString()} — {role} Portal
      </div>
    </div>
  )
}