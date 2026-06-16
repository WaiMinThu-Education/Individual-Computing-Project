import { useState, useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import Layout, { COLORS } from '../components/Layout'
import api from '../api'

const NAV = [
  { label: 'Prescriptions', path: '/pharmacist' },
  { label: 'Dispense',      path: '/pharmacist/dispense' },
  { label: 'Stock',         path: '/pharmacist/stock' },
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


// Prescriptions tab
// Shows all prescription entries across all patients, read only
function Prescriptions() {
  const [dispenses, setDispenses] = useState([])
  const [loading, setLoading]     = useState(true)

  useEffect(() => {
    api.get('/dispenses').then(r => { setDispenses(r.data); setLoading(false) })
  }, [])

  const all = dispenses

  return (
    <div>
      <h2 style={{ fontSize: 20, fontWeight: 'bold', color: COLORS.text, margin: '0 0 4px' }}>Prescriptions</h2>
      <p style={{ color: COLORS.subtext, fontSize: 13, marginBottom: 20 }}>All prescriptions across all patients</p>

      <Card>
        {loading
          ? <p style={{ color: COLORS.subtext, fontSize: 13 }}>Loading...</p>
          : all.length === 0
            ? <p style={{ color: COLORS.subtext, fontSize: 13 }}>No prescriptions recorded yet.</p>
            : (
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr style={{ backgroundColor: '#D6E8FA' }}>
                    {['ID', 'Patient', 'Prescription Details', 'Status'].map(h => (
                      <th key={h} style={{ padding: '8px 12px', textAlign: 'left', color: COLORS.text, fontWeight: 'bold' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {all.map(d => (
                    <tr key={d.dispense_id} style={{ borderBottom: `1px solid ${COLORS.border}` }}>
                      <td style={{ padding: '8px 12px', color: COLORS.subtext }}>{d.dispense_id}</td>
                      <td style={{ padding: '8px 12px', fontWeight: '600' }}>{d.patient_name}</td>
                      <td style={{ padding: '8px 12px', color: COLORS.subtext }}>{d.prescription}</td>
                      <td style={{ padding: '8px 12px', fontWeight: 'bold', color: d.status === 'dispensed' ? '#2E7D32' : '#F57C00' }}>
                        {d.status === 'dispensed' ? 'Dispensed' : 'Pending'}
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


// Stock-check modal shown before dispensing
function StockModal({ info, onConfirm, onClose }) {
  const isOut  = info.status === 'out_of_stock' || info.status === 'not_found'
  const isLow  = info.status === 'low_stock'

  const bg     = isOut ? '#FFF3F3' : '#FFF8E1'
  const border = isOut ? '#FFCDD2' : '#FFE082'
  const icon   = isOut ? '🚫' : '⚠️'
  const title  = isOut ? 'Out of Stock' : 'Low Stock Warning'
  const color  = isOut ? '#C62828' : '#E65100'

  return (
    <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.4)', zIndex:3000, display:'flex', alignItems:'center', justifyContent:'center' }}>
      <div style={{ background:'white', borderRadius:14, padding:28, width:380, boxShadow:'0 8px 32px rgba(0,0,0,0.18)' }}>
        <div style={{ background:bg, border:`1px solid ${border}`, borderRadius:10, padding:'14px 16px', marginBottom:18 }}>
          <p style={{ fontWeight:'bold', color, fontSize:15, marginBottom:6 }}>{icon} {title}</p>
          {isOut
            ? <p style={{ color, fontSize:13 }}>
                <strong>{info.medicine || 'This medication'}</strong> is not available in inventory.
                Please restock before dispensing.
              </p>
            : <p style={{ color, fontSize:13 }}>
                <strong>{info.medicine}</strong> is running low: only <strong>{info.qty} {info.unit || 'units'}</strong> remaining
                (reorder level: {info.reorder_level}). Consider restocking soon.
              </p>
          }
        </div>
        <div style={{ display:'flex', gap:8, justifyContent:'flex-end' }}>
          <button onClick={onClose} style={{ padding:'8px 18px', borderRadius:8, border:`1px solid ${COLORS.border}`, background:'white', fontSize:13, cursor:'pointer', color:COLORS.text }}>
            Cancel
          </button>
          {!isOut && (
            <button onClick={onConfirm} style={{ padding:'8px 18px', borderRadius:8, border:'none', background:'#2E7D32', color:'white', fontWeight:'bold', fontSize:13, cursor:'pointer' }}>
              Dispense Anyway
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

// Dispense tab
// Pharmacist marks pending prescriptions as dispensed, saved to DB
function Dispense() {
  const [dispenses, setDispenses] = useState([])
  const [loading, setLoading]     = useState(true)
  const [msg, setMsg]             = useState('')
  const [modal, setModal]         = useState(null)  // { info, dispenseId }

  const fetchDispenses = () => api.get('/dispenses').then(r => { setDispenses(r.data); setLoading(false) })
  useEffect(() => { fetchDispenses() }, [])

  async function handleDispenseClick(id) {
    try {
      const { data } = await api.get(`/dispenses/${id}/stock-check`)
      if (data.status === 'ok') {
        await doDispense(id)
      } else {
        setModal({ info: data, dispenseId: id })
      }
    } catch {
      await doDispense(id)
    }
  }

  async function doDispense(id) {
    setModal(null)
    try {
      await api.patch(`/dispenses/${id}/dispense`)
      setMsg('Marked as dispensed.')
      setDispenses(prev => prev.map(d => d.dispense_id === id ? { ...d, status: 'dispensed' } : d))
    } catch (e) {
      setMsg(e.response?.data?.detail || 'Error dispensing.')
    }
  }

  const pending   = dispenses.filter(d => d.status === 'pending')
  const dispensed = dispenses.filter(d => d.status === 'dispensed')

  return (
    <div>
      {modal && (
        <StockModal
          info={modal.info}
          onConfirm={() => doDispense(modal.dispenseId)}
          onClose={() => setModal(null)}
        />
      )}

      <h2 style={{ fontSize: 20, fontWeight: 'bold', color: COLORS.text, margin: '0 0 4px' }}>Dispense</h2>
      <p style={{ color: COLORS.subtext, fontSize: 13, marginBottom: 20 }}>Mark prescriptions as dispensed</p>

      {msg && <p style={{ color: '#2E7D32', fontSize: 13, marginBottom: 12 }}>{msg}</p>}

      <Card title="Pending Prescriptions">
        {loading
          ? <p style={{ color: COLORS.subtext, fontSize: 13 }}>Loading...</p>
          : pending.length === 0
            ? <p style={{ color: COLORS.subtext, fontSize: 13 }}>No pending prescriptions.</p>
            : (
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr style={{ backgroundColor: '#D6E8FA' }}>
                    {['ID', 'Patient', 'Prescription', 'Action'].map(h => (
                      <th key={h} style={{ padding: '8px 12px', textAlign: 'left', color: COLORS.text, fontWeight: 'bold' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {pending.map(d => (
                    <tr key={d.dispense_id} style={{ borderBottom: `1px solid ${COLORS.border}` }}>
                      <td style={{ padding: '8px 12px', color: COLORS.subtext }}>{d.dispense_id}</td>
                      <td style={{ padding: '8px 12px', fontWeight: '600' }}>{d.patient_name}</td>
                      <td style={{ padding: '8px 12px', color: COLORS.subtext }}>{d.prescription}</td>
                      <td style={{ padding: '8px 12px' }}>
                        <Btn small color="#2E7D32" onClick={() => handleDispenseClick(d.dispense_id)}>Dispense</Btn>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
      </Card>

      {dispensed.length > 0 && (
        <Card title="Dispensed">
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ backgroundColor: '#D6E8FA' }}>
                {['ID', 'Patient', 'Prescription', 'Dispensed By'].map(h => (
                  <th key={h} style={{ padding: '8px 12px', textAlign: 'left', color: COLORS.text, fontWeight: 'bold' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {dispensed.map(d => (
                <tr key={d.dispense_id} style={{ borderBottom: `1px solid ${COLORS.border}` }}>
                  <td style={{ padding: '8px 12px', color: COLORS.subtext }}>{d.dispense_id}</td>
                  <td style={{ padding: '8px 12px', fontWeight: '600' }}>{d.patient_name}</td>
                  <td style={{ padding: '8px 12px', color: COLORS.subtext }}>{d.prescription}</td>
                  <td style={{ padding: '8px 12px', color: '#2E7D32', fontWeight: 'bold' }}>{d.dispensed_by}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  )
}


// Stock tab
// Add new medicines and update stock quantities
function Stock() {
  const [medicines, setMedicines] = useState([])
  const [loading, setLoading]     = useState(true)
  const [msg, setMsg]             = useState('')
  const [error, setError]         = useState('')

  // Add medicine form
  const [form, setForm] = useState({ medicine_id: '', name: '', category: '', stock_qty: '', unit: 'tablets', reorder_level: '10' })

  // Stock update — tracks which medicine is being updated and by how much
  const [updateId, setUpdateId]   = useState('')
  const [updateQty, setUpdateQty] = useState('')

  const fetchMedicines = () => api.get('/medicines').then(r => { setMedicines(r.data); setLoading(false) })
  useEffect(() => { fetchMedicines() }, [])

  const f = key => ({ value: form[key], onChange: e => setForm(p => ({ ...p, [key]: e.target.value })) })

  async function addMedicine() {
    if (!form.medicine_id || !form.name || !form.stock_qty) {
      setError('Medicine ID, name and stock quantity are required.')
      return
    }
    try {
      await api.post('/medicines', {
        ...form,
        stock_qty:     parseInt(form.stock_qty),
        reorder_level: parseInt(form.reorder_level),
      })
      setMsg(`${form.name} added to inventory.`)
      setError('')
      setForm({ medicine_id: '', name: '', category: '', stock_qty: '', unit: 'tablets', reorder_level: '10' })
      fetchMedicines()
    } catch (e) {
      setError(e.response?.data?.detail || 'Error adding medicine.')
      setMsg('')
    }
  }

  async function updateStock(id, qty) {
    if (!qty || isNaN(parseInt(qty))) { setError('Enter a valid quantity.'); return }
    try {
      await api.patch(`/medicines/${id}/stock`, { quantity: parseInt(qty) })
      setMsg('Stock updated.')
      setError('')
      setUpdateId('')
      setUpdateQty('')
      fetchMedicines()
    } catch (e) {
      setError(e.response?.data?.detail || 'Error updating stock.')
      setMsg('')
    }
  }

  return (
    <div>
      <h2 style={{ fontSize: 20, fontWeight: 'bold', color: COLORS.text, margin: '0 0 4px' }}>Medicine Stock</h2>
      <p style={{ color: COLORS.subtext, fontSize: 13, marginBottom: 20 }}>Manage medicine inventory and stock levels</p>

      <Card title="Add New Medicine">
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
          <Input label="Medicine ID"    {...f('medicine_id')} placeholder="e.g. MED001" />
          <Input label="Name"           {...f('name')}        placeholder="e.g. Paracetamol" />
          <Input label="Category"       {...f('category')}    placeholder="e.g. Painkiller" />
          <Input label="Stock Quantity" {...f('stock_qty')}   type="number" placeholder="e.g. 100" />
          <div style={{ marginBottom: 12 }}>
            <label style={{ display: 'block', fontSize: 13, fontWeight: '600', color: COLORS.text, marginBottom: 4 }}>Unit</label>
            <select value={form.unit} onChange={e => setForm(p => ({ ...p, unit: e.target.value }))}
              style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: `1px solid ${COLORS.border}`, backgroundColor: '#F0F6FF', color: COLORS.text, fontSize: 13, outline: 'none' }}>
              {['tablets', 'capsules', 'ml', 'mg', 'vials', 'patches', 'sachets'].map(u => (
                <option key={u} value={u}>{u}</option>
              ))}
            </select>
          </div>
          <Input label="Reorder Level" {...f('reorder_level')} type="number" placeholder="e.g. 10" />
        </div>

        {msg   && <p style={{ color: '#2E7D32', fontSize: 13, marginBottom: 8 }}>{msg}</p>}
        {error && <p style={{ color: '#D32F2F', fontSize: 13, marginBottom: 8 }}>{error}</p>}
        <Btn onClick={addMedicine}>Add Medicine</Btn>
      </Card>

      <Card title="Inventory">
        {loading
          ? <p style={{ color: COLORS.subtext, fontSize: 13 }}>Loading...</p>
          : medicines.length === 0
            ? <p style={{ color: COLORS.subtext, fontSize: 13 }}>No medicines in inventory yet.</p>
            : (
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr style={{ backgroundColor: '#D6E8FA' }}>
                    {['ID', 'Name', 'Category', 'Stock', 'Unit', 'Reorder At', 'Status', 'Update Stock'].map(h => (
                      <th key={h} style={{ padding: '8px 12px', textAlign: 'left', color: COLORS.text, fontWeight: 'bold' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {medicines.map(m => (
                    <tr key={m.medicine_id} style={{ borderBottom: `1px solid ${COLORS.border}` }}>
                      <td style={{ padding: '8px 12px', color: COLORS.subtext }}>{m.medicine_id}</td>
                      <td style={{ padding: '8px 12px', fontWeight: '600' }}>{m.name}</td>
                      <td style={{ padding: '8px 12px' }}>{m.category || '—'}</td>
                      <td style={{ padding: '8px 12px', fontWeight: 'bold', color: m.low_stock ? '#D32F2F' : COLORS.text }}>{m.stock_qty}</td>
                      <td style={{ padding: '8px 12px' }}>{m.unit}</td>
                      <td style={{ padding: '8px 12px' }}>{m.reorder_level}</td>
                      <td style={{ padding: '8px 12px', fontWeight: 'bold', color: m.low_stock ? '#D32F2F' : '#2E7D32' }}>
                        {m.low_stock ? 'Low Stock' : 'OK'}
                      </td>
                      <td style={{ padding: '8px 12px' }}>
                        {/* Inline update — positive to add, negative to deduct */}
                        {updateId === m.medicine_id ? (
                          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                            <input
                              type="number"
                              value={updateQty}
                              onChange={e => setUpdateQty(e.target.value)}
                              placeholder="+/- qty"
                              style={{ width: 70, padding: '4px 8px', borderRadius: 6, border: `1px solid ${COLORS.border}`, backgroundColor: '#F0F6FF', fontSize: 12, outline: 'none' }}
                            />
                            <Btn small color="#2E7D32" onClick={() => updateStock(m.medicine_id, updateQty)}>OK</Btn>
                            <Btn small color="#D32F2F" onClick={() => { setUpdateId(''); setUpdateQty('') }}>✕</Btn>
                          </div>
                        ) : (
                          <Btn small onClick={() => { setUpdateId(m.medicine_id); setUpdateQty('') }}>Update</Btn>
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
export default function PharmacistDashboard() {
  const location   = useLocation()
  const employeeId = localStorage.getItem('hms_eid') || ''

  const section = {
    '/pharmacist':        <Prescriptions />,
    '/pharmacist/dispense': <Dispense />,
    '/pharmacist/stock':    <Stock />,
  }[location.pathname] || <Prescriptions />

  return (
    <Layout role="Pharmacist" employeeId={employeeId} navItems={NAV}>
      {section}
    </Layout>
  )
}