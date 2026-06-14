from fastapi import FastAPI, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime, timedelta
from jose import JWTError, jwt
from passlib.context import CryptContext
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy import create_engine, Column, String, Float, DateTime, Boolean, Text, Integer
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker, Session
import json

from HMS import MedicalRecord, VitalSigns, RiskScorer, Alert, Account, Employee, Patient


# Database connection setup

DATABASE_URL = "sqlite:///./hms.db"
engine       = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(bind=engine)
Base         = declarative_base()


# Database table definitions

class DBPatient(Base):
    __tablename__ = "patients"
    patient_id        = Column(String, primary_key=True)
    name              = Column(String)
    phone             = Column(String, default="")
    email             = Column(String, default="")
    emergency_contact = Column(String, default="")
    id_type           = Column(String, default="")
    id_number         = Column(String, default="")
    diagnoses         = Column(Text, default="[]")
    prescriptions     = Column(Text, default="[]")
    visit_history     = Column(Text, default="[]")

class DBVital(Base):
    __tablename__ = "vitals"
    id           = Column(Integer, primary_key=True, autoincrement=True)
    patient_id   = Column(String)
    heart_rate   = Column(Float)
    bp_systolic  = Column(Float)
    bp_diastolic = Column(Float)
    oxygen_level = Column(Float)
    temperature  = Column(Float)
    timestamp    = Column(DateTime, default=datetime.utcnow)

class DBAlert(Base):
    __tablename__ = "alerts"
    alert_id     = Column(String, primary_key=True)
    patient_id   = Column(String)
    patient_name = Column(String)
    risk_level   = Column(String)
    flags        = Column(Text, default="[]")
    status       = Column(String, default="active")
    timestamp    = Column(DateTime, default=datetime.utcnow)

class DBAppointment(Base):
    __tablename__ = "appointments"
    appt_id      = Column(String, primary_key=True)
    patient_id   = Column(String)
    patient_name = Column(String)
    date         = Column(String)
    time         = Column(String)
    reason       = Column(String, default="")
    status       = Column(String, default="Scheduled")
    doctor_id    = Column(String, default="")

class DBDispense(Base):
    __tablename__ = "dispenses"
    dispense_id  = Column(String, primary_key=True)
    patient_id   = Column(String)
    patient_name = Column(String)
    prescription = Column(String)
    status       = Column(String, default="pending")
    dispensed_by = Column(String, default="")
    timestamp    = Column(DateTime, default=datetime.utcnow)

class DBMedicine(Base):
    __tablename__ = "medicines"
    medicine_id   = Column(String, primary_key=True)
    name          = Column(String)
    category      = Column(String, default="")
    stock_qty     = Column(Integer, default=0)
    unit          = Column(String, default="tablets")
    reorder_level = Column(Integer, default=10)
    last_updated  = Column(DateTime, default=datetime.utcnow)

class DBStaff(Base):
    __tablename__ = "staff"
    employee_id = Column(String, primary_key=True)
    role        = Column(String)
    hashed_pw   = Column(String)
    is_active   = Column(Boolean, default=True)

class DBBill(Base):
    __tablename__ = "bills"
    bill_id      = Column(String, primary_key=True)
    patient_id   = Column(String)
    patient_name = Column(String)
    appt_id      = Column(String, default="")
    consultation = Column(Float, default=0.0)
    medication   = Column(Float, default=0.0)
    tests        = Column(Float, default=0.0)
    other        = Column(Float, default=0.0)
    total        = Column(Float, default=0.0)
    status       = Column(String, default="unpaid")
    created_by   = Column(String, default="")
    timestamp    = Column(DateTime, default=datetime.utcnow)
    paid_at      = Column(DateTime, nullable=True)

class DBDischargeSummary(Base):
    __tablename__ = "discharge_summaries"
    summary_id    = Column(String, primary_key=True)
    patient_id    = Column(String)
    patient_name  = Column(String)
    appt_id       = Column(String, default="")
    doctor_id     = Column(String, default="")
    diagnoses     = Column(Text, default="[]")
    prescriptions = Column(Text, default="[]")
    test_results  = Column(Text, default="[]")
    notes         = Column(Text, default="")
    discharge_date = Column(DateTime, default=datetime.utcnow)

class DBAuditLog(Base):
    __tablename__ = "audit_log"
    log_id      = Column(Integer, primary_key=True, autoincrement=True)
    employee_id = Column(String)
    action      = Column(String)
    target      = Column(String, default="")
    detail      = Column(Text, default="")
    timestamp   = Column(DateTime, default=datetime.utcnow)

class DBNotificationLog(Base):
    __tablename__ = "notification_log"
    notif_id    = Column(Integer, primary_key=True, autoincrement=True)
    patient_id  = Column(String)
    patient_name = Column(String)
    notif_type  = Column(String)   # appointment_booked, appointment_completed, alert_triggered
    message     = Column(Text)
    channel     = Column(String, default="email")  # email / sms
    status      = Column(String, default="sent")   # simulated
    timestamp   = Column(DateTime, default=datetime.utcnow)

# Create all tables
Base.metadata.create_all(bind=engine)

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


# App initialisation and CORS config

app = FastAPI(title="Hospital Management System API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Auth config and helpers
# Accounts are kept in memory for now

SECRET_KEY  = "hms-dev-secret"
ALGORITHM   = "HS256"
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
bearer      = HTTPBearer()
SCORER      = RiskScorer("RS001")

DEFAULT_STAFF = [
    ("E001", "nurse123",  "Nurse"),
    ("E002", "doctor123", "Doctor"),
    ("E003", "recep123",  "Receptionist"),
    ("E004", "pharma123", "Pharmacist"),
    ("E005", "mgmt123",   "Management"),
]

def seed_staff():
    db = SessionLocal()
    try:
        if db.query(DBStaff).count() == 0:
            for eid, pwd, role in DEFAULT_STAFF:
                db.add(DBStaff(
                    employee_id=eid,
                    role=role,
                    hashed_pw=pwd_context.hash(pwd),
                    is_active=True,
                ))
            db.commit()
    finally:
        db.close()

seed_staff()

def create_token(data):
    payload = data.copy()
    payload["exp"] = datetime.utcnow() + timedelta(hours=8)
    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)

def current_user(creds: HTTPAuthorizationCredentials = Depends(bearer)):
    try:
        return jwt.decode(creds.credentials, SECRET_KEY, algorithms=[ALGORITHM])
    except JWTError:
        raise HTTPException(status_code=401, detail="Invalid token")


# Auth endpoints

class LoginRequest(BaseModel):
    employee_id: str
    password: str

@app.post("/auth/login")
def login(body: LoginRequest, db: Session = Depends(get_db)):
    acc = db.query(DBStaff).filter(DBStaff.employee_id == body.employee_id).first()
    if not acc:
        raise HTTPException(status_code=401, detail="Employee ID not found")
    if not acc.is_active:
        raise HTTPException(status_code=403, detail="Account deactivated")
    if not pwd_context.verify(body.password, acc.hashed_pw):
        raise HTTPException(status_code=401, detail="Incorrect password")
    token = create_token({"sub": acc.employee_id, "role": acc.role})
    return {"access_token": token, "role": acc.role, "employee_id": acc.employee_id}


# Staff account endpoints
# Management can view all accounts and toggle active/inactive

@app.get("/staff")
def list_staff(db: Session = Depends(get_db), user=Depends(current_user)):
    return [{
        "employee_id": s.employee_id,
        "role":        s.role,
        "active":      s.is_active,
    } for s in db.query(DBStaff).all()]

@app.patch("/staff/{eid}/toggle")
def toggle_staff(eid: str, db: Session = Depends(get_db), user=Depends(current_user)):
    if eid == user["sub"]:
        raise HTTPException(status_code=400, detail="You cannot deactivate your own account")
    acc = db.query(DBStaff).filter(DBStaff.employee_id == eid).first()
    if not acc:
        raise HTTPException(status_code=404, detail="Employee not found")
    acc.is_active = not acc.is_active
    db.commit()
    return {"employee_id": eid, "active": acc.is_active}


# Patient endpoints

class PatientIn(BaseModel):
    patient_id:        Optional[str] = None
    name:              str
    phone:             Optional[str] = ""
    email:             Optional[str] = ""
    emergency_contact: Optional[str] = ""
    id_type:           Optional[str] = ""
    id_number:         Optional[str] = ""

@app.get("/patients")
def list_patients(db: Session = Depends(get_db), user=Depends(current_user)):
    patients    = db.query(DBPatient).all()
    alerts      = db.query(DBAlert).filter(DBAlert.status == "active").all()
    active_pids = {a.patient_id for a in alerts}
    return [{
        "patient_id":    p.patient_id,
        "name":          p.name,
        "phone":         p.phone,
        "email":         p.email,
        "diagnoses":     len(json.loads(p.diagnoses)),
        "prescriptions": len(json.loads(p.prescriptions)),
        "has_alert":     p.patient_id in active_pids,
    } for p in patients]

@app.post("/patients")
def add_patient(body: PatientIn, db: Session = Depends(get_db), user=Depends(current_user)):
    if body.patient_id:
        pid = body.patient_id
        if db.query(DBPatient).filter(DBPatient.patient_id == pid).first():
            raise HTTPException(status_code=409, detail="Patient ID already exists")
    else:
        count = db.query(DBPatient).count()
        pid   = f"PAT{count+1:04d}"
        while db.query(DBPatient).filter(DBPatient.patient_id == pid).first():
            count += 1
            pid = f"PAT{count+1:04d}"
    patient = DBPatient(
        patient_id=pid, name=body.name, phone=body.phone,
        email=body.email, emergency_contact=body.emergency_contact,
        id_type=body.id_type, id_number=body.id_number,
    )
    db.add(patient)
    db.add(DBAuditLog(
        employee_id=user["sub"],
        action="patient_registered",
        target=pid,
        detail=f"New patient {body.name} registered with ID {pid}",
    ))
    db.add(DBNotificationLog(
        patient_id=pid,
        patient_name=body.name,
        notif_type="patient_registered",
        message=f"Welcome {body.name}. Your patient ID is {pid}. You have been registered at our hospital.",
        channel="email",
    ))
    db.commit()
    return {"message": f"Patient {body.name} registered", "patient_id": pid}

@app.get("/patients/{pid}")
def get_patient(pid: str, db: Session = Depends(get_db), user=Depends(current_user)):
    p = db.query(DBPatient).filter(DBPatient.patient_id == pid).first()
    if not p:
        raise HTTPException(status_code=404, detail="Patient not found")
    return {
        "patient_id":        p.patient_id,
        "name":              p.name,
        "phone":             p.phone,
        "email":             p.email,
        "emergency_contact": p.emergency_contact,
        "diagnoses":         json.loads(p.diagnoses),
        "prescriptions":     json.loads(p.prescriptions),
        "visit_history":     json.loads(p.visit_history),
    }


# Vitals endpoints

class VitalsIn(BaseModel):
    heart_rate:   float
    bp_systolic:  float
    bp_diastolic: float
    oxygen_level: float
    temperature:  float

@app.post("/patients/{pid}/vitals")
def add_vitals(pid: str, body: VitalsIn, db: Session = Depends(get_db), user=Depends(current_user)):
    p = db.query(DBPatient).filter(DBPatient.patient_id == pid).first()
    if not p:
        raise HTTPException(status_code=404, detail="Patient not found")

    vital = DBVital(
        patient_id=pid, heart_rate=body.heart_rate,
        bp_systolic=body.bp_systolic, bp_diastolic=body.bp_diastolic,
        oxygen_level=body.oxygen_level, temperature=body.temperature,
    )
    db.add(vital)

    # Run the vitals through the prediction pipeline
    record  = MedicalRecord(f"MR{pid}", pid)
    patient = Patient(pid, p.name, p.phone, p.email, p.emergency_contact, p.id_type, p.id_number, record)
    vs      = VitalSigns(f"VS{pid}", patient)
    vs.add_reading(body.heart_rate, body.bp_systolic, body.bp_diastolic, body.oxygen_level, body.temperature)
    risk_level, flags = SCORER.assess_patient(vs)

    # Only create an alert if risk is moderate or above
    if risk_level in ["Moderate", "High", "Critical"]:
        alert_count = db.query(DBAlert).count()
        alert = DBAlert(
            alert_id=f"ALT{alert_count+1:03d}",
            patient_id=pid, patient_name=p.name,
            risk_level=risk_level, flags=json.dumps(flags),
        )
        db.add(alert)

    db.commit()
    return {"message": "Vitals recorded", "risk_level": risk_level, "flags": flags}

@app.get("/patients/{pid}/vitals")
def get_vitals(pid: str, db: Session = Depends(get_db), user=Depends(current_user)):
    vitals = db.query(DBVital).filter(DBVital.patient_id == pid).all()
    return [{
        "heart_rate":               v.heart_rate,
        "blood_pressure_systolic":  v.bp_systolic,
        "blood_pressure_diastolic": v.bp_diastolic,
        "oxygen_level":             v.oxygen_level,
        "temperature":              v.temperature,
        "timestamp":                v.timestamp.isoformat(),
    } for v in vitals]


# Alert endpoints

@app.get("/alerts")
def list_alerts(db: Session = Depends(get_db), user=Depends(current_user)):
    alerts = db.query(DBAlert).all()
    return [{
        "alert_id":     a.alert_id,
        "patient_id":   a.patient_id,
        "patient_name": a.patient_name,
        "risk_level":   a.risk_level,
        "flags":        json.loads(a.flags),
        "status":       a.status,
        "timestamp":    a.timestamp.isoformat(),
    } for a in alerts]

@app.patch("/alerts/{alert_id}/acknowledge")
def acknowledge_alert(alert_id: str, db: Session = Depends(get_db), user=Depends(current_user)):
    a = db.query(DBAlert).filter(DBAlert.alert_id == alert_id).first()
    if not a:
        raise HTTPException(status_code=404, detail="Alert not found")
    a.status = "acknowledged"
    db.commit()
    return {"message": "Acknowledged"}

@app.patch("/alerts/{alert_id}/resolve")
def resolve_alert(alert_id: str, db: Session = Depends(get_db), user=Depends(current_user)):
    a = db.query(DBAlert).filter(DBAlert.alert_id == alert_id).first()
    if not a:
        raise HTTPException(status_code=404, detail="Alert not found")
    a.status = "resolved"
    db.commit()
    return {"message": "Resolved"}


# Diagnosis endpoints

class DiagnosisIn(BaseModel):
    condition: str
    notes:     Optional[str] = ""

@app.post("/patients/{pid}/diagnoses")
def add_diagnosis(pid: str, body: DiagnosisIn, db: Session = Depends(get_db), user=Depends(current_user)):
    p = db.query(DBPatient).filter(DBPatient.patient_id == pid).first()
    if not p:
        raise HTTPException(status_code=404, detail="Patient not found")
    timestamp = datetime.now().strftime("%Y-%m-%d %H:%M")
    entry     = f"[{timestamp}] {body.condition}"
    if body.notes:
        entry += f" — {body.notes}"
    diagnoses = json.loads(p.diagnoses)
    diagnoses.append(entry)
    p.diagnoses = json.dumps(diagnoses)
    db.commit()
    return {"message": "Diagnosis saved"}


# Prescription endpoints

class PrescriptionIn(BaseModel):
    medication:   str
    dosage:       Optional[str] = ""
    frequency:    Optional[str] = ""
    duration:     Optional[str] = ""
    instructions: Optional[str] = ""

@app.post("/patients/{pid}/prescriptions")
def add_prescription(pid: str, body: PrescriptionIn, db: Session = Depends(get_db), user=Depends(current_user)):
    p = db.query(DBPatient).filter(DBPatient.patient_id == pid).first()
    if not p:
        raise HTTPException(status_code=404, detail="Patient not found")
    timestamp = datetime.now().strftime("%Y-%m-%d %H:%M")
    parts     = [f"[{timestamp}]", body.medication]
    if body.dosage:       parts.append(body.dosage)
    if body.frequency:    parts.append(f"x {body.frequency}")
    if body.duration:     parts.append(f"for {body.duration}")
    if body.instructions: parts.append(f"— {body.instructions}")
    entry         = "  ".join(parts)
    prescriptions = json.loads(p.prescriptions)
    prescriptions.append(entry)
    p.prescriptions = json.dumps(prescriptions)

    # Auto create a dispense record for the pharmacist
    dispense_count = db.query(DBDispense).count()
    dispense = DBDispense(
        dispense_id=f"DSP{dispense_count+1:03d}",
        patient_id=pid,
        patient_name=p.name,
        prescription=entry,
        status="pending",
    )
    db.add(dispense)
    db.commit()
    return {"message": "Prescription saved"}


# Visit notes endpoints

class VisitNoteIn(BaseModel):
    note: str

@app.post("/patients/{pid}/notes")
def add_note(pid: str, body: VisitNoteIn, db: Session = Depends(get_db), user=Depends(current_user)):
    p = db.query(DBPatient).filter(DBPatient.patient_id == pid).first()
    if not p:
        raise HTTPException(status_code=404, detail="Patient not found")
    entry         = f"[{datetime.now().strftime('%Y-%m-%d %H:%M')}] {body.note}"
    visit_history = json.loads(p.visit_history)
    visit_history.append(entry)
    p.visit_history = json.dumps(visit_history)
    db.commit()
    return {"message": "Note saved"}


# Appointment endpoints

class AppointmentIn(BaseModel):
    patient_id: str
    date:       str
    time:       str
    reason:     Optional[str] = ""
    doctor_id:  Optional[str] = ""

@app.get("/appointments")
def list_appointments(db: Session = Depends(get_db), user=Depends(current_user)):
    return [{
        "appt_id":      a.appt_id,
        "patient_id":   a.patient_id,
        "patient_name": a.patient_name,
        "date":         a.date,
        "time":         a.time,
        "reason":       a.reason,
        "status":       a.status,
        "doctor_id":    a.doctor_id,
    } for a in db.query(DBAppointment).all()]

@app.post("/appointments")
def book_appointment(body: AppointmentIn, db: Session = Depends(get_db), user=Depends(current_user)):
    p = db.query(DBPatient).filter(DBPatient.patient_id == body.patient_id).first()
    if not p:
        raise HTTPException(status_code=404, detail="Patient not found")
    count = db.query(DBAppointment).count()
    appt  = DBAppointment(
        appt_id=f"APT{count+1:03d}",
        patient_id=body.patient_id,
        patient_name=p.name,
        date=body.date,
        time=body.time,
        reason=body.reason,
        doctor_id=body.doctor_id,
    )
    db.add(appt)
    db.add(DBAuditLog(
        employee_id=user["sub"],
        action="appointment_booked",
        target=appt.appt_id,
        detail=f"Appointment booked for patient {p.name} on {body.date} at {body.time}",
    ))
    db.add(DBNotificationLog(
        patient_id=body.patient_id,
        patient_name=p.name,
        notif_type="appointment_booked",
        message=f"Dear {p.name}, your appointment has been confirmed for {body.date} at {body.time}. Reason: {body.reason or 'General consultation'}.",
        channel="email",
    ))
    db.commit()
    return {"message": "Appointment booked", "appt_id": appt.appt_id}

@app.patch("/appointments/{appt_id}")
def update_appointment(appt_id: str, status: str, db: Session = Depends(get_db), user=Depends(current_user)):
    a = db.query(DBAppointment).filter(DBAppointment.appt_id == appt_id).first()
    if not a:
        raise HTTPException(status_code=404, detail="Appointment not found")
    a.status = status
    db.commit()

    # Audit log
    db.add(DBAuditLog(
        employee_id=user["sub"],
        action="appointment_status_update",
        target=appt_id,
        detail=f"Status changed to {status} for patient {a.patient_name}",
    ))

    # On completion — generate discharge summary + notification
    if status == "Completed":
        p = db.query(DBPatient).filter(DBPatient.patient_id == a.patient_id).first()
        # Gather latest records
        diags  = db.query(DBDiagnosis).filter(DBDiagnosis.patient_id == a.patient_id).order_by(DBDiagnosis.timestamp.desc()).limit(5).all()
        rxs    = db.query(DBPrescription).filter(DBPrescription.patient_id == a.patient_id).order_by(DBPrescription.timestamp.desc()).limit(5).all()
        tests  = db.query(DBTestResult).filter(DBTestResult.patient_id == a.patient_id).order_by(DBTestResult.timestamp.desc()).limit(5).all()

        count  = db.query(DBDischargeSummary).count()
        summary = DBDischargeSummary(
            summary_id=f"DS{count+1:04d}",
            patient_id=a.patient_id,
            patient_name=a.patient_name,
            appt_id=appt_id,
            doctor_id=user["sub"],
            diagnoses=json.dumps([{"condition": d.condition, "notes": d.notes, "date": d.timestamp.strftime("%Y-%m-%d")} for d in diags]),
            prescriptions=json.dumps([{"medication": r.medication, "dosage": r.dosage, "frequency": r.frequency, "duration": r.duration} for r in rxs]),
            test_results=json.dumps([{"test": t.test_name, "result": t.result, "notes": t.notes} for t in tests]),
            notes=f"Discharged by {user['sub']} on {datetime.utcnow().strftime('%Y-%m-%d')}.",
        )
        db.add(summary)

        # Simulated notification
        db.add(DBNotificationLog(
            patient_id=a.patient_id,
            patient_name=a.patient_name,
            notif_type="appointment_completed",
            message=f"Dear {a.patient_name}, your appointment {appt_id} has been completed. A discharge summary has been prepared. Please collect any prescriptions from the pharmacy.",
            channel="email",
        ))

    db.commit()
    return {"message": "Updated"}


# Dispense endpoints

@app.get("/dispenses")
def list_dispenses(db: Session = Depends(get_db), user=Depends(current_user)):
    return [{
        "dispense_id":  d.dispense_id,
        "patient_id":   d.patient_id,
        "patient_name": d.patient_name,
        "prescription": d.prescription,
        "status":       d.status,
        "dispensed_by": d.dispensed_by,
        "timestamp":    d.timestamp.isoformat(),
    } for d in db.query(DBDispense).all()]

@app.patch("/dispenses/{dispense_id}/dispense")
def dispense_prescription(dispense_id: str, db: Session = Depends(get_db), user=Depends(current_user)):
    d = db.query(DBDispense).filter(DBDispense.dispense_id == dispense_id).first()
    if not d:
        raise HTTPException(status_code=404, detail="Dispense record not found")
    if d.status == "dispensed":
        raise HTTPException(status_code=400, detail="Already dispensed")
    d.status       = "dispensed"
    d.dispensed_by = user["sub"]
    d.timestamp    = datetime.utcnow()
    db.commit()
    return {"message": "Dispensed"}


# Medicine stock endpoints

class MedicineIn(BaseModel):
    medicine_id:   str
    name:          str
    category:      Optional[str] = ""
    stock_qty:     int
    unit:          Optional[str] = "tablets"
    reorder_level: Optional[int] = 10

class StockUpdateIn(BaseModel):
    quantity: int

@app.get("/medicines")
def list_medicines(db: Session = Depends(get_db), user=Depends(current_user)):
    return [{
        "medicine_id":  m.medicine_id,
        "name":         m.name,
        "category":     m.category,
        "stock_qty":    m.stock_qty,
        "unit":         m.unit,
        "reorder_level": m.reorder_level,
        "low_stock":    m.stock_qty <= m.reorder_level,
        "last_updated": m.last_updated.isoformat(),
    } for m in db.query(DBMedicine).all()]

@app.post("/medicines")
def add_medicine(body: MedicineIn, db: Session = Depends(get_db), user=Depends(current_user)):
    if db.query(DBMedicine).filter(DBMedicine.medicine_id == body.medicine_id).first():
        raise HTTPException(status_code=409, detail="Medicine ID already exists")
    med = DBMedicine(
        medicine_id=body.medicine_id,
        name=body.name,
        category=body.category,
        stock_qty=body.stock_qty,
        unit=body.unit,
        reorder_level=body.reorder_level,
    )
    db.add(med)
    db.commit()
    return {"message": f"{body.name} added to inventory"}

@app.patch("/medicines/{medicine_id}/stock")
def update_stock(medicine_id: str, body: StockUpdateIn, db: Session = Depends(get_db), user=Depends(current_user)):
    m = db.query(DBMedicine).filter(DBMedicine.medicine_id == medicine_id).first()
    if not m:
        raise HTTPException(status_code=404, detail="Medicine not found")
    new_qty = m.stock_qty + body.quantity
    if new_qty < 0:
        raise HTTPException(status_code=400, detail="Stock cannot go below zero")
    m.stock_qty    = new_qty
    m.last_updated = datetime.utcnow()
    db.commit()
    return {"message": "Stock updated", "new_qty": new_qty}


# Billing endpoints

class BillIn(BaseModel):
    patient_id:   str
    appt_id:      Optional[str] = ""
    consultation: Optional[float] = 0.0
    medication:   Optional[float] = 0.0
    tests:        Optional[float] = 0.0
    other:        Optional[float] = 0.0

@app.get("/bills")
def list_bills(db: Session = Depends(get_db), user=Depends(current_user)):
    return [{
        "bill_id":      b.bill_id,
        "patient_id":   b.patient_id,
        "patient_name": b.patient_name,
        "appt_id":      b.appt_id,
        "consultation": b.consultation,
        "medication":   b.medication,
        "tests":        b.tests,
        "other":        b.other,
        "total":        b.total,
        "status":       b.status,
        "created_by":   b.created_by,
        "timestamp":    b.timestamp.isoformat(),
        "paid_at":      b.paid_at.isoformat() if b.paid_at else None,
    } for b in db.query(DBBill).order_by(DBBill.timestamp.desc()).all()]

@app.get("/bills/{patient_id}/patient")
def get_patient_bills(patient_id: str, db: Session = Depends(get_db), user=Depends(current_user)):
    bills = db.query(DBBill).filter(DBBill.patient_id == patient_id).order_by(DBBill.timestamp.desc()).all()
    return [{
        "bill_id":      b.bill_id,
        "patient_id":   b.patient_id,
        "patient_name": b.patient_name,
        "appt_id":      b.appt_id,
        "consultation": b.consultation,
        "medication":   b.medication,
        "tests":        b.tests,
        "other":        b.other,
        "total":        b.total,
        "status":       b.status,
        "created_by":   b.created_by,
        "timestamp":    b.timestamp.isoformat(),
        "paid_at":      b.paid_at.isoformat() if b.paid_at else None,
    } for b in bills]

@app.post("/bills")
def create_bill(body: BillIn, db: Session = Depends(get_db), user=Depends(current_user)):
    p = db.query(DBPatient).filter(DBPatient.patient_id == body.patient_id).first()
    if not p:
        raise HTTPException(status_code=404, detail="Patient not found")
    total = round(body.consultation + body.medication + body.tests + body.other, 2)
    count = db.query(DBBill).count()
    bill  = DBBill(
        bill_id=f"BILL{count+1:04d}",
        patient_id=body.patient_id,
        patient_name=p.name,
        appt_id=body.appt_id,
        consultation=body.consultation,
        medication=body.medication,
        tests=body.tests,
        other=body.other,
        total=total,
        status="unpaid",
        created_by=user["sub"],
    )
    db.add(bill)
    db.commit()
    return {"message": "Bill created", "bill_id": bill.bill_id, "total": total}

@app.patch("/bills/{bill_id}/pay")
def mark_bill_paid(bill_id: str, db: Session = Depends(get_db), user=Depends(current_user)):
    b = db.query(DBBill).filter(DBBill.bill_id == bill_id).first()
    if not b:
        raise HTTPException(status_code=404, detail="Bill not found")
    if b.status == "paid":
        raise HTTPException(status_code=400, detail="Bill already paid")
    b.status  = "paid"
    b.paid_at = datetime.utcnow()
    db.add(DBAuditLog(
        employee_id=user["sub"],
        action="bill_paid",
        target=bill_id,
        detail=f"Bill {bill_id} marked as paid for patient {b.patient_name}. Total: ${b.total}",
    ))
    db.commit()
    return {"message": "Payment recorded", "bill_id": bill_id, "paid_at": b.paid_at.isoformat()}


# Discharge summary endpoints

@app.get("/discharge-summaries")
def list_discharge_summaries(db: Session = Depends(get_db), user=Depends(current_user)):
    summaries = db.query(DBDischargeSummary).order_by(DBDischargeSummary.discharge_date.desc()).all()
    return [{
        "summary_id":    s.summary_id,
        "patient_id":    s.patient_id,
        "patient_name":  s.patient_name,
        "appt_id":       s.appt_id,
        "doctor_id":     s.doctor_id,
        "diagnoses":     json.loads(s.diagnoses),
        "prescriptions": json.loads(s.prescriptions),
        "test_results":  json.loads(s.test_results),
        "notes":         s.notes,
        "discharge_date": s.discharge_date.isoformat(),
    } for s in summaries]

@app.get("/discharge-summaries/{patient_id}/patient")
def get_patient_discharge_summaries(patient_id: str, db: Session = Depends(get_db), user=Depends(current_user)):
    summaries = db.query(DBDischargeSummary).filter(DBDischargeSummary.patient_id == patient_id).order_by(DBDischargeSummary.discharge_date.desc()).all()
    return [{
        "summary_id":    s.summary_id,
        "patient_id":    s.patient_id,
        "patient_name":  s.patient_name,
        "appt_id":       s.appt_id,
        "doctor_id":     s.doctor_id,
        "diagnoses":     json.loads(s.diagnoses),
        "prescriptions": json.loads(s.prescriptions),
        "test_results":  json.loads(s.test_results),
        "notes":         s.notes,
        "discharge_date": s.discharge_date.isoformat(),
    } for s in summaries]


# Audit log endpoints

@app.get("/audit-log")
def get_audit_log(db: Session = Depends(get_db), user=Depends(current_user)):
    logs = db.query(DBAuditLog).order_by(DBAuditLog.timestamp.desc()).limit(200).all()
    return [{
        "log_id":      l.log_id,
        "employee_id": l.employee_id,
        "action":      l.action,
        "target":      l.target,
        "detail":      l.detail,
        "timestamp":   l.timestamp.isoformat(),
    } for l in logs]


# Notification log endpoints

@app.get("/notifications")
def get_notifications(db: Session = Depends(get_db), user=Depends(current_user)):
    notifs = db.query(DBNotificationLog).order_by(DBNotificationLog.timestamp.desc()).limit(200).all()
    return [{
        "notif_id":     n.notif_id,
        "patient_id":   n.patient_id,
        "patient_name": n.patient_name,
        "notif_type":   n.notif_type,
        "message":      n.message,
        "channel":      n.channel,
        "status":       n.status,
        "timestamp":    n.timestamp.isoformat(),
    } for n in notifs]


# Password change endpoint

class PasswordChangeIn(BaseModel):
    current_password: str
    new_password:     str

@app.post("/auth/change-password")
def change_password(body: PasswordChangeIn, db: Session = Depends(get_db), user=Depends(current_user)):
    acc = db.query(DBStaff).filter(DBStaff.employee_id == user["sub"]).first()
    if not acc:
        raise HTTPException(status_code=404, detail="Account not found")
    if not pwd_context.verify(body.current_password, acc.hashed_pw):
        raise HTTPException(status_code=401, detail="Current password is incorrect")
    if len(body.new_password) < 6:
        raise HTTPException(status_code=400, detail="New password must be at least 6 characters")
    acc.hashed_pw = pwd_context.hash(body.new_password)
    db.add(DBAuditLog(
        employee_id=user["sub"],
        action="password_changed",
        target=user["sub"],
        detail=f"Password changed by {user['sub']}",
    ))
    db.commit()
    return {"message": "Password changed successfully"}


# Health check

@app.get("/")
def root():
    return {"status": "HMS API running"}