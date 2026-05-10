from fastapi import FastAPI, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional
from datetime import datetime, timedelta
from jose import JWTError, jwt
from passlib.context import CryptContext
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials

from HMS import Patient, MedicalRecord, VitalSigns, RiskScorer, Alert, Account, Employee

app = FastAPI(title="Hospital Management System API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

SECRET_KEY = "hms-dev-secret"
ALGORITHM  = "HS256"
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
bearer = HTTPBearer()

ACCOUNTS  = {}
PATIENTS  = {}
VITALS    = {}
ALERTS    = []
DIAGNOSES = {}
PRESCS    = {}
APPTS     = []
SCORER    = RiskScorer("RS001")

def seed():
    for eid, pwd, role in [
        ("E001", "nurse123",  "Nurse"),
        ("E002", "doctor123", "Doctor"),
        ("E003", "recep123",  "Receptionist"),
        ("E004", "pharma123", "Pharmacist"),
        ("E005", "mgmt123",   "Management"),
    ]:
        ACCOUNTS[eid] = Account(f"ACC-{eid}", eid, pwd, role)
seed()

def create_token(data):
    payload = data.copy()
    payload["exp"] = datetime.utcnow() + timedelta(hours=8)
    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)

def current_user(creds: HTTPAuthorizationCredentials = Depends(bearer)):
    try:
        return jwt.decode(creds.credentials, SECRET_KEY, algorithms=[ALGORITHM])
    except JWTError:
        raise HTTPException(status_code=401, detail="Invalid token")

class LoginRequest(BaseModel):
    employee_id: str
    password: str

@app.post("/auth/login")
def login(body: LoginRequest):
    acc = ACCOUNTS.get(body.employee_id)
    if not acc:
        raise HTTPException(status_code=401, detail="Employee ID not found")
    if not acc.is_active:
        raise HTTPException(status_code=403, detail="Account deactivated")
    if not acc.verify_password(body.password):
        raise HTTPException(status_code=401, detail="Incorrect password")
    token = create_token({"sub": acc.employee_id, "role": acc.role})
    return {"access_token": token, "role": acc.role, "employee_id": acc.employee_id}

class PatientIn(BaseModel):
    patient_id: str
    name: str
    phone: Optional[str] = ""
    email: Optional[str] = ""
    emergency_contact: Optional[str] = ""
    id_type: Optional[str] = ""
    id_number: Optional[str] = ""

@app.get("/patients")
def list_patients(user=Depends(current_user)):
    return [{
        "patient_id": pid, "name": p.name, "phone": p.phone,
        "email": p.email,
        "diagnoses": len(DIAGNOSES.get(pid, [])),
        "prescriptions": len(PRESCS.get(pid, [])),
        "has_alert": any(a.patient.patient_id == pid and a.status == "active" for a in ALERTS),
    } for pid, p in PATIENTS.items()]

@app.post("/patients")
def add_patient(body: PatientIn, user=Depends(current_user)):
    if body.patient_id in PATIENTS:
        raise HTTPException(status_code=409, detail="Patient ID already exists")
    record  = MedicalRecord(f"MR{body.patient_id}", body.patient_id)
    patient = Patient(body.patient_id, body.name, body.phone, body.email,
                      body.emergency_contact, body.id_type, body.id_number, record)
    PATIENTS[body.patient_id]  = patient
    VITALS[body.patient_id]    = VitalSigns(f"VS{body.patient_id}", patient)
    DIAGNOSES[body.patient_id] = []
    PRESCS[body.patient_id]    = []
    return {"message": f"Patient {body.name} registered"}

@app.get("/patients/{pid}")
def get_patient(pid: str, user=Depends(current_user)):
    p = PATIENTS.get(pid)
    if not p:
        raise HTTPException(status_code=404, detail="Patient not found")
    return {
        "patient_id": pid, "name": p.name, "phone": p.phone,
        "email": p.email, "emergency_contact": p.emergency_contact,
        "diagnoses": DIAGNOSES.get(pid, []),
        "prescriptions": PRESCS.get(pid, []),
        "visit_history": p.medical_record.visithistory,
    }

class VitalsIn(BaseModel):
    heart_rate: float
    bp_systolic: float
    bp_diastolic: float
    oxygen_level: float
    temperature: float

@app.post("/patients/{pid}/vitals")
def add_vitals(pid: str, body: VitalsIn, user=Depends(current_user)):
    if pid not in PATIENTS:
        raise HTTPException(status_code=404, detail="Patient not found")
    vs = VITALS[pid]
    vs.add_reading(body.heart_rate, body.bp_systolic, body.bp_diastolic,
                   body.oxygen_level, body.temperature)
    risk_level, flags = SCORER.assess_patient(vs)
    if risk_level in ["Moderate", "High", "Critical"]:
        alert = Alert(f"ALT{len(ALERTS)+1:03d}", PATIENTS[pid], risk_level, flags)
        ALERTS.append(alert)
    return {"message": "Vitals recorded", "risk_level": risk_level, "flags": flags}

@app.get("/patients/{pid}/vitals")
def get_vitals(pid: str, user=Depends(current_user)):
    if pid not in VITALS:
        raise HTTPException(status_code=404, detail="No vitals found")
    return VITALS[pid].get_all_readings()

@app.get("/alerts")
def list_alerts(user=Depends(current_user)):
    return [{
        "alert_id": a.alert_id, "patient_id": a.patient.patient_id,
        "patient_name": a.patient.name, "risk_level": a.risk_level,
        "flags": a.flags, "status": a.status,
        "timestamp": a.timestamp.isoformat(),
    } for a in ALERTS]

@app.patch("/alerts/{alert_id}/acknowledge")
def acknowledge_alert(alert_id: str, user=Depends(current_user)):
    for a in ALERTS:
        if a.alert_id == alert_id:
            dummy = Employee(user["sub"], "Staff", user["role"], "B001", "", "")
            a.acknowledge(dummy)
            return {"message": "Acknowledged"}
    raise HTTPException(status_code=404, detail="Alert not found")

@app.patch("/alerts/{alert_id}/resolve")
def resolve_alert(alert_id: str, user=Depends(current_user)):
    for a in ALERTS:
        if a.alert_id == alert_id:
            dummy = Employee(user["sub"], "Staff", user["role"], "B001", "", "")
            a.resolve(dummy)
            return {"message": "Resolved"}
    raise HTTPException(status_code=404, detail="Alert not found")

class DiagnosisIn(BaseModel):
    condition: str
    notes: Optional[str] = ""

@app.post("/patients/{pid}/diagnoses")
def add_diagnosis(pid: str, body: DiagnosisIn, user=Depends(current_user)):
    if pid not in PATIENTS:
        raise HTTPException(status_code=404, detail="Patient not found")
    timestamp = datetime.now().strftime("%Y-%m-%d %H:%M")
    entry = f"[{timestamp}] {body.condition}"
    if body.notes: entry += f" — {body.notes}"
    DIAGNOSES[pid].append(entry)
    PATIENTS[pid].medical_record.add_diagnoses(entry)
    return {"message": "Diagnosis saved"}

class PrescriptionIn(BaseModel):
    medication: str
    dosage: Optional[str] = ""
    frequency: Optional[str] = ""
    duration: Optional[str] = ""
    instructions: Optional[str] = ""

@app.post("/patients/{pid}/prescriptions")
def add_prescription(pid: str, body: PrescriptionIn, user=Depends(current_user)):
    if pid not in PATIENTS:
        raise HTTPException(status_code=404, detail="Patient not found")
    timestamp = datetime.now().strftime("%Y-%m-%d %H:%M")
    parts = [f"[{timestamp}]", body.medication]
    if body.dosage:       parts.append(body.dosage)
    if body.frequency:    parts.append(f"× {body.frequency}")
    if body.duration:     parts.append(f"for {body.duration}")
    if body.instructions: parts.append(f"— {body.instructions}")
    entry = "  ".join(parts)
    PRESCS[pid].append(entry)
    PATIENTS[pid].medical_record.add_prescription(entry)
    return {"message": "Prescription saved"}

class VisitNoteIn(BaseModel):
    note: str

@app.post("/patients/{pid}/notes")
def add_note(pid: str, body: VisitNoteIn, user=Depends(current_user)):
    if pid not in PATIENTS:
        raise HTTPException(status_code=404, detail="Patient not found")
    entry = f"[{datetime.now().strftime('%Y-%m-%d %H:%M')}] {body.note}"
    PATIENTS[pid].medical_record.add_visit(entry)
    return {"message": "Note saved"}

class AppointmentIn(BaseModel):
    patient_id: str
    date: str
    time: str
    reason: Optional[str] = "—"

@app.get("/appointments")
def list_appointments(user=Depends(current_user)):
    return APPTS

@app.post("/appointments")
def book_appointment(body: AppointmentIn, user=Depends(current_user)):
    if body.patient_id not in PATIENTS:
        raise HTTPException(status_code=404, detail="Patient not found")
    appt = {
        "appt_id": f"APT{len(APPTS)+1:03d}",
        "patient_id": body.patient_id,
        "patient_name": PATIENTS[body.patient_id].name,
        "date": body.date, "time": body.time,
        "reason": body.reason, "status": "Scheduled",
        "doctor_id": user["sub"],
    }
    APPTS.append(appt)
    return appt

@app.patch("/appointments/{appt_id}")
def update_appointment(appt_id: str, status: str, user=Depends(current_user)):
    for a in APPTS:
        if a["appt_id"] == appt_id:
            a["status"] = status
            return {"message": "Updated"}
    raise HTTPException(status_code=404, detail="Not found")

@app.get("/")
def root():
    return {"status": "HMS API running"}