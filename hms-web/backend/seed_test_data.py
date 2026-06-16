"""
seed_test_data.py
-----------------
Inserts AI-testing data into hms.db using only sqlite3 and datetime.
Safe to run multiple times — checks for duplicates before inserting.
Creates required tables if they don't exist yet (e.g. first run before server starts).
"""

import sqlite3
import json
from datetime import datetime

DB_PATH = "hms.db"

# ---------------------------------------------------------------------------
# Table definitions — mirrors the SQLAlchemy models in main.py exactly.
# CREATE TABLE IF NOT EXISTS means we never touch existing data or structure.
# ---------------------------------------------------------------------------

SCHEMA_SQL = """
CREATE TABLE IF NOT EXISTS patients (
    patient_id        TEXT PRIMARY KEY,
    name              TEXT,
    phone             TEXT DEFAULT '',
    email             TEXT DEFAULT '',
    emergency_contact TEXT DEFAULT '',
    id_type           TEXT DEFAULT '',
    id_number         TEXT DEFAULT '',
    diagnoses         TEXT DEFAULT '[]',
    prescriptions     TEXT DEFAULT '[]',
    visit_history     TEXT DEFAULT '[]'
);

CREATE TABLE IF NOT EXISTS vitals (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    patient_id   TEXT,
    heart_rate   REAL,
    bp_systolic  REAL,
    bp_diastolic REAL,
    oxygen_level REAL,
    temperature  REAL,
    timestamp    TEXT
);

CREATE TABLE IF NOT EXISTS alerts (
    alert_id     TEXT PRIMARY KEY,
    patient_id   TEXT,
    patient_name TEXT,
    risk_level   TEXT,
    flags        TEXT DEFAULT '[]',
    status       TEXT DEFAULT 'active',
    timestamp    TEXT
);

CREATE TABLE IF NOT EXISTS appointments (
    appt_id      TEXT PRIMARY KEY,
    patient_id   TEXT,
    patient_name TEXT,
    date         TEXT,
    time         TEXT,
    reason       TEXT DEFAULT '',
    status       TEXT DEFAULT 'Scheduled',
    doctor_id    TEXT DEFAULT ''
);
"""

# ---------------------------------------------------------------------------
# Test patients — inserted only if the patient_id doesn't already exist
# ---------------------------------------------------------------------------

TEST_PATIENTS = [
    {
        "patient_id":        "KAG00001",
        "name":              "Ahmad Kamal",
        "phone":             "+601112345678",
        "email":             "ahmad.kamal@gmail.com",
        "emergency_contact": "Siti Kamal (Spouse) +601187654321",
        "id_type":           "MyKad",
        "id_number":         "820314-10-5678",
        "diagnoses":         json.dumps([
            "[2025-11-10 09:00] Hypertension — Stage 2, poorly controlled",
            "[2026-01-15 10:30] Tachycardia — Persistent, under investigation",
        ]),
        "prescriptions": json.dumps([
            "[2025-11-10 09:00] Amlodipine  10mg  x Once daily  for 3 months",
            "[2026-01-15 10:30] Metoprolol  50mg  x Twice daily  for 1 month",
        ]),
        "visit_history": json.dumps([]),
    },
    {
        "patient_id":        "KAG00002",
        "name":              "Nurul Aina Binti Razak",
        "phone":             "+601198765432",
        "email":             "nurul.aina@yahoo.com",
        "emergency_contact": "Razak Bin Hassan (Parent) +601134567890",
        "id_type":           "MyKad",
        "id_number":         "950622-14-1234",
        "diagnoses":         json.dumps([
            "[2025-09-05 14:00] Type 2 Diabetes Mellitus — HbA1c 9.1%, poorly controlled",
            "[2026-02-20 11:00] Diabetic peripheral neuropathy — Mild",
        ]),
        "prescriptions": json.dumps([
            "[2025-09-05 14:00] Metformin  500mg  x Twice daily  for 6 months",
            "[2026-02-20 11:00] Gabapentin  300mg  x Once at night  for 2 months",
        ]),
        "visit_history": json.dumps([]),
    },
    {
        "patient_id":        "KAG00003",
        "name":              "Rajendran A/L Subramaniam",
        "phone":             "+601156781234",
        "email":             "raj.subra@hotmail.com",
        "emergency_contact": "Kavitha A/P Subramaniam (Spouse) +601167891234",
        "id_type":           "MyKad",
        "id_number":         "780901-08-4321",
        "diagnoses":         json.dumps([
            "[2025-12-01 08:30] Asthma — Moderate persistent",
            "[2026-03-10 09:15] Hypercholesterolaemia — LDL 4.8 mmol/L",
        ]),
        "prescriptions": json.dumps([
            "[2025-12-01 08:30] Salbutamol inhaler  2 puffs  x As needed",
            "[2026-03-10 09:15] Atorvastatin  20mg  x Once nightly  for 3 months",
        ]),
        "visit_history": json.dumps([]),
    },
]

# ---------------------------------------------------------------------------
# Vitals
# ---------------------------------------------------------------------------

TEST_VITALS = [
    # KAG00001 — normal reading
    ("KAG00001", 78,  125, 82, 98.0, 36.8, "2026-05-10 08:00:00"),
    # KAG00001 — slightly elevated
    ("KAG00001", 92,  145, 88, 96.5, 37.1, "2026-06-01 09:30:00"),
    # KAG00001 — CRITICAL reading to trigger alert
    ("KAG00001", 140, 180, 95, 88.0, 39.5, "2026-06-14 07:45:00"),

    # KAG00002 — normal
    ("KAG00002", 82, 118, 76, 97.5, 36.6, "2026-05-15 10:00:00"),
    # KAG00002 — borderline high
    ("KAG00002", 95, 138, 87, 95.5, 37.3, "2026-06-10 11:15:00"),

    # KAG00003 — normal
    ("KAG00003", 68, 122, 78, 99.0, 36.5, "2026-05-20 14:00:00"),
    # KAG00003 — slightly low oxygen
    ("KAG00003", 74, 130, 84, 95.2, 37.0, "2026-06-05 08:45:00"),
    # KAG00003 — normal follow-up
    ("KAG00003", 70, 120, 75, 98.5, 36.7, "2026-06-13 15:30:00"),
]

# ---------------------------------------------------------------------------
# Alerts
# ---------------------------------------------------------------------------

TEST_ALERTS = [
    {
        "alert_id":     "ALT_KAG001",
        "patient_id":   "KAG00001",
        "patient_name": "Ahmad Kamal",
        "risk_level":   "Critical",
        "flags":        json.dumps([
            "Heart rate critically high (140 bpm)",
            "Blood pressure dangerously elevated (180/95)",
            "Oxygen saturation critically low (88%)",
            "Fever detected (39.5°C)",
        ]),
        "status":    "active",
        "timestamp": "2026-06-14 07:45:00",
    },
    {
        "alert_id":     "ALT_KAG002",
        "patient_id":   "KAG00002",
        "patient_name": "Nurul Aina Binti Razak",
        "risk_level":   "High",
        "flags":        json.dumps([
            "Heart rate elevated (95 bpm)",
            "Blood pressure borderline high (138/87)",
            "Oxygen saturation low (95.5%)",
        ]),
        "status":    "active",
        "timestamp": "2026-06-10 11:15:00",
    },
]

# ---------------------------------------------------------------------------
# Visit notes — written into the visit_history JSON column
# ---------------------------------------------------------------------------

VISIT_NOTES = {
    "KAG00001": [
        "[2025-11-10 09:00] Patient presented with persistent headaches and dizziness. BP severely elevated on arrival. Started on Amlodipine. Advised low-sodium diet and daily BP monitoring at home.",
        "[2026-01-15 10:30] Follow-up visit. BP improved but heart rate still high. ECG ordered. Metoprolol added to regimen. Patient counselled on stress management.",
        "[2026-06-14 07:45] URGENT: Patient brought in by family. Complaining of chest tightness and severe headache. Vitals critical — immediate review by duty doctor. Admitted for observation.",
    ],
    "KAG00002": [
        "[2025-09-05 14:00] First visit for diabetes management. HbA1c significantly elevated at 9.1%. Patient admits poor dietary compliance. Started on Metformin. Dietary counselling provided.",
        "[2026-02-20 11:00] Patient reports tingling and numbness in both feet for the past 2 months. Neuropathy screening positive. Gabapentin added. Referred to podiatry.",
        "[2026-06-10 11:15] Routine check-up. Blood glucose slightly better but still above target. Vitals showing some concern. Reinforced importance of medication compliance and follow-up.",
    ],
    "KAG00003": [
        "[2025-12-01 08:30] Patient presented with recurrent wheeze and shortness of breath on exertion. Spirometry confirms moderate persistent asthma. Salbutamol inhaler prescribed. Inhaler technique demonstrated.",
        "[2026-03-10 09:15] Lipid panel shows elevated LDL. Patient denies chest pain. Started on Atorvastatin. Advised to reduce red meat and increase physical activity.",
        "[2026-06-13 15:30] Routine review. Asthma well-controlled on current medication. Cholesterol recheck in 3 months. Patient doing well overall — no new complaints.",
    ],
}

# ---------------------------------------------------------------------------
# Appointments
# ---------------------------------------------------------------------------

TEST_APPOINTMENTS = [
    {
        "appt_id":      "APT_KAG001",
        "patient_id":   "KAG00001",
        "patient_name": "Ahmad Kamal",
        "date":         "2026-07-01",
        "time":         "09:00",
        "reason":       "Urgent cardiac follow-up after critical vitals on 14 June",
        "status":       "Scheduled",
        "doctor_id":    "E002",
    },
    {
        "appt_id":      "APT_KAG002",
        "patient_id":   "KAG00002",
        "patient_name": "Nurul Aina Binti Razak",
        "date":         "2026-07-02",
        "time":         "10:30",
        "reason":       "Diabetes and neuropathy review — HbA1c recheck",
        "status":       "Scheduled",
        "doctor_id":    "E002",
    },
    {
        "appt_id":      "APT_KAG003",
        "patient_id":   "KAG00003",
        "patient_name": "Rajendran A/L Subramaniam",
        "date":         "2026-07-03",
        "time":         "14:00",
        "reason":       "Cholesterol recheck and asthma review",
        "status":       "Scheduled",
        "doctor_id":    "E002",
    },
]


# ---------------------------------------------------------------------------
# Main seeding logic
# ---------------------------------------------------------------------------

def run():
    conn = sqlite3.connect(DB_PATH)
    cur  = conn.cursor()

    # Ensure tables exist before we try inserting anything
    cur.executescript(SCHEMA_SQL)
    conn.commit()

    counts = {
        "patients":     0,
        "vitals":       0,
        "alerts":       0,
        "visit_notes":  0,
        "appointments": 0,
    }

    # ── Patients ──────────────────────────────────────────────────────────
    for p in TEST_PATIENTS:
        cur.execute("SELECT 1 FROM patients WHERE patient_id = ?", (p["patient_id"],))
        if cur.fetchone():
            print(f"  Patient {p['patient_id']} already exists — skipping")
            continue
        cur.execute("""
            INSERT INTO patients
                (patient_id, name, phone, email, emergency_contact,
                 id_type, id_number, diagnoses, prescriptions, visit_history)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            p["patient_id"], p["name"], p["phone"], p["email"],
            p["emergency_contact"], p["id_type"], p["id_number"],
            p["diagnoses"], p["prescriptions"], p["visit_history"],
        ))
        counts["patients"] += 1

    # ── Visit notes (written into the JSON column) ─────────────────────────
    for pid, notes in VISIT_NOTES.items():
        cur.execute("SELECT visit_history FROM patients WHERE patient_id = ?", (pid,))
        row = cur.fetchone()
        if not row:
            print(f"  Patient {pid} not found for visit notes — skipping")
            continue
        existing = json.loads(row[0] or "[]")
        added = 0
        for note in notes:
            if note not in existing:
                existing.append(note)
                added += 1
        if added:
            cur.execute(
                "UPDATE patients SET visit_history = ? WHERE patient_id = ?",
                (json.dumps(existing), pid),
            )
            counts["visit_notes"] += added

    # ── Vitals ────────────────────────────────────────────────────────────
    for (pid, hr, bps, bpd, o2, temp, ts) in TEST_VITALS:
        # Duplicate check: same patient + same timestamp
        cur.execute(
            "SELECT 1 FROM vitals WHERE patient_id = ? AND timestamp = ?",
            (pid, ts),
        )
        if cur.fetchone():
            print(f"  Vital for {pid} at {ts} already exists — skipping")
            continue
        cur.execute("""
            INSERT INTO vitals
                (patient_id, heart_rate, bp_systolic, bp_diastolic, oxygen_level, temperature, timestamp)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        """, (pid, hr, bps, bpd, o2, temp, ts))
        counts["vitals"] += 1

    # ── Alerts ────────────────────────────────────────────────────────────
    for a in TEST_ALERTS:
        cur.execute("SELECT 1 FROM alerts WHERE alert_id = ?", (a["alert_id"],))
        if cur.fetchone():
            print(f"  Alert {a['alert_id']} already exists — skipping")
            continue
        cur.execute("""
            INSERT INTO alerts
                (alert_id, patient_id, patient_name, risk_level, flags, status, timestamp)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        """, (
            a["alert_id"], a["patient_id"], a["patient_name"],
            a["risk_level"], a["flags"], a["status"], a["timestamp"],
        ))
        counts["alerts"] += 1

    # ── Appointments ──────────────────────────────────────────────────────
    for a in TEST_APPOINTMENTS:
        cur.execute("SELECT 1 FROM appointments WHERE appt_id = ?", (a["appt_id"],))
        if cur.fetchone():
            print(f"  Appointment {a['appt_id']} already exists — skipping")
            continue
        cur.execute("""
            INSERT INTO appointments
                (appt_id, patient_id, patient_name, date, time, reason, status, doctor_id)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            a["appt_id"], a["patient_id"], a["patient_name"],
            a["date"], a["time"], a["reason"], a["status"], a["doctor_id"],
        ))
        counts["appointments"] += 1

    conn.commit()
    conn.close()

    print()
    print("=" * 48)
    print("  Seed complete — here is what was inserted:")
    print("=" * 48)
    print(f"  Patients created   : {counts['patients']}")
    print(f"  Vital readings     : {counts['vitals']}")
    print(f"  Alerts             : {counts['alerts']}")
    print(f"  Visit notes        : {counts['visit_notes']}")
    print(f"  Appointments       : {counts['appointments']}")
    print("=" * 48)
    print()
    print("  KAG00001 Ahmad Kamal         — Critical alert, 3 vitals, 3 notes, 1 appointment")
    print("  KAG00002 Nurul Aina          — High alert,     2 vitals, 3 notes, 1 appointment")
    print("  KAG00003 Rajendran Subraman  — No alert,       3 vitals, 3 notes, 1 appointment")
    print()


if __name__ == "__main__":
    run()
