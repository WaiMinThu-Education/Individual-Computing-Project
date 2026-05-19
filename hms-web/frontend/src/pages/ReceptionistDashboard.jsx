import { useState, useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import Layout, { COLORS } from '../components/Layout'
import api from '../api'

const NAV = [
  { label: 'Register Patient', path: '/receptionist' },
  { label: 'Patient List',     path: '/receptionist/patients' },
  { label: 'Appointments',     path: '/receptionist/appointments' },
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

// ── Appointment Booking Modal ──────────────────────────────────────────────────
function BookingModal({ patient, onClose, onBooked }) {
  const [doctorId, setDoctorId] = useState('')
  const [date, setDate]         = useState('')
  const [time, setTime]         = useState('')
  const [reason, setReason]     = useState('')
  const [msg, setMsg]           = useState('')
  const [error, setError]       = useState('')

  async function submit() {
    if (!doctorId || !date || !time) {
      setError('Doctor ID, date and time are required.')
      return
    }
    try {
      await api.post('/appointments', {
        patient_id: patient.patient_id,
        doctor_id: doctorId,
        date,
        time,
        reason,
      })
      setMsg('Appointment booked successfully!')
      setError('')
      setTimeout(() => { onBooked(); onClose() }, 1000)
    } catch (e) {
      setError(e.response?.data?.detail || 'Error booking appointment.')
      setMsg('')
    }
  }

  // Close on backdrop click
  function handleBackdrop(e) {
    if (e.target === e.currentTarget) onClose()
  }

  return (
    <div
      onClick={handleBackdrop}
      style={{
        position: 'fixed', inset: 0,
        backgroundColor: 'rgba(0,0,0,0.4)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        zIndex: 1000,
      }}
    >
      <div style={{
        background: 'white', borderRadius: 12, padding: 28,
        width: 480, boxShadow: '0 8px 32px rgba(0,0,0,0.18)',
        border: `1px solid ${COLORS.border}`,
      }}>
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <div>
            <p style={{ fontWeight: 'bold', fontSize: 16, color: COLORS.text, margin: 0 }}>Book Appointment</p>
            <p style={{ fontSize: 12, color: COLORS.subtext, margin: '4px 0 0' }}>
              Patient: <strong>{patient.name}</strong> ({patient.patient_id})
            </p>
          </div>
          <button onClick={onClose}
            style={{ background: 'none', border: 'none', fontSize: 20, cursor: 'pointer', color: COLORS.subtext, lineHeight: 1 }}>
            ✕
          </button>
        </div>

        {/* Form */}
        <Input
          label="Doctor ID"
          value={doctorId}
          onChange={e => setDoctorId(e.target.value)}
          placeholder="e.g. D001"
        />
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <Input
            label="Date"
            type="date"
            value={date}
            onChange={e => setDate(e.target.value)}
          />
          <Input
            label="Time"
            type="time"
            value={time}
            onChange={e => setTime(e.target.value)}
          />
        </div>
        <Input
          label="Reason (optional)"
          value={reason}
          onChange={e => setReason(e.target.value)}
          placeholder="e.g. Follow-up, Check-up"
        />

        {msg   && <p style={{ color: '#2E7D32', fontSize: 13, marginBottom: 8 }}>{msg}</p>}
        {error && <p style={{ color: '#D32F2F', fontSize: 13, marginBottom: 8 }}>{error}</p>}

        {/* Actions */}
        <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 8 }}>
          <button onClick={onClose}
            style={{ padding: '9px 18px', borderRadius: 8, border: `1px solid ${COLORS.border}`, background: 'white', color: COLORS.text, fontSize: 13, cursor: 'pointer', fontWeight: '600' }}>
            Cancel
          </button>
          <Btn onClick={submit}>Confirm Booking</Btn>
        </div>
      </div>
    </div>
  )
}

// ── Section: Register Patient ──────────────────────────────────────────────────
function RegisterPatient() {
  const [form, setForm] = useState({ patient_id: '', name: '', phone: '', email: '', emergency_contact: '', id_type: '', id_number: '' })
  const [msg, setMsg]   = useState('')
  const [error, setError] = useState('')

  const f = key => ({ value: form[key], onChange: e => setForm(p => ({ ...p, [key]: e.target.value })) })

  async function submit() {
    if (!form.patient_id || !form.name) { setError('Patient ID and Name are required.'); return }
    try {
      await api.post('/patients', form)
      setMsg(`Patient ${form.name} registered successfully.`)
      setError('')
      setForm({ patient_id: '', name: '', phone: '', email: '', emergency_contact: '', id_type: '', id_number: '' })
    } catch (e) {
      setError(e.response?.data?.detail || 'Error registering patient.')
      setMsg('')
    }
  }

  return (
    <div>
      <h2 style={{ fontSize: 20, fontWeight: 'bold', color: COLORS.text, margin: '0 0 4px' }}>Register Patient</h2>
      <p style={{ color: COLORS.subtext, fontSize: 13, marginBottom: 20 }}>Add a new patient to the system</p>

      <Card title="Patient Details">
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
          <Input label="Patient ID"        {...f('patient_id')} />
          <Input label="Full Name"         {...f('name')} />
          <Input label="Phone"             {...f('phone')} />
          <Input label="Email"             {...f('email')} />
          <Input label="Emergency Contact" {...f('emergency_contact')} />
          <Input label="ID Type"           {...f('id_type')} placeholder="e.g. NRIC, Passport" />
          <Input label="ID Number"         {...f('id_number')} />
        </div>

        {msg   && <p style={{ color: '#2E7D32', fontSize: 13, marginBottom: 8 }}>{msg}</p>}
        {error && <p style={{ color: '#D32F2F', fontSize: 13, marginBottom: 8 }}>{error}</p>}

        <Btn onClick={submit}>Register Patient</Btn>
      </Card>
    </div>
  )
}

// ── Section: Patient List ──────────────────────────────────────────────────────
function PatientList() {
  const [patients, setPatients]       = useState([])
  const [search, setSearch]           = useState('')
  const [modalPatient, setModalPatient] = useState(null)   // patient selected for booking

  useEffect(() => { api.get('/patients').then(r => setPatients(r.data)) }, [])

  const filtered = patients.filter(p =>
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    p.patient_id.toLowerCase().includes(search.toLowerCase())
  )

  function refreshAppointments() {
    // nothing to refresh here, modal handles it
  }

  return (
    <div>
      <h2 style={{ fontSize: 20, fontWeight: 'bold', color: COLORS.text, margin: '0 0 4px' }}>Patient List</h2>
      <p style={{ color: COLORS.subtext, fontSize: 13, marginBottom: 20 }}>Search and view all registered patients</p>

      <Card>
        <input
          value={search} onChange={e => setSearch(e.target.value)}
          placeholder="Search by name or patient ID..."
          style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: `1px solid ${COLORS.border}`, backgroundColor: '#F0F6FF', color: COLORS.text, fontSize: 13, boxSizing: 'border-box', outline: 'none', marginBottom: 16 }}
        />

        {filtered.length === 0
          ? <p style={{ color: COLORS.subtext, fontSize: 13 }}>No patients found.</p>
          : (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ backgroundColor: '#D6E8FA' }}>
                  {['Patient ID', 'Name', 'Phone', 'Email', 'Alert Status', 'Action'].map(h => (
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
                    <td style={{ padding: '8px 12px', fontWeight: 'bold', color: p.has_alert ? '#D32F2F' : '#2E7D32' }}>
                      {p.has_alert ? 'ALERT' : 'OK'}
                    </td>
                    <td style={{ padding: '8px 12px' }}>
                      <Btn small onClick={() => setModalPatient(p)}>Book Appointment</Btn>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
      </Card>

      {/* Modal */}
      {modalPatient && (
        <BookingModal
          patient={modalPatient}
          onClose={() => setModalPatient(null)}
          onBooked={refreshAppointments}
        />
      )}
    </div>
  )
}

// ── Section: Appointments ──────────────────────────────────────────────────────
function Appointments() {
  const [appts, setAppts]     = useState([])
  const [pid, setPid]         = useState('')
  const [doctorId, setDoctorId] = useState('')
  const [date, setDate]       = useState('')
  const [time, setTime]       = useState('')
  const [reason, setReason]   = useState('')
  const [msg, setMsg]         = useState('')
  const [error, setError]     = useState('')

  const fetchAppts = () => api.get('/appointments').then(r => setAppts(r.data))
  useEffect(() => { fetchAppts() }, [])

  async function book() {
    if (!pid || !doctorId || !date || !time) {
      setError('Patient ID, Doctor ID, date and time are required.')
      return
    }
    try {
      await api.post('/appointments', { patient_id: pid, doctor_id: doctorId, date, time, reason })
      setPid(''); setDoctorId(''); setDate(''); setTime(''); setReason('')
      setMsg('Appointment booked.'); setError('')
      fetchAppts()
    } catch (e) {
      setError(e.response?.data?.detail || 'Error booking appointment.')
      setMsg('')
    }
  }

  async function updateStatus(id, status) {
    await api.patch(`/appointments/${id}?status=${status}`)
    fetchAppts()
  }

  const STATUS_COLORS = { Scheduled: COLORS.primary, Completed: '#2E7D32', Cancelled: '#D32F2F' }

  return (
    <div>
      <h2 style={{ fontSize: 20, fontWeight: 'bold', color: COLORS.text, margin: '0 0 4px' }}>Appointments</h2>
      <p style={{ color: COLORS.subtext, fontSize: 13, marginBottom: 20 }}>Book and manage patient appointments</p>

      <Card title="Book Appointment">
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
          <Input label="Patient ID" value={pid}      onChange={e => setPid(e.target.value)} />
          <Input label="Doctor ID"  value={doctorId} onChange={e => setDoctorId(e.target.value)} placeholder="e.g. D001" />
          <Input label="Reason"     value={reason}   onChange={e => setReason(e.target.value)} />
          <Input label="Date" type="date" value={date} onChange={e => setDate(e.target.value)} />
          <Input label="Time" type="time" value={time} onChange={e => setTime(e.target.value)} />
        </div>
        {msg   && <p style={{ color: '#2E7D32', fontSize: 13, marginBottom: 8 }}>{msg}</p>}
        {error && <p style={{ color: '#D32F2F', fontSize: 13, marginBottom: 8 }}>{error}</p>}
        <Btn onClick={book}>Book Appointment</Btn>
      </Card>

      <Card title="All Appointments">
        {appts.length === 0
          ? <p style={{ color: COLORS.subtext, fontSize: 13 }}>No appointments yet.</p>
          : (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ backgroundColor: '#D6E8FA' }}>
                  {['ID', 'Patient', 'Doctor ID', 'Date', 'Time', 'Reason', 'Status', 'Action'].map(h => (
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

// ── Main component ─────────────────────────────────────────────────────────────
export default function ReceptionistDashboard() {
  const location   = useLocation()
  const employeeId = localStorage.getItem('hms_eid') || ''

  const section = {
    '/receptionist':              <RegisterPatient />,
    '/receptionist/patients':     <PatientList />,
    '/receptionist/appointments': <Appointments />,
  }[location.pathname] || <RegisterPatient />

  return (
    <Layout role="Receptionist" employeeId={employeeId} navItems={NAV}>
      {section}
    </Layout>
  )
}