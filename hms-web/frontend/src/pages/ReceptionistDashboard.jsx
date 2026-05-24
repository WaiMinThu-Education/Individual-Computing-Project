import { useState, useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import Layout, { COLORS } from '../components/Layout'
import api from '../api'

const NAV = [
  { label: 'Register Patient', path: '/receptionist' },
  { label: 'Patient List',     path: '/receptionist/patients' },
  { label: 'Appointments',     path: '/receptionist/appointments' },
]

// Country codes and their phone number validation rules
const COUNTRY_CODES = [
  {
    code: '+65',
    country: 'SG',
    flag: '🇸🇬',
    label: '+65 (Singapore)',
    validate: (num) => /^[689]\d{7}$/.test(num),
    hint: '8 digits, starting with 6, 8 or 9',
  },
  {
    code: '+95',
    country: 'MM',
    flag: '🇲🇲',
    label: '+95 (Myanmar)',
    validate: (num) => /^(09\d{7,9}|9\d{7,9})$/.test(num),
    hint: '9–11 digits, starting with 09 or 9',
  },
]

const ID_TYPES = ['NRIC', 'Passport']

const STATUS_COLORS = { Scheduled: COLORS.primary, Completed: '#2E7D32', Cancelled: '#D32F2F' }

const inputStyle = {
  width: '100%',
  padding: '8px 12px',
  borderRadius: 8,
  border: `1px solid ${COLORS.border}`,
  backgroundColor: '#F0F6FF',
  color: COLORS.text,
  fontSize: 13,
  boxSizing: 'border-box',
  outline: 'none',
}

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
      <input type={type} value={value} onChange={onChange} placeholder={placeholder} style={inputStyle} />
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

// Phone input with country code dropdown and format hint
function PhoneInput({ label, countryCode, setCountryCode, number, setNumber }) {
  const selected = COUNTRY_CODES.find(c => c.code === countryCode) || COUNTRY_CODES[0]
  return (
    <div style={{ marginBottom: 12 }}>
      <label style={{ display: 'block', fontSize: 13, fontWeight: '600', color: COLORS.text, marginBottom: 4 }}>{label}</label>
      <div style={{ display: 'flex', gap: 6 }}>
        <select
          value={countryCode}
          onChange={e => setCountryCode(e.target.value)}
          style={{ ...inputStyle, width: 'auto', minWidth: 160, cursor: 'pointer' }}
        >
          {COUNTRY_CODES.map(c => (
            <option key={c.code} value={c.code}>{c.flag} {c.label}</option>
          ))}
        </select>
        <input
          type="text"
          value={number}
          onChange={e => setNumber(e.target.value)}
          placeholder={selected.hint}
          style={{ ...inputStyle, flex: 1 }}
        />
      </div>
    </div>
  )
}

// Returns an error string if the number is filled in but doesn't match the format
function validatePhone(countryCode, number, fieldName) {
  if (!number) return null
  const rule = COUNTRY_CODES.find(c => c.code === countryCode)
  if (!rule) return null
  if (!rule.validate(number)) {
    return `${fieldName}: invalid format for ${rule.country}. Expected: ${rule.hint}`
  }
  return null
}

// Date picker — wraps native date input with OK / Clear and closes on outside click
function DatePicker({ label, value, onChange }) {
  const [open, setOpen]   = useState(false)
  const [draft, setDraft] = useState(value)
  const ref               = useRef(null)

  useEffect(() => {
    function handle(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false)
    }
    if (open) document.addEventListener('mousedown', handle)
    return () => document.removeEventListener('mousedown', handle)
  }, [open])

  function confirm() { onChange(draft); setOpen(false) }
  function clear()   { setDraft(''); onChange(''); setOpen(false) }

  return (
    <div style={{ marginBottom: 12, position: 'relative' }} ref={ref}>
      <label style={{ display: 'block', fontSize: 13, fontWeight: '600', color: COLORS.text, marginBottom: 4 }}>{label}</label>
      <input
        readOnly
        value={value || ''}
        placeholder="Select date"
        onClick={() => { setDraft(value); setOpen(true) }}
        style={{ ...inputStyle, cursor: 'pointer' }}
      />
      {open && (
        <div style={{ position: 'absolute', top: '100%', left: 0, zIndex: 200, background: 'white', borderRadius: 10, padding: 16, border: `1px solid ${COLORS.border}`, boxShadow: '0 4px 20px rgba(0,0,0,0.12)', minWidth: 280 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <span style={{ fontWeight: '600', fontSize: 13, color: COLORS.text }}>Select Date</span>
            <button onClick={() => setOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 16, color: COLORS.subtext }}>✕</button>
          </div>
          <input type="date" value={draft || ''} onChange={e => setDraft(e.target.value)} style={{ ...inputStyle, marginBottom: 12 }} />
          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
            <button onClick={clear} style={{ padding: '6px 14px', borderRadius: 8, border: `1px solid ${COLORS.border}`, background: 'white', fontSize: 12, cursor: 'pointer', color: COLORS.text }}>Clear</button>
            <Btn small onClick={confirm}>OK</Btn>
          </div>
        </div>
      )}
    </div>
  )
}

// Time picker — same pattern as DatePicker
function TimePicker({ label, value, onChange }) {
  const [open, setOpen]   = useState(false)
  const [draft, setDraft] = useState(value)
  const ref               = useRef(null)

  useEffect(() => {
    function handle(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false)
    }
    if (open) document.addEventListener('mousedown', handle)
    return () => document.removeEventListener('mousedown', handle)
  }, [open])

  function confirm() { onChange(draft); setOpen(false) }
  function clear()   { setDraft(''); onChange(''); setOpen(false) }

  return (
    <div style={{ marginBottom: 12, position: 'relative' }} ref={ref}>
      <label style={{ display: 'block', fontSize: 13, fontWeight: '600', color: COLORS.text, marginBottom: 4 }}>{label}</label>
      <input
        readOnly
        value={value || ''}
        placeholder="Select time"
        onClick={() => { setDraft(value); setOpen(true) }}
        style={{ ...inputStyle, cursor: 'pointer' }}
      />
      {open && (
        <div style={{ position: 'absolute', top: '100%', left: 0, zIndex: 200, background: 'white', borderRadius: 10, padding: 16, border: `1px solid ${COLORS.border}`, boxShadow: '0 4px 20px rgba(0,0,0,0.12)', minWidth: 240 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <span style={{ fontWeight: '600', fontSize: 13, color: COLORS.text }}>Select Time</span>
            <button onClick={() => setOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 16, color: COLORS.subtext }}>✕</button>
          </div>
          <input type="time" value={draft || ''} onChange={e => setDraft(e.target.value)} style={{ ...inputStyle, marginBottom: 12 }} />
          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
            <button onClick={clear} style={{ padding: '6px 14px', borderRadius: 8, border: `1px solid ${COLORS.border}`, background: 'white', fontSize: 12, cursor: 'pointer', color: COLORS.text }}>Clear</button>
            <Btn small onClick={confirm}>OK</Btn>
          </div>
        </div>
      )}
    </div>
  )
}


// Booking modal — opens from Patient List row, pre-fills patient info
function BookingModal({ patient, onClose, onBooked }) {
  const [doctorId, setDoctorId] = useState('')
  const [date, setDate]         = useState('')
  const [time, setTime]         = useState('')
  const [reason, setReason]     = useState('')
  const [msg, setMsg]           = useState('')
  const [error, setError]       = useState('')

  async function submit() {
    if (!doctorId || !date || !time) { setError('Doctor ID, date and time are required.'); return }
    try {
      await api.post('/appointments', { patient_id: patient.patient_id, doctor_id: doctorId, date, time, reason })
      setMsg('Appointment booked successfully!')
      setError('')
      setTimeout(() => { onBooked(); onClose() }, 1000)
    } catch (e) {
      setError(e.response?.data?.detail || 'Error booking appointment.')
      setMsg('')
    }
  }

  function handleBackdrop(e) {
    if (e.target === e.currentTarget) onClose()
  }

  return (
    <div onClick={handleBackdrop} style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
      <div style={{ background: 'white', borderRadius: 12, padding: 28, width: 480, boxShadow: '0 8px 32px rgba(0,0,0,0.18)', border: `1px solid ${COLORS.border}` }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <div>
            <p style={{ fontWeight: 'bold', fontSize: 16, color: COLORS.text, margin: 0 }}>Book Appointment</p>
            <p style={{ fontSize: 12, color: COLORS.subtext, margin: '4px 0 0' }}>
              Patient: <strong>{patient.name}</strong> ({patient.patient_id})
            </p>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', fontSize: 20, cursor: 'pointer', color: COLORS.subtext }}>✕</button>
        </div>

        <Input label="Doctor ID" value={doctorId} onChange={e => setDoctorId(e.target.value)} placeholder="e.g. E002" />
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <DatePicker label="Date" value={date} onChange={setDate} />
          <TimePicker label="Time" value={time} onChange={setTime} />
        </div>
        <Input label="Reason (optional)" value={reason} onChange={e => setReason(e.target.value)} placeholder="e.g. Follow-up, Check-up" />

        {msg   && <p style={{ color: '#2E7D32', fontSize: 13, marginBottom: 8 }}>{msg}</p>}
        {error && <p style={{ color: '#D32F2F', fontSize: 13, marginBottom: 8 }}>{error}</p>}

        <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 8 }}>
          <button onClick={onClose} style={{ padding: '9px 18px', borderRadius: 8, border: `1px solid ${COLORS.border}`, background: 'white', color: COLORS.text, fontSize: 13, cursor: 'pointer', fontWeight: '600' }}>Cancel</button>
          <Btn onClick={submit}>Confirm Booking</Btn>
        </div>
      </div>
    </div>
  )
}


// Register Patient section
function RegisterPatient() {
  const [form, setForm]         = useState({ patient_id: '', name: '', id_type: '', id_number: '' })
  const [phoneCC, setPhoneCC]   = useState('+65')
  const [phoneNum, setPhoneNum] = useState('')
  const [emergCC, setEmergCC]   = useState('+65')
  const [emergNum, setEmergNum] = useState('')
  const [email, setEmail]       = useState('')
  const [msg, setMsg]           = useState('')
  const [error, setError]       = useState('')

  const f = key => ({ value: form[key], onChange: e => setForm(p => ({ ...p, [key]: e.target.value })) })

  async function submit() {
    if (!form.patient_id || !form.name) { setError('Patient ID and Name are required.'); return }

    const phoneErr = validatePhone(phoneCC, phoneNum, 'Phone')
    const emergErr = validatePhone(emergCC, emergNum, 'Emergency Contact')
    if (phoneErr) { setError(phoneErr); return }
    if (emergErr) { setError(emergErr); return }

    const phone             = phoneNum ? `${phoneCC} ${phoneNum}` : ''
    const emergency_contact = emergNum ? `${emergCC} ${emergNum}` : ''

    try {
      await api.post('/patients', { ...form, phone, email, emergency_contact })
      setMsg(`Patient ${form.name} registered successfully.`)
      setError('')
      setForm({ patient_id: '', name: '', id_type: '', id_number: '' })
      setPhoneNum(''); setEmergNum(''); setEmail('')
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
          <Input label="Patient ID" {...f('patient_id')} />
          <Input label="Full Name"  {...f('name')} />
          <Input label="Email"      value={email} onChange={e => setEmail(e.target.value)} />
        </div>

        <PhoneInput label="Phone" countryCode={phoneCC} setCountryCode={setPhoneCC} number={phoneNum} setNumber={setPhoneNum} />
        <PhoneInput label="Emergency Contact" countryCode={emergCC} setCountryCode={setEmergCC} number={emergNum} setNumber={setEmergNum} />

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <div style={{ marginBottom: 12 }}>
            <label style={{ display: 'block', fontSize: 13, fontWeight: '600', color: COLORS.text, marginBottom: 4 }}>ID Type</label>
            <select
              value={form.id_type}
              onChange={e => setForm(p => ({ ...p, id_type: e.target.value }))}
              style={{ ...inputStyle, cursor: 'pointer' }}
            >
              <option value="">Select ID type</option>
              {ID_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <Input label="ID Number" {...f('id_number')} />
        </div>

        {msg   && <p style={{ color: '#2E7D32', fontSize: 13, marginBottom: 8 }}>{msg}</p>}
        {error && <p style={{ color: '#D32F2F', fontSize: 13, marginBottom: 8 }}>{error}</p>}

        <Btn onClick={submit}>Register Patient</Btn>
      </Card>
    </div>
  )
}


// Patient List section
function PatientList() {
  const [patients, setPatients]         = useState([])
  const [search, setSearch]             = useState('')
  const [modalPatient, setModalPatient] = useState(null)

  const fetchPatients = () => api.get('/patients').then(r => setPatients(r.data))
  useEffect(() => { fetchPatients() }, [])

  const filtered = patients.filter(p =>
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    p.patient_id.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div>
      <h2 style={{ fontSize: 20, fontWeight: 'bold', color: COLORS.text, margin: '0 0 4px' }}>Patient List</h2>
      <p style={{ color: COLORS.subtext, fontSize: 13, marginBottom: 20 }}>Search and view all registered patients</p>

      <Card>
        <input
          value={search} onChange={e => setSearch(e.target.value)}
          placeholder="Search by name or patient ID..."
          style={{ ...inputStyle, marginBottom: 16 }}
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

      {modalPatient && (
        <BookingModal
          patient={modalPatient}
          onClose={() => setModalPatient(null)}
          onBooked={fetchPatients}
        />
      )}
    </div>
  )
}


// Appointments section
function Appointments() {
  const [appts, setAppts]       = useState([])
  const [pid, setPid]           = useState('')
  const [doctorId, setDoctorId] = useState('')
  const [date, setDate]         = useState('')
  const [time, setTime]         = useState('')
  const [reason, setReason]     = useState('')
  const [msg, setMsg]           = useState('')
  const [error, setError]       = useState('')

  const fetchAppts = () => api.get('/appointments').then(r => setAppts(r.data))
  useEffect(() => { fetchAppts() }, [])

  async function book() {
    if (!pid || !doctorId || !date || !time) { setError('Patient ID, Doctor ID, date and time are required.'); return }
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
    try {
      await api.patch(`/appointments/${id}?status=${status}`)
      // Update local state directly so buttons disappear instantly without needing a refetch
      setAppts(prev => prev.map(a => a.appt_id === id ? { ...a, status } : a))
    } catch (e) {
      console.error('Failed to update appointment status', e)
    }
  }

  return (
    <div>
      <h2 style={{ fontSize: 20, fontWeight: 'bold', color: COLORS.text, margin: '0 0 4px' }}>Appointments</h2>
      <p style={{ color: COLORS.subtext, fontSize: 13, marginBottom: 20 }}>Book and manage patient appointments</p>

      <Card title="Book Appointment">
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
          <Input label="Patient ID" value={pid}      onChange={e => setPid(e.target.value)} />
          <Input label="Doctor ID"  value={doctorId} onChange={e => setDoctorId(e.target.value)} placeholder="e.g. E002" />
          <Input label="Reason"     value={reason}   onChange={e => setReason(e.target.value)} />
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <DatePicker label="Date" value={date} onChange={setDate} />
          <TimePicker label="Time" value={time} onChange={setTime} />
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


// Main component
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