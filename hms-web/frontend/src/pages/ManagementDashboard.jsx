import { useState, useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import Layout, { COLORS } from '../components/Layout'
import api from '../api'

const NAV = [
  { label: 'Inventory',       path: '/management' },
  { label: 'Staff Accounts',  path: '/management/accounts' },
  { label: 'Reports',         path: '/management/reports' },
]

function Card({ title, children }) {
  return (
    <div style={{ background: 'white', borderRadius: 12, padding: 20, marginBottom: 16, border: `1px solid ${COLORS.border}` }}>
      {title && <p style={{ fontWeight: 'bold', color: COLORS.primary, marginBottom: 16, fontSize: 14 }}>{title}</p>}
      {children}
    </div>
  )
}

function Input({ label, value, onChange, type = 'text', placeholder = '' }) {
  return (
    <div style={{ marginBottom: 12 }}>
      <label style={{ display: 'block', fontSize: 13, fontWeight: '600', color: COLORS.text, marginBottom: 4 }}>{label}</label>
      <input type={type} value={value} onChange={onChange} placeholder={placeholder}
        style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: `1px solid ${COLORS.border}`, backgroundColor: '#F0F6FF', color: COLORS.text, fontSize: 13, boxSizing: 'border-box', outline: 'none' }} />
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

function StatCard({ label, value, color }) {
  return (
    <div style={{ background: 'white', borderRadius: 12, padding: 24, border: `1px solid ${COLORS.border}`, textAlign: 'center' }}>
      <p style={{ fontSize: 36, fontWeight: 'bold', color: color || COLORS.primary, margin: '0 0 8px' }}>{value}</p>
      <p style={{ fontSize: 13, color: COLORS.subtext, margin: 0 }}>{label}</p>
    </div>
  )
}

// Section: Inventory
function Inventory() {
  const [items, setItems]   = useState([])
  const [name, setName]     = useState('')
  const [qty, setQty]       = useState('')
  const [unit, setUnit]     = useState('')
  const [msg, setMsg]       = useState('')
  const [editing, setEditing] = useState(null)
  const [editQty, setEditQty] = useState('')

  function addItem() {
    if (!name || !qty) { setMsg('Name and quantity are required.'); return }
    setItems(prev => [...prev, { id: Date.now(), name, quantity: parseInt(qty), unit }])
    setName(''); setQty(''); setUnit(''); setMsg('Item added.')
  }

  function saveEdit(id) {
    setItems(prev => prev.map(item => item.id === id ? { ...item, quantity: parseInt(editQty) } : item))
    setEditing(null)
    setEditQty('')
  }

  return (
    <div>
      <h2 style={{ fontSize: 20, fontWeight: 'bold', color: COLORS.text, margin: '0 0 4px' }}>Inventory</h2>
      <p style={{ color: COLORS.subtext, fontSize: 13, marginBottom: 20 }}>Manage hospital stock and supplies</p>

      <Card title="Add Item">
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
          <Input label="Item Name" value={name} onChange={e => setName(e.target.value)} />
          <Input label="Quantity"  value={qty}  onChange={e => setQty(e.target.value)}  type="number" />
          <Input label="Unit"      value={unit} onChange={e => setUnit(e.target.value)} placeholder="e.g. boxes, bottles" />
        </div>
        {msg && <p style={{ color: '#2E7D32', fontSize: 13, marginBottom: 8 }}>{msg}</p>}
        <Btn onClick={addItem}>Add Item</Btn>
      </Card>

      <Card title="Stock List">
        {items.length === 0
          ? <p style={{ color: COLORS.subtext, fontSize: 13 }}>No items in inventory yet.</p>
          : (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ backgroundColor: '#D6E8FA' }}>
                  {['Item Name', 'Quantity', 'Unit', 'Action'].map(h => (
                    <th key={h} style={{ padding: '8px 12px', textAlign: 'left', color: COLORS.text, fontWeight: 'bold' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {items.map(item => (
                  <tr key={item.id} style={{ borderBottom: `1px solid ${COLORS.border}` }}>
                    <td style={{ padding: '8px 12px', fontWeight: '600' }}>{item.name}</td>
                    <td style={{ padding: '8px 12px', color: item.quantity < 10 ? '#D32F2F' : COLORS.text, fontWeight: item.quantity < 10 ? 'bold' : 'normal' }}>
                      {editing === item.id
                        ? <input type="number" value={editQty} onChange={e => setEditQty(e.target.value)}
                            style={{ width: 80, padding: '4px 8px', borderRadius: 6, border: `1px solid ${COLORS.border}`, outline: 'none', fontSize: 13 }} />
                        : item.quantity}
                    </td>
                    <td style={{ padding: '8px 12px', color: COLORS.subtext }}>{item.unit || '—'}</td>
                    <td style={{ padding: '8px 12px' }}>
                      {editing === item.id
                        ? <div style={{ display: 'flex', gap: 6 }}>
                            <Btn small color="#2E7D32" onClick={() => saveEdit(item.id)}>Save</Btn>
                            <Btn small color={COLORS.subtext} onClick={() => setEditing(null)}>Cancel</Btn>
                          </div>
                        : <Btn small onClick={() => { setEditing(item.id); setEditQty(item.quantity) }}>Edit Qty</Btn>
                      }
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

// Section: Staff Accounts
function StaffAccounts() {
  const STAFF = [
    { employee_id: 'E001', role: 'Nurse',         active: true },
    { employee_id: 'E002', role: 'Doctor',        active: true },
    { employee_id: 'E003', role: 'Receptionist',  active: true },
    { employee_id: 'E004', role: 'Pharmacist',    active: true },
    { employee_id: 'E005', role: 'Management',    active: true },
  ]

  const [accounts, setAccounts] = useState(STAFF)

  function toggle(id) {
    setAccounts(prev => prev.map(a => a.employee_id === id ? { ...a, active: !a.active } : a))
  }

  return (
    <div>
      <h2 style={{ fontSize: 20, fontWeight: 'bold', color: COLORS.text, margin: '0 0 4px' }}>Staff Accounts</h2>
      <p style={{ color: COLORS.subtext, fontSize: 13, marginBottom: 20 }}>View and manage staff account status</p>

      <Card>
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
                  <Btn small color={a.active ? '#D32F2F' : '#2E7D32'} onClick={() => toggle(a.employee_id)}>
                    {a.active ? 'Deactivate' : 'Activate'}
                  </Btn>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  )
}

// Section: Reports
function Reports() {
  const [stats, setStats]   = useState({ patients: 0, alerts: 0, appointments: 0 })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      api.get('/patients'),
      api.get('/alerts'),
      api.get('/appointments'),
    ]).then(([p, a, ap]) => {
      setStats({
        patients:     p.data.length,
        alerts:       a.data.filter(x => x.status === 'active').length,
        appointments: ap.data.length,
      })
      setLoading(false)
    })
  }, [])

  return (
    <div>
      <h2 style={{ fontSize: 20, fontWeight: 'bold', color: COLORS.text, margin: '0 0 4px' }}>Reports</h2>
      <p style={{ color: COLORS.subtext, fontSize: 13, marginBottom: 20 }}>System summary and statistics</p>

      {loading
        ? <p style={{ color: COLORS.subtext, fontSize: 13 }}>Loading...</p>
        : (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16 }}>
            <StatCard label="Total Patients"     value={stats.patients}     color={COLORS.primary} />
            <StatCard label="Active Alerts"      value={stats.alerts}       color={stats.alerts > 0 ? '#D32F2F' : '#2E7D32'} />
            <StatCard label="Total Appointments" value={stats.appointments} color={COLORS.primary} />
          </div>
        )}
    </div>
  )
}

// Main component
export default function ManagementDashboard() {
  const location   = useLocation()
  const employeeId = localStorage.getItem('hms_eid') || ''

  const section = {
    '/management':          <Inventory />,
    '/management/accounts': <StaffAccounts />,
    '/management/reports':  <Reports />,
  }[location.pathname] || <Inventory />

  return (
    <Layout role="Management" employeeId={employeeId} navItems={NAV}>
      {section}
    </Layout>
  )
}