import { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import Layout, { COLORS } from '../components/Layout'
import api from '../api'

const NAV = [
  { label: ' My Patients',  path: '/nurse' },
  { label: ' Vital Signs',  path: '/nurse/vitals' },
  { label: ' Alerts',       path: '/nurse/alerts' },
  { label: ' Visit Notes',  path: '/nurse/notes' },
  { label: ' Risk Check',   path: '/nurse/risk' },
]

function Card({ title, children }) {
  return (
    <div style={{ background:'white', borderRadius:12, padding:20, marginBottom:16, border:`1px solid ${COLORS.border}` }}>
      {title && <p style={{ fontWeight:'bold', color:COLORS.primary, marginBottom:16, fontSize:14 }}>{title}</p>}
      {children}
    </div>
  )
}

function Input({ label, value, onChange, type='text', placeholder='' }) {
  return (
    <div style={{ marginBottom:12 }}>
      <label style={{ display:'block', fontSize:13, fontWeight:'600', color:COLORS.text, marginBottom:4 }}>{label}</label>
      <input type={type} value={value} onChange={onChange} placeholder={placeholder}
        style={{ width:'100%', padding:'8px 12px', borderRadius:8, border:`1px solid ${COLORS.border}`, backgroundColor:'#F0F6FF', color:COLORS.text, fontSize:13, boxSizing:'border-box', outline:'none' }} />
    </div>
  )
}

function Btn({ children, onClick, color, small }) {
  return (
    <button onClick={onClick}
      style={{ padding: small ? '6px 14px' : '10px 20px', borderRadius:8, backgroundColor: color || COLORS.primary, color:'white', fontWeight:'bold', fontSize: small ? 12 : 13, border:'none', cursor:'pointer' }}>
      {children}
    </button>
  )
}

const RISK_COLORS = { Low:'#2E7D32', Moderate:'#F9A825', High:'#F57C00', Critical:'#D32F2F' }

//SECTION: My Patients 
function Patients() {
  const [patients, setPatients] = useState([])
  const [form, setForm] = useState({ patient_id:'', name:'', phone:'', email:'', emergency_contact:'', id_type:'', id_number:'' })
  const [msg, setMsg] = useState('')

  useEffect(() => { api.get('/patients').then(r => setPatients(r.data)) }, [])

  const f = key => ({ value: form[key], onChange: e => setForm(p => ({ ...p, [key]: e.target.value })) })

  async function addPatient() {
    if (!form.patient_id || !form.name) { setMsg('Patient ID and Name are required.'); return }
    try {
      await api.post('/patients', form)
      setMsg(`Patient ${form.name} registered.`)
      setForm({ patient_id:'', name:'', phone:'', email:'', emergency_contact:'', id_type:'', id_number:'' })
      api.get('/patients').then(r => setPatients(r.data))
    } catch (e) { setMsg(e.response?.data?.detail || 'Error') }
  }

  return (
    <div>
      <h2 style={{ fontSize:20, fontWeight:'bold', color:COLORS.text, margin:'0 0 4px' }}>My Patients</h2>
      <p style={{ color:COLORS.subtext, fontSize:13, marginBottom:20 }}>Patients currently under your care</p>

      <Card title="Register New Patient">
        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:12 }}>
          <Input label="Patient ID"        {...f('patient_id')} />
          <Input label="Name"              {...f('name')} />
          <Input label="Phone"             {...f('phone')} />
          <Input label="Email"             {...f('email')} />
          <Input label="Emergency Contact" {...f('emergency_contact')} />
          <Input label="ID Type"           {...f('id_type')} />
          <Input label="ID Number"         {...f('id_number')} />
        </div>
        {msg && <p style={{ color:COLORS.primary, fontSize:13, marginBottom:8 }}>{msg}</p>}
        <Btn onClick={addPatient}>➕ Add Patient</Btn>
      </Card>

      <Card title="Patient List">
        {patients.length === 0
          ? <p style={{ color:COLORS.subtext, fontSize:13 }}>No patients registered yet.</p>
          : (
            <table style={{ width:'100%', borderCollapse:'collapse', fontSize:13 }}>
              <thead>
                <tr style={{ backgroundColor:'#D6E8FA' }}>
                  {['Patient ID','Name','Phone','Email','Status'].map(h => (
                    <th key={h} style={{ padding:'8px 12px', textAlign:'left', color:COLORS.text, fontWeight:'bold' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {patients.map(p => (
                  <tr key={p.patient_id} style={{ borderBottom:`1px solid ${COLORS.border}` }}>
                    <td style={{ padding:'8px 12px' }}>{p.patient_id}</td>
                    <td style={{ padding:'8px 12px', fontWeight:'600' }}>{p.name}</td>
                    <td style={{ padding:'8px 12px' }}>{p.phone || '—'}</td>
                    <td style={{ padding:'8px 12px' }}>{p.email || '—'}</td>
                    <td style={{ padding:'8px 12px', fontWeight:'bold', color: p.has_alert ? '#D32F2F' : '#2E7D32' }}>
                      {p.has_alert ? '⚠ ALERT' : '✓ OK'}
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

// ── SECTION: Vital Signs ────────────────────────────────────────────────────
function VitalSigns() {
  const [patients, setPatients] = useState([])
  const [pid, setPid] = useState('')
  const [form, setForm] = useState({ heart_rate:'', bp_systolic:'', bp_diastolic:'', oxygen_level:'', temperature:'' })
  const [result, setResult] = useState(null)
  const [msg, setMsg] = useState('')

  useEffect(() => {
    api.get('/patients').then(r => { setPatients(r.data); if (r.data.length) setPid(r.data[0].patient_id) })
  }, [])

  const f = key => ({ value: form[key], onChange: e => setForm(p => ({ ...p, [key]: e.target.value })) })

  async function submit() {
    try {
      const res = await api.post(`/patients/${pid}/vitals`, {
        heart_rate: parseFloat(form.heart_rate), bp_systolic: parseFloat(form.bp_systolic),
        bp_diastolic: parseFloat(form.bp_diastolic), oxygen_level: parseFloat(form.oxygen_level),
        temperature: parseFloat(form.temperature),
      })
      setResult(res.data)
      setMsg('')
    } catch (e) { setMsg(e.response?.data?.detail || 'Error recording vitals') }
  }

  return (
    <div>
      <h2 style={{ fontSize:20, fontWeight:'bold', color:COLORS.text, margin:'0 0 4px' }}>Vital Signs</h2>
      <p style={{ color:COLORS.subtext, fontSize:13, marginBottom:20 }}>Record vitals and trigger risk assessment</p>

      <Card title="Record Vitals">
        <div style={{ marginBottom:16 }}>
          <label style={{ fontSize:13, fontWeight:'600', color:COLORS.text }}>Select Patient</label>
          <select value={pid} onChange={e => setPid(e.target.value)}
            style={{ display:'block', marginTop:4, padding:'8px 12px', borderRadius:8, border:`1px solid ${COLORS.border}`, backgroundColor:'#F0F6FF', color:COLORS.text, fontSize:13 }}>
            {patients.map(p => <option key={p.patient_id} value={p.patient_id}>{p.patient_id} — {p.name}</option>)}
          </select>
        </div>
        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:12 }}>
          <Input label="Heart Rate (bpm)"    type="number" {...f('heart_rate')} />
          <Input label="BP Systolic (mmHg)"  type="number" {...f('bp_systolic')} />
          <Input label="BP Diastolic (mmHg)" type="number" {...f('bp_diastolic')} />
          <Input label="Oxygen Level (%)"    type="number" {...f('oxygen_level')} />
          <Input label="Temperature (°C)"    type="number" {...f('temperature')} />
        </div>
        {msg && <p style={{ color:'#D32F2F', fontSize:13, marginBottom:8 }}>{msg}</p>}
        <Btn onClick={submit}>💾 Record Vitals</Btn>
      </Card>

      {result && (
        <div style={{ borderRadius:12, padding:20, backgroundColor: RISK_COLORS[result.risk_level], color:'white', marginBottom:16 }}>
          <p style={{ fontSize:22, fontWeight:'bold', margin:'0 0 8px' }}>RISK LEVEL: {result.risk_level?.toUpperCase()}</p>
          {result.flags?.length > 0
            ? result.flags.map((f, i) => <p key={i} style={{ margin:'4px 0', fontSize:13 }}>⚠ {f}</p>)
            : <p style={{ fontSize:13, margin:0 }}>✓ All vitals within normal range.</p>}
        </div>
      )}
    </div>
  )
}

// ── SECTION: Alerts ─────────────────────────────────────────────────────────
function Alerts() {
  const [alerts, setAlerts] = useState([])
  useEffect(() => { api.get('/alerts').then(r => setAlerts(r.data)) }, [])

  async function ack(id) { await api.patch(`/alerts/${id}/acknowledge`); api.get('/alerts').then(r => setAlerts(r.data)) }
  async function res(id) { await api.patch(`/alerts/${id}/resolve`);     api.get('/alerts').then(r => setAlerts(r.data)) }

  const active   = alerts.filter(a => a.status === 'active')
  const inactive = alerts.filter(a => a.status !== 'active')

  return (
    <div>
      <h2 style={{ fontSize:20, fontWeight:'bold', color:COLORS.text, margin:'0 0 4px' }}>Alerts</h2>
      <p style={{ color:COLORS.subtext, fontSize:13, marginBottom:20 }}>Active patient deterioration alerts</p>

      {active.length === 0 && <Card><p style={{ color:'#2E7D32', fontSize:13 }}>✓ No active alerts.</p></Card>}

      {active.map(a => (
        <div key={a.alert_id} style={{ borderRadius:12, padding:20, backgroundColor: RISK_COLORS[a.risk_level], color:'white', marginBottom:12 }}>
          <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start' }}>
            <div>
              <p style={{ fontWeight:'bold', fontSize:16, margin:'0 0 4px' }}>{a.risk_level} — {a.patient_name}</p>
              <p style={{ fontSize:12, opacity:0.9, margin:'0 0 8px' }}>{new Date(a.timestamp).toLocaleString()}</p>
              {a.flags.map((f, i) => <p key={i} style={{ fontSize:13, margin:'2px 0' }}>⚠ {f}</p>)}
            </div>
            <div style={{ display:'flex', gap:8 }}>
              <Btn small color="#F57C00" onClick={() => ack(a.alert_id)}>✓ Acknowledge</Btn>
              <Btn small color="#2E7D32" onClick={() => res(a.alert_id)}>✔ Resolve</Btn>
            </div>
          </div>
        </div>
      ))}

      {inactive.length > 0 && (
        <Card title="Resolved / Acknowledged">
          {inactive.map(a => (
            <div key={a.alert_id} style={{ display:'flex', justifyContent:'space-between', padding:'8px 0', borderBottom:`1px solid ${COLORS.border}`, fontSize:13 }}>
              <span>{a.patient_name} — {a.risk_level}</span>
              <span style={{ color:COLORS.subtext }}>{a.status}</span>
            </div>
          ))}
        </Card>
      )}
    </div>
  )
}

// ── SECTION: Visit Notes ────────────────────────────────────────────────────
function VisitNotes() {
  const [patients, setPatients] = useState([])
  const [pid, setPid]           = useState('')
  const [note, setNote]         = useState('')
  const [history, setHistory]   = useState([])
  const [msg, setMsg]           = useState('')

  useEffect(() => {
    api.get('/patients').then(r => {
      setPatients(r.data)
      if (r.data.length) { setPid(r.data[0].patient_id); loadHistory(r.data[0].patient_id) }
    })
  }, [])

  function loadHistory(id) { api.get(`/patients/${id}`).then(r => setHistory(r.data.visit_history)) }

  async function saveNote() {
    if (!note.trim()) { setMsg('Please enter a note.'); return }
    await api.post(`/patients/${pid}/notes`, { note })
    setNote(''); setMsg('Note saved.')
    loadHistory(pid)
  }

  return (
    <div>
      <h2 style={{ fontSize:20, fontWeight:'bold', color:COLORS.text, margin:'0 0 4px' }}>Visit Notes</h2>
      <p style={{ color:COLORS.subtext, fontSize:13, marginBottom:20 }}>Add and view patient visit notes</p>

      <Card>
        <div style={{ marginBottom:12 }}>
          <label style={{ fontSize:13, fontWeight:'600', color:COLORS.text }}>Select Patient</label>
          <select value={pid} onChange={e => { setPid(e.target.value); loadHistory(e.target.value) }}
            style={{ display:'block', marginTop:4, padding:'8px 12px', borderRadius:8, border:`1px solid ${COLORS.border}`, backgroundColor:'#F0F6FF', color:COLORS.text, fontSize:13 }}>
            {patients.map(p => <option key={p.patient_id} value={p.patient_id}>{p.patient_id} — {p.name}</option>)}
          </select>
        </div>
        <textarea value={note} onChange={e => setNote(e.target.value)} rows={4} placeholder="Enter visit note…"
          style={{ width:'100%', padding:'8px 12px', borderRadius:8, border:`1px solid ${COLORS.border}`, backgroundColor:'#F0F6FF', color:COLORS.text, fontSize:13, boxSizing:'border-box', resize:'none', outline:'none', marginBottom:12 }} />
        {msg && <p style={{ color:COLORS.primary, fontSize:13, marginBottom:8 }}>{msg}</p>}
        <Btn onClick={saveNote}>💾 Save Note</Btn>
      </Card>

      <Card title="Visit History">
        {history.length === 0
          ? <p style={{ color:COLORS.subtext, fontSize:13 }}>No notes yet.</p>
          : [...history].reverse().map((n, i) => (
            <div key={i} style={{ padding:'8px 0', borderBottom:`1px solid ${COLORS.border}`, fontSize:13, color:COLORS.text }}>{n}</div>
          ))}
      </Card>
    </div>
  )
}

// ── SECTION: Risk Check ─────────────────────────────────────────────────────
function RiskCheck() {
  const [patients, setPatients] = useState([])
  const [pid, setPid]           = useState('')
  const [vitals, setVitals]     = useState(null)
  const [msg, setMsg]           = useState('')

  useEffect(() => {
    api.get('/patients').then(r => { setPatients(r.data); if (r.data.length) setPid(r.data[0].patient_id) })
  }, [])

  async function load() {
    try {
      const res = await api.get(`/patients/${pid}/vitals`)
      if (!res.data.length) { setMsg('No vitals recorded yet.'); setVitals(null); return }
      setVitals(res.data[res.data.length - 1]); setMsg('')
    } catch { setMsg('Error loading vitals.') }
  }

  return (
    <div>
      <h2 style={{ fontSize:20, fontWeight:'bold', color:COLORS.text, margin:'0 0 4px' }}>Risk Check</h2>
      <p style={{ color:COLORS.subtext, fontSize:13, marginBottom:20 }}>View latest recorded vitals for a patient</p>

      <Card>
        <div style={{ display:'flex', alignItems:'flex-end', gap:16 }}>
          <div>
            <label style={{ fontSize:13, fontWeight:'600', color:COLORS.text }}>Select Patient</label>
            <select value={pid} onChange={e => { setPid(e.target.value); setVitals(null) }}
              style={{ display:'block', marginTop:4, padding:'8px 12px', borderRadius:8, border:`1px solid ${COLORS.border}`, backgroundColor:'#F0F6FF', color:COLORS.text, fontSize:13 }}>
              {patients.map(p => <option key={p.patient_id} value={p.patient_id}>{p.patient_id} — {p.name}</option>)}
            </select>
          </div>
          <Btn onClick={load}>▶ Load Latest Vitals</Btn>
        </div>
        {msg && <p style={{ color:COLORS.subtext, fontSize:13, marginTop:12 }}>{msg}</p>}
      </Card>

      {vitals && (
        <Card title="Latest Vitals">
          {[
            ['Heart Rate',     vitals.heart_rate + ' bpm'],
            ['Blood Pressure', `${vitals.blood_pressure_systolic}/${vitals.blood_pressure_diastolic} mmHg`],
            ['Oxygen Level',   vitals.oxygen_level + '%'],
            ['Temperature',    vitals.temperature + '°C'],
            ['Recorded',       new Date(vitals.timestamp).toLocaleString()],
          ].map(([k, v]) => (
            <div key={k} style={{ display:'flex', justifyContent:'space-between', padding:'8px 0', borderBottom:`1px solid ${COLORS.border}`, fontSize:13 }}>
              <span style={{ fontWeight:'600', color:COLORS.text }}>{k}</span>
              <span style={{ color:COLORS.subtext }}>{v}</span>
            </div>
          ))}
        </Card>
      )}
    </div>
  )
}

// ── Main component ───────────────────────────────────────────────────────────
export default function NurseDashboard() {
  const location   = useLocation()
  const employeeId = localStorage.getItem('hms_eid') || ''

  const section = {
    '/nurse':        <Patients />,
    '/nurse/vitals': <VitalSigns />,
    '/nurse/alerts': <Alerts />,
    '/nurse/notes':  <VisitNotes />,
    '/nurse/risk':   <RiskCheck />,
  }[location.pathname] || <Patients />

  return (
    <Layout role="Nurse" employeeId={employeeId} navItems={NAV}>
      {section}
    </Layout>
  )
}