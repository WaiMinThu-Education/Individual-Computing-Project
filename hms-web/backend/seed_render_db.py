"""
seed_render_db.py

Connects directly to the Render PostgreSQL database and seeds it with:
1. Real data from healthcare_dataset.csv (patients, diagnoses, prescriptions, test results, appointments)
2. Realistic simulated data for fields the dataset doesn't cover (vitals, alerts, visit notes, bills, discharge summaries)

Run this from your local machine — it does NOT go through the API,
it connects straight to the PostgreSQL database using the DATABASE_URL.

Usage:
    pip install psycopg2-binary --break-system-packages
    python seed_render_db.py

Safe to run multiple times — checks for duplicates before inserting.
"""

import psycopg2
import csv
import json
import os
import random
from datetime import datetime, timedelta

# ---- CONFIG ----
DATABASE_URL = "postgresql://hms_wgbv_user:cbvKheGXmM8458FuGghqh2nDKl6rupHe@dpg-d8oe5aflk1mc7395koj0-a.singapore-postgres.render.com/hms_wgbv"
CSV_PATH     = "healthcare_dataset.csv"
LIMIT        = 100

DOCTOR_IDS = ["E002"]
NURSE_ID   = "E001"

conn   = psycopg2.connect(DATABASE_URL)
cursor = conn.cursor()


def table_exists(name):
    cursor.execute("SELECT EXISTS (SELECT FROM information_schema.tables WHERE table_name = %s)", (name,))
    return cursor.fetchone()[0]


def patient_exists(pid):
    cursor.execute("SELECT 1 FROM patients WHERE patient_id = %s", (pid,))
    return cursor.fetchone() is not None


print("Connected to Render PostgreSQL.")
print("Checking tables...")

required_tables = ["patients", "diagnoses", "prescriptions", "test_results",
                    "appointments", "dispenses", "vitals", "alerts",
                    "bills", "discharge_summaries"]
for t in required_tables:
    exists = table_exists(t)
    print(f"  {t}: {'OK' if exists else 'MISSING — start the FastAPI app once to create tables'}")

if not os.path.exists(CSV_PATH):
    print(f"\nERROR: {CSV_PATH} not found in current directory.")
    print("Place healthcare_dataset.csv next to this script and run again.")
    exit(1)


# ---- PART 1: Seed real dataset records ----

inserted_patients = 0
skipped_patients  = 0
patient_ids       = []

with open(CSV_PATH, newline="", encoding="utf-8") as f:
    reader = csv.DictReader(f)
    for i, row in enumerate(reader):
        if i >= LIMIT:
            break

        pid = f"KAG{i+1:05d}"
        patient_ids.append(pid)

        if patient_exists(pid):
            skipped_patients += 1
            continue

        name   = row["Name"].title()
        age    = int(row["Age"]) if row["Age"].isdigit() else random.randint(18, 85)
        gender = row["Gender"]
        blood  = row["Blood Type"]

        cursor.execute(
            "INSERT INTO patients (patient_id, name, age, gender, blood_type, phone, email, emergency_contact, id_type, id_number, visit_history) "
            "VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)",
            (pid, name, age, gender, blood, "", "", "", "", "", "[]")
        )

        # Diagnosis
        cursor.execute(
            "INSERT INTO diagnoses (patient_id, condition, notes, doctor_id, timestamp) VALUES (%s, %s, %s, %s, %s)",
            (pid, row["Medical Condition"], f"Admission type: {row['Admission Type']}", "E002", datetime.utcnow())
        )

        # Prescription
        cursor.execute(
            "INSERT INTO prescriptions (patient_id, medication, dosage, frequency, duration, instructions, doctor_id, timestamp) "
            "VALUES (%s, %s, %s, %s, %s, %s, %s, %s) RETURNING prescription_id",
            (pid, row["Medication"], "", "", "", "", "E002", datetime.utcnow())
        )
        rx_id = cursor.fetchone()[0]

        # Dispense record
        cursor.execute("SELECT COUNT(*) FROM dispenses")
        dcount = cursor.fetchone()[0]
        cursor.execute(
            "INSERT INTO dispenses (dispense_id, patient_id, patient_name, prescription_id, prescription, status, dispensed_by, timestamp) "
            "VALUES (%s, %s, %s, %s, %s, %s, %s, %s)",
            (f"DSP{dcount+1:05d}", pid, name, rx_id, row["Medication"], "pending", "", datetime.utcnow())
        )

        # Test result
        cursor.execute(
            "INSERT INTO test_results (patient_id, test_name, result, notes, doctor_id, timestamp) VALUES (%s, %s, %s, %s, %s, %s)",
            (pid, "General", row["Test Results"], "", "E002", datetime.utcnow())
        )

        # Appointment
        cursor.execute("SELECT COUNT(*) FROM appointments")
        acount = cursor.fetchone()[0]
        cursor.execute(
            "INSERT INTO appointments (appt_id, patient_id, patient_name, date, time, reason, status, doctor_id, admission_type, discharge_date, room_number) "
            "VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)",
            (f"APT{acount+1:05d}", pid, name, row["Date of Admission"], "09:00", row["Medical Condition"],
             "Completed", "E002", row["Admission Type"], row["Discharge Date"], row["Room Number"])
        )

        inserted_patients += 1

conn.commit()
print(f"\nDataset seeding: Inserted {inserted_patients} patients, skipped {skipped_patients} existing.")


# ---- PART 2: Simulated data for fields not in the dataset ----

# Pick a sample of patients to give vitals, alerts, visit notes, bills, etc.
sample_size   = min(30, len(patient_ids))
sample_ids    = random.sample(patient_ids, sample_size)

vitals_added   = 0
alerts_added   = 0
notes_added    = 0
bills_added    = 0
summaries_added = 0

VISIT_NOTE_TEMPLATES = [
    "Patient reports feeling better since last visit. Continuing current treatment plan.",
    "Routine follow-up. No new complaints. Vitals stable.",
    "Patient experiencing mild discomfort. Advised rest and monitoring.",
    "Reviewed test results with patient. Discussed next steps in treatment.",
    "Patient compliant with medication. No adverse effects reported.",
    "Follow-up consultation scheduled in two weeks to monitor progress.",
    "Patient advised on lifestyle changes including diet and exercise.",
    "Mild improvement noted. Will continue monitoring condition closely.",
]

for idx, pid in enumerate(sample_ids):
    cursor.execute("SELECT name FROM patients WHERE patient_id = %s", (pid,))
    row = cursor.fetchone()
    if not row:
        continue
    name = row[0]

    # Check if vitals already exist for this patient
    cursor.execute("SELECT COUNT(*) FROM vitals WHERE patient_id = %s", (pid,))
    if cursor.fetchone()[0] > 0:
        continue  # already seeded, skip to avoid duplicates

    # 2-3 vitals readings, mostly normal with occasional realistic variance
    num_readings = random.randint(2, 3)
    is_critical_patient = idx < 5  # first 5 sampled patients get a critical reading for alert testing

    for r in range(num_readings):
        days_ago = random.randint(0, 14)
        timestamp = datetime.utcnow() - timedelta(days=days_ago, hours=random.randint(0, 23))

        if is_critical_patient and r == num_readings - 1:
            # Critical reading on the most recent entry
            hr   = random.randint(125, 150)
            bps  = random.randint(165, 190)
            bpd  = random.randint(95, 115)
            o2   = random.randint(85, 90)
            temp = round(random.uniform(38.8, 40.0), 1)
        else:
            # Normal/realistic reading
            hr   = random.randint(62, 98)
            bps  = random.randint(110, 138)
            bpd  = random.randint(70, 88)
            o2   = random.randint(95, 100)
            temp = round(random.uniform(36.3, 37.4), 1)

        cursor.execute(
            "INSERT INTO vitals (patient_id, heart_rate, bp_systolic, bp_diastolic, oxygen_level, temperature, timestamp) "
            "VALUES (%s, %s, %s, %s, %s, %s, %s)",
            (pid, hr, bps, bpd, o2, temp, timestamp)
        )
        vitals_added += 1

    # Add an alert for the critical patients
    if is_critical_patient:
        cursor.execute("SELECT COUNT(*) FROM alerts")
        alert_count = cursor.fetchone()[0]
        risk_level = random.choice(["High", "Critical"])
        flags = []
        if hr > 120: flags.append(f"Elevated heart rate: {hr} bpm")
        if bps > 160: flags.append(f"High blood pressure: {bps}/{bpd} mmHg")
        if o2 < 92: flags.append(f"Low oxygen saturation: {o2}%")
        if temp > 38.5: flags.append(f"Fever: {temp}°C")

        cursor.execute(
            "INSERT INTO alerts (alert_id, patient_id, patient_name, risk_level, flags, status, timestamp) "
            "VALUES (%s, %s, %s, %s, %s, %s, %s)",
            (f"ALT{alert_count+1:04d}", pid, name, risk_level, json.dumps(flags), "active", datetime.utcnow())
        )
        alerts_added += 1

    # Add 1-2 visit notes
    existing_history = []
    num_notes = random.randint(1, 2)
    for n in range(num_notes):
        note_date = datetime.utcnow() - timedelta(days=random.randint(1, 20))
        note_text = random.choice(VISIT_NOTE_TEMPLATES)
        entry = f"[{note_date.strftime('%Y-%m-%d %H:%M')}] {note_text}"
        existing_history.append(entry)

    cursor.execute(
        "UPDATE patients SET visit_history = %s WHERE patient_id = %s",
        (json.dumps(existing_history), pid)
    )
    notes_added += num_notes

    # Add a bill for this patient
    cursor.execute("SELECT COUNT(*) FROM bills")
    bill_count = cursor.fetchone()[0]
    consultation = round(random.uniform(50, 150), 2)
    medication   = round(random.uniform(20, 200), 2)
    tests        = round(random.uniform(0, 300), 2)
    other        = round(random.uniform(0, 50), 2)
    total        = round(consultation + medication + tests + other, 2)
    status       = random.choice(["paid", "paid", "unpaid"])  # weighted towards paid
    paid_at      = datetime.utcnow() - timedelta(days=random.randint(0, 10)) if status == "paid" else None

    cursor.execute(
        "INSERT INTO bills (bill_id, patient_id, patient_name, appt_id, consultation, medication, tests, other, total, status, created_by, timestamp, paid_at) "
        "VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)",
        (f"BILL{bill_count+1:04d}", pid, name, "", consultation, medication, tests, other, total, status, "E003", datetime.utcnow(), paid_at)
    )
    bills_added += 1

conn.commit()

print(f"Simulated data: {vitals_added} vitals, {alerts_added} alerts, {notes_added} visit notes, {bills_added} bills added.")


# ---- PART 3: Future scheduled appointments for testing ----

cursor.execute("SELECT COUNT(*) FROM appointments WHERE status = 'Scheduled'")
existing_scheduled = cursor.fetchone()[0]

if existing_scheduled == 0:
    future_dates = ["2026-07-01", "2026-07-02", "2026-07-03", "2026-07-04", "2026-07-05"]
    sample_for_appts = random.sample(patient_ids, min(5, len(patient_ids)))
    appt_added = 0

    for i, pid in enumerate(sample_for_appts):
        cursor.execute("SELECT name FROM patients WHERE patient_id = %s", (pid,))
        name = cursor.fetchone()[0]
        cursor.execute("SELECT COUNT(*) FROM appointments")
        acount = cursor.fetchone()[0]

        cursor.execute(
            "INSERT INTO appointments (appt_id, patient_id, patient_name, date, time, reason, status, doctor_id, admission_type, discharge_date, room_number) "
            "VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)",
            (f"APT{acount+1:05d}", pid, name, future_dates[i % len(future_dates)],
             f"{random.choice(['09:00', '10:30', '13:00', '14:30', '16:00'])}",
             "Follow-up consultation", "Scheduled", "E002", "Elective", "", "")
        )
        appt_added += 1

    conn.commit()
    print(f"Future appointments: {appt_added} scheduled appointments added for testing.")
else:
    print(f"Future appointments: {existing_scheduled} already exist, skipping.")


cursor.close()
conn.close()
print("\nDone. Database seeded successfully.")