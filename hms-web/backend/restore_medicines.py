import sqlite3
from datetime import datetime

# Restores all 25 medicines that were in the database before the schema reset
# Run this after deleting hms.db and restarting uvicorn

MEDICINES = [
    ('MED001', 'Paracetamol',         'Analgesic',                250, 'tablets', 30),
    ('MED002', 'Ibuprofen',           'Anti-inflammatory',        180, 'tablets', 25),
    ('MED003', 'Aspirin',             'Antiplatelet',             150, 'tablets', 20),
    ('MED004', 'Penicillin',          'Antibiotic',                80, 'capsules',15),
    ('MED005', 'Metformin',           'Antidiabetic',             200, 'tablets', 30),
    ('MED006', 'Amoxicillin',         'Antibiotic',               120, 'capsules',20),
    ('MED007', 'Omeprazole',          'Antacid',                   90, 'capsules',15),
    ('MED008', 'Atorvastatin',        'Statin',                    70, 'tablets', 15),
    ('MED009', 'Lisinopril',          'ACE Inhibitor',             60, 'tablets', 10),
    ('MED010', 'Amlodipine',          'Calcium Channel Blocker',   55, 'tablets', 10),
    ('MED011', 'Metoprolol',          'Beta Blocker',              45, 'tablets', 10),
    ('MED012', 'Gabapentin',          'Anticonvulsant',            40, 'capsules',10),
    ('MED013', 'Sertraline',          'Antidepressant',            35, 'tablets',  8),
    ('MED014', 'Losartan',            'ARB',                       30, 'tablets',  8),
    ('MED015', 'Salbutamol',          'Bronchodilator',            25, 'ml',       5),
    ('MED016', 'Prednisone',          'Corticosteroid',            20, 'tablets',  5),
    ('MED017', 'Hydrochlorothiazide', 'Diuretic',                  50, 'tablets', 10),
    ('MED018', 'Simvastatin',         'Statin',                     8, 'tablets', 10),
    ('MED019', 'Levothyroxine',       'Thyroid Hormone',           15, 'tablets', 15),
    ('MED020', 'Warfarin',            'Anticoagulant',              3, 'tablets', 10),
    ('MED021', 'Morphine',            'Opioid Analgesic',          10, 'ml',       8),
    ('MED022', 'Insulin Glargine',    'Insulin',                   12, 'vials',   10),
    ('MED023', 'Doxycycline',         'Antibiotic',                60, 'capsules',12),
    ('MED024', 'Cetirizine',          'Antihistamine',             90, 'tablets', 15),
    ('MED025', 'Ondansetron',         'Antiemetic',                45, 'tablets', 10),
]

conn   = sqlite3.connect('hms.db')
cursor = conn.cursor()

inserted = 0
skipped  = 0
now      = datetime.utcnow().isoformat()

for med in MEDICINES:
    mid, name, category, qty, unit, reorder = med
    cursor.execute("SELECT medicine_id FROM medicines WHERE medicine_id = ?", (mid,))
    if cursor.fetchone():
        skipped += 1
        continue
    cursor.execute(
        "INSERT INTO medicines (medicine_id, name, category, stock_qty, unit, reorder_level, last_updated) VALUES (?, ?, ?, ?, ?, ?, ?)",
        (mid, name, category, qty, unit, reorder, now)
    )
    inserted += 1

conn.commit()
conn.close()

print(f"Done. Inserted: {inserted}, Skipped: {skipped}")