import { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import Layout, { COLORS } from '../components/Layout'
import api from '../api'

const NAV = [
  { label: 'My Patients',     path: '/nurse' },
  { label: 'Medical Records', path: '/nurse/records' },
  { label: 'Vital Signs',     path: '/nurse/vitals' },
  { label: 'Alerts',          path: '/nurse/alerts' },
  { label: 'Visit Notes',     path: '/nurse/notes' },
  { label: 'Risk Check',      path: '/nurse/risk' },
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

function Input({ label, value, onChange, type = 'text', placeholder = '' }) {
  return (
    <div style={{ marginBottom: 12 }}>
      <label style={{ display: 'block', fontSize: 13, fontWeight: '600', color: COLORS.text, marginBottom: 4 }}>{label}</label>
      <input type={type} value={value} onChange={onChange} placeholder={placeholder}
        style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: `1px solid ${COLORS.border}`, backgroundColor: '#F0F6FF', color: COLORS.text, fontSize: 13, boxSizing: 'border-box', outline: 'none' }} />
    </div>
  )
}

function Btn({ children, onClick, color, small }) {
  return (
    <button onClick={onClick}
      style={{ padding: small ? '6px 14px' : '10px 20px', borderRadius: 8, backgroundColor: color || COLORS.primary, color: 'white', fontWeight: 'bold', fontSize: small ? 12 : 13, border: 'none', cursor: 'pointer' }}>
      {children}
    </button>
  )
}

function Row({ label, value }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: `1px solid ${COLORS.border}`, fontSize: 13 }}>
      <span style={{ fontWeight: '600', color: COLORS.text }}>{label}</span>
      <span style={{ color: COLORS.subtext }}>{value}</span>
    </div>
  )
}

function Section({ title, children }) {
  return (
    <div style={{ marginBottom: 20 }}>
      <p style={{ fontWeight: 'bold', color: COLORS.primary, fontSize: 13, marginBottom: 8 }}>{title}</p>
      {children}
    </div>
  )
}

const RISK_COLORS = { Low: '#2E7D32', Moderate: '#F9A825', High: '#F57C00', Critical: '#D32F2F' }

const COUNTRY_CODES = [
  { code: '+65', country: 'Singapore', digits: 8 },
  { code: '+60', country: 'Malaysia',  digits: 10 },
  { code: '+91', country: 'India',     digits: 10 },
  { code: '+86', country: 'China',     digits: 11 },
  { code: '+1',  country: 'US',        digits: 10 },
]

const ID_TYPES = ['NRIC', 'FIN', 'Passport', 'Employment Pass', 'Student Pass']

const ID_EXAMPLES = {
  'NRIC':            'e.g. S1234567A',
  'FIN':             'e.g. G1234567X',
  'Passport':        'e.g. A12345678',
  'Employment Pass': 'e.g. EP1234567',
  'Student Pass':    'e.g. SP1234567',
}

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
        <input type="text" value={fieldValue} onChange={e => onChange(fieldKey, e.target.value)}
          placeholder={`${COUNTRY_CODES.find(c => c.code === codeValue)?.digits} digits`}
          style={{ flex: 1, padding: '8px 12px', borderRadius: 8, border: `1px solid ${error ? '#D32F2F' : COLORS.border}`, backgroundColor: '#F0F6FF', color: COLORS.text, fontSize: 13, outline: 'none' }} />
      </div>
      {error && <p style={{ color: '#D32F2F', fontSize: 11, marginTop: 3 }}>{error}</p>}
    </div>
  )
}


// Medical Records tab
// Nurses can view all record sections and add visit notes
// They cannot add diagnoses or prescriptions — that's doctor only
function MedicalRecords() {
  const [patients, setPatients]   = useState([])
  const [pid, setPid]             = useState('')
  const [record, setRecord]       = useState(null)
  const [activeTab, setActiveTab] = useState('diagnoses')
  const [visitNote, setVisitNote] = useState('')
  const [msg, setMsg]             = useState('')
  const [error, setError]         = useState('')

  useEffect(() => {
    api.get('/patients').then(r => {
      setPatients(r.data)
      if (r.data.length) loadRecord(r.data[0].patient_id)
    })
  }, [])

  function loadRecord(id) {
    setPid(id)
    setRecord(null)
    setMsg('')
    setError('')
    api.get(`/patients/${id}`).then(r => setRecord(r.data))
  }

  async function saveNote() {
    if (!visitNote.trim()) { setError('Please enter a note.'); return }
    try {
      await api.post(`/patients/${pid}/notes`, { note: visitNote })
      setVisitNote('')
      setMsg('Note saved.'); setError('')
      api.get(`/patients/${pid}`).then(r => setRecord(r.data))
    } catch (e) { setError(e.response?.data?.detail || 'Error saving note.') }
  }

  const tab = (key, label) => (
    <button key={key} onClick={() => { setActiveTab(key); setMsg(''); setError('') }}
      style={{ padding: '8px 18px', borderRadius: 8, border: 'none', cursor: 'pointer', fontWeight: activeTab === key ? 'bold' : 'normal', fontSize: 13, backgroundColor: activeTab === key ? COLORS.primary : '#F0F6FF', color: activeTab === key ? 'white' : COLORS.text }}>
      {label}
    </button>
  )

  return (
    <div>
      <h2 style={{ fontSize: 20, fontWeight: 'bold', color: COLORS.text, margin: '0 0 4px' }}>Medical Records</h2>
      <p style={{ color: COLORS.subtext, fontSize: 13, marginBottom: 20 }}>View patient records and add visit notes</p>

      <Card>
        <div style={{ marginBottom: 0 }}>
          <label style={{ display: 'block', fontSize: 13, fontWeight: '600', color: COLORS.text, marginBottom: 4 }}>Select Patient</label>
          <select value={pid} onChange={e => loadRecord(e.target.value)}
            style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: `1px solid ${COLORS.border}`, backgroundColor: '#F0F6FF', color: COLORS.text, fontSize: 13, outline: 'none' }}>
            {patients.map(p => <option key={p.patient_id} value={p.patient_id}>{p.patient_id} — {p.name}</option>)}
          </select>
        </div>
      </Card>

      {record && (
        <>
          <Card title="Patient Info">
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <Row label="Name"              value={record.name} />
              <Row label="ID"                value={record.patient_id} />
              <Row label="Phone"             value={record.phone || '—'} />
              <Row label="Email"             value={record.email || '—'} />
              <Row label="Emergency Contact" value={record.emergency_contact || '—'} />
            </div>
          </Card>

          <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
            {tab('diagnoses',     'Diagnoses')}
            {tab('prescriptions', 'Prescriptions')}
            {tab('notes',         'Visit Notes')}
          </div>

          {msg   && <p style={{ color: '#2E7D32', fontSize: 13, marginBottom: 8 }}>{msg}</p>}
          {error && <p style={{ color: '#D32F2F', fontSize: 13, marginBottom: 8 }}>{error}</p>}

          {/* Diagnoses — view only for nurses */}
          {activeTab === 'diagnoses' && (
            <Card title="Diagnosis History">
              <p style={{ fontSize: 12, color: COLORS.subtext, marginBottom: 12 }}>Diagnoses are recorded by doctors only.</p>
              {record.diagnoses.length === 0
                ? <p style={{ color: COLORS.subtext, fontSize: 13 }}>No diagnoses recorded yet.</p>
                : [...record.diagnoses].reverse().map((d, i) => (
                  <div key={i} style={{ padding: '8px 0', borderBottom: `1px solid ${COLORS.border}`, fontSize: 13 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ fontWeight: '600', color: COLORS.text }}>
                        {typeof d === 'object' ? d.condition : d}
                      </span>
                      {typeof d === 'object' && d.timestamp && (
                        <span style={{ color: COLORS.subtext, fontSize: 11 }}>{new Date(d.timestamp).toLocaleDateString()}</span>
                      )}
                    </div>
                    {typeof d === 'object' && d.notes && (
                      <p style={{ color: COLORS.subtext, margin: '2px 0 0', fontSize: 12 }}>{d.notes}</p>
                    )}
                  </div>
                ))}
            </Card>
          )}

          {/* Prescriptions — view only for nurses */}
          {activeTab === 'prescriptions' && (
            <Card title="Prescription History">
              <p style={{ fontSize: 12, color: COLORS.subtext, marginBottom: 12 }}>Prescriptions are recorded by doctors only.</p>
              {record.prescriptions.length === 0
                ? <p style={{ color: COLORS.subtext, fontSize: 13 }}>No prescriptions recorded yet.</p>
                : [...record.prescriptions].reverse().map((rx, i) => (
                  <div key={i} style={{ padding: '8px 0', borderBottom: `1px solid ${COLORS.border}`, fontSize: 13 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ fontWeight: '600', color: COLORS.text }}>
                        {typeof rx === 'object' ? rx.medication : rx}
                      </span>
                      {typeof rx === 'object' && rx.timestamp && (
                        <span style={{ color: COLORS.subtext, fontSize: 11 }}>{new Date(rx.timestamp).toLocaleDateString()}</span>
                      )}
                    </div>
                    {typeof rx === 'object' && (
                      <p style={{ color: COLORS.subtext, margin: '2px 0 0', fontSize: 12 }}>
                        {[rx.dosage, rx.frequency, rx.duration].filter(Boolean).join(' · ')}
                      </p>
                    )}
                  </div>
                ))}
            </Card>
          )}

          {/* Visit Notes — nurses can add these */}
          {activeTab === 'notes' && (
            <>
              <Card title="Add Visit Note">
                <textarea value={visitNote} onChange={e => setVisitNote(e.target.value)} rows={4} placeholder="Enter visit note…"
                  style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: `1px solid ${COLORS.border}`, backgroundColor: '#F0F6FF', color: COLORS.text, fontSize: 13, boxSizing: 'border-box', resize: 'none', outline: 'none', marginBottom: 12 }} />
                <Btn onClick={saveNote}>Save Note</Btn>
              </Card>
              <Card title="Visit History">
                {record.visit_history.length === 0
                  ? <p style={{ color: COLORS.subtext, fontSize: 13 }}>No notes recorded yet.</p>
                  : [...record.visit_history].reverse().map((n, i) => (
                    <div key={i} style={{ padding: '8px 0', borderBottom: `1px solid ${COLORS.border}`, fontSize: 13, color: COLORS.text }}>{n}</div>
                  ))}
              </Card>
            </>
          )}
        </>
      )}
    </div>
  )
}


// My Patients section
function Patients() {
  const [patients, setPatients] = useState([])
  const [form, setForm] = useState({
    patient_id: '', name: '', phone: '', email: '',
    emergency_contact: '', id_type: '', id_number: ''
  })
  const [phoneCode, setPhoneCode]         = useState('+65')
  const [emergencyCode, setEmergencyCode] = useState('+65')
  const [errors, setErrors]               = useState({})
  const [msg, setMsg]                     = useState('')

  useEffect(() => { api.get('/patients').then(r => setPatients(r.data)) }, [])

  function validate() {
    const e = {}
    if (!form.patient_id.trim()) e.patient_id = 'Patient ID is required.'
    else if (!/^[A-Za-z0-9-]+$/.test(form.patient_id)) e.patient_id = 'Only letters, numbers and hyphens allowed.'
    if (!form.name.trim()) e.name = 'Name is required.'
    if (form.phone) {
      const country = COUNTRY_CODES.find(c => c.code === phoneCode)
      if (!/^\d+$/.test(form.phone)) e.phone = 'Phone must contain numbers only.'
      else if (form.phone.length !== country.digits) e.phone = `${country.country} numbers must be ${country.digits} digits.`
    }
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = 'Enter a valid email address.'
    if (form.emergency_contact) {
      const country = COUNTRY_CODES.find(c => c.code === emergencyCode)
      if (!/^\d+$/.test(form.emergency_contact)) e.emergency_contact = 'Must contain numbers only.'
      else if (form.emergency_contact.length !== country.digits) e.emergency_contact = `${country.country} numbers must be ${country.digits} digits.`
    }
    if (!form.id_type) e.id_type = 'Please select an ID type.'
    if (!form.id_number.trim()) e.id_number = 'ID number is required.'
    return e
  }

  async function addPatient() {
    const e = validate()
    if (Object.keys(e).length > 0) { setErrors(e); return }
    setErrors({})
    const fullPhone     = form.phone ? `${phoneCode} ${form.phone}` : ''
    const fullEmergency = form.emergency_contact ? `${emergencyCode} ${form.emergency_contact}` : ''
    try {
      await api.post('/patients', { ...form, phone: fullPhone, emergency_contact: fullEmergency })
      setMsg(`Patient ${form.name} registered successfully.`)
      setForm({ patient_id: '', name: '', phone: '', email: '', emergency_contact: '', id_type: '', id_number: '' })
      setPhoneCode('+65'); setEmergencyCode('+65')
      api.get('/patients').then(r => setPatients(r.data))
    } catch (err) {
      setMsg(err.response?.data?.detail || 'Error registering patient.')
    }
  }

  function FieldError({ field }) {
    return errors[field] ? <p style={{ color: '#D32F2F', fontSize: 11, marginTop: 3 }}>{errors[field]}</p> : null
  }

  function setField(key, val) { setForm(p => ({ ...p, [key]: val })) }

  return (
    <div>
      <h2 style={{ fontSize: 20, fontWeight: 'bold', color: COLORS.text, margin: '0 0 4px' }}>My Patients</h2>
      <p style={{ color: COLORS.subtext, fontSize: 13, marginBottom: 20 }}>Patients currently under your care</p>

      <Card title="Register New Patient">
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
          <div>
            <label style={{ display: 'block', fontSize: 13, fontWeight: '600', color: COLORS.text, marginBottom: 4 }}>Patient ID</label>
            <input value={form.patient_id} onChange={e => setField('patient_id', e.target.value)}
              style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: `1px solid ${errors.patient_id ? '#D32F2F' : COLORS.border}`, backgroundColor: '#F0F6FF', color: COLORS.text, fontSize: 13, boxSizing: 'border-box', outline: 'none' }} />
            <FieldError field="patient_id" />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: 13, fontWeight: '600', color: COLORS.text, marginBottom: 4 }}>Full Name</label>
            <input value={form.name} onChange={e => setField('name', e.target.value)}
              style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: `1px solid ${errors.name ? '#D32F2F' : COLORS.border}`, backgroundColor: '#F0F6FF', color: COLORS.text, fontSize: 13, boxSizing: 'border-box', outline: 'none' }} />
            <FieldError field="name" />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: 13, fontWeight: '600', color: COLORS.text, marginBottom: 4 }}>Email</label>
            <input value={form.email} onChange={e => setField('email', e.target.value)}
              style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: `1px solid ${errors.email ? '#D32F2F' : COLORS.border}`, backgroundColor: '#F0F6FF', color: COLORS.text, fontSize: 13, boxSizing: 'border-box', outline: 'none' }} />
            <FieldError field="email" />
          </div>
        </div>

        <PhoneInput label="Phone" fieldKey="phone" fieldValue={form.phone} codeValue={phoneCode}
          onCodeChange={setPhoneCode} onChange={setField} error={errors.phone} />
        <PhoneInput label="Emergency Contact" fieldKey="emergency_contact" fieldValue={form.emergency_contact}
          codeValue={emergencyCode} onCodeChange={setEmergencyCode} onChange={setField} error={errors.emergency_contact} />

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <div>
            <label style={{ display: 'block', fontSize: 13, fontWeight: '600', color: COLORS.text, marginBottom: 4 }}>ID Type</label>
            <select value={form.id_type} onChange={e => setField('id_type', e.target.value)}
              style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: `1px solid ${errors.id_type ? '#D32F2F' : COLORS.border}`, backgroundColor: '#F0F6FF', color: COLORS.text, fontSize: 13, outline: 'none' }}>
              <option value="">Select ID type</option>
              {ID_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
            <FieldError field="id_type" />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: 13, fontWeight: '600', color: COLORS.text, marginBottom: 4 }}>ID Number</label>
            <input value={form.id_number} onChange={e => setField('id_number', e.target.value)}
              placeholder={ID_EXAMPLES[form.id_type] || ''}
              style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: `1px solid ${errors.id_number ? '#D32F2F' : COLORS.border}`, backgroundColor: '#F0F6FF', color: COLORS.text, fontSize: 13, boxSizing: 'border-box', outline: 'none' }} />
            <FieldError field="id_number" />
          </div>
        </div>

        {msg && <p style={{ color: COLORS.primary, fontSize: 13, marginBottom: 8 }}>{msg}</p>}
        <Btn onClick={addPatient}>Register Patient</Btn>
      </Card>

      <Card title="Patient List">
        {patients.length === 0
          ? <p style={{ color: COLORS.subtext, fontSize: 13 }}>No patients registered yet.</p>
          : (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ backgroundColor: '#D6E8FA' }}>
                  {['ID', 'Name', 'Phone', 'Email', 'Alert'].map(h => (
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


// Vital Signs section
function VitalSigns() {
  const [patients, setPatients] = useState([])
  const [pid, setPid]           = useState('')
  const [form, setForm]         = useState({ heart_rate: '', bp_systolic: '', bp_diastolic: '', oxygen_level: '', temperature: '' })
  const [result, setResult]     = useState(null)
  const [msg, setMsg]           = useState('')

  useEffect(() => {
    api.get('/patients').then(r => { setPatients(r.data); if (r.data.length) setPid(r.data[0].patient_id) })
  }, [])

  const f = key => ({ value: form[key], onChange: e => setForm(p => ({ ...p, [key]: e.target.value })) })

  async function submit() {
    try {
      const res = await api.post(`/patients/${pid}/vitals`, {
        heart_rate:   parseFloat(form.heart_rate),
        bp_systolic:  parseFloat(form.bp_systolic),
        bp_diastolic: parseFloat(form.bp_diastolic),
        oxygen_level: parseFloat(form.oxygen_level),
        temperature:  parseFloat(form.temperature),
      })
      setResult(res.data); setMsg('')
      setForm({ heart_rate: '', bp_systolic: '', bp_diastolic: '', oxygen_level: '', temperature: '' })
    } catch { setMsg('Error submitting vitals.') }
  }

  const RISK_COLORS = { Low: '#2E7D32', Moderate: '#F9A825', High: '#F57C00', Critical: '#D32F2F' }

  return (
    <div>
      <h2 style={{ fontSize: 20, fontWeight: 'bold', color: COLORS.text, margin: '0 0 4px' }}>Vital Signs</h2>
      <p style={{ color: COLORS.subtext, fontSize: 13, marginBottom: 20 }}>Record patient vitals and trigger risk assessment</p>

      <Card title="Record Vitals">
        <div style={{ marginBottom: 12 }}>
          <label style={{ fontSize: 13, fontWeight: '600', color: COLORS.text }}>Select Patient</label>
          <select value={pid} onChange={e => { setPid(e.target.value); setResult(null) }}
            style={{ display: 'block', marginTop: 4, padding: '8px 12px', borderRadius: 8, border: `1px solid ${COLORS.border}`, backgroundColor: '#F0F6FF', color: COLORS.text, fontSize: 13 }}>
            {patients.map(p => <option key={p.patient_id} value={p.patient_id}>{p.patient_id} — {p.name}</option>)}
          </select>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
          <Input label="Heart Rate (bpm)"      {...f('heart_rate')}   type="number" />
          <Input label="BP Systolic (mmHg)"    {...f('bp_systolic')}  type="number" />
          <Input label="BP Diastolic (mmHg)"   {...f('bp_diastolic')} type="number" />
          <Input label="Oxygen Level (%)"      {...f('oxygen_level')} type="number" />
          <Input label="Temperature (°C)"      {...f('temperature')}  type="number" />
        </div>
        {msg && <p style={{ color: '#D32F2F', fontSize: 13, marginBottom: 8 }}>{msg}</p>}
        <Btn onClick={submit}>Submit Vitals</Btn>
      </Card>

      {result && (
        <div style={{ borderRadius: 12, padding: 20, backgroundColor: RISK_COLORS[result.risk_level], color: 'white' }}>
          <p style={{ fontWeight: 'bold', fontSize: 16, margin: '0 0 8px' }}>Risk Level: {result.risk_level}</p>
          {result.flags.length === 0
            ? <p style={{ fontSize: 13, margin: 0 }}>✓ All vitals within normal range.</p>
            : result.flags.map((f, i) => <p key={i} style={{ fontSize: 13, margin: '2px 0' }}>⚠ {f}</p>)}
          {result.predicted_complications && result.predicted_complications.length > 0 && (
            <div style={{ marginTop: 10, paddingTop: 10, borderTop: '1px solid rgba(255,255,255,0.4)' }}>
              <p style={{ fontWeight: 'bold', fontSize: 13, margin: '0 0 4px' }}>Predicted Complications:</p>
              {result.predicted_complications.map((c, i) => <p key={i} style={{ fontSize: 13, margin: '2px 0' }}>⚠ {c}</p>)}
            </div>
          )}
        </div>
      )}
    </div>
  )
}


// Alerts section
function Alerts() {
  const [alerts, setAlerts] = useState([])
  useEffect(() => { api.get('/alerts').then(r => setAlerts(r.data)) }, [])

  async function ack(id) { await api.patch(`/alerts/${id}/acknowledge`); api.get('/alerts').then(r => setAlerts(r.data)) }
  async function res(id) { await api.patch(`/alerts/${id}/resolve`);     api.get('/alerts').then(r => setAlerts(r.data)) }

  const active   = alerts.filter(a => a.status === 'active')
  const inactive = alerts.filter(a => a.status !== 'active')

  return (
    <div>
      <h2 style={{ fontSize: 20, fontWeight: 'bold', color: COLORS.text, margin: '0 0 4px' }}>Alerts</h2>
      <p style={{ color: COLORS.subtext, fontSize: 13, marginBottom: 20 }}>Active patient deterioration alerts</p>

      {active.length === 0 && <Card><p style={{ color: '#2E7D32', fontSize: 13 }}>✓ No active alerts.</p></Card>}

      {active.map(a => (
        <div key={a.alert_id} style={{ borderRadius: 12, padding: 20, backgroundColor: RISK_COLORS[a.risk_level], color: 'white', marginBottom: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <p style={{ fontWeight: 'bold', fontSize: 16, margin: '0 0 4px' }}>{a.risk_level} — {a.patient_name}</p>
              <p style={{ fontSize: 12, opacity: 0.9, margin: '0 0 8px' }}>{new Date(a.timestamp).toLocaleString()}</p>
              {a.flags.map((f, i) => <p key={i} style={{ fontSize: 13, margin: '2px 0' }}>⚠ {f}</p>)}
              {a.predicted_complications && a.predicted_complications.length > 0 && (
                <div style={{ marginTop: 8, paddingTop: 8, borderTop: '1px solid rgba(255,255,255,0.4)' }}>
                  <p style={{ fontWeight: 'bold', fontSize: 12, margin: '0 0 4px' }}>Predicted Complications:</p>
                  {a.predicted_complications.map((c, i) => <p key={i} style={{ fontSize: 13, margin: '2px 0' }}>⚠ {c}</p>)}
                </div>
              )}
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <Btn small color="#F57C00" onClick={() => ack(a.alert_id)}>✓ Acknowledge</Btn>
              <Btn small color="#2E7D32" onClick={() => res(a.alert_id)}>✔ Resolve</Btn>
            </div>
          </div>
        </div>
      ))}

      {inactive.length > 0 && (
        <Card title="Resolved / Acknowledged">
          {inactive.map(a => (
            <div key={a.alert_id} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: `1px solid ${COLORS.border}`, fontSize: 13 }}>
              <span>{a.patient_name} — {a.risk_level}</span>
              <span style={{ color: COLORS.subtext }}>{a.status}</span>
            </div>
          ))}
        </Card>
      )}
    </div>
  )
}


// Visit Notes section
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
      <h2 style={{ fontSize: 20, fontWeight: 'bold', color: COLORS.text, margin: '0 0 4px' }}>Visit Notes</h2>
      <p style={{ color: COLORS.subtext, fontSize: 13, marginBottom: 20 }}>Add and view patient visit notes</p>

      <Card>
        <div style={{ marginBottom: 12 }}>
          <label style={{ fontSize: 13, fontWeight: '600', color: COLORS.text }}>Select Patient</label>
          <select value={pid} onChange={e => { setPid(e.target.value); loadHistory(e.target.value) }}
            style={{ display: 'block', marginTop: 4, padding: '8px 12px', borderRadius: 8, border: `1px solid ${COLORS.border}`, backgroundColor: '#F0F6FF', color: COLORS.text, fontSize: 13 }}>
            {patients.map(p => <option key={p.patient_id} value={p.patient_id}>{p.patient_id} — {p.name}</option>)}
          </select>
        </div>
        <textarea value={note} onChange={e => setNote(e.target.value)} rows={4} placeholder="Enter visit note…"
          style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: `1px solid ${COLORS.border}`, backgroundColor: '#F0F6FF', color: COLORS.text, fontSize: 13, boxSizing: 'border-box', resize: 'none', outline: 'none', marginBottom: 12 }} />
        {msg && <p style={{ color: COLORS.primary, fontSize: 13, marginBottom: 8 }}>{msg}</p>}
        <Btn onClick={saveNote}>Save Note</Btn>
      </Card>

      <Card title="Visit History">
        {history.length === 0
          ? <p style={{ color: COLORS.subtext, fontSize: 13 }}>No notes yet.</p>
          : [...history].reverse().map((n, i) => (
            <div key={i} style={{ padding: '8px 0', borderBottom: `1px solid ${COLORS.border}`, fontSize: 13, color: COLORS.text }}>{n}</div>
          ))}
      </Card>
    </div>
  )
}


// Risk Check section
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
      <h2 style={{ fontSize: 20, fontWeight: 'bold', color: COLORS.text, margin: '0 0 4px' }}>Risk Check</h2>
      <p style={{ color: COLORS.subtext, fontSize: 13, marginBottom: 20 }}>View latest recorded vitals for a patient</p>

      <Card>
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 16 }}>
          <div>
            <label style={{ fontSize: 13, fontWeight: '600', color: COLORS.text }}>Select Patient</label>
            <select value={pid} onChange={e => { setPid(e.target.value); setVitals(null) }}
              style={{ display: 'block', marginTop: 4, padding: '8px 12px', borderRadius: 8, border: `1px solid ${COLORS.border}`, backgroundColor: '#F0F6FF', color: COLORS.text, fontSize: 13 }}>
              {patients.map(p => <option key={p.patient_id} value={p.patient_id}>{p.patient_id} — {p.name}</option>)}
            </select>
          </div>
          <Btn onClick={load}>▶ Load Latest Vitals</Btn>
        </div>
        {msg && <p style={{ color: COLORS.subtext, fontSize: 13, marginTop: 12 }}>{msg}</p>}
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
            <div key={k} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: `1px solid ${COLORS.border}`, fontSize: 13 }}>
              <span style={{ fontWeight: '600', color: COLORS.text }}>{k}</span>
              <span style={{ color: COLORS.subtext }}>{v}</span>
            </div>
          ))}
        </Card>
      )}
    </div>
  )
}


// Main component
export default function NurseDashboard() {
  const location   = useLocation()
  const employeeId = localStorage.getItem('hms_eid') || ''

  const section = {
    '/nurse':         <Patients />,
    '/nurse/records': <MedicalRecords />,
    '/nurse/vitals':  <VitalSigns />,
    '/nurse/alerts':  <Alerts />,
    '/nurse/notes':   <VisitNotes />,
    '/nurse/risk':    <RiskCheck />,
  }[location.pathname] || <Patients />

  return (
    <Layout role="Nurse" employeeId={employeeId} navItems={NAV}>
      {section}
    </Layout>
  )
}