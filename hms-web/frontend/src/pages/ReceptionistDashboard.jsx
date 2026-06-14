import { useState, useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import Layout, { COLORS } from '../components/Layout'
import api from '../api'

const NAV = [
  { label: 'Register Patient',    path: '/receptionist' },
  { label: 'Patient List',        path: '/receptionist/patients' },
  { label: 'Appointments',        path: '/receptionist/appointments' },
  { label: 'Doctor Availability', path: '/receptionist/availability' },
  { label: 'Room Occupancy',      path: '/receptionist/rooms' },
  { label: 'Billing',             path: '/receptionist/billing' },
]

// Country codes and phone validation rules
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

const ID_TYPES    = ['NRIC', 'Passport']
const GENDERS     = ['Male', 'Female', 'Other']
const BLOOD_TYPES = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']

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

function Dropdown({ label, value, onChange, options, placeholder = 'Select...' }) {
  return (
    <div style={{ marginBottom: 12 }}>
      <label style={{ display: 'block', fontSize: 13, fontWeight: '600', color: COLORS.text, marginBottom: 4 }}>{label}</label>
      <select value={value} onChange={onChange} style={{ ...inputStyle, cursor: 'pointer' }}>
        <option value="">{placeholder}</option>
        {options.map(o => <option key={o} value={o}>{o}</option>)}
      </select>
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

// Phone input with country code selector and format validation
function PhoneInput({ label, countryCode, setCountryCode, number, setNumber }) {
  const selected = COUNTRY_CODES.find(c => c.code === countryCode) || COUNTRY_CODES[0]
  return (
    <div style={{ marginBottom: 12 }}>
      <label style={{ display: 'block', fontSize: 13, fontWeight: '600', color: COLORS.text, marginBottom: 4 }}>{label}</label>
      <div style={{ display: 'flex', gap: 6 }}>
        <select value={countryCode} onChange={e => setCountryCode(e.target.value)}
          style={{ ...inputStyle, width: 'auto', minWidth: 160, cursor: 'pointer' }}>
          {COUNTRY_CODES.map(c => (
            <option key={c.code} value={c.code}>{c.flag} {c.label}</option>
          ))}
        </select>
        <input type="text" value={number} onChange={e => setNumber(e.target.value)}
          placeholder={selected.hint} style={{ ...inputStyle, flex: 1 }} />
      </div>
    </div>
  )
}

// Validates phone number against the selected country's rules
function validatePhone(countryCode, number, fieldName) {
  if (!number) return null
  const rule = COUNTRY_CODES.find(c => c.code === countryCode)
  if (!rule) return null
  if (!rule.validate(number)) return `${fieldName}: invalid format for ${rule.country}. Expected: ${rule.hint}`
  return null
}

// Date picker with OK / Clear / close on outside click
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
      <input readOnly value={value || ''} placeholder="Select date"
        onClick={() => { setDraft(value); setOpen(true) }}
        style={{ ...inputStyle, cursor: 'pointer' }} />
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
      <input readOnly value={value || ''} placeholder="Select time"
        onClick={() => { setDraft(value); setOpen(true) }}
        style={{ ...inputStyle, cursor: 'pointer' }} />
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


// Booking modal — pre-fills patient info, opened from Patient List
function BookingModal({ patient, onClose, onBooked }) {
  const [doctorId, setDoctorId]   = useState('')
  const [date, setDate]           = useState('')
  const [time, setTime]           = useState('')
  const [reason, setReason]       = useState('')
  const [admissionType, setAdmissionType] = useState('Elective')
  const [msg, setMsg]             = useState('')
  const [error, setError]         = useState('')

  async function submit() {
    if (!doctorId || !date || !time) { setError('Doctor ID, date and time are required.'); return }
    try {
      await api.post('/appointments', {
        patient_id: patient.patient_id,
        doctor_id: doctorId,
        date, time, reason,
        admission_type: admissionType,
      })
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
      <div style={{ background: 'white', borderRadius: 12, padding: 28, width: 500, boxShadow: '0 8px 32px rgba(0,0,0,0.18)', border: `1px solid ${COLORS.border}` }}>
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
        <Dropdown label="Admission Type" value={admissionType} onChange={e => setAdmissionType(e.target.value)}
          options={['Elective', 'Emergency', 'Urgent']} />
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
// Now includes age, gender, blood type fields to match the dataset schema
function RegisterPatient() {
  const [form, setForm]         = useState({ name: '', age: '', gender: '', blood_type: '', id_type: '', id_number: '' })
  const [phoneCC, setPhoneCC]   = useState('+65')
  const [phoneNum, setPhoneNum] = useState('')
  const [emergCC, setEmergCC]   = useState('+65')
  const [emergNum, setEmergNum] = useState('')
  const [email, setEmail]       = useState('')
  const [msg, setMsg]           = useState('')
  const [error, setError]       = useState('')

  const f = key => ({ value: form[key], onChange: e => setForm(p => ({ ...p, [key]: e.target.value })) })

  async function submit() {
    if (!form.name) { setError('Patient Name is required.'); return }

    const phoneErr = validatePhone(phoneCC, phoneNum, 'Phone')
    const emergErr = validatePhone(emergCC, emergNum, 'Emergency Contact')
    if (phoneErr) { setError(phoneErr); return }
    if (emergErr) { setError(emergErr); return }

    const phone             = phoneNum ? `${phoneCC} ${phoneNum}` : ''
    const emergency_contact = emergNum ? `${emergCC} ${emergNum}` : ''

    try {
      const res = await api.post('/patients', {
        ...form,
        age: form.age ? parseInt(form.age) : 0,
        phone, email, emergency_contact,
      })
      setMsg(`Patient ${form.name} registered successfully. Patient ID: ${res.data.patient_id}`)
      setError('')
      setForm({ name: '', age: '', gender: '', blood_type: '', id_type: '', id_number: '' })
      setPhoneNum(''); setEmergNum(''); setEmail('')
    } catch (e) {
      setError(e.response?.data?.detail || 'Error registering patient.')
      setMsg('')
    }
  }

  return (
    <div>
      <h2 style={{ fontSize: 20, fontWeight: 'bold', color: COLORS.text, margin: '0 0 4px' }}>Register Patient</h2>
      <p style={{ color: COLORS.subtext, fontSize: 13, marginBottom: 20 }}>Add a new patient to the system. A unique Patient ID will be generated automatically.</p>

      <Card title="Patient Details">
        {/* Basic info row */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <Input label="Full Name" {...f('name')} />
          <Input label="Email"     value={email} onChange={e => setEmail(e.target.value)} />
        </div>

        {/* Medical info row */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
          <Input label="Age" {...f('age')} type="number" placeholder="e.g. 34" />
          <Dropdown label="Gender"     value={form.gender}     onChange={e => setForm(p => ({ ...p, gender: e.target.value }))}     options={GENDERS}     placeholder="Select gender" />
          <Dropdown label="Blood Type" value={form.blood_type} onChange={e => setForm(p => ({ ...p, blood_type: e.target.value }))} options={BLOOD_TYPES} placeholder="Select blood type" />
        </div>

        {/* Phone fields */}
        <PhoneInput label="Phone"             countryCode={phoneCC} setCountryCode={setPhoneCC} number={phoneNum} setNumber={setPhoneNum} />
        <PhoneInput label="Emergency Contact" countryCode={emergCC} setCountryCode={setEmergCC} number={emergNum} setNumber={setEmergNum} />

        {/* ID fields */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <Dropdown label="ID Type" value={form.id_type} onChange={e => setForm(p => ({ ...p, id_type: e.target.value }))} options={ID_TYPES} placeholder="Select ID type" />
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
        <input value={search} onChange={e => setSearch(e.target.value)}
          placeholder="Search by name or patient ID..."
          style={{ ...inputStyle, marginBottom: 16 }} />

        {filtered.length === 0
          ? <p style={{ color: COLORS.subtext, fontSize: 13 }}>No patients found.</p>
          : (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ backgroundColor: '#D6E8FA' }}>
                  {['Patient ID', 'Name', 'Age', 'Gender', 'Blood Type', 'Phone', 'Alert', 'Action'].map(h => (
                    <th key={h} style={{ padding: '8px 12px', textAlign: 'left', color: COLORS.text, fontWeight: 'bold' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map(p => (
                  <tr key={p.patient_id} style={{ borderBottom: `1px solid ${COLORS.border}` }}>
                    <td style={{ padding: '8px 12px' }}>{p.patient_id}</td>
                    <td style={{ padding: '8px 12px', fontWeight: '600' }}>{p.name}</td>
                    <td style={{ padding: '8px 12px' }}>{p.age || '—'}</td>
                    <td style={{ padding: '8px 12px' }}>{p.gender || '—'}</td>
                    <td style={{ padding: '8px 12px' }}>{p.blood_type || '—'}</td>
                    <td style={{ padding: '8px 12px' }}>{p.phone || '—'}</td>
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
  const [admissionType, setAdmissionType] = useState('Elective')
  const [msg, setMsg]           = useState('')
  const [error, setError]       = useState('')

  const fetchAppts = () => api.get('/appointments').then(r => setAppts(r.data))
  useEffect(() => { fetchAppts() }, [])

  async function book() {
    if (!pid || !doctorId || !date || !time) { setError('Patient ID, Doctor ID, date and time are required.'); return }
    try {
      await api.post('/appointments', { patient_id: pid, doctor_id: doctorId, date, time, reason, admission_type: admissionType })
      setPid(''); setDoctorId(''); setDate(''); setTime(''); setReason(''); setAdmissionType('Elective')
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
      setAppts(prev => prev.map(a => a.appt_id === id ? { ...a, status } : a))
    } catch (e) { console.error('Failed to update status', e) }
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
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
          <DatePicker label="Date" value={date} onChange={setDate} />
          <TimePicker label="Time" value={time} onChange={setTime} />
          <Dropdown label="Admission Type" value={admissionType} onChange={e => setAdmissionType(e.target.value)}
            options={['Elective', 'Emergency', 'Urgent']} placeholder="Select type" />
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
                  {['ID', 'Patient', 'Doctor', 'Date', 'Time', 'Type', 'Reason', 'Status', 'Action'].map(h => (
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
                    <td style={{ padding: '8px 12px' }}>{a.admission_type || '—'}</td>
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


// Doctor Availability section
// Shows which doctors have appointments on a selected date
// and highlights any that are fully booked
function DoctorAvailability() {
  const [appts, setAppts]   = useState([])
  const [date, setDate]     = useState(new Date().toISOString().split('T')[0])
  const [loading, setLoading] = useState(false)

  useEffect(() => { fetchAppts() }, [date])

  function fetchAppts() {
    setLoading(true)
    api.get('/appointments').then(r => {
      setAppts(r.data)
      setLoading(false)
    })
  }

  // Group appointments by doctor for the selected date
  const filtered = appts.filter(a => a.date === date && a.status !== 'Cancelled')
  const byDoctor = filtered.reduce((acc, a) => {
    const key = a.doctor_id || 'Unassigned'
    if (!acc[key]) acc[key] = []
    acc[key].push(a)
    return acc
  }, {})

  // All known doctors from all appointments
  const allDoctors = [...new Set(appts.map(a => a.doctor_id).filter(Boolean))]
  const availableDoctors = allDoctors.filter(d => !byDoctor[d])

  return (
    <div>
      <h2 style={{ fontSize: 20, fontWeight: 'bold', color: COLORS.text, margin: '0 0 4px' }}>Doctor Availability</h2>
      <p style={{ color: COLORS.subtext, fontSize: 13, marginBottom: 20 }}>Check which doctors are available on a given date</p>

      <Card>
        <div style={{ marginBottom: 16 }}>
          <label style={{ display: 'block', fontSize: 13, fontWeight: '600', color: COLORS.text, marginBottom: 4 }}>Select Date</label>
          <input type="date" value={date} onChange={e => setDate(e.target.value)}
            style={{ padding: '8px 12px', borderRadius: 8, border: `1px solid ${COLORS.border}`, backgroundColor: '#F0F6FF', color: COLORS.text, fontSize: 13, outline: 'none' }} />
        </div>

        {loading
          ? <p style={{ color: COLORS.subtext, fontSize: 13 }}>Loading...</p>
          : (
            <>
              {/* Doctors with appointments */}
              {Object.keys(byDoctor).length > 0 && (
                <>
                  <p style={{ fontWeight: 'bold', color: COLORS.primary, fontSize: 13, marginBottom: 8 }}>
                    Doctors with appointments on {date}
                  </p>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13, marginBottom: 20 }}>
                    <thead>
                      <tr style={{ backgroundColor: '#D6E8FA' }}>
                        {['Doctor ID', 'Appointments', 'Patients', 'Times'].map(h => (
                          <th key={h} style={{ padding: '8px 12px', textAlign: 'left', color: COLORS.text, fontWeight: 'bold' }}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {Object.entries(byDoctor).map(([doctor, doctorAppts]) => (
                        <tr key={doctor} style={{ borderBottom: `1px solid ${COLORS.border}` }}>
                          <td style={{ padding: '8px 12px', fontWeight: '600' }}>{doctor}</td>
                          <td style={{ padding: '8px 12px' }}>
                            <span style={{ fontWeight: 'bold', color: doctorAppts.length >= 5 ? '#D32F2F' : '#F9A825' }}>
                              {doctorAppts.length}
                            </span>
                          </td>
                          <td style={{ padding: '8px 12px' }}>{doctorAppts.map(a => a.patient_name).join(', ')}</td>
                          <td style={{ padding: '8px 12px' }}>{doctorAppts.map(a => a.time).sort().join(', ')}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </>
              )}

              {/* Available doctors */}
              {availableDoctors.length > 0 && (
                <>
                  <p style={{ fontWeight: 'bold', color: '#2E7D32', fontSize: 13, marginBottom: 8 }}>
                    Available doctors on {date}
                  </p>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {availableDoctors.map(d => (
                      <span key={d} style={{ padding: '6px 14px', borderRadius: 20, backgroundColor: '#E8F5E9', color: '#2E7D32', fontSize: 13, fontWeight: '600' }}>
                        {d} — No appointments
                      </span>
                    ))}
                  </div>
                </>
              )}

              {filtered.length === 0 && allDoctors.length === 0 && (
                <p style={{ color: COLORS.subtext, fontSize: 13 }}>No appointment data available yet.</p>
              )}

              {filtered.length === 0 && allDoctors.length > 0 && (
                <p style={{ color: '#2E7D32', fontSize: 13 }}>✓ All doctors are available on {date} — no appointments scheduled.</p>
              )}
            </>
          )}
      </Card>
    </div>
  )
}


// Room Occupancy section
// Shows which rooms are currently occupied based on scheduled appointments
function RoomOccupancy() {
  const [appts, setAppts]   = useState([])
  const [loading, setLoading] = useState(true)
  const [date, setDate]     = useState(new Date().toISOString().split('T')[0])

  useEffect(() => {
    api.get('/appointments').then(r => { setAppts(r.data); setLoading(false) })
  }, [])

  // Filter appointments for selected date that have a room number
  const occupied = appts.filter(a =>
    a.date === date &&
    a.room_number &&
    a.status === 'Scheduled'
  )

  // Group by room number
  const byRoom = occupied.reduce((acc, a) => {
    if (!acc[a.room_number]) acc[a.room_number] = []
    acc[a.room_number].push(a)
    return acc
  }, {})

  // All rooms that have ever been used
  const allRooms = [...new Set(appts.filter(a => a.room_number).map(a => a.room_number))].sort()
  const freeRooms = allRooms.filter(r => !byRoom[r])

  return (
    <div>
      <h2 style={{ fontSize: 20, fontWeight: 'bold', color: COLORS.text, margin: '0 0 4px' }}>Room Occupancy</h2>
      <p style={{ color: COLORS.subtext, fontSize: 13, marginBottom: 20 }}>View which rooms are occupied on a given date</p>

      <Card>
        <div style={{ marginBottom: 16 }}>
          <label style={{ display: 'block', fontSize: 13, fontWeight: '600', color: COLORS.text, marginBottom: 4 }}>Select Date</label>
          <input type="date" value={date} onChange={e => setDate(e.target.value)}
            style={{ padding: '8px 12px', borderRadius: 8, border: `1px solid ${COLORS.border}`, backgroundColor: '#F0F6FF', color: COLORS.text, fontSize: 13, outline: 'none' }} />
        </div>

        {loading
          ? <p style={{ color: COLORS.subtext, fontSize: 13 }}>Loading...</p>
          : (
            <>
              {/* Occupied rooms */}
              {Object.keys(byRoom).length > 0 && (
                <>
                  <p style={{ fontWeight: 'bold', color: '#D32F2F', fontSize: 13, marginBottom: 8 }}>
                    Occupied Rooms on {date}
                  </p>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13, marginBottom: 20 }}>
                    <thead>
                      <tr style={{ backgroundColor: '#D6E8FA' }}>
                        {['Room', 'Patient', 'Doctor', 'Time', 'Admission Type'].map(h => (
                          <th key={h} style={{ padding: '8px 12px', textAlign: 'left', color: COLORS.text, fontWeight: 'bold' }}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {Object.entries(byRoom).sort().map(([room, roomAppts]) =>
                        roomAppts.map((a, i) => (
                          <tr key={a.appt_id} style={{ borderBottom: `1px solid ${COLORS.border}`, backgroundColor: i % 2 === 0 ? '#FFF8F8' : 'white' }}>
                            <td style={{ padding: '8px 12px', fontWeight: '600', color: '#D32F2F' }}>Room {room}</td>
                            <td style={{ padding: '8px 12px', fontWeight: '600' }}>{a.patient_name}</td>
                            <td style={{ padding: '8px 12px' }}>{a.doctor_id || '—'}</td>
                            <td style={{ padding: '8px 12px' }}>{a.time}</td>
                            <td style={{ padding: '8px 12px' }}>{a.admission_type || '—'}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </>
              )}

              {/* Free rooms */}
              {freeRooms.length > 0 && (
                <>
                  <p style={{ fontWeight: 'bold', color: '#2E7D32', fontSize: 13, marginBottom: 8 }}>
                    Available Rooms on {date}
                  </p>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {freeRooms.map(r => (
                      <span key={r} style={{ padding: '6px 14px', borderRadius: 20, backgroundColor: '#E8F5E9', color: '#2E7D32', fontSize: 13, fontWeight: '600' }}>
                        Room {r}
                      </span>
                    ))}
                  </div>
                </>
              )}

              {allRooms.length === 0 && (
                <p style={{ color: COLORS.subtext, fontSize: 13 }}>No room data available yet. Room numbers are assigned when booking appointments.</p>
              )}

              {allRooms.length > 0 && Object.keys(byRoom).length === 0 && (
                <p style={{ color: '#2E7D32', fontSize: 13 }}>✓ All rooms are available on {date}.</p>
              )}
            </>
          )}
      </Card>
    </div>
  )
}


// Billing tab — create bills, mark as paid
function Billing() {
  const [bills, setBills]         = useState([])
  const [patients, setPatients]   = useState([])
  const [loading, setLoading]     = useState(true)
  const [msg, setMsg]             = useState('')
  const [showForm, setShowForm]   = useState(false)
  const [form, setForm]           = useState({
    patient_id: '', appt_id: '', consultation: '', medication: '', tests: '', other: ''
  })

  const fetchBills = () => api.get('/bills').then(r => { setBills(r.data); setLoading(false) })

  useEffect(() => {
    fetchBills()
    api.get('/patients').then(r => setPatients(r.data))
  }, [])

  const f = (k, v) => setForm(p => ({ ...p, [k]: v }))

  async function createBill() {
    if (!form.patient_id) { setMsg('Please select a patient.'); return }
    try {
      await api.post('/bills', {
        patient_id:   form.patient_id,
        appt_id:      form.appt_id,
        consultation: parseFloat(form.consultation) || 0,
        medication:   parseFloat(form.medication)   || 0,
        tests:        parseFloat(form.tests)        || 0,
        other:        parseFloat(form.other)        || 0,
      })
      setMsg('Bill created successfully.')
      setShowForm(false)
      setForm({ patient_id: '', appt_id: '', consultation: '', medication: '', tests: '', other: '' })
      fetchBills()
    } catch (e) {
      setMsg(e.response?.data?.detail || 'Error creating bill.')
    }
  }

  async function markPaid(bill_id) {
    try {
      await api.patch(`/bills/${bill_id}/pay`)
      setMsg(`Bill ${bill_id} marked as paid.`)
      fetchBills()
    } catch (e) {
      setMsg(e.response?.data?.detail || 'Error updating bill.')
    }
  }

  const total_revenue  = bills.filter(b => b.status === 'paid').reduce((s, b) => s + b.total, 0)
  const total_unpaid   = bills.filter(b => b.status === 'unpaid').reduce((s, b) => s + b.total, 0)

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
        <h2 style={{ fontSize: 20, fontWeight: 'bold', color: COLORS.text, margin: 0 }}>Billing</h2>
        <button onClick={() => { setShowForm(!showForm); setMsg('') }}
          style={{ background: COLORS.primary, color: 'white', border: 'none', borderRadius: 8, padding: '8px 16px', fontSize: 13, cursor: 'pointer' }}>
          {showForm ? 'Cancel' : '+ New Bill'}
        </button>
      </div>
      <p style={{ color: COLORS.subtext, fontSize: 13, marginBottom: 16 }}>Create and manage patient bills</p>

      {msg && <p style={{ color: COLORS.primary, fontSize: 13, marginBottom: 12 }}>{msg}</p>}

      {/* Summary cards */}
      <div style={{ display: 'flex', gap: 12, marginBottom: 16 }}>
        {[
          ['Total Bills', bills.length, COLORS.text],
          ['Paid', bills.filter(b => b.status === 'paid').length, '#2E7D32'],
          ['Unpaid', bills.filter(b => b.status === 'unpaid').length, '#D32F2F'],
          ['Revenue Collected', `$${total_revenue.toFixed(2)}`, '#2E7D32'],
          ['Outstanding', `$${total_unpaid.toFixed(2)}`, '#D32F2F'],
        ].map(([label, val, color]) => (
          <div key={label} style={{ flex: 1, background: 'white', border: `1px solid ${COLORS.border}`, borderRadius: 12, padding: '14px 16px' }}>
            <p style={{ fontSize: 11, color: COLORS.subtext, margin: '0 0 4px' }}>{label}</p>
            <p style={{ fontSize: 18, fontWeight: 'bold', color, margin: 0 }}>{val}</p>
          </div>
        ))}
      </div>

      {/* New bill form */}
      {showForm && (
        <div style={{ background: 'white', border: `1px solid ${COLORS.border}`, borderRadius: 12, padding: 20, marginBottom: 16 }}>
          <p style={{ fontWeight: 'bold', color: COLORS.primary, marginBottom: 16, fontSize: 14 }}>New Bill</p>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
            <div>
              <label style={{ fontSize: 12, color: COLORS.subtext, display: 'block', marginBottom: 4 }}>Patient *</label>
              <select value={form.patient_id} onChange={e => f('patient_id', e.target.value)} style={inputStyle}>
                <option value="">Select patient...</option>
                {patients.map(p => <option key={p.patient_id} value={p.patient_id}>{p.name} ({p.patient_id})</option>)}
              </select>
            </div>
            <div>
              <label style={{ fontSize: 12, color: COLORS.subtext, display: 'block', marginBottom: 4 }}>Appointment ID (optional)</label>
              <input value={form.appt_id} onChange={e => f('appt_id', e.target.value)} placeholder="e.g. APPT0001" style={inputStyle} />
            </div>
            {[['consultation', 'Consultation Fee ($)'], ['medication', 'Medication ($)'], ['tests', 'Tests / Lab ($)'], ['other', 'Other Charges ($)']].map(([key, label]) => (
              <div key={key}>
                <label style={{ fontSize: 12, color: COLORS.subtext, display: 'block', marginBottom: 4 }}>{label}</label>
                <input type="number" min="0" step="0.01" value={form[key]} onChange={e => f(key, e.target.value)} placeholder="0.00" style={inputStyle} />
              </div>
            ))}
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <p style={{ fontSize: 14, fontWeight: 'bold', color: COLORS.text }}>
              Total: ${(
                (parseFloat(form.consultation) || 0) +
                (parseFloat(form.medication)   || 0) +
                (parseFloat(form.tests)        || 0) +
                (parseFloat(form.other)        || 0)
              ).toFixed(2)}
            </p>
            <button onClick={createBill}
              style={{ background: COLORS.primary, color: 'white', border: 'none', borderRadius: 8, padding: '8px 20px', fontSize: 13, cursor: 'pointer' }}>
              Create Bill
            </button>
          </div>
        </div>
      )}

      {/* Bills table */}
      <div style={{ background: 'white', border: `1px solid ${COLORS.border}`, borderRadius: 12, padding: 20 }}>
        {loading
          ? <p style={{ color: COLORS.subtext, fontSize: 13 }}>Loading...</p>
          : bills.length === 0
            ? <p style={{ color: COLORS.subtext, fontSize: 13 }}>No bills yet.</p>
            : (
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr style={{ backgroundColor: '#D6E8FA' }}>
                    {['Bill ID', 'Patient', 'Consult', 'Meds', 'Tests', 'Other', 'Total', 'Status', 'Action'].map(h => (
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
                      <td style={{ padding: '8px 12px' }}>
                        {b.status === 'unpaid'
                          ? <button onClick={() => markPaid(b.bill_id)}
                              style={{ background: '#2E7D32', color: 'white', border: 'none', borderRadius: 6, padding: '4px 12px', fontSize: 12, cursor: 'pointer' }}>
                              Mark Paid
                            </button>
                          : <span style={{ fontSize: 12, color: COLORS.subtext }}>{b.paid_at ? new Date(b.paid_at).toLocaleDateString() : '—'}</span>
                        }
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
      </div>
    </div>
  )
}


// Main component
export default function ReceptionistDashboard() {
  const location   = useLocation()
  const employeeId = localStorage.getItem('hms_eid') || ''

  const section = {
    '/receptionist':                 <RegisterPatient />,
    '/receptionist/patients':        <PatientList />,
    '/receptionist/appointments':    <Appointments />,
    '/receptionist/availability':    <DoctorAvailability />,
    '/receptionist/rooms':           <RoomOccupancy />,
    '/receptionist/billing':         <Billing />,
  }[location.pathname] || <RegisterPatient />

  return (
    <Layout role="Receptionist" employeeId={employeeId} navItems={NAV}>
      {section}
    </Layout>
  )
}