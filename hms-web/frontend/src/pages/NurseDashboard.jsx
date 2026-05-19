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
// Country codes with their phone number lengths for validation
const COUNTRY_CODES = [
  { code: '+65', country: 'Singapore', digits: 8 },
  { code: '+60', country: 'Malaysia',  digits: 10 },
  { code: '+91', country: 'India',     digits: 10 },
  { code: '+86', country: 'China',     digits: 11 },
  { code: '+1',  country: 'US',        digits: 10 },
]

const ID_TYPES = ['NRIC', 'FIN', 'Passport', 'Employment Pass', 'Student Pass']

// ID number format examples per type
const ID_EXAMPLES = {
  'NRIC':            'e.g. S1234567A',
  'FIN':             'e.g. G1234567X',
  'Passport':        'e.g. A12345678',
  'Employment Pass': 'e.g. EP1234567',
  'Student Pass':    'e.g. SP1234567',
}

  // Phone input with country code dropdown
  function PhoneInput({ label, fieldKey, fieldValue, codeValue, onCodeChange, onChange, error }) {
  return (
    <div style={{ marginBottom: 12 }}>
      <label style={{ display: 'block', fontSize: 13, fontWeight: '600', color: COLORS.text, marginBottom: 4 }}>{label}</label>
      <div style={{ display: 'flex', gap: 6 }}>
        <select value={codeValue} onChange={e => onCodeChange(e.target.value)}
          style={{ padding: '8px 6px', borderRadius: 8, border: `1px solid ${COLORS.border}`, backgroundColor: '#F0F6FF', color: COLORS.text, fontSize: 13, outline: 'none' }}>
          {COUNTRY_CODES.map(c => (
            <option key={c.code} value={c.code}>{c.code} {c.country}</option>
          ))}
        </select>
        <input
          type="text"
          value={fieldValue}
          onChange={e => onChange(fieldKey, e.target.value)}
          placeholder={`${COUNTRY_CODES.find(c => c.code === codeValue)?.digits} digits`}
          style={{ flex: 1, padding: '8px 12px', borderRadius: 8, border: `1px solid ${error ? '#D32F2F' : COLORS.border}`, backgroundColor: '#F0F6FF', color: COLORS.text, fontSize: 13, outline: 'none' }}
        />
      </div>
      {error && <p style={{ color: '#D32F2F', fontSize: 11, marginTop: 3 }}>{error}</p>}
    </div>
  )
}
function Patients() {
  const [patients, setPatients] = useState([])
  const [form, setForm] = useState({
    patient_id: '', name: '', phone: '', email: '',
    emergency_contact: '', id_type: '', id_number: ''
  })
  const [phoneCode, setPhoneCode]           = useState('+65')
  const [emergencyCode, setEmergencyCode]   = useState('+65')
  const [errors, setErrors]                 = useState({})
  const [msg, setMsg]                       = useState('')

  useEffect(() => { api.get('/patients').then(r => setPatients(r.data)) }, [])

  // Validates all fields and returns an errors object
  function validate() {
    const e = {}

    if (!form.patient_id.trim())
      e.patient_id = 'Patient ID is required.'
    else if (!/^[A-Za-z0-9-]+$/.test(form.patient_id))
      e.patient_id = 'Only letters, numbers and hyphens allowed.'

    if (!form.name.trim())
      e.name = 'Name is required.'

    if (form.phone) {
      const country = COUNTRY_CODES.find(c => c.code === phoneCode)
      if (!/^\d+$/.test(form.phone))
        e.phone = 'Phone must contain numbers only.'
      else if (form.phone.length !== country.digits)
        e.phone = `${country.country} numbers must be ${country.digits} digits.`
    }

    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email))
      e.email = 'Enter a valid email address.'

    if (form.emergency_contact) {
      const country = COUNTRY_CODES.find(c => c.code === emergencyCode)
      if (!/^\d+$/.test(form.emergency_contact))
        e.emergency_contact = 'Must contain numbers only.'
      else if (form.emergency_contact.length !== country.digits)
        e.emergency_contact = `${country.country} numbers must be ${country.digits} digits.`
    }

    if (!form.id_type)
      e.id_type = 'Please select an ID type.'

    if (!form.id_number.trim())
      e.id_number = 'ID number is required.'

    return e
  }

  async function addPatient() {
    const e = validate()
    if (Object.keys(e).length > 0) { setErrors(e); return }
    setErrors({})

    const fullPhone     = form.phone ? `${phoneCode} ${form.phone}` : ''
    const fullEmergency = form.emergency_contact ? `${emergencyCode} ${form.emergency_contact}` : ''

    try {
      await api.post('/patients', {
        ...form,
        phone:             fullPhone,
        emergency_contact: fullEmergency,
      })
      setMsg(`Patient ${form.name} registered successfully.`)
      setForm({ patient_id: '', name: '', phone: '', email: '', emergency_contact: '', id_type: '', id_number: '' })
      setPhoneCode('+65')
      setEmergencyCode('+65')
      api.get('/patients').then(r => setPatients(r.data))
    } catch (err) {
      setMsg(err.response?.data?.detail || 'Error registering patient.')
    }
  }

  // Reusable field error display
  function FieldError({ field }) {
    return errors[field]
      ? <p style={{ color: '#D32F2F', fontSize: 11, marginTop: 3 }}>{errors[field]}</p>
      : null
  }



  return (
    <div>
      <h2 style={{ fontSize: 20, fontWeight: 'bold', color: COLORS.text, margin: '0 0 4px' }}>My Patients</h2>
      <p style={{ color: COLORS.subtext, fontSize: 13, marginBottom: 20 }}>Patients currently under your care</p>

      <Card title="Register New Patient">
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>

          {/* Patient ID */}
          <div>
            <label style={{ display: 'block', fontSize: 13, fontWeight: '600', color: COLORS.text, marginBottom: 4 }}>Patient ID</label>
            <input
              value={form.patient_id}
              onChange={e => setForm(p => ({ ...p, patient_id: e.target.value }))}
              placeholder="e.g. P001"
              style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: `1px solid ${errors.patient_id ? '#D32F2F' : COLORS.border}`, backgroundColor: '#F0F6FF', color: COLORS.text, fontSize: 13, boxSizing: 'border-box', outline: 'none' }}
            />
            <FieldError field="patient_id" />
          </div>

          {/* Name */}
          <div>
            <label style={{ display: 'block', fontSize: 13, fontWeight: '600', color: COLORS.text, marginBottom: 4 }}>Full Name</label>
            <input
              value={form.name}
              onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
              placeholder="e.g. John Tan"
              style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: `1px solid ${errors.name ? '#D32F2F' : COLORS.border}`, backgroundColor: '#F0F6FF', color: COLORS.text, fontSize: 13, boxSizing: 'border-box', outline: 'none' }}
            />
            <FieldError field="name" />
          </div>

          {/* Email */}
          <div>
            <label style={{ display: 'block', fontSize: 13, fontWeight: '600', color: COLORS.text, marginBottom: 4 }}>Email</label>
            <input
              value={form.email}
              onChange={e => setForm(p => ({ ...p, email: e.target.value }))}
              placeholder="e.g. john@email.com"
              style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: `1px solid ${errors.email ? '#D32F2F' : COLORS.border}`, backgroundColor: '#F0F6FF', color: COLORS.text, fontSize: 13, boxSizing: 'border-box', outline: 'none' }}
            />
            <FieldError field="email" />
          </div>

          {/* ID Type */}
          <div>
            <label style={{ display: 'block', fontSize: 13, fontWeight: '600', color: COLORS.text, marginBottom: 4 }}>ID Type</label>
            <select
              value={form.id_type}
              onChange={e => setForm(p => ({ ...p, id_type: e.target.value, id_number: '' }))}
              style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: `1px solid ${errors.id_type ? '#D32F2F' : COLORS.border}`, backgroundColor: '#F0F6FF', color: COLORS.text, fontSize: 13, outline: 'none' }}>
              <option value="">Select ID type</option>
              {ID_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
            <FieldError field="id_type" />
          </div>

          {/* ID Number */}
          <div>
            <label style={{ display: 'block', fontSize: 13, fontWeight: '600', color: COLORS.text, marginBottom: 4 }}>ID Number</label>
            <input
              value={form.id_number}
              onChange={e => setForm(p => ({ ...p, id_number: e.target.value }))}
              placeholder={form.id_type ? ID_EXAMPLES[form.id_type] : 'Select ID type first'}
              disabled={!form.id_type}
              style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: `1px solid ${errors.id_number ? '#D32F2F' : COLORS.border}`, backgroundColor: form.id_type ? '#F0F6FF' : '#F5F5F5', color: COLORS.text, fontSize: 13, boxSizing: 'border-box', outline: 'none' }}
            />
            <FieldError field="id_number" />
          </div>

        </div>

        {/* Phone fields span full width below the grid */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginTop: 4 }}>
          <PhoneInput
            label="Phone Number"
            fieldKey="phone"
            fieldValue={form.phone}
            codeValue={phoneCode}
            onCodeChange={setPhoneCode}
            onChange={(key, val) => setForm(p => ({ ...p, [key]: val }))}
            error={errors.phone}
            />
          <PhoneInput
            label="Emergency Contact"
            fieldKey="emergency_contact"
            fieldValue={form.emergency_contact}
            codeValue={emergencyCode}
            onCodeChange={setEmergencyCode}
            onChange={(key, val) => setForm(p => ({ ...p, [key]: val }))}
            error={errors.emergency_contact}
            />
        </div>

        {msg && <p style={{ color: msg.includes('successfully') ? '#2E7D32' : '#D32F2F', fontSize: 13, marginBottom: 8 }}>{msg}</p>}
        <Btn onClick={addPatient}>Add Patient</Btn>
      </Card>

      <Card title="Patient List">
        {patients.length === 0
          ? <p style={{ color: COLORS.subtext, fontSize: 13 }}>No patients registered yet.</p>
          : (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ backgroundColor: '#D6E8FA' }}>
                  {['Patient ID', 'Name', 'Phone', 'Email', 'Status'].map(h => (
                    <th key={h} style={{ padding: '8px 12px', textAlign: 'left', color: COLORS.text, fontWeight: 'bold' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {patients.map(p => (
                  <tr key={p.patient_id} style={{ borderBottom: `1px solid ${COLORS.border}` }}>
                    <td style={{ padding: '8px 12px' }}>{p.patient_id}</td>
                    <td style={{ padding: '8px 12px', fontWeight: '600' }}>{p.name}</td>
                    <td style={{ padding: '8px 12px' }}>{p.phone || '—'}</td>
                    <td style={{ padding: '8px 12px' }}>{p.email || '—'}</td>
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