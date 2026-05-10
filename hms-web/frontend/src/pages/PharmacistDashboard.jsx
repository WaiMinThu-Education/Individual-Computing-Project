import { useState, useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import Layout, { COLORS } from '../components/Layout'
import api from '../api'

const NAV = [
  { label: 'Prescriptions', path: '/pharmacist' },
  { label: 'Dispense',      path: '/pharmacist/dispense' },
  { label: 'Billing',       path: '/pharmacist/billing' },
]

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

// Fetch all prescriptions across all patients
async function fetchAllPrescriptions() {
  const patients = await api.get('/patients').then(r => r.data)
  const results  = []
  for (const p of patients) {
    const detail = await api.get(`/patients/${p.patient_id}`).then(r => r.data)
    for (const presc of detail.prescriptions) {
      results.push({ patient_id: p.patient_id, patient_name: p.name, prescription: presc })
    }
  }
  return results
}

// Section: Prescriptions
function Prescriptions() {
  const [prescriptions, setPrescriptions] = useState([])
  const [loading, setLoading]             = useState(true)

  useEffect(() => {
    fetchAllPrescriptions().then(data => { setPrescriptions(data); setLoading(false) })
  }, [])

  return (
    <div>
      <h2 style={{ fontSize: 20, fontWeight: 'bold', color: COLORS.text, margin: '0 0 4px' }}>Prescriptions</h2>
      <p style={{ color: COLORS.subtext, fontSize: 13, marginBottom: 20 }}>All prescriptions across all patients</p>

      <Card>
        {loading
          ? <p style={{ color: COLORS.subtext, fontSize: 13 }}>Loading...</p>
          : prescriptions.length === 0
            ? <p style={{ color: COLORS.subtext, fontSize: 13 }}>No prescriptions recorded yet.</p>
            : (
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr style={{ backgroundColor: '#D6E8FA' }}>
                    {['Patient ID', 'Patient Name', 'Prescription Details'].map(h => (
                      <th key={h} style={{ padding: '8px 12px', textAlign: 'left', color: COLORS.text, fontWeight: 'bold' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {prescriptions.map((p, i) => (
                    <tr key={i} style={{ borderBottom: `1px solid ${COLORS.border}` }}>
                      <td style={{ padding: '8px 12px' }}>{p.patient_id}</td>
                      <td style={{ padding: '8px 12px', fontWeight: '600' }}>{p.patient_name}</td>
                      <td style={{ padding: '8px 12px', color: COLORS.subtext }}>{p.prescription}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
      </Card>
    </div>
  )
}

// Section: Dispense
function Dispense() {
  const [prescriptions, setPrescriptions] = useState([])
  const [dispensed, setDispensed]         = useState([])
  const [loading, setLoading]             = useState(true)

  useEffect(() => {
    fetchAllPrescriptions().then(data => { setPrescriptions(data); setLoading(false) })
  }, [])

  function dispense(index) {
    const item = prescriptions[index]
    setDispensed(prev => [...prev, item])
    setPrescriptions(prev => prev.filter((_, i) => i !== index))
  }

  return (
    <div>
      <h2 style={{ fontSize: 20, fontWeight: 'bold', color: COLORS.text, margin: '0 0 4px' }}>Dispense</h2>
      <p style={{ color: COLORS.subtext, fontSize: 13, marginBottom: 20 }}>Mark prescriptions as dispensed</p>

      <Card title="Pending Prescriptions">
        {loading
          ? <p style={{ color: COLORS.subtext, fontSize: 13 }}>Loading...</p>
          : prescriptions.length === 0
            ? <p style={{ color: COLORS.subtext, fontSize: 13 }}>No pending prescriptions.</p>
            : (
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr style={{ backgroundColor: '#D6E8FA' }}>
                    {['Patient', 'Prescription', 'Action'].map(h => (
                      <th key={h} style={{ padding: '8px 12px', textAlign: 'left', color: COLORS.text, fontWeight: 'bold' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {prescriptions.map((p, i) => (
                    <tr key={i} style={{ borderBottom: `1px solid ${COLORS.border}` }}>
                      <td style={{ padding: '8px 12px', fontWeight: '600' }}>{p.patient_name}</td>
                      <td style={{ padding: '8px 12px', color: COLORS.subtext }}>{p.prescription}</td>
                      <td style={{ padding: '8px 12px' }}>
                        <Btn small color="#2E7D32" onClick={() => dispense(i)}>Dispense</Btn>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
      </Card>

      {dispensed.length > 0 && (
        <Card title="Dispensed">
          {dispensed.map((p, i) => (
            <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: `1px solid ${COLORS.border}`, fontSize: 13 }}>
              <span style={{ fontWeight: '600' }}>{p.patient_name}</span>
              <span style={{ color: COLORS.subtext }}>{p.prescription}</span>
              <span style={{ color: '#2E7D32', fontWeight: 'bold' }}>Dispensed</span>
            </div>
          ))}
        </Card>
      )}
    </div>
  )
}

// Section: Billing
function Billing() {
  const [patients, setPatients]       = useState([])
  const [pid, setPid]                 = useState('')
  const [prescriptions, setPrescriptions] = useState([])

  useEffect(() => {
    api.get('/patients').then(r => {
      setPatients(r.data)
      if (r.data.length) loadPrescriptions(r.data[0].patient_id)
    })
  }, [])

  function loadPrescriptions(id) {
    setPid(id)
    api.get(`/patients/${id}`).then(r => setPrescriptions(r.data.prescriptions))
  }

  return (
    <div>
      <h2 style={{ fontSize: 20, fontWeight: 'bold', color: COLORS.text, margin: '0 0 4px' }}>Billing</h2>
      <p style={{ color: COLORS.subtext, fontSize: 13, marginBottom: 20 }}>View prescription billing summary per patient</p>

      <Card>
        <div style={{ marginBottom: 16 }}>
          <label style={{ display: 'block', fontSize: 13, fontWeight: '600', color: COLORS.text, marginBottom: 4 }}>Select Patient</label>
          <select value={pid} onChange={e => loadPrescriptions(e.target.value)}
            style={{ padding: '8px 12px', borderRadius: 8, border: `1px solid ${COLORS.border}`, backgroundColor: '#F0F6FF', color: COLORS.text, fontSize: 13, outline: 'none' }}>
            {patients.map(p => <option key={p.patient_id} value={p.patient_id}>{p.patient_id} - {p.name}</option>)}
          </select>
        </div>

        {prescriptions.length === 0
          ? <p style={{ color: COLORS.subtext, fontSize: 13 }}>No prescriptions for this patient.</p>
          : (
            <>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13, marginBottom: 16 }}>
                <thead>
                  <tr style={{ backgroundColor: '#D6E8FA' }}>
                    {['#', 'Prescription Details'].map(h => (
                      <th key={h} style={{ padding: '8px 12px', textAlign: 'left', color: COLORS.text, fontWeight: 'bold' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {prescriptions.map((p, i) => (
                    <tr key={i} style={{ borderBottom: `1px solid ${COLORS.border}` }}>
                      <td style={{ padding: '8px 12px', color: COLORS.subtext }}>{i + 1}</td>
                      <td style={{ padding: '8px 12px' }}>{p}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div style={{ backgroundColor: '#EAF2FB', borderRadius: 8, padding: 16 }}>
                <p style={{ fontSize: 13, color: COLORS.text, margin: 0 }}>
                  Total prescriptions: <strong>{prescriptions.length}</strong>
                </p>
              </div>
            </>
          )}
      </Card>
    </div>
  )
}

// Main component
export default function PharmacistDashboard() {
  const location   = useLocation()
  const employeeId = localStorage.getItem('hms_eid') || ''

  const section = {
    '/pharmacist':          <Prescriptions />,
    '/pharmacist/dispense': <Dispense />,
    '/pharmacist/billing':  <Billing />,
  }[location.pathname] || <Prescriptions />

  return (
    <Layout role="Pharmacist" employeeId={employeeId} navItems={NAV}>
      {section}
    </Layout>
  )
}