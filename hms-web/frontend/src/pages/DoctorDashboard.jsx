import { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import Layout, { COLORS } from '../components/Layout'
import api from '../api'

const NAV = [
  { label: 'My Patients',   path: '/doctor' },
  { label: 'Diagnose',      path: '/doctor/diagnose' },
  { label: 'Prescriptions', path: '/doctor/prescriptions' },
  { label: 'Appointments',  path: '/doctor/appointments' },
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

function Select({ label, value, onChange, options }) {
  return (
    <div style={{ marginBottom: 12 }}>
      <label style={{ display: 'block', fontSize: 13, fontWeight: '600', color: COLORS.text, marginBottom: 4 }}>{label}</label>
      <select value={value} onChange={onChange}
        style={{ padding: '8px 12px', borderRadius: 8, border: `1px solid ${COLORS.border}`, backgroundColor: '#F0F6FF', color: COLORS.text, fontSize: 13, outline: 'none' }}>
        {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </div>
  )
}

// Modal to show full medical record
function RecordModal({ patient, onClose }) {
  const [record, setRecord] = useState(null)

  useEffect(() => {
    api.get(`/patients/${patient.patient_id}`).then(r => setRecord(r.data))
  }, [patient])

  return (
    <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
      <div style={{ background: 'white', borderRadius: 16, padding: 32, width: 560, maxHeight: '80vh', overflowY: 'auto', border: `1px solid ${COLORS.border}` }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <h3 style={{ margin: 0, color: COLORS.text, fontSize: 16 }}>Medical Record - {patient.name}</h3>
          <button onClick={onClose} style={{ background: 'none', border: 'none', fontSize: 20, cursor: 'pointer', color: COLORS.subtext }}>x</button>
        </div>

        {!record ? <p style={{ color: COLORS.subtext, fontSize: 13 }}>Loading...</p> : (
          <>
            <Section title="Patient Info">
              <Row label="ID"    value={record.patient_id} />
              <Row label="Phone" value={record.phone || '—'} />
              <Row label="Email" value={record.email || '—'} />
              <Row label="Emergency Contact" value={record.emergency_contact || '—'} />
            </Section>

            <Section title="Diagnoses">
              {record.diagnoses.length === 0
                ? <p style={{ color: COLORS.subtext, fontSize: 13 }}>None recorded.</p>
                : record.diagnoses.map((d, i) => <p key={i} style={{ fontSize: 13, padding: '4px 0', borderBottom: `1px solid ${COLORS.border}`, color: COLORS.text }}>{d}</p>)}
            </Section>

            <Section title="Prescriptions">
              {record.prescriptions.length === 0
                ? <p style={{ color: COLORS.subtext, fontSize: 13 }}>None recorded.</p>
                : record.prescriptions.map((p, i) => <p key={i} style={{ fontSize: 13, padding: '4px 0', borderBottom: `1px solid ${COLORS.border}`, color: COLORS.text }}>{p}</p>)}
            </Section>

            <Section title="Visit Notes">
              {record.visit_history.length === 0
                ? <p style={{ color: COLORS.subtext, fontSize: 13 }}>None recorded.</p>
                : record.visit_history.map((v, i) => <p key={i} style={{ fontSize: 13, padding: '4px 0', borderBottom: `1px solid ${COLORS.border}`, color: COLORS.text }}>{v}</p>)}
            </Section>
          </>
        )}

        <div style={{ marginTop: 20 }}>
          <Btn onClick={onClose}>Close</Btn>
        </div>
      </div>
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

function Row({ label, value }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: `1px solid ${COLORS.border}`, fontSize: 13 }}>
      <span style={{ fontWeight: '600', color: COLORS.text }}>{label}</span>
      <span style={{ color: COLORS.subtext }}>{value}</span>
    </div>
  )
}

// Section: My Patients
function Patients() {
  const [patients, setPatients] = useState([])
  const [selected, setSelected] = useState(null)

  useEffect(() => { api.get('/patients').then(r => setPatients(r.data)) }, [])

  return (
    <div>
      <h2 style={{ fontSize: 20, fontWeight: 'bold', color: COLORS.text, margin: '0 0 4px' }}>My Patients</h2>
      <p style={{ color: COLORS.subtext, fontSize: 13, marginBottom: 20 }}>View patient list and full medical records</p>

      <Card>
        {patients.length === 0
          ? <p style={{ color: COLORS.subtext, fontSize: 13 }}>No patients registered yet.</p>
          : (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ backgroundColor: '#D6E8FA' }}>
                  {['Patient ID', 'Name', 'Phone', 'Diagnoses', 'Prescriptions', 'Action'].map(h => (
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
                    <td style={{ padding: '8px 12px' }}>{p.diagnoses}</td>
                    <td style={{ padding: '8px 12px' }}>{p.prescriptions}</td>
                    <td style={{ padding: '8px 12px' }}>
                      <Btn small onClick={() => setSelected(p)}>View Record</Btn>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
      </Card>

      {selected && <RecordModal patient={selected} onClose={() => setSelected(null)} />}
    </div>
  )
}

// Section: Diagnose
function Diagnose() {
  const [patients, setPatients]   = useState([])
  const [pid, setPid]             = useState('')
  const [condition, setCondition] = useState('')
  const [notes, setNotes]         = useState('')
  const [history, setHistory]     = useState([])
  const [msg, setMsg]             = useState('')

  useEffect(() => {
    api.get('/patients').then(r => {
      setPatients(r.data)
      if (r.data.length) { setPid(r.data[0].patient_id); loadHistory(r.data[0].patient_id) }
    })
  }, [])

  function loadHistory(id) { api.get(`/patients/${id}`).then(r => setHistory(r.data.diagnoses)) }

  async function save() {
    if (!condition.trim()) { setMsg('Please enter a diagnosis.'); return }
    await api.post(`/patients/${pid}/diagnoses`, { condition, notes })
    setCondition(''); setNotes(''); setMsg('Diagnosis saved.')
    loadHistory(pid)
  }

  return (
    <div>
      <h2 style={{ fontSize: 20, fontWeight: 'bold', color: COLORS.text, margin: '0 0 4px' }}>Diagnose Patient</h2>
      <p style={{ color: COLORS.subtext, fontSize: 13, marginBottom: 20 }}>Record a diagnosis to the patient medical record</p>

      <Card title="New Diagnosis">
        <Select label="Select Patient" value={pid} onChange={e => { setPid(e.target.value); loadHistory(e.target.value) }}
          options={patients.map(p => ({ value: p.patient_id, label: `${p.patient_id} - ${p.name}` }))} />
        <Input label="Condition" value={condition} onChange={e => setCondition(e.target.value)} />
        <div style={{ marginBottom: 12 }}>
          <label style={{ display: 'block', fontSize: 13, fontWeight: '600', color: COLORS.text, marginBottom: 4 }}>Notes (optional)</label>
          <textarea value={notes} onChange={e => setNotes(e.target.value)} rows={3}
            style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: `1px solid ${COLORS.border}`, backgroundColor: '#F0F6FF', color: COLORS.text, fontSize: 13, boxSizing: 'border-box', resize: 'none', outline: 'none' }} />
        </div>
        {msg && <p style={{ color: COLORS.primary, fontSize: 13, marginBottom: 8 }}>{msg}</p>}
        <Btn onClick={save}>Save Diagnosis</Btn>
      </Card>

      <Card title="Diagnosis History">
        {history.length === 0
          ? <p style={{ color: COLORS.subtext, fontSize: 13 }}>No diagnoses recorded yet.</p>
          : [...history].reverse().map((d, i) => (
            <div key={i} style={{ padding: '8px 0', borderBottom: `1px solid ${COLORS.border}`, fontSize: 13, color: COLORS.text }}>{d}</div>
          ))}
      </Card>
    </div>
  )
}

// Section: Prescriptions
function Prescriptions() {
  const [patients, setPatients]       = useState([])
  const [pid, setPid]                 = useState('')
  const [medication, setMedication]   = useState('')
  const [dosage, setDosage]           = useState('')
  const [frequency, setFrequency]     = useState('')
  const [duration, setDuration]       = useState('')
  const [instructions, setInstructions] = useState('')
  const [history, setHistory]         = useState([])
  const [msg, setMsg]                 = useState('')

  useEffect(() => {
    api.get('/patients').then(r => {
      setPatients(r.data)
      if (r.data.length) { setPid(r.data[0].patient_id); loadHistory(r.data[0].patient_id) }
    })
  }, [])

  function loadHistory(id) { api.get(`/patients/${id}`).then(r => setHistory(r.data.prescriptions)) }

  async function save() {
    if (!medication.trim()) { setMsg('Please enter a medication name.'); return }
    await api.post(`/patients/${pid}/prescriptions`, { medication, dosage, frequency, duration, instructions })
    setMedication(''); setDosage(''); setFrequency(''); setDuration(''); setInstructions('')
    setMsg('Prescription saved.')
    loadHistory(pid)
  }

  return (
    <div>
      <h2 style={{ fontSize: 20, fontWeight: 'bold', color: COLORS.text, margin: '0 0 4px' }}>Prescriptions</h2>
      <p style={{ color: COLORS.subtext, fontSize: 13, marginBottom: 20 }}>Assign medications to a patient</p>

      <Card title="New Prescription">
        <Select label="Select Patient" value={pid} onChange={e => { setPid(e.target.value); loadHistory(e.target.value) }}
          options={patients.map(p => ({ value: p.patient_id, label: `${p.patient_id} - ${p.name}` }))} />
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <Input label="Medication"   value={medication}   onChange={e => setMedication(e.target.value)} />
          <Input label="Dosage"       value={dosage}       onChange={e => setDosage(e.target.value)} placeholder="e.g. 500mg" />
          <Input label="Frequency"    value={frequency}    onChange={e => setFrequency(e.target.value)} placeholder="e.g. twice daily" />
          <Input label="Duration"     value={duration}     onChange={e => setDuration(e.target.value)} placeholder="e.g. 7 days" />
        </div>
        <div style={{ marginBottom: 12 }}>
          <label style={{ display: 'block', fontSize: 13, fontWeight: '600', color: COLORS.text, marginBottom: 4 }}>Instructions (optional)</label>
          <textarea value={instructions} onChange={e => setInstructions(e.target.value)} rows={3}
            style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: `1px solid ${COLORS.border}`, backgroundColor: '#F0F6FF', color: COLORS.text, fontSize: 13, boxSizing: 'border-box', resize: 'none', outline: 'none' }} />
        </div>
        {msg && <p style={{ color: COLORS.primary, fontSize: 13, marginBottom: 8 }}>{msg}</p>}
        <Btn onClick={save}>Save Prescription</Btn>
      </Card>

      <Card title="Prescription History">
        {history.length === 0
          ? <p style={{ color: COLORS.subtext, fontSize: 13 }}>No prescriptions recorded yet.</p>
          : [...history].reverse().map((p, i) => (
            <div key={i} style={{ padding: '8px 0', borderBottom: `1px solid ${COLORS.border}`, fontSize: 13, color: COLORS.text }}>{p}</div>
          ))}
      </Card>
    </div>
  )
}

// Section: Appointments
function Appointments() {
  const [appts, setAppts]   = useState([])
  const [pid, setPid]       = useState('')
  const [date, setDate]     = useState('')
  const [time, setTime]     = useState('')
  const [reason, setReason] = useState('')
  const [msg, setMsg]       = useState('')

  useEffect(() => { api.get('/appointments').then(r => setAppts(r.data)) }, [])

  async function book() {
    if (!pid || !date || !time) { setMsg('Patient ID, date and time are required.'); return }
    try {
      await api.post('/appointments', { patient_id: pid, date, time, reason })
      setPid(''); setDate(''); setTime(''); setReason(''); setMsg('Appointment booked.')
      api.get('/appointments').then(r => setAppts(r.data))
    } catch (e) { setMsg(e.response?.data?.detail || 'Error') }
  }

  async function updateStatus(id, status) {
    await api.patch(`/appointments/${id}?status=${status}`)
    api.get('/appointments').then(r => setAppts(r.data))
  }

  const STATUS_COLORS = { Scheduled: COLORS.primary, Completed: '#2E7D32', Cancelled: '#D32F2F' }

  return (
    <div>
      <h2 style={{ fontSize: 20, fontWeight: 'bold', color: COLORS.text, margin: '0 0 4px' }}>Appointments</h2>
      <p style={{ color: COLORS.subtext, fontSize: 13, marginBottom: 20 }}>Book and manage patient appointments</p>

      <Card title="Book Appointment">
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: 12 }}>
          <Input label="Patient ID" value={pid}    onChange={e => setPid(e.target.value)} />
          <Input label="Date"       value={date}   onChange={e => setDate(e.target.value)}   placeholder="YYYY-MM-DD" />
          <Input label="Time"       value={time}   onChange={e => setTime(e.target.value)}   placeholder="HH:MM" />
          <Input label="Reason"     value={reason} onChange={e => setReason(e.target.value)} />
        </div>
        {msg && <p style={{ color: COLORS.primary, fontSize: 13, marginBottom: 8 }}>{msg}</p>}
        <Btn onClick={book}>Book Appointment</Btn>
      </Card>

      <Card title="All Appointments">
        {appts.length === 0
          ? <p style={{ color: COLORS.subtext, fontSize: 13 }}>No appointments yet.</p>
          : (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ backgroundColor: '#D6E8FA' }}>
                  {['ID', 'Patient', 'Date', 'Time', 'Reason', 'Status', 'Action'].map(h => (
                    <th key={h} style={{ padding: '8px 12px', textAlign: 'left', color: COLORS.text, fontWeight: 'bold' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[...appts].reverse().map(a => (
                  <tr key={a.appt_id} style={{ borderBottom: `1px solid ${COLORS.border}` }}>
                    <td style={{ padding: '8px 12px' }}>{a.appt_id}</td>
                    <td style={{ padding: '8px 12px', fontWeight: '600' }}>{a.patient_name}</td>
                    <td style={{ padding: '8px 12px' }}>{a.date}</td>
                    <td style={{ padding: '8px 12px' }}>{a.time}</td>
                    <td style={{ padding: '8px 12px' }}>{a.reason}</td>
                    <td style={{ padding: '8px 12px', fontWeight: 'bold', color: STATUS_COLORS[a.status] }}>{a.status}</td>
                    <td style={{ padding: '8px 12px' }}>
                      {a.status === 'Scheduled' && (
                        <div style={{ display: 'flex', gap: 6 }}>
                          <Btn small color="#2E7D32" onClick={() => updateStatus(a.appt_id, 'Completed')}>Done</Btn>
                          <Btn small color="#D32F2F" onClick={() => updateStatus(a.appt_id, 'Cancelled')}>Cancel</Btn>
                        </div>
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

// Main component
export default function DoctorDashboard() {
  const location   = useLocation()
  const employeeId = localStorage.getItem('hms_eid') || ''

  const section = {
    '/doctor':               <Patients />,
    '/doctor/diagnose':      <Diagnose />,
    '/doctor/prescriptions': <Prescriptions />,
    '/doctor/appointments':  <Appointments />,
  }[location.pathname] || <Patients />

  return (
    <Layout role="Doctor" employeeId={employeeId} navItems={NAV}>
      {section}
    </Layout>
  )
}