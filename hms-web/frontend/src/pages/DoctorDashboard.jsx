import { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import Layout, { COLORS } from '../components/Layout'
import api from '../api'

const NAV = [
  { label: 'My Patients',         path: '/doctor' },
  { label: 'Medical Records',     path: '/doctor/records' },
  { label: 'Diagnose',            path: '/doctor/diagnose' },
  { label: 'Prescriptions',       path: '/doctor/prescriptions' },
  { label: 'Appointments',        path: '/doctor/appointments' },
  { label: 'Discharge Summaries', path: '/doctor/discharge' },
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
        style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: `1px solid ${COLORS.border}`, backgroundColor: '#F0F6FF', color: COLORS.text, fontSize: 13, outline: 'none' }}>
        {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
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


// Modal for quick record view from My Patients tab
function RecordModal({ patient, onClose }) {
  const [record, setRecord] = useState(null)

  useEffect(() => {
    api.get(`/patients/${patient.patient_id}`).then(r => setRecord(r.data))
  }, [patient])

  return (
    <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
      <div style={{ background: 'white', borderRadius: 16, padding: 32, width: 560, maxHeight: '80vh', overflowY: 'auto', border: `1px solid ${COLORS.border}` }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <h3 style={{ margin: 0, color: COLORS.text, fontSize: 16 }}>Medical Record — {patient.name}</h3>
          <button onClick={onClose} style={{ background: 'none', border: 'none', fontSize: 20, cursor: 'pointer', color: COLORS.subtext }}>✕</button>
        </div>

        {!record ? <p style={{ color: COLORS.subtext, fontSize: 13 }}>Loading...</p> : (
          <>
            <Section title="Patient Info">
              <Row label="ID"                value={record.patient_id} />
              <Row label="Phone"             value={record.phone || '—'} />
              <Row label="Email"             value={record.email || '—'} />
              <Row label="Emergency Contact" value={record.emergency_contact || '—'} />
            </Section>
            <Section title="Diagnoses">
              {record.diagnoses.length === 0
                ? <p style={{ color: COLORS.subtext, fontSize: 13 }}>None recorded.</p>
                : record.diagnoses.map((d, i) => (
                  <div key={i} style={{ padding: '6px 0', borderBottom: `1px solid ${COLORS.border}`, fontSize: 13 }}>
                    <span style={{ fontWeight: '600', color: COLORS.text }}>{typeof d === 'object' ? d.condition : d}</span>
                    {typeof d === 'object' && d.notes && <span style={{ color: COLORS.subtext }}> — {d.notes}</span>}
                    {typeof d === 'object' && d.timestamp && <span style={{ float: 'right', color: COLORS.subtext, fontSize: 11 }}>{new Date(d.timestamp).toLocaleDateString()}</span>}
                  </div>
                ))}
            </Section>
            <Section title="Prescriptions">
              {record.prescriptions.length === 0
                ? <p style={{ color: COLORS.subtext, fontSize: 13 }}>None recorded.</p>
                : record.prescriptions.map((rx, i) => (
                  <div key={i} style={{ padding: '6px 0', borderBottom: `1px solid ${COLORS.border}`, fontSize: 13 }}>
                    <span style={{ fontWeight: '600', color: COLORS.text }}>{typeof rx === 'object' ? rx.medication : rx}</span>
                    {typeof rx === 'object' && <span style={{ color: COLORS.subtext }}> {[rx.dosage, rx.frequency, rx.duration].filter(Boolean).join(' · ')}</span>}
                    {typeof rx === 'object' && rx.timestamp && <span style={{ float: 'right', color: COLORS.subtext, fontSize: 11 }}>{new Date(rx.timestamp).toLocaleDateString()}</span>}
                  </div>
                ))}
            </Section>
            <Section title="Visit Notes">
              {record.visit_history.length === 0
                ? <p style={{ color: COLORS.subtext, fontSize: 13 }}>None recorded.</p>
                : record.visit_history.map((v, i) => <p key={i} style={{ fontSize: 13, padding: '4px 0', borderBottom: `1px solid ${COLORS.border}`, color: COLORS.text }}>{v}</p>)}
            </Section>
            <Section title="Predicted Complications">
              {!record.predicted_complications || record.predicted_complications.length === 0
                ? <p style={{ color: COLORS.subtext, fontSize: 13 }}>None predicted.</p>
                : record.predicted_complications.map((c, i) => <p key={i} style={{ fontSize: 13, padding: '4px 0', borderBottom: `1px solid ${COLORS.border}`, color: '#D32F2F' }}>⚠ {c}</p>)}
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


// Medical Records tab
// Doctor can select a patient, view their full record, and add diagnoses / prescriptions / notes
function MedicalRecords() {
  const [patients, setPatients]   = useState([])
  const [pid, setPid]             = useState('')
  const [record, setRecord]       = useState(null)
  const [activeTab, setActiveTab] = useState('diagnoses')

  // Form state for each entry type
  const [condition, setCondition]     = useState('')
  const [diagNotes, setDiagNotes]     = useState('')
  const [medication, setMedication]   = useState('')
  const [dosage, setDosage]           = useState('')
  const [frequency, setFrequency]     = useState('')
  const [duration, setDuration]       = useState('')
  const [rxInstructions, setRxInstructions] = useState('')
  const [visitNote, setVisitNote]     = useState('')
  const [msg, setMsg]                 = useState('')
  const [error, setError]             = useState('')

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

  async function saveDiagnosis() {
    if (!condition.trim()) { setError('Please enter a condition.'); return }
    try {
      await api.post(`/patients/${pid}/diagnoses`, { condition, notes: diagNotes })
      setCondition(''); setDiagNotes('')
      setMsg('Diagnosis saved.'); setError('')
      api.get(`/patients/${pid}`).then(r => setRecord(r.data))
    } catch (e) { setError(e.response?.data?.detail || 'Error saving diagnosis.') }
  }

  async function savePrescription() {
    if (!medication.trim()) { setError('Please enter a medication name.'); return }
    try {
      await api.post(`/patients/${pid}/prescriptions`, { medication, dosage, frequency, duration, instructions: rxInstructions })
      setMedication(''); setDosage(''); setFrequency(''); setDuration(''); setRxInstructions('')
      setMsg('Prescription saved.'); setError('')
      api.get(`/patients/${pid}`).then(r => setRecord(r.data))
    } catch (e) { setError(e.response?.data?.detail || 'Error saving prescription.') }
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

  // Tab button style
  const tab = (key, label) => (
    <button key={key} onClick={() => { setActiveTab(key); setMsg(''); setError('') }}
      style={{ padding: '8px 18px', borderRadius: 8, border: 'none', cursor: 'pointer', fontWeight: activeTab === key ? 'bold' : 'normal', fontSize: 13, backgroundColor: activeTab === key ? COLORS.primary : '#F0F6FF', color: activeTab === key ? 'white' : COLORS.text }}>
      {label}
    </button>
  )

  return (
    <div>
      <h2 style={{ fontSize: 20, fontWeight: 'bold', color: COLORS.text, margin: '0 0 4px' }}>Medical Records</h2>
      <p style={{ color: COLORS.subtext, fontSize: 13, marginBottom: 20 }}>View and update patient medical records</p>

      <Card>
        <Select
          label="Select Patient"
          value={pid}
          onChange={e => loadRecord(e.target.value)}
          options={patients.map(p => ({ value: p.patient_id, label: `${p.patient_id} — ${p.name}` }))}
        />
      </Card>

      {record && (
        <>
          {/* Patient info summary */}
          <Card title="Patient Info">
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <Row label="Name"              value={record.name} />
              <Row label="ID"                value={record.patient_id} />
              <Row label="Phone"             value={record.phone || '—'} />
              <Row label="Email"             value={record.email || '—'} />
              <Row label="Emergency Contact" value={record.emergency_contact || '—'} />
            </div>
          </Card>

          {/* Tab switcher */}
          <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
            {tab('diagnoses',     'Diagnoses')}
            {tab('prescriptions', 'Prescriptions')}
            {tab('notes',         'Visit Notes')}
          </div>

          {msg   && <p style={{ color: '#2E7D32', fontSize: 13, marginBottom: 8 }}>{msg}</p>}
          {error && <p style={{ color: '#D32F2F', fontSize: 13, marginBottom: 8 }}>{error}</p>}

          {/* Diagnoses tab */}
          {activeTab === 'diagnoses' && (
            <>
              <Card title="Add Diagnosis">
                <Input label="Condition" value={condition} onChange={e => setCondition(e.target.value)} placeholder="e.g. Hypertension" />
                <div style={{ marginBottom: 12 }}>
                  <label style={{ display: 'block', fontSize: 13, fontWeight: '600', color: COLORS.text, marginBottom: 4 }}>Notes (optional)</label>
                  <textarea value={diagNotes} onChange={e => setDiagNotes(e.target.value)} rows={3}
                    style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: `1px solid ${COLORS.border}`, backgroundColor: '#F0F6FF', color: COLORS.text, fontSize: 13, boxSizing: 'border-box', resize: 'none', outline: 'none' }} />
                </div>
                <Btn onClick={saveDiagnosis}>Save Diagnosis</Btn>
              </Card>
              <Card title="Diagnosis History">
                {record.diagnoses.length === 0
                  ? <p style={{ color: COLORS.subtext, fontSize: 13 }}>No diagnoses recorded yet.</p>
                  : [...record.diagnoses].reverse().map((d, i) => (
                    <div key={i} style={{ padding: '8px 0', borderBottom: `1px solid ${COLORS.border}`, fontSize: 13 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ fontWeight: '600', color: COLORS.text }}>{typeof d === 'object' ? d.condition : d}</span>
                        {typeof d === 'object' && d.timestamp && <span style={{ color: COLORS.subtext, fontSize: 11 }}>{new Date(d.timestamp).toLocaleDateString()}</span>}
                      </div>
                      {typeof d === 'object' && d.notes && <p style={{ color: COLORS.subtext, margin: '2px 0 0', fontSize: 12 }}>{d.notes}</p>}
                    </div>
                  ))}
              </Card>
            </>
          )}

          {/* Prescriptions tab */}
          {activeTab === 'prescriptions' && (
            <>
              <Card title="Add Prescription">
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <Input label="Medication" value={medication} onChange={e => setMedication(e.target.value)} placeholder="e.g. Paracetamol" />
                  <Input label="Dosage"     value={dosage}     onChange={e => setDosage(e.target.value)}     placeholder="e.g. 500mg" />
                  <Input label="Frequency"  value={frequency}  onChange={e => setFrequency(e.target.value)}  placeholder="e.g. twice daily" />
                  <Input label="Duration"   value={duration}   onChange={e => setDuration(e.target.value)}   placeholder="e.g. 7 days" />
                </div>
                <div style={{ marginBottom: 12 }}>
                  <label style={{ display: 'block', fontSize: 13, fontWeight: '600', color: COLORS.text, marginBottom: 4 }}>Instructions (optional)</label>
                  <textarea value={rxInstructions} onChange={e => setRxInstructions(e.target.value)} rows={3}
                    style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: `1px solid ${COLORS.border}`, backgroundColor: '#F0F6FF', color: COLORS.text, fontSize: 13, boxSizing: 'border-box', resize: 'none', outline: 'none' }} />
                </div>
                <Btn onClick={savePrescription}>Save Prescription</Btn>
              </Card>
              <Card title="Prescription History">
                {record.prescriptions.length === 0
                  ? <p style={{ color: COLORS.subtext, fontSize: 13 }}>No prescriptions recorded yet.</p>
                  : [...record.prescriptions].reverse().map((rx, i) => (
                    <div key={i} style={{ padding: '8px 0', borderBottom: `1px solid ${COLORS.border}`, fontSize: 13 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ fontWeight: '600', color: COLORS.text }}>{typeof rx === 'object' ? rx.medication : rx}</span>
                        {typeof rx === 'object' && rx.timestamp && <span style={{ color: COLORS.subtext, fontSize: 11 }}>{new Date(rx.timestamp).toLocaleDateString()}</span>}
                      </div>
                      {typeof rx === 'object' && <p style={{ color: COLORS.subtext, margin: '2px 0 0', fontSize: 12 }}>{[rx.dosage, rx.frequency, rx.duration].filter(Boolean).join(' · ')}</p>}
                    </div>
                  ))}
              </Card>
            </>
          )}

          {/* Visit Notes tab */}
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


// My Patients tab — list view with quick record modal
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
                  {['Patient ID', 'Name', 'Phone', 'Diagnoses', 'Prescriptions', 'Alert', 'Predictions', 'Action'].map(h => (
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
                    <td style={{ padding: '8px 12px', fontWeight: 'bold', color: p.has_alert ? '#D32F2F' : '#2E7D32' }}>
                      {p.has_alert ? 'ALERT' : 'OK'}
                    </td>
                    <td style={{ padding: '8px 12px', color: '#D32F2F', fontSize: 12 }}>
                      {p.predicted_complications && p.predicted_complications.length > 0
                        ? p.predicted_complications.join(', ')
                        : <span style={{ color: COLORS.subtext }}>None</span>}
                    </td>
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


// Diagnose tab — kept separate for quick access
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
    if (!condition.trim()) { setMsg('Please enter a condition.'); return }
    await api.post(`/patients/${pid}/diagnoses`, { condition, notes })
    setCondition(''); setNotes(''); setMsg('Diagnosis saved.')
    loadHistory(pid)
  }

  return (
    <div>
      <h2 style={{ fontSize: 20, fontWeight: 'bold', color: COLORS.text, margin: '0 0 4px' }}>Diagnose</h2>
      <p style={{ color: COLORS.subtext, fontSize: 13, marginBottom: 20 }}>Record a diagnosis for a patient</p>

      <Card title="New Diagnosis">
        <Select label="Select Patient" value={pid} onChange={e => { setPid(e.target.value); loadHistory(e.target.value) }}
          options={patients.map(p => ({ value: p.patient_id, label: `${p.patient_id} - ${p.name}` }))} />
        <Input label="Condition" value={condition} onChange={e => setCondition(e.target.value)} placeholder="e.g. Hypertension" />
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
            <div key={i} style={{ padding: '8px 0', borderBottom: `1px solid ${COLORS.border}`, fontSize: 13 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ fontWeight: '600', color: COLORS.text }}>{typeof d === 'object' ? d.condition : d}</span>
                {typeof d === 'object' && d.timestamp && <span style={{ color: COLORS.subtext, fontSize: 11 }}>{new Date(d.timestamp).toLocaleDateString()}</span>}
              </div>
              {typeof d === 'object' && d.notes && <p style={{ color: COLORS.subtext, margin: '2px 0 0', fontSize: 12 }}>{d.notes}</p>}
            </div>
          ))}
      </Card>
    </div>
  )
}


// Prescriptions tab
function Prescriptions() {
  const [patients, setPatients]         = useState([])
  const [pid, setPid]                   = useState('')
  const [medication, setMedication]     = useState('')
  const [dosage, setDosage]             = useState('')
  const [frequency, setFrequency]       = useState('')
  const [duration, setDuration]         = useState('')
  const [instructions, setInstructions] = useState('')
  const [history, setHistory]           = useState([])
  const [msg, setMsg]                   = useState('')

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
          <Input label="Medication" value={medication}   onChange={e => setMedication(e.target.value)} />
          <Input label="Dosage"     value={dosage}       onChange={e => setDosage(e.target.value)}     placeholder="e.g. 500mg" />
          <Input label="Frequency"  value={frequency}    onChange={e => setFrequency(e.target.value)}  placeholder="e.g. twice daily" />
          <Input label="Duration"   value={duration}     onChange={e => setDuration(e.target.value)}   placeholder="e.g. 7 days" />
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
          : [...history].reverse().map((rx, i) => (
            <div key={i} style={{ padding: '8px 0', borderBottom: `1px solid ${COLORS.border}`, fontSize: 13 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ fontWeight: '600', color: COLORS.text }}>{typeof rx === 'object' ? rx.medication : rx}</span>
                {typeof rx === 'object' && rx.timestamp && <span style={{ color: COLORS.subtext, fontSize: 11 }}>{new Date(rx.timestamp).toLocaleDateString()}</span>}
              </div>
              {typeof rx === 'object' && <p style={{ color: COLORS.subtext, margin: '2px 0 0', fontSize: 12 }}>{[rx.dosage, rx.frequency, rx.duration].filter(Boolean).join(' · ')}</p>}
            </div>
          ))}
      </Card>
    </div>
  )
}


// Appointments tab
function Appointments() {
  const [appts, setAppts]   = useState([])
  const [pid, setPid]       = useState('')
  const [date, setDate]     = useState('')
  const [time, setTime]     = useState('')
  const [reason, setReason] = useState('')
  const [msg, setMsg]       = useState('')

  const fetchAppts = () => api.get('/appointments').then(r => setAppts(r.data))
  useEffect(() => { fetchAppts() }, [])

  async function book() {
    if (!pid || !date || !time) { setMsg('Patient ID, date and time are required.'); return }
    try {
      await api.post('/appointments', { patient_id: pid, date, time, reason })
      setPid(''); setDate(''); setTime(''); setReason(''); setMsg('Appointment booked.')
      fetchAppts()
    } catch (e) { setMsg(e.response?.data?.detail || 'Error') }
  }

  async function updateStatus(id, status) {
    await api.patch(`/appointments/${id}?status=${status}`)
    setAppts(prev => prev.map(a => a.appt_id === id ? { ...a, status } : a))
  }

  const STATUS_COLORS = { Scheduled: COLORS.primary, Completed: '#2E7D32', Cancelled: '#D32F2F' }

  return (
    <div>
      <h2 style={{ fontSize: 20, fontWeight: 'bold', color: COLORS.text, margin: '0 0 4px' }}>Appointments</h2>
      <p style={{ color: COLORS.subtext, fontSize: 13, marginBottom: 20 }}>View and manage patient appointments</p>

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


// Discharge Summaries tab
function DischargeSummaries() {
  const [summaries, setSummaries] = useState([])
  const [loading, setLoading]     = useState(true)
  const [selected, setSelected]   = useState(null)

  useEffect(() => {
    api.get('/discharge-summaries').then(r => { setSummaries(r.data); setLoading(false) })
  }, [])

  const inputStyle = { width: '100%', padding: '8px 10px', border: `1px solid ${COLORS.border}`, borderRadius: 8, fontSize: 13, boxSizing: 'border-box', background: '#F9FAFB', color: COLORS.text }

  return (
    <div>
      <h2 style={{ fontSize: 20, fontWeight: 'bold', color: COLORS.text, margin: '0 0 4px' }}>Discharge Summaries</h2>
      <p style={{ color: COLORS.subtext, fontSize: 13, marginBottom: 16 }}>Auto-generated when appointments are marked Completed</p>

      {selected ? (
        <div>
          <button onClick={() => setSelected(null)}
            style={{ marginBottom: 16, background: 'none', border: `1px solid ${COLORS.border}`, borderRadius: 8, padding: '6px 14px', fontSize: 13, cursor: 'pointer', color: COLORS.text }}>
            ← Back to list
          </button>
          <Card title={`Discharge Summary — ${selected.summary_id}`}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 16 }}>
              {[
                ['Patient',        selected.patient_name],
                ['Patient ID',     selected.patient_id],
                ['Appointment',    selected.appt_id],
                ['Doctor',         selected.doctor_id],
                ['Discharge Date', new Date(selected.discharge_date).toLocaleString()],
              ].map(([label, val]) => (
                <div key={label}>
                  <p style={{ fontSize: 11, color: COLORS.subtext, margin: '0 0 2px' }}>{label}</p>
                  <p style={{ fontSize: 13, fontWeight: 600, color: COLORS.text, margin: 0 }}>{val}</p>
                </div>
              ))}
            </div>

            {selected.diagnoses.length > 0 && (
              <div style={{ marginBottom: 12 }}>
                <p style={{ fontWeight: 'bold', fontSize: 13, color: COLORS.primary, marginBottom: 8 }}>Diagnoses</p>
                {selected.diagnoses.map((d, i) => (
                  <div key={i} style={{ background: '#F0F4FF', borderRadius: 8, padding: '8px 12px', marginBottom: 6, fontSize: 13 }}>
                    <strong>{d.condition}</strong>{d.notes ? ` — ${d.notes}` : ''} <span style={{ color: COLORS.subtext, fontSize: 11 }}>({d.date})</span>
                  </div>
                ))}
              </div>
            )}

            {selected.prescriptions.length > 0 && (
              <div style={{ marginBottom: 12 }}>
                <p style={{ fontWeight: 'bold', fontSize: 13, color: COLORS.primary, marginBottom: 8 }}>Prescriptions</p>
                {selected.prescriptions.map((r, i) => (
                  <div key={i} style={{ background: '#F0FFF4', borderRadius: 8, padding: '8px 12px', marginBottom: 6, fontSize: 13 }}>
                    <strong>{r.medication}</strong> — {r.dosage} {r.frequency} for {r.duration}
                  </div>
                ))}
              </div>
            )}

            {selected.test_results.length > 0 && (
              <div style={{ marginBottom: 12 }}>
                <p style={{ fontWeight: 'bold', fontSize: 13, color: COLORS.primary, marginBottom: 8 }}>Test Results</p>
                {selected.test_results.map((t, i) => (
                  <div key={i} style={{ background: '#FFF8F0', borderRadius: 8, padding: '8px 12px', marginBottom: 6, fontSize: 13 }}>
                    <strong>{t.test}</strong> — <span style={{ color: t.result === 'Normal' ? '#2E7D32' : '#D32F2F' }}>{t.result}</span>{t.notes ? ` (${t.notes})` : ''}
                  </div>
                ))}
              </div>
            )}

            <div style={{ background: '#F9FAFB', borderRadius: 8, padding: '10px 12px', fontSize: 13, color: COLORS.subtext }}>
              {selected.notes}
            </div>
          </Card>
        </div>
      ) : (
        <Card title={`${summaries.length} Discharge Summaries`}>
          {loading
            ? <p style={{ color: COLORS.subtext, fontSize: 13 }}>Loading...</p>
            : summaries.length === 0
              ? <p style={{ color: COLORS.subtext, fontSize: 13 }}>No discharge summaries yet. Mark an appointment as Completed to generate one.</p>
              : (
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                  <thead>
                    <tr style={{ backgroundColor: '#D6E8FA' }}>
                      {['Summary ID', 'Patient', 'Appointment', 'Discharge Date', 'Action'].map(h => (
                        <th key={h} style={{ padding: '8px 12px', textAlign: 'left', color: COLORS.text, fontWeight: 'bold' }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {summaries.map(s => (
                      <tr key={s.summary_id} style={{ borderBottom: `1px solid ${COLORS.border}` }}>
                        <td style={{ padding: '8px 12px' }}>{s.summary_id}</td>
                        <td style={{ padding: '8px 12px', fontWeight: 600 }}>{s.patient_name}</td>
                        <td style={{ padding: '8px 12px' }}>{s.appt_id}</td>
                        <td style={{ padding: '8px 12px' }}>{new Date(s.discharge_date).toLocaleDateString()}</td>
                        <td style={{ padding: '8px 12px' }}>
                          <button onClick={() => setSelected(s)}
                            style={{ background: COLORS.primary, color: 'white', border: 'none', borderRadius: 6, padding: '4px 12px', fontSize: 12, cursor: 'pointer' }}>
                            View
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
        </Card>
      )}
    </div>
  )
}


// Main component
export default function DoctorDashboard() {
  const location   = useLocation()
  const employeeId = localStorage.getItem('hms_eid') || ''

  const section = {
    '/doctor':               <Patients />,
    '/doctor/records':       <MedicalRecords />,
    '/doctor/diagnose':      <Diagnose />,
    '/doctor/prescriptions': <Prescriptions />,
    '/doctor/appointments':  <Appointments />,
    '/doctor/discharge':     <DischargeSummaries />,
  }[location.pathname] || <Patients />

  return (
    <Layout role="Doctor" employeeId={employeeId} navItems={NAV}>
      {section}
    </Layout>
  )
}