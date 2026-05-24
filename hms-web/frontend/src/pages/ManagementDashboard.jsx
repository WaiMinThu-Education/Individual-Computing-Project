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


// Overview tab — key numbers from across the whole system
function Overview() {
  const [stats, setStats]   = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      api.get('/patients'),
      api.get('/alerts'),
      api.get('/appointments'),
      api.get('/dispenses'),
      api.get('/medicines'),
      api.get('/staff'),
    ]).then(([p, a, ap, d, m, s]) => {
      setStats({
        totalPatients:        p.data.length,
        activeAlerts:         a.data.filter(x => x.status === 'active').length,
        totalAppointments:    ap.data.length,
        scheduledAppts:       ap.data.filter(x => x.status === 'Scheduled').length,
        completedAppts:       ap.data.filter(x => x.status === 'Completed').length,
        pendingDispenses:     d.data.filter(x => x.status === 'pending').length,
        dispensedCount:       d.data.filter(x => x.status === 'dispensed').length,
        lowStockMedicines:    m.data.filter(x => x.low_stock).length,
        totalMedicines:       m.data.length,
        activeStaff:          s.data.filter(x => x.active).length,
        totalStaff:           s.data.length,
      })
      setLoading(false)
    })
  }, [])

  if (loading) return <p style={{ color: COLORS.subtext, fontSize: 13 }}>Loading...</p>

  return (
    <div>
      <h2 style={{ fontSize: 20, fontWeight: 'bold', color: COLORS.text, margin: '0 0 4px' }}>Overview</h2>
      <p style={{ color: COLORS.subtext, fontSize: 13, marginBottom: 20 }}>Live system summary</p>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16, marginBottom: 16 }}>
        <StatCard label="Total Patients"     value={stats.totalPatients}     color={COLORS.primary} />
        <StatCard label="Active Alerts"      value={stats.activeAlerts}      color={stats.activeAlerts > 0 ? '#D32F2F' : '#2E7D32'} sub={stats.activeAlerts > 0 ? 'Requires attention' : 'All clear'} />
        <StatCard label="Active Staff"       value={`${stats.activeStaff}/${stats.totalStaff}`} color={COLORS.primary} sub="accounts active" />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16, marginBottom: 16 }}>
        <StatCard label="Appointments Today" value={stats.scheduledAppts}    color="#F9A825" sub="scheduled" />
        <StatCard label="Completed Visits"   value={stats.completedAppts}    color="#2E7D32" />
        <StatCard label="Total Appointments" value={stats.totalAppointments} color={COLORS.primary} />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16 }}>
        <StatCard label="Pending Dispenses"  value={stats.pendingDispenses}  color={stats.pendingDispenses > 0 ? '#F57C00' : '#2E7D32'} sub="awaiting pharmacist" />
        <StatCard label="Dispensed"          value={stats.dispensedCount}    color="#2E7D32" />
        <StatCard label="Low Stock Medicines" value={stats.lowStockMedicines} color={stats.lowStockMedicines > 0 ? '#D32F2F' : '#2E7D32'} sub={`of ${stats.totalMedicines} medicines`} />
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


// Main component
export default function ManagementDashboard() {
  const location   = useLocation()
  const employeeId = localStorage.getItem('hms_eid') || ''

  const section = {
    '/management':             <Overview />,
    '/management/patients':    <Patients />,
    '/management/appointments': <Appointments />,
    '/management/accounts':    <StaffAccounts />,
    '/management/inventory':   <Inventory />,
    '/management/reports':     <Reports />,
  }[location.pathname] || <Overview />

  return (
    <Layout role="Management" employeeId={employeeId} navItems={NAV}>
      {section}
    </Layout>
  )
}