from fastapi import FastAPI, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime, timedelta
from jose import JWTError, jwt
import bcrypt
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy import create_engine, Column, String, Float, DateTime, Boolean, Text, Integer
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker, Session
import json
import os
from dotenv import load_dotenv
from openai import OpenAI

load_dotenv()

from HMS import MedicalRecord, VitalSigns, RiskScorer, Alert, Account, Employee, Patient, predict_complications

_openai_client = OpenAI(api_key=os.getenv("OPENAI_API_KEY")) if os.getenv("OPENAI_API_KEY") else None


# Database connection setup

DATABASE_URL = os.environ.get("DATABASE_URL", "sqlite:///./hms.db")

# PostgreSQL from Render uses the postgres:// scheme — SQLAlchemy needs postgresql://
if DATABASE_URL.startswith("postgres://"):
    DATABASE_URL = DATABASE_URL.replace("postgres://", "postgresql://", 1)

if DATABASE_URL.startswith("sqlite"):
    engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})
else:
    engine = create_engine(DATABASE_URL)

SessionLocal = sessionmaker(bind=engine)
Base         = declarative_base()


# Database table definitions

class DBPatient(Base):
    __tablename__ = "patients"
    patient_id        = Column(String, primary_key=True)
    name              = Column(String)
    age               = Column(Integer, default=0)
    gender            = Column(String, default="")
    blood_type        = Column(String, default="")
    phone             = Column(String, default="")
    email             = Column(String, default="")
    emergency_contact = Column(String, default="")
    id_type           = Column(String, default="")
    id_number         = Column(String, default="")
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
    predicted_complications = Column(Text, default="[]")
    status       = Column(String, default="active")
    timestamp    = Column(DateTime, default=datetime.utcnow)

class DBDiagnosis(Base):
    __tablename__ = "diagnoses"
    diagnosis_id = Column(Integer, primary_key=True, autoincrement=True)
    patient_id   = Column(String)
    condition    = Column(String)
    notes        = Column(Text, default="")
    doctor_id    = Column(String, default="")
    timestamp    = Column(DateTime, default=datetime.utcnow)

class DBPrescription(Base):
    __tablename__ = "prescriptions"
    prescription_id = Column(Integer, primary_key=True, autoincrement=True)
    patient_id      = Column(String)
    medication      = Column(String)
    dosage          = Column(String, default="")
    frequency       = Column(String, default="")
    duration        = Column(String, default="")
    instructions    = Column(String, default="")
    doctor_id       = Column(String, default="")
    timestamp       = Column(DateTime, default=datetime.utcnow)

class DBTestResult(Base):
    __tablename__ = "test_results"
    result_id  = Column(Integer, primary_key=True, autoincrement=True)
    patient_id = Column(String)
    test_name  = Column(String, default="General")
    result     = Column(String)
    notes      = Column(Text, default="")
    doctor_id  = Column(String, default="")
    timestamp  = Column(DateTime, default=datetime.utcnow)

class DBAppointment(Base):
    __tablename__ = "appointments"
    appt_id        = Column(String, primary_key=True)
    patient_id     = Column(String)
    patient_name   = Column(String)
    date           = Column(String)
    time           = Column(String)
    reason         = Column(String, default="")
    status         = Column(String, default="Scheduled")
    doctor_id      = Column(String, default="")
    admission_type = Column(String, default="Elective")
    discharge_date = Column(String, default="")
    room_number    = Column(String, default="")

class DBDispense(Base):
    __tablename__ = "dispenses"
    dispense_id     = Column(String, primary_key=True)
    patient_id      = Column(String)
    patient_name    = Column(String)
    prescription_id = Column(Integer, default=0)
    prescription    = Column(String)
    status          = Column(String, default="pending")
    dispensed_by    = Column(String, default="")
    timestamp       = Column(DateTime, default=datetime.utcnow)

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
    name        = Column(String, default="")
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

class DBPrediction(Base):
    __tablename__ = "predictions"
    prediction_id = Column(Integer, primary_key=True, autoincrement=True)
    patient_id    = Column(String)
    complications = Column(Text, default="[]")
    timestamp     = Column(DateTime, default=datetime.utcnow)

# Create all tables
Base.metadata.create_all(bind=engine)

# create_all only creates missing tables — it does not add columns to
# tables that already existed before this column was introduced.
try:
    from sqlalchemy import text as _text
    with engine.connect() as _conn:
        _conn.execute(_text("ALTER TABLE alerts ADD COLUMN predicted_complications TEXT DEFAULT '[]'"))
        _conn.commit()
except Exception:
    pass  # Column already exists

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


# App initialisation and CORS config

app = FastAPI(title="Hospital Management System API")

_allowed_origins = ["http://localhost:5173", "http://localhost:4173"]
_frontend_url = os.environ.get("FRONTEND_URL", "")
if _frontend_url:
    _allowed_origins.append(_frontend_url)

app.add_middleware(
    CORSMiddleware,
    allow_origins=_allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Auth config and helpers
# Accounts are kept in memory for now

SECRET_KEY  = "hms-dev-secret"
ALGORITHM   = "HS256"
def hash_password(pwd):
    return bcrypt.hashpw(pwd[:72].encode(), bcrypt.gensalt()).decode()

def verify_password(plain, hashed):
    return bcrypt.checkpw(plain[:72].encode(), hashed.encode())
bearer      = HTTPBearer()
SCORER      = RiskScorer("RS001")

DEFAULT_STAFF = [
    ("E001", "nurse123",  "Nurse",          "Sarah Chen"),
    ("E002", "doctor123", "Doctor",         "Dr. James Wilson"),
    ("E003", "recep123",  "Receptionist",   "Maria Rodriguez"),
    ("E004", "pharma123", "Pharmacist",     "David Park"),
    ("E005", "mgmt123",   "Management",     "Linda Thompson"),
]

def seed_staff():
    from sqlalchemy import text
    # Add name column to existing DB if missing
    try:
        with engine.connect() as conn:
            conn.execute(text("ALTER TABLE staff ADD COLUMN name TEXT DEFAULT ''"))
            conn.commit()
    except Exception:
        pass  # Column already exists

    db = SessionLocal()
    try:
        if db.query(DBStaff).count() == 0:
            for eid, pwd, role, name in DEFAULT_STAFF:
                db.add(DBStaff(
                    employee_id=eid, name=name,
                    role=role, hashed_pw=hash_password(pwd), is_active=True,
                ))
            db.commit()
        else:
            # Backfill names for existing accounts
            for eid, pwd, role, name in DEFAULT_STAFF:
                acc = db.query(DBStaff).filter(DBStaff.employee_id == eid).first()
                if acc and not acc.name:
                    acc.name = name
            db.commit()
    finally:
        db.close()

seed_staff()

SEED_MEDICINES = [
    ("MED001","Paracetamol",         "Analgesic",               250,"tablets",  30),
    ("MED002","Ibuprofen",           "Anti-inflammatory",        180,"tablets",  25),
    ("MED003","Aspirin",             "Antiplatelet",             150,"tablets",  20),
    ("MED004","Penicillin",          "Antibiotic",                80,"capsules", 15),
    ("MED005","Metformin",           "Antidiabetic",             200,"tablets",  30),
    ("MED006","Amoxicillin",         "Antibiotic",               120,"capsules", 20),
    ("MED007","Omeprazole",          "Antacid",                   90,"capsules", 15),
    ("MED008","Atorvastatin",        "Statin",                    70,"tablets",  15),
    ("MED009","Lisinopril",          "ACE Inhibitor",             60,"tablets",  10),
    ("MED010","Amlodipine",          "Calcium Channel Blocker",   55,"tablets",  10),
    ("MED011","Metoprolol",          "Beta Blocker",              45,"tablets",  10),
    ("MED012","Gabapentin",          "Anticonvulsant",            40,"capsules", 10),
    ("MED013","Sertraline",          "Antidepressant",            35,"tablets",   8),
    ("MED014","Losartan",            "ARB",                       30,"tablets",   8),
    ("MED015","Salbutamol",          "Bronchodilator",            25,"ml",        5),
    ("MED016","Prednisone",          "Corticosteroid",            20,"tablets",   5),
    ("MED017","Hydrochlorothiazide", "Diuretic",                  50,"tablets",  10),
    ("MED018","Simvastatin",         "Statin",                     8,"tablets",  10),
    ("MED019","Levothyroxine",       "Thyroid Hormone",           15,"tablets",  15),
    ("MED020","Warfarin",            "Anticoagulant",              3,"tablets",  10),
    ("MED021","Morphine",            "Opioid Analgesic",          10,"ml",        8),
    ("MED022","Insulin Glargine",    "Insulin",                   12,"vials",    10),
    ("MED023","Doxycycline",         "Antibiotic",                60,"capsules", 12),
    ("MED024","Cetirizine",          "Antihistamine",             90,"tablets",  15),
    ("MED025","Ondansetron",         "Antiemetic",                45,"tablets",  10),
]

def seed_medicines():
    db = SessionLocal()
    try:
        if db.query(DBMedicine).count() == 0:
            for mid, name, cat, qty, unit, reorder in SEED_MEDICINES:
                db.add(DBMedicine(medicine_id=mid, name=name, category=cat,
                                  stock_qty=qty, unit=unit, reorder_level=reorder))
            db.commit()
    finally:
        db.close()

seed_medicines()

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
    if not verify_password(body.password, acc.hashed_pw):
        raise HTTPException(status_code=401, detail="Incorrect password")
    token = create_token({"sub": acc.employee_id, "role": acc.role})
    return {"access_token": token, "role": acc.role, "employee_id": acc.employee_id, "name": acc.name or ""}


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
    age:               Optional[int] = 0
    gender:            Optional[str] = ""
    blood_type:        Optional[str] = ""
    phone:             Optional[str] = ""
    email:             Optional[str] = ""
    emergency_contact: Optional[str] = ""
    id_type:           Optional[str] = ""
    id_number:         Optional[str] = ""

@app.get("/patients")
def list_patients(db: Session = Depends(get_db), user=Depends(current_user)):
    from sqlalchemy import func

    patients = db.query(DBPatient).all()

    # Single grouped query instead of looping per patient (avoids N+1 queries)
    diag_counts = dict(db.query(DBDiagnosis.patient_id, func.count()).group_by(DBDiagnosis.patient_id).all())
    rx_counts   = dict(db.query(DBPrescription.patient_id, func.count()).group_by(DBPrescription.patient_id).all())

    alerts      = db.query(DBAlert.patient_id).filter(DBAlert.status == "active").all()
    active_pids = {a[0] for a in alerts}

    # Latest predicted complications per patient (rows ordered newest-first, keep first seen)
    latest_predictions = {}
    for pr in db.query(DBPrediction).order_by(DBPrediction.timestamp.desc()).all():
        if pr.patient_id not in latest_predictions:
            latest_predictions[pr.patient_id] = json.loads(pr.complications)

    return [{
        "patient_id":    p.patient_id,
        "name":          p.name,
        "age":           p.age,
        "gender":        p.gender,
        "blood_type":    p.blood_type,
        "phone":         p.phone,
        "email":         p.email,
        "diagnoses":     diag_counts.get(p.patient_id, 0),
        "prescriptions": rx_counts.get(p.patient_id, 0),
        "has_alert":     p.patient_id in active_pids,
        "predicted_complications": latest_predictions.get(p.patient_id, []),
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
        patient_id=pid, name=body.name,
        age=body.age, gender=body.gender, blood_type=body.blood_type,
        phone=body.phone, email=body.email, emergency_contact=body.emergency_contact,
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

    diagnoses     = db.query(DBDiagnosis).filter(DBDiagnosis.patient_id == pid).all()
    prescriptions = db.query(DBPrescription).filter(DBPrescription.patient_id == pid).all()
    test_results  = db.query(DBTestResult).filter(DBTestResult.patient_id == pid).all()
    predictions   = db.query(DBPrediction).filter(DBPrediction.patient_id == pid).order_by(DBPrediction.timestamp.desc()).first()

    return {
        "patient_id":        p.patient_id,
        "name":              p.name,
        "age":               p.age,
        "gender":            p.gender,
        "blood_type":        p.blood_type,
        "phone":             p.phone,
        "email":             p.email,
        "emergency_contact": p.emergency_contact,
        "visit_history":     json.loads(p.visit_history),
        "predicted_complications": json.loads(predictions.complications) if predictions else [],
        "diagnoses": [{
            "diagnosis_id": d.diagnosis_id,
            "condition":    d.condition,
            "notes":        d.notes,
            "doctor_id":    d.doctor_id,
            "timestamp":    d.timestamp.isoformat(),
        } for d in diagnoses],
        "prescriptions": [{
            "prescription_id": rx.prescription_id,
            "medication":      rx.medication,
            "dosage":          rx.dosage,
            "frequency":       rx.frequency,
            "duration":        rx.duration,
            "instructions":    rx.instructions,
            "doctor_id":       rx.doctor_id,
            "timestamp":       rx.timestamp.isoformat(),
        } for rx in prescriptions],
        "test_results": [{
            "result_id":  r.result_id,
            "test_name":  r.test_name,
            "result":     r.result,
            "notes":      r.notes,
            "doctor_id":  r.doctor_id,
            "timestamp":  r.timestamp.isoformat(),
        } for r in test_results],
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
    complications = predict_complications(vs.get_latest_reading(), flags)
    db.add(DBPrediction(patient_id=pid, complications=json.dumps(complications)))

    # Only create an alert if risk is moderate or above
    if risk_level in ["Moderate", "High", "Critical"]:
        alert_count = db.query(DBAlert).count()
        alert = DBAlert(
            alert_id=f"ALT{alert_count+1:03d}",
            patient_id=pid, patient_name=p.name,
            risk_level=risk_level, flags=json.dumps(flags),
            predicted_complications=json.dumps(complications),
        )
        db.add(alert)

    db.commit()
    return {"message": "Vitals recorded", "risk_level": risk_level, "flags": flags, "predicted_complications": complications}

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
        "predicted_complications": json.loads(a.predicted_complications),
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
    diagnosis = DBDiagnosis(
        patient_id=pid,
        condition=body.condition,
        notes=body.notes,
        doctor_id=user["sub"],
    )
    db.add(diagnosis)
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

    rx = DBPrescription(
        patient_id=pid,
        medication=body.medication,
        dosage=body.dosage,
        frequency=body.frequency,
        duration=body.duration,
        instructions=body.instructions,
        doctor_id=user["sub"],
    )
    db.add(rx)
    db.flush()

    summary = f"{body.medication}"
    if body.dosage:    summary += f" {body.dosage}"
    if body.frequency: summary += f" x {body.frequency}"
    if body.duration:  summary += f" for {body.duration}"

    # Auto create a dispense record for the pharmacist
    dispense_count = db.query(DBDispense).count()
    dispense = DBDispense(
        dispense_id=f"DSP{dispense_count+1:03d}",
        patient_id=pid,
        patient_name=p.name,
        prescription_id=rx.prescription_id,
        prescription=summary,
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

@app.get("/dispenses/{dispense_id}/stock-check")
def check_dispense_stock(dispense_id: str, db: Session = Depends(get_db), user=Depends(current_user)):
    d = db.query(DBDispense).filter(DBDispense.dispense_id == dispense_id).first()
    if not d:
        raise HTTPException(status_code=404, detail="Dispense record not found")

    # Extract medication name from prescription string: "[DATE] MedName — ..."
    text = d.prescription
    med_name = ""
    try:
        after_bracket = text.split("] ", 1)[1] if "] " in text else text
        med_name = after_bracket.split(" —")[0].split("  ")[0].strip()
    except Exception:
        med_name = text

    medicines = db.query(DBMedicine).all()
    match = None
    for m in medicines:
        if m.name.lower() in med_name.lower() or med_name.lower() in m.name.lower():
            match = m
            break

    if not match:
        return {"status": "not_found", "medicine": med_name, "qty": 0, "reorder_level": 0}
    if match.stock_qty == 0:
        return {"status": "out_of_stock", "medicine": match.name, "qty": 0, "reorder_level": match.reorder_level}
    if match.stock_qty <= match.reorder_level:
        return {"status": "low_stock", "medicine": match.name, "qty": match.stock_qty, "reorder_level": match.reorder_level}
    return {"status": "ok", "medicine": match.name, "qty": match.stock_qty, "reorder_level": match.reorder_level}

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
    if not verify_password(body.current_password, acc.hashed_pw):
        raise HTTPException(status_code=401, detail="Current password is incorrect")
    if len(body.new_password) < 6:
        raise HTTPException(status_code=400, detail="New password must be at least 6 characters")
    acc.hashed_pw = hash_password(body.new_password)
    db.add(DBAuditLog(
        employee_id=user["sub"],
        action="password_changed",
        target=user["sub"],
        detail=f"Password changed by {user['sub']}",
    ))
    db.commit()
    return {"message": "Password changed successfully"}


# Stats endpoint — computes all dashboard counts in one DB round trip
# Used by Management Overview and Reports so they don't have to fetch full arrays

@app.get("/stats")
def get_stats(db: Session = Depends(get_db), user=Depends(current_user)):
    from sqlalchemy import func, case

    def count(model, condition=None):
        q = db.query(func.count()).select_from(model)
        return (q.filter(condition).scalar() if condition is not None else q.scalar()) or 0

    paid_revenue = db.query(func.sum(DBBill.total)).filter(DBBill.status == "paid").scalar() or 0.0
    outstanding  = db.query(func.sum(DBBill.total)).filter(DBBill.status == "unpaid").scalar() or 0.0

    # Alert risk breakdown
    risk_rows = db.query(DBAlert.risk_level, func.count()).filter(DBAlert.status == "active").group_by(DBAlert.risk_level).all()
    risk_breakdown = {r: c for r, c in risk_rows}

    # Appointment status breakdown
    appt_rows = db.query(DBAppointment.status, func.count()).group_by(DBAppointment.status).all()
    appt_breakdown = {s: c for s, c in appt_rows}

    # Top 5 doctors by appointment count
    doctor_rows = (
        db.query(DBAppointment.doctor_id, func.count().label("cnt"))
        .filter(DBAppointment.doctor_id != "")
        .group_by(DBAppointment.doctor_id)
        .order_by(func.count().desc())
        .limit(5)
        .all()
    )

    # Medicine stock status
    low_stock_rows = db.query(DBMedicine.name, DBMedicine.stock_qty, DBMedicine.reorder_level, DBMedicine.unit).all()
    medicines_list = [
        {"name": m.name, "stock_qty": m.stock_qty, "reorder_level": m.reorder_level,
         "unit": m.unit, "low_stock": m.stock_qty <= m.reorder_level}
        for m in low_stock_rows
    ]

    return {
        "patients":          count(DBPatient),
        "active_alerts":     count(DBAlert, DBAlert.status == "active"),
        "total_alerts":      count(DBAlert),
        "scheduled_appts":   appt_breakdown.get("Scheduled", 0),
        "completed_appts":   appt_breakdown.get("Completed", 0),
        "cancelled_appts":   appt_breakdown.get("Cancelled", 0),
        "pending_appts":     appt_breakdown.get("Pending", 0),
        "total_appts":       sum(appt_breakdown.values()),
        "pending_dispenses": count(DBDispense, DBDispense.status == "pending"),
        "dispensed_count":   count(DBDispense, DBDispense.status == "dispensed"),
        "total_dispenses":   count(DBDispense),
        "low_stock_count":   sum(1 for m in medicines_list if m["low_stock"]),
        "total_medicines":   len(medicines_list),
        "medicines":         medicines_list,
        "active_staff":      count(DBStaff, DBStaff.is_active == True),
        "total_staff":       count(DBStaff),
        "paid_bills":        count(DBBill, DBBill.status == "paid"),
        "unpaid_bills":      count(DBBill, DBBill.status == "unpaid"),
        "total_bills":       count(DBBill),
        "revenue":           round(float(paid_revenue), 2),
        "outstanding":       round(float(outstanding), 2),
        "risk_breakdown":    risk_breakdown,
        "appt_breakdown":    appt_breakdown,
        "top_doctors":       [{"label": d, "value": c} for d, c in doctor_rows],
        "patients_with_alerts": count(DBAlert, DBAlert.status == "active"),
        "total_diagnoses":   db.query(func.count()).select_from(DBPatient).scalar() or 0,
    }


# Health check

@app.get("/")
def root():
    return {"status": "HMS API running"}


# AI Chat endpoint

class ChatMessage(BaseModel):
    role: str
    content: str

class ChatRequest(BaseModel):
    message: str
    history: Optional[List[ChatMessage]] = []

def _build_system_context(db: Session) -> str:
    from sqlalchemy import func

    today = datetime.utcnow().strftime("%Y-%m-%d")

    patients   = db.query(DBPatient).limit(50).all()
    alerts     = db.query(DBAlert).filter(DBAlert.status == "active").all()
    appts_today = db.query(DBAppointment).filter(DBAppointment.date == today).all()
    medicines  = db.query(DBMedicine).all()
    low_stock  = [m for m in medicines if m.stock_qty <= m.reorder_level]
    pending_rx = db.query(DBDispense).filter(DBDispense.status == "pending").all()
    unpaid     = db.query(DBBill).filter(DBBill.status == "unpaid").all()
    total_patients = db.query(DBPatient).count()

    diag_counts = dict(db.query(DBDiagnosis.patient_id, func.count()).group_by(DBDiagnosis.patient_id).all())
    rx_counts   = dict(db.query(DBPrescription.patient_id, func.count()).group_by(DBPrescription.patient_id).all())

    patient_lines = []
    for p in patients:
        patient_lines.append(
            f"  - {p.name} (ID: {p.patient_id}, Phone: {p.phone or 'N/A'}, "
            f"Diagnoses: {diag_counts.get(p.patient_id, 0)}, Prescriptions: {rx_counts.get(p.patient_id, 0)})"
        )

    alert_lines = [
        f"  - {a.patient_name} (ID: {a.patient_id}) — {a.risk_level} risk: {', '.join(json.loads(a.flags))}"
        for a in alerts
    ]

    appt_lines = [
        f"  - {a.patient_name} at {a.time} (Reason: {a.reason or 'General'}, Status: {a.status})"
        for a in appts_today
    ]

    stock_lines = [
        f"  - {m.name} (ID: {m.medicine_id}): {m.stock_qty} {m.unit} remaining (reorder at {m.reorder_level})"
        for m in low_stock
    ]

    pending_lines = [
        f"  - {d.patient_name}: {d.prescription}"
        for d in pending_rx
    ]

    unpaid_lines = [
        f"  - {b.patient_name}: ${b.total:.2f} (Bill {b.bill_id})"
        for b in unpaid[:10]
    ]

    sections = [
        f"Today's date: {today}",
        f"\nPATIENTS REGISTERED ({total_patients} total, showing up to 50):",
        "\n".join(patient_lines) if patient_lines else "  None",
        f"\nACTIVE ALERTS ({len(alerts)}):",
        "\n".join(alert_lines) if alert_lines else "  None",
        f"\nTODAY'S APPOINTMENTS ({len(appts_today)}):",
        "\n".join(appt_lines) if appt_lines else "  None",
        f"\nLOW STOCK MEDICINES ({len(low_stock)}):",
        "\n".join(stock_lines) if stock_lines else "  None — all medicines adequately stocked",
        f"\nPENDING PRESCRIPTIONS TO DISPENSE ({len(pending_rx)}):",
        "\n".join(pending_lines) if pending_lines else "  None",
        f"\nUNPAID BILLS ({len(unpaid)}):",
        "\n".join(unpaid_lines) if unpaid_lines else "  None",
    ]

    return "\n".join(sections)

def _get_patient_detail(pid_or_name: str, db: Session) -> str:
    p = db.query(DBPatient).filter(
        (DBPatient.patient_id == pid_or_name) | (DBPatient.name.ilike(f"%{pid_or_name}%"))
    ).first()
    if not p:
        return ""
    vitals = db.query(DBVital).filter(DBVital.patient_id == p.patient_id).order_by(DBVital.timestamp.desc()).limit(3).all()
    vital_lines = [
        f"    [{v.timestamp.strftime('%Y-%m-%d %H:%M')}] HR:{v.heart_rate} BP:{v.bp_systolic}/{v.bp_diastolic} O2:{v.oxygen_level}% Temp:{v.temperature}°C"
        for v in vitals
    ]
    diags  = db.query(DBDiagnosis).filter(DBDiagnosis.patient_id == p.patient_id).order_by(DBDiagnosis.timestamp.desc()).limit(5).all()
    rxs    = db.query(DBPrescription).filter(DBPrescription.patient_id == p.patient_id).order_by(DBPrescription.timestamp.desc()).limit(5).all()
    visits = json.loads(p.visit_history)
    diag_strs = [f"{d.condition} ({d.notes})" if d.notes else d.condition for d in diags]
    rx_strs   = [f"{rx.medication} {rx.dosage}".strip() for rx in rxs]
    lines = [
        f"\nDETAILED RECORD FOR {p.name} ({p.patient_id}):",
        f"  Age: {p.age}  Gender: {p.gender}  Blood Type: {p.blood_type}",
        f"  Phone: {p.phone}  Email: {p.email}",
        f"  Emergency Contact: {p.emergency_contact}",
        f"  ID: {p.id_type} {p.id_number}",
        f"  Diagnoses ({len(diag_strs)}): " + ("; ".join(diag_strs) if diag_strs else "None"),
        f"  Prescriptions ({len(rx_strs)}): " + ("; ".join(rx_strs) if rx_strs else "None"),
        f"  Visit Notes: " + ("; ".join(visits[-3:]) if visits else "None"),
        f"  Recent Vitals:",
    ] + (vital_lines if vital_lines else ["    No vitals recorded"])
    return "\n".join(lines)

@app.post("/ai/chat")
def ai_chat(body: ChatRequest, db: Session = Depends(get_db), user=Depends(current_user)):
    if not _openai_client:
        raise HTTPException(status_code=503, detail="AI service not configured — OPENAI_API_KEY missing")

    context = _build_system_context(db)

    # Check if the user message mentions a patient name or ID — if so, enrich context
    msg_lower = body.message.lower()
    for p in db.query(DBPatient).all():
        if p.name.lower() in msg_lower or p.patient_id.lower() in msg_lower:
            context += _get_patient_detail(p.patient_id, db)
            break

    system_prompt = f"""You are an AI assistant embedded in a Hospital Management System (HMS).
You have access to live data from the hospital database as of right now.
Answer questions accurately using this data. Be concise and professional.
If asked about a patient, provide their details from the data below.
If asked about stock levels, appointments, tasks, or billing — use the data below.
For general medical or software questions, answer from your knowledge.

LIVE HOSPITAL DATA:
{context}

You are speaking with employee {user['sub']} (Role: {user['role']}).
"""

    messages = [{"role": "system", "content": system_prompt}]
    for h in body.history[-10:]:
        messages.append({"role": h.role, "content": h.content})
    messages.append({"role": "user", "content": body.message})

    response = _openai_client.chat.completions.create(
        model="gpt-4o-mini",
        messages=messages,
        max_tokens=600,
        temperature=0.4,
    )

    return {"reply": response.choices[0].message.content}


# Dataset seeding endpoint
# Loads patient records from the Kaggle healthcare dataset into the database
# Safe to run multiple times — skips existing patient IDs

class SeedRequest(BaseModel):
    limit: Optional[int] = 100

@app.post("/seed/dataset")
def seed_dataset(body: SeedRequest, db: Session = Depends(get_db), user=Depends(current_user)):
    import csv

    dataset_path = os.path.join(os.path.dirname(__file__), "healthcare_dataset.csv")
    if not os.path.exists(dataset_path):
        raise HTTPException(status_code=404, detail="healthcare_dataset.csv not found in backend folder")

    inserted = 0
    skipped  = 0

    with open(dataset_path, newline="", encoding="utf-8") as f:
        reader = csv.DictReader(f)
        for i, row in enumerate(reader):
            if i >= body.limit:
                break

            pid = f"KAG{i+1:05d}"

            if db.query(DBPatient).filter(DBPatient.patient_id == pid).first():
                skipped += 1
                continue

            name = row["Name"].title()

            patient = DBPatient(
                patient_id=pid,
                name=name,
                age=int(row["Age"]) if row["Age"].isdigit() else 0,
                gender=row["Gender"],
                blood_type=row["Blood Type"],
            )
            db.add(patient)

            diagnosis = DBDiagnosis(
                patient_id=pid,
                condition=row["Medical Condition"],
                notes=f"Admission type: {row['Admission Type']}",
                doctor_id="E002",
            )
            db.add(diagnosis)

            rx = DBPrescription(
                patient_id=pid,
                medication=row["Medication"],
                doctor_id="E002",
            )
            db.add(rx)
            db.flush()

            dispense_count = db.query(DBDispense).count()
            dispense = DBDispense(
                dispense_id=f"DSP{dispense_count+1:05d}",
                patient_id=pid,
                patient_name=name,
                prescription_id=rx.prescription_id,
                prescription=row["Medication"],
                status="pending",
            )
            db.add(dispense)

            test_result = DBTestResult(
                patient_id=pid,
                test_name="General",
                result=row["Test Results"],
                doctor_id="E002",
            )
            db.add(test_result)

            appt_count = db.query(DBAppointment).count()
            appt = DBAppointment(
                appt_id=f"APT{appt_count+1:05d}",
                patient_id=pid,
                patient_name=name,
                date=row["Date of Admission"],
                time="09:00",
                reason=row["Medical Condition"],
                status="Completed",
                doctor_id="E002",
                admission_type=row["Admission Type"],
                discharge_date=row["Discharge Date"],
                room_number=row["Room Number"],
            )
            db.add(appt)

            inserted += 1

        db.commit()

    return {"message": f"Seeding complete. Inserted: {inserted}, Skipped: {skipped}"}


# Health check

@app.get("/")
def root():
    return {"status": "HMS API running"}