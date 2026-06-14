import { useState, useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import Layout, { COLORS } from '../components/Layout'
import api from '../api'

const NAV = [
  { label: 'Overview',       path: '/management' },
  { label: 'Patients',       path: '/management/patients' },
  { label: 'Appointments',   path: '/management/appointments' },
  { label: 'Staff Accounts', path: '/management/accounts' },
  { label: 'Inventory',      path: '/management/inventory' },
  { label: 'Billing',        path: '/management/billing' },
  { label: 'Audit Log',      path: '/management/audit' },
  { label: 'Notifications',  path: '/management/notifications' },
  { label: 'Reports',        path: '/management/reports' },
]

// Shared UI components

function Card({ title, children }) {
  return (
    <div style={{ background: 'white', borderRadius: 12, padding: 20, marginBottom: 16, border: `1px solid ${COLORS.border}` }}>
      {title && <p style={{ fontWeight: 'bold', color: COLORS.primary, marginBottom: 16, fontSize: 14 }}>{title}</p>}
      {children}
    </div>
  )
}

function Btn({ children, onClick, color, small, disabled }) {
  return (
    <button onClick={onClick} disabled={disabled}
      style={{ padding: small ? '6px 14px' : '10px 20px', borderRadius: 8, backgroundColor: disabled ? COLORS.subtext : (color || COLORS.primary), color: 'white', fontWeight: 'bold', fontSize: small ? 12 : 13, border: 'none', cursor: disabled ? 'default' : 'pointer' }}>
      {children}
    </button>
  )
}

function StatCard({ label, value, color, sub }) {
  return (
    <div style={{ background: 'white', borderRadius: 12, padding: 24, border: `1px solid ${COLORS.border}`, textAlign: 'center' }}>
      <p style={{ fontSize: 40, fontWeight: 'bold', color: color || COLORS.primary, margin: '0 0 6px' }}>{value}</p>
      <p style={{ fontSize: 13, color: COLORS.text, fontWeight: '600', margin: '0 0 4px' }}>{label}</p>
      {sub && <p style={{ fontSize: 11, color: COLORS.subtext, margin: 0 }}>{sub}</p>}
    </div>
  )
}


// SVG Bar Chart — pure, no library needed
function BarChart({ data, color = COLORS.primary, height = 120 }) {
  if (!data || data.length === 0) return <p style={{ color: COLORS.subtext, fontSize: 12 }}>No data</p>
  const max = Math.max(...data.map(d => d.value), 1)
  const W = 280, H = height, pad = 30, barW = Math.floor((W - pad * 2) / data.length) - 6

  return (
    <svg viewBox={`0 0 ${W} ${H + 30}`} style={{ width: '100%' }}>
      {data.map((d, i) => {
        const bh = Math.max(2, Math.round((d.value / max) * H))
        const x  = pad + i * (barW + 6)
        const y  = H - bh
        return (
          <g key={i}>
            <rect x={x} y={y} width={barW} height={bh} rx={3} fill={color} opacity={0.85} />
            <text x={x + barW / 2} y={y - 4} textAnchor="middle" fontSize={10} fill={COLORS.text}>{d.value}</text>
            <text x={x + barW / 2} y={H + 14} textAnchor="middle" fontSize={9} fill={COLORS.subtext}>{d.label}</text>
          </g>
        )
      })}
    </svg>
  )
}

// SVG Donut Chart
function DonutChart({ segments, size = 120 }) {
  const total = segments.reduce((s, x) => s + x.value, 0)
  if (total === 0) return <p style={{ color: COLORS.subtext, fontSize: 12 }}>No data</p>
  const cx = size / 2, cy = size / 2, r = size * 0.38, inner = size * 0.22
  let angle = -Math.PI / 2
  const slices = segments.map(seg => {
    const sweep = (seg.value / total) * 2 * Math.PI
    const x1 = cx + r * Math.cos(angle), y1 = cy + r * Math.sin(angle)
    angle += sweep
    const x2 = cx + r * Math.cos(angle), y2 = cy + r * Math.sin(angle)
    const large = sweep > Math.PI ? 1 : 0
    const ix1 = cx + inner * Math.cos(angle - sweep), iy1 = cy + inner * Math.sin(angle - sweep)
    const ix2 = cx + inner * Math.cos(angle),         iy2 = cy + inner * Math.sin(angle)
    return { ...seg, d: `M${x1},${y1} A${r},${r},0,${large},1,${x2},${y2} L${ix2},${iy2} A${inner},${inner},0,${large},0,${ix1},${iy1} Z` }
  })
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
      <svg viewBox={`0 0 ${size} ${size}`} style={{ width: size, flexShrink: 0 }}>
        {slices.map((s, i) => <path key={i} d={s.d} fill={s.color} />)}
        <text x={cx} y={cy + 4} textAnchor="middle" fontSize={13} fontWeight="bold" fill={COLORS.text}>{total}</text>
      </svg>
      <div>
        {segments.map((s, i) => (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
            <div style={{ width: 10, height: 10, borderRadius: 2, background: s.color, flexShrink: 0 }} />
            <span style={{ fontSize: 12, color: COLORS.text }}>{s.label}: <strong>{s.value}</strong></span>
          </div>
        ))}
      </div>
    </div>
  )
}


// Overview tab — key numbers from across the whole system
function Overview() {
  const [stats, setStats]     = useState(null)
  const [appts, setAppts]     = useState([])
  const [alerts, setAlerts]   = useState([])
  const [bills, setBills]     = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      api.get('/patients'),
      api.get('/alerts'),
      api.get('/appointments'),
      api.get('/dispenses'),
      api.get('/medicines'),
      api.get('/staff'),
      api.get('/bills'),
    ]).then(([p, a, ap, d, m, s, b]) => {
      setAppts(ap.data)
      setAlerts(a.data)
      setBills(b.data)
      setStats({
        totalPatients:     p.data.length,
        activeAlerts:      a.data.filter(x => x.status === 'active').length,
        totalAppointments: ap.data.length,
        scheduledAppts:    ap.data.filter(x => x.status === 'Scheduled').length,
        completedAppts:    ap.data.filter(x => x.status === 'Completed').length,
        cancelledAppts:    ap.data.filter(x => x.status === 'Cancelled').length,
        pendingDispenses:  d.data.filter(x => x.status === 'pending').length,
        dispensedCount:    d.data.filter(x => x.status === 'dispensed').length,
        lowStockMedicines: m.data.filter(x => x.low_stock).length,
        totalMedicines:    m.data.length,
        activeStaff:       s.data.filter(x => x.active).length,
        totalStaff:        s.data.length,
        paidBills:         b.data.filter(x => x.status === 'paid').length,
        unpaidBills:       b.data.filter(x => x.status === 'unpaid').length,
        revenue:           b.data.filter(x => x.status === 'paid').reduce((s, x) => s + x.total, 0),
      })
      setLoading(false)
    })
  }, [])

  if (loading) return <p style={{ color: COLORS.subtext, fontSize: 13 }}>Loading...</p>

  // Appointments by status chart data
  const apptStatusData = [
    { label: 'Scheduled',  value: stats.scheduledAppts,  color: COLORS.primary },
    { label: 'Completed',  value: stats.completedAppts,  color: '#2E7D32' },
    { label: 'Cancelled',  value: stats.cancelledAppts,  color: '#D32F2F' },
  ]

  // Alert risk level breakdown
  const riskData = ['Critical', 'High', 'Moderate', 'Low'].map(level => ({
    label: level,
    value: alerts.filter(a => a.risk_level === level).length,
    color: { Critical: '#B71C1C', High: '#D32F2F', Moderate: '#F57C00', Low: '#F9A825' }[level],
  })).filter(d => d.value > 0)

  // Appointments by doctor (top 5)
  const byDoctor = {}
  appts.forEach(a => { if (a.doctor_id) byDoctor[a.doctor_id] = (byDoctor[a.doctor_id] || 0) + 1 })
  const doctorData = Object.entries(byDoctor)
    .sort((a, b) => b[1] - a[1]).slice(0, 5)
    .map(([label, value]) => ({ label, value }))

  // Billing chart
  const billingData = [
    { label: 'Paid',   value: stats.paidBills },
    { label: 'Unpaid', value: stats.unpaidBills },
  ]

  return (
    <div>
      <h2 style={{ fontSize: 20, fontWeight: 'bold', color: COLORS.text, margin: '0 0 4px' }}>Overview</h2>
      <p style={{ color: COLORS.subtext, fontSize: 13, marginBottom: 20 }}>Live system summary</p>

      {/* Stat cards */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16, marginBottom: 16 }}>
        <StatCard label="Total Patients"      value={stats.totalPatients}     color={COLORS.primary} />
        <StatCard label="Active Alerts"       value={stats.activeAlerts}      color={stats.activeAlerts > 0 ? '#D32F2F' : '#2E7D32'} sub={stats.activeAlerts > 0 ? 'Requires attention' : 'All clear'} />
        <StatCard label="Active Staff"        value={`${stats.activeStaff}/${stats.totalStaff}`} color={COLORS.primary} sub="accounts active" />
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16, marginBottom: 16 }}>
        <StatCard label="Scheduled Appts"     value={stats.scheduledAppts}    color="#F9A825" sub="upcoming" />
        <StatCard label="Completed Visits"    value={stats.completedAppts}    color="#2E7D32" />
        <StatCard label="Total Appointments"  value={stats.totalAppointments} color={COLORS.primary} />
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16, marginBottom: 24 }}>
        <StatCard label="Pending Dispenses"   value={stats.pendingDispenses}  color={stats.pendingDispenses > 0 ? '#F57C00' : '#2E7D32'} sub="awaiting pharmacist" />
        <StatCard label="Dispensed"           value={stats.dispensedCount}    color="#2E7D32" />
        <StatCard label="Low Stock Medicines" value={stats.lowStockMedicines} color={stats.lowStockMedicines > 0 ? '#D32F2F' : '#2E7D32'} sub={`of ${stats.totalMedicines} medicines`} />
      </div>

      {/* Charts row 1 */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
        <Card title="Appointment Status Breakdown">
          <DonutChart segments={apptStatusData} size={130} />
        </Card>
        <Card title="Alert Risk Levels">
          {riskData.length === 0
            ? <p style={{ color: '#2E7D32', fontSize: 13 }}>✓ No active alerts</p>
            : <DonutChart segments={riskData} size={130} />}
        </Card>
      </div>

      {/* Charts row 2 */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        <Card title="Appointments by Doctor (Top 5)">
          {doctorData.length === 0
            ? <p style={{ color: COLORS.subtext, fontSize: 13 }}>No appointment data yet.</p>
            : <BarChart data={doctorData} color={COLORS.primary} />}
        </Card>
        <Card title={`Billing Summary  ·  Revenue: $${stats.revenue.toFixed(2)}`}>
          <BarChart data={billingData} color="#2E7D32" height={100} />
        </Card>
      </div>
    </div>
  )
}


// Patients tab — read only view for management
function Patients() {
  const [patients, setPatients] = useState([])
  const [search, setSearch]     = useState('')
  const [loading, setLoading]   = useState(true)

  useEffect(() => {
    api.get('/patients').then(r => { setPatients(r.data); setLoading(false) })
  }, [])

  const filtered = patients.filter(p =>
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    p.patient_id.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div>
      <h2 style={{ fontSize: 20, fontWeight: 'bold', color: COLORS.text, margin: '0 0 4px' }}>Patients</h2>
      <p style={{ color: COLORS.subtext, fontSize: 13, marginBottom: 20 }}>All registered patients in the system</p>

      <Card>
        <input
          value={search} onChange={e => setSearch(e.target.value)}
          placeholder="Search by name or patient ID..."
          style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: `1px solid ${COLORS.border}`, backgroundColor: '#F0F6FF', color: COLORS.text, fontSize: 13, boxSizing: 'border-box', outline: 'none', marginBottom: 16 }}
        />
        {loading
          ? <p style={{ color: COLORS.subtext, fontSize: 13 }}>Loading...</p>
          : filtered.length === 0
            ? <p style={{ color: COLORS.subtext, fontSize: 13 }}>No patients found.</p>
            : (
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr style={{ backgroundColor: '#D6E8FA' }}>
                    {['Patient ID', 'Name', 'Phone', 'Email', 'Diagnoses', 'Prescriptions', 'Alert'].map(h => (
                      <th key={h} style={{ padding: '8px 12px', textAlign: 'left', color: COLORS.text, fontWeight: 'bold' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filtered.map(p => (
                    <tr key={p.patient_id} style={{ borderBottom: `1px solid ${COLORS.border}` }}>
                      <td style={{ padding: '8px 12px' }}>{p.patient_id}</td>
                      <td style={{ padding: '8px 12px', fontWeight: '600' }}>{p.name}</td>
                      <td style={{ padding: '8px 12px' }}>{p.phone || '—'}</td>
                      <td style={{ padding: '8px 12px' }}>{p.email || '—'}</td>
                      <td style={{ padding: '8px 12px' }}>{p.diagnoses}</td>
                      <td style={{ padding: '8px 12px' }}>{p.prescriptions}</td>
                      <td style={{ padding: '8px 12px', fontWeight: 'bold', color: p.has_alert ? '#D32F2F' : '#2E7D32' }}>
                        {p.has_alert ? 'ALERT' : 'OK'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
      </Card>
    </div>
  )
}


// Appointments tab — read only view for management
function Appointments() {
  const [appts, setAppts]   = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/appointments').then(r => { setAppts(r.data); setLoading(false) })
  }, [])

  const STATUS_COLORS = { Scheduled: COLORS.primary, Completed: '#2E7D32', Cancelled: '#D32F2F' }

  return (
    <div>
      <h2 style={{ fontSize: 20, fontWeight: 'bold', color: COLORS.text, margin: '0 0 4px' }}>Appointments</h2>
      <p style={{ color: COLORS.subtext, fontSize: 13, marginBottom: 20 }}>All appointments across the system</p>

      <Card>
        {loading
          ? <p style={{ color: COLORS.subtext, fontSize: 13 }}>Loading...</p>
          : appts.length === 0
            ? <p style={{ color: COLORS.subtext, fontSize: 13 }}>No appointments yet.</p>
            : (
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr style={{ backgroundColor: '#D6E8FA' }}>
                    {['ID', 'Patient', 'Doctor', 'Date', 'Time', 'Reason', 'Status'].map(h => (
                      <th key={h} style={{ padding: '8px 12px', textAlign: 'left', color: COLORS.text, fontWeight: 'bold' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {[...appts].reverse().map(a => (
                    <tr key={a.appt_id} style={{ borderBottom: `1px solid ${COLORS.border}` }}>
                      <td style={{ padding: '8px 12px' }}>{a.appt_id}</td>
                      <td style={{ padding: '8px 12px', fontWeight: '600' }}>{a.patient_name}</td>
                      <td style={{ padding: '8px 12px' }}>{a.doctor_id || '—'}</td>
                      <td style={{ padding: '8px 12px' }}>{a.date}</td>
                      <td style={{ padding: '8px 12px' }}>{a.time}</td>
                      <td style={{ padding: '8px 12px' }}>{a.reason || '—'}</td>
                      <td style={{ padding: '8px 12px', fontWeight: 'bold', color: STATUS_COLORS[a.status] }}>{a.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
      </Card>
    </div>
  )
}


// Staff Accounts tab — toggle active/inactive, calls real backend
function StaffAccounts() {
  const [accounts, setAccounts] = useState([])
  const [loading, setLoading]   = useState(true)
  const [msg, setMsg]           = useState('')
  const currentUser             = localStorage.getItem('hms_eid') || ''

  const fetchStaff = () => api.get('/staff').then(r => { setAccounts(r.data); setLoading(false) })
  useEffect(() => { fetchStaff() }, [])

  async function toggle(eid) {
    try {
      const res = await api.patch(`/staff/${eid}/toggle`)
      setMsg(`${eid} is now ${res.data.active ? 'active' : 'inactive'}.`)
      // Update local state directly
      setAccounts(prev => prev.map(a => a.employee_id === eid ? { ...a, active: res.data.active } : a))
    } catch (e) {
      setMsg(e.response?.data?.detail || 'Error updating account.')
    }
  }

  return (
    <div>
      <h2 style={{ fontSize: 20, fontWeight: 'bold', color: COLORS.text, margin: '0 0 4px' }}>Staff Accounts</h2>
      <p style={{ color: COLORS.subtext, fontSize: 13, marginBottom: 20 }}>View and manage staff account status</p>

      {msg && <p style={{ color: COLORS.primary, fontSize: 13, marginBottom: 12 }}>{msg}</p>}

      <Card>
        {loading
          ? <p style={{ color: COLORS.subtext, fontSize: 13 }}>Loading...</p>
          : (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ backgroundColor: '#D6E8FA' }}>
                  {['Employee ID', 'Role', 'Status', 'Action'].map(h => (
                    <th key={h} style={{ padding: '8px 12px', textAlign: 'left', color: COLORS.text, fontWeight: 'bold' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {accounts.map(a => (
                  <tr key={a.employee_id} style={{ borderBottom: `1px solid ${COLORS.border}` }}>
                    <td style={{ padding: '8px 12px' }}>{a.employee_id}</td>
                    <td style={{ padding: '8px 12px' }}>{a.role}</td>
                    <td style={{ padding: '8px 12px', fontWeight: 'bold', color: a.active ? '#2E7D32' : '#D32F2F' }}>
                      {a.active ? 'Active' : 'Inactive'}
                    </td>
                    <td style={{ padding: '8px 12px' }}>
                      {a.employee_id === currentUser
                        ? <span style={{ fontSize: 12, color: COLORS.subtext }}>Your account</span>
                        : (
                          <Btn small color={a.active ? '#D32F2F' : '#2E7D32'} onClick={() => toggle(a.employee_id)}>
                            {a.active ? 'Deactivate' : 'Activate'}
                          </Btn>
                        )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
      </Card>
    </div>
  )
}


// Inventory tab — read only view of medicine stock for management
// Pharmacist handles adding and updating stock
function Inventory() {
  const [medicines, setMedicines] = useState([])
  const [loading, setLoading]     = useState(true)

  useEffect(() => {
    api.get('/medicines').then(r => { setMedicines(r.data); setLoading(false) })
  }, [])

  return (
    <div>
      <h2 style={{ fontSize: 20, fontWeight: 'bold', color: COLORS.text, margin: '0 0 4px' }}>Inventory</h2>
      <p style={{ color: COLORS.subtext, fontSize: 13, marginBottom: 20 }}>Medicine stock levels — managed by the Pharmacist</p>

      <Card>
        {loading
          ? <p style={{ color: COLORS.subtext, fontSize: 13 }}>Loading...</p>
          : medicines.length === 0
            ? <p style={{ color: COLORS.subtext, fontSize: 13 }}>No medicines in inventory yet.</p>
            : (
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr style={{ backgroundColor: '#D6E8FA' }}>
                    {['ID', 'Name', 'Category', 'Stock', 'Unit', 'Reorder At', 'Status'].map(h => (
                      <th key={h} style={{ padding: '8px 12px', textAlign: 'left', color: COLORS.text, fontWeight: 'bold' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {medicines.map(m => (
                    <tr key={m.medicine_id} style={{ borderBottom: `1px solid ${COLORS.border}` }}>
                      <td style={{ padding: '8px 12px', color: COLORS.subtext }}>{m.medicine_id}</td>
                      <td style={{ padding: '8px 12px', fontWeight: '600' }}>{m.name}</td>
                      <td style={{ padding: '8px 12px' }}>{m.category || '—'}</td>
                      <td style={{ padding: '8px 12px', fontWeight: 'bold', color: m.low_stock ? '#D32F2F' : COLORS.text }}>{m.stock_qty}</td>
                      <td style={{ padding: '8px 12px' }}>{m.unit}</td>
                      <td style={{ padding: '8px 12px' }}>{m.reorder_level}</td>
                      <td style={{ padding: '8px 12px', fontWeight: 'bold', color: m.low_stock ? '#D32F2F' : '#2E7D32' }}>
                        {m.low_stock ? 'Low Stock' : 'OK'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
      </Card>
    </div>
  )
}


// Reports tab — summary stats pulled from real data
function Reports() {
  const [data, setData]     = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      api.get('/patients'),
      api.get('/alerts'),
      api.get('/appointments'),
      api.get('/dispenses'),
      api.get('/medicines'),
    ]).then(([p, a, ap, d, m]) => {
      setData({
        patients:          p.data,
        alerts:            a.data,
        appointments:      ap.data,
        dispenses:         d.data,
        medicines:         m.data,
      })
      setLoading(false)
    })
  }, [])

  if (loading) return <p style={{ color: COLORS.subtext, fontSize: 13 }}>Loading...</p>

  const apptByStatus = {
    Scheduled: data.appointments.filter(a => a.status === 'Scheduled').length,
    Completed: data.appointments.filter(a => a.status === 'Completed').length,
    Cancelled: data.appointments.filter(a => a.status === 'Cancelled').length,
  }

  const alertsByRisk = {
    Critical: data.alerts.filter(a => a.risk_level === 'Critical').length,
    High:     data.alerts.filter(a => a.risk_level === 'High').length,
    Moderate: data.alerts.filter(a => a.risk_level === 'Moderate').length,
  }

  return (
    <div>
      <h2 style={{ fontSize: 20, fontWeight: 'bold', color: COLORS.text, margin: '0 0 4px' }}>Reports</h2>
      <p style={{ color: COLORS.subtext, fontSize: 13, marginBottom: 20 }}>System statistics and summaries</p>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>

        <Card title="Patient Summary">
          {[
            ['Total Patients',         data.patients.length],
            ['Patients with Alerts',   data.patients.filter(p => p.has_alert).length],
            ['Total Diagnoses',        data.patients.reduce((acc, p) => acc + p.diagnoses, 0)],
            ['Total Prescriptions',    data.patients.reduce((acc, p) => acc + p.prescriptions, 0)],
          ].map(([label, value]) => (
            <div key={label} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: `1px solid ${COLORS.border}`, fontSize: 13 }}>
              <span style={{ color: COLORS.text }}>{label}</span>
              <span style={{ fontWeight: 'bold', color: COLORS.primary }}>{value}</span>
            </div>
          ))}
        </Card>

        <Card title="Appointment Summary">
          {Object.entries(apptByStatus).map(([status, count]) => (
            <div key={status} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: `1px solid ${COLORS.border}`, fontSize: 13 }}>
              <span style={{ color: COLORS.text }}>{status}</span>
              <span style={{ fontWeight: 'bold', color: status === 'Scheduled' ? COLORS.primary : status === 'Completed' ? '#2E7D32' : '#D32F2F' }}>{count}</span>
            </div>
          ))}
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', fontSize: 13 }}>
            <span style={{ color: COLORS.text, fontWeight: '600' }}>Total</span>
            <span style={{ fontWeight: 'bold', color: COLORS.primary }}>{data.appointments.length}</span>
          </div>
        </Card>

        <Card title="Alert Summary">
          {Object.entries(alertsByRisk).map(([level, count]) => (
            <div key={level} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: `1px solid ${COLORS.border}`, fontSize: 13 }}>
              <span style={{ color: COLORS.text }}>{level}</span>
              <span style={{ fontWeight: 'bold', color: count > 0 ? '#D32F2F' : '#2E7D32' }}>{count}</span>
            </div>
          ))}
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', fontSize: 13 }}>
            <span style={{ color: COLORS.text, fontWeight: '600' }}>Active Alerts</span>
            <span style={{ fontWeight: 'bold', color: COLORS.primary }}>{data.alerts.filter(a => a.status === 'active').length}</span>
          </div>
        </Card>

        <Card title="Pharmacy Summary">
          {[
            ['Total Prescriptions', data.dispenses.length],
            ['Pending Dispense',    data.dispenses.filter(d => d.status === 'pending').length],
            ['Dispensed',          data.dispenses.filter(d => d.status === 'dispensed').length],
            ['Low Stock Medicines', data.medicines.filter(m => m.low_stock).length],
            ['Total Medicines',    data.medicines.length],
          ].map(([label, value]) => (
            <div key={label} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: `1px solid ${COLORS.border}`, fontSize: 13 }}>
              <span style={{ color: COLORS.text }}>{label}</span>
              <span style={{ fontWeight: 'bold', color: COLORS.primary }}>{value}</span>
            </div>
          ))}
        </Card>

      </div>
    </div>
  )
}


// Billing tab — read-only view for management
function BillingOverview() {
  const [bills, setBills]     = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/bills').then(r => { setBills(r.data); setLoading(false) })
  }, [])

  const paid   = bills.filter(b => b.status === 'paid')
  const unpaid = bills.filter(b => b.status === 'unpaid')
  const revenue    = paid.reduce((s, b) => s + b.total, 0)
  const outstanding = unpaid.reduce((s, b) => s + b.total, 0)

  return (
    <div>
      <h2 style={{ fontSize: 20, fontWeight: 'bold', color: COLORS.text, margin: '0 0 4px' }}>Billing</h2>
      <p style={{ color: COLORS.subtext, fontSize: 13, marginBottom: 16 }}>Financial overview across all patient bills</p>

      <div style={{ display: 'flex', gap: 12, marginBottom: 16 }}>
        {[
          ['Total Bills',         bills.length,              COLORS.text],
          ['Paid',                paid.length,               '#2E7D32'],
          ['Unpaid',              unpaid.length,             '#D32F2F'],
          ['Revenue Collected',   `$${revenue.toFixed(2)}`,  '#2E7D32'],
          ['Outstanding',         `$${outstanding.toFixed(2)}`, '#D32F2F'],
        ].map(([label, val, color]) => (
          <div key={label} style={{ flex: 1, background: 'white', border: `1px solid ${COLORS.border}`, borderRadius: 12, padding: '14px 16px' }}>
            <p style={{ fontSize: 11, color: COLORS.subtext, margin: '0 0 4px' }}>{label}</p>
            <p style={{ fontSize: 18, fontWeight: 'bold', color, margin: 0 }}>{val}</p>
          </div>
        ))}
      </div>

      <div style={{ background: 'white', border: `1px solid ${COLORS.border}`, borderRadius: 12, padding: 20 }}>
        {loading
          ? <p style={{ color: COLORS.subtext, fontSize: 13 }}>Loading...</p>
          : bills.length === 0
            ? <p style={{ color: COLORS.subtext, fontSize: 13 }}>No bills yet.</p>
            : (
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr style={{ backgroundColor: '#D6E8FA' }}>
                    {['Bill ID', 'Patient', 'Consult', 'Meds', 'Tests', 'Other', 'Total', 'Status', 'Created By', 'Date'].map(h => (
                      <th key={h} style={{ padding: '8px 12px', textAlign: 'left', color: COLORS.text, fontWeight: 'bold' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {bills.map(b => (
                    <tr key={b.bill_id} style={{ borderBottom: `1px solid ${COLORS.border}` }}>
                      <td style={{ padding: '8px 12px' }}>{b.bill_id}</td>
                      <td style={{ padding: '8px 12px', fontWeight: 600 }}>{b.patient_name}</td>
                      <td style={{ padding: '8px 12px' }}>${b.consultation.toFixed(2)}</td>
                      <td style={{ padding: '8px 12px' }}>${b.medication.toFixed(2)}</td>
                      <td style={{ padding: '8px 12px' }}>${b.tests.toFixed(2)}</td>
                      <td style={{ padding: '8px 12px' }}>${b.other.toFixed(2)}</td>
                      <td style={{ padding: '8px 12px', fontWeight: 'bold' }}>${b.total.toFixed(2)}</td>
                      <td style={{ padding: '8px 12px', fontWeight: 'bold', color: b.status === 'paid' ? '#2E7D32' : '#D32F2F' }}>
                        {b.status === 'paid' ? '✓ Paid' : 'Unpaid'}
                      </td>
                      <td style={{ padding: '8px 12px' }}>{b.created_by}</td>
                      <td style={{ padding: '8px 12px' }}>{new Date(b.timestamp).toLocaleDateString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
      </div>
    </div>
  )
}


// Audit Log tab
function AuditLog() {
  const [logs, setLogs]       = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch]   = useState('')

  useEffect(() => {
    api.get('/audit-log').then(r => { setLogs(r.data); setLoading(false) })
  }, [])

  const ACTION_LABELS = {
    patient_registered:        'Patient Registered',
    appointment_booked:        'Appointment Booked',
    appointment_status_update: 'Appointment Updated',
    bill_paid:                 'Bill Paid',
  }

  const filtered = logs.filter(l =>
    l.employee_id.toLowerCase().includes(search.toLowerCase()) ||
    l.action.toLowerCase().includes(search.toLowerCase()) ||
    l.detail.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div>
      <h2 style={{ fontSize: 20, fontWeight: 'bold', color: COLORS.text, margin: '0 0 4px' }}>Audit Log</h2>
      <p style={{ color: COLORS.subtext, fontSize: 13, marginBottom: 16 }}>Track all staff actions across the system</p>

      <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by staff ID, action, or detail..."
        style={{ width: '100%', padding: '8px 12px', border: `1px solid ${COLORS.border}`, borderRadius: 8, fontSize: 13, marginBottom: 12, boxSizing: 'border-box' }} />

      <div style={{ background: 'white', border: `1px solid ${COLORS.border}`, borderRadius: 12, padding: 20 }}>
        {loading
          ? <p style={{ color: COLORS.subtext, fontSize: 13 }}>Loading...</p>
          : filtered.length === 0
            ? <p style={{ color: COLORS.subtext, fontSize: 13 }}>No log entries found.</p>
            : (
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr style={{ backgroundColor: '#D6E8FA' }}>
                    {['Timestamp', 'Staff ID', 'Action', 'Target', 'Detail'].map(h => (
                      <th key={h} style={{ padding: '8px 12px', textAlign: 'left', color: COLORS.text, fontWeight: 'bold' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filtered.map(l => (
                    <tr key={l.log_id} style={{ borderBottom: `1px solid ${COLORS.border}` }}>
                      <td style={{ padding: '8px 12px', color: COLORS.subtext, whiteSpace: 'nowrap' }}>{new Date(l.timestamp).toLocaleString()}</td>
                      <td style={{ padding: '8px 12px', fontWeight: 600 }}>{l.employee_id}</td>
                      <td style={{ padding: '8px 12px' }}>
                        <span style={{ background: '#EEF2FF', color: COLORS.primary, borderRadius: 6, padding: '2px 8px', fontSize: 12 }}>
                          {ACTION_LABELS[l.action] || l.action}
                        </span>
                      </td>
                      <td style={{ padding: '8px 12px' }}>{l.target}</td>
                      <td style={{ padding: '8px 12px', color: COLORS.subtext }}>{l.detail}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
      </div>
    </div>
  )
}

// Notifications tab
function Notifications() {
  const [notifs, setNotifs]   = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch]   = useState('')

  useEffect(() => {
    api.get('/notifications').then(r => { setNotifs(r.data); setLoading(false) })
  }, [])

  const TYPE_COLORS = {
    patient_registered:    '#2E7D32',
    appointment_booked:    COLORS.primary,
    appointment_completed: '#F57C00',
    alert_triggered:       '#D32F2F',
  }

  const TYPE_LABELS = {
    patient_registered:    'Registration',
    appointment_booked:    'Appointment',
    appointment_completed: 'Discharge',
    alert_triggered:       'Alert',
  }

  const filtered = notifs.filter(n =>
    n.patient_name.toLowerCase().includes(search.toLowerCase()) ||
    n.notif_type.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div>
      <h2 style={{ fontSize: 20, fontWeight: 'bold', color: COLORS.text, margin: '0 0 4px' }}>Notification Log</h2>
      <p style={{ color: COLORS.subtext, fontSize: 13, marginBottom: 16 }}>Simulated email/SMS notifications sent to patients</p>

      <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by patient name or type..."
        style={{ width: '100%', padding: '8px 12px', border: `1px solid ${COLORS.border}`, borderRadius: 8, fontSize: 13, marginBottom: 12, boxSizing: 'border-box' }} />

      <div style={{ background: 'white', border: `1px solid ${COLORS.border}`, borderRadius: 12, padding: 20 }}>
        {loading
          ? <p style={{ color: COLORS.subtext, fontSize: 13 }}>Loading...</p>
          : filtered.length === 0
            ? <p style={{ color: COLORS.subtext, fontSize: 13 }}>No notifications yet.</p>
            : filtered.map(n => (
              <div key={n.notif_id} style={{ borderBottom: `1px solid ${COLORS.border}`, paddingBottom: 12, marginBottom: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <span style={{ background: TYPE_COLORS[n.notif_type] || COLORS.primary, color: 'white', borderRadius: 6, padding: '2px 8px', fontSize: 11 }}>
                      {TYPE_LABELS[n.notif_type] || n.notif_type}
                    </span>
                    <span style={{ fontWeight: 600, fontSize: 13 }}>{n.patient_name}</span>
                    <span style={{ fontSize: 12, color: COLORS.subtext }}>({n.patient_id})</span>
                    <span style={{ fontSize: 11, color: COLORS.subtext, background: '#F3F4F6', borderRadius: 4, padding: '1px 6px' }}>
                      📧 {n.channel}
                    </span>
                    <span style={{ fontSize: 11, color: '#2E7D32', background: '#F0FFF4', borderRadius: 4, padding: '1px 6px' }}>
                      ✓ {n.status}
                    </span>
                  </div>
                  <span style={{ fontSize: 11, color: COLORS.subtext }}>{new Date(n.timestamp).toLocaleString()}</span>
                </div>
                <p style={{ fontSize: 13, color: COLORS.text, margin: 0, paddingLeft: 4 }}>{n.message}</p>
              </div>
            ))}
      </div>
    </div>
  )
}


// Main component
export default function ManagementDashboard() {
  const location   = useLocation()
  const employeeId = localStorage.getItem('hms_eid') || ''

  const section = {
    '/management':               <Overview />,
    '/management/patients':      <Patients />,
    '/management/appointments':  <Appointments />,
    '/management/accounts':      <StaffAccounts />,
    '/management/inventory':     <Inventory />,
    '/management/billing':       <BillingOverview />,
    '/management/audit':         <AuditLog />,
    '/management/notifications': <Notifications />,
    '/management/reports':       <Reports />,
  }[location.pathname] || <Overview />

  return (
    <Layout role="Management" employeeId={employeeId} navItems={NAV}>
      {section}
    </Layout>
  )
}