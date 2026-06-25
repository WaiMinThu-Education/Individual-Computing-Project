from datetime import datetime
import hashlib
class Employee:
    def __init__(self, employee_id, name, role, branch_id, phone, email):
        self.employee_id=employee_id
        self.name=name
        self.role=role
        self.branch_id=branch_id
        self.phone=phone
        self.email=email
    
    def __str__(self):
        return (f"Employee Name: {self.name}\n"
            f"ID: {self.employee_id}\n"
            f"Role: {self.role}\n"
            f"Branch ID: {self.branch_id}\n"
            f"Phone: {self.phone}\n"
            f"Email: {self.email}")
    
    def clock_in(self):
        self.clock_in_time = datetime.now()
        print (f"{self.name}, ID: {self.employee_id} clocked in at {self.clock_in_time}")
    def clock_out(self):
        self.clock_out_time = datetime.now()
        print (f"{self.name}, ID: {self.employee_id} clocked out at {self.clock_out_time}")

class Patient:
    def __init__(self, patient_id, name, phone, email, emergency_contact, id_type, id_number, medical_record):
        self.patient_id=patient_id
        self.name=name
        self.phone=phone
        self.email=email
        self.emergency_contact=emergency_contact
        self.id_type=id_type
        self.id_number=id_number
        self.medical_record=medical_record
    
    def __str__(self):
        return (f"Patient ID: {self.patient_id}\n"
            f"Name: {self.name}\n"
            f"Phone: {self.phone}\n"
            f"Email: {self.email}\n"
            f"Emergency Contact: {self.emergency_contact}\n"
            f"ID Type: {self.id_type}\n"
            f"ID Number: {self.id_number}\n"
            f"Medical Record: {self.medical_record}")
    
    def getinfo(self):
        return str(self)

    def update_info(self, phone=None, email=None, emergency_contact=None):
        if phone:
            self.phone = phone
        if email:
            self.email = email
        if emergency_contact:
            self.emergency_contact = emergency_contact

class MedicalRecord:
    def __init__(self, record_id, patient_id):
        self.record_id=record_id
        self.patient_id=patient_id
        self.diagnoses=[]
        self.prescriptions=[]
        self.visithistory=[]  

    def __str__(self):
        return (f"Record ID: {self.record_id}\n"
            f"Patient ID: {self.patient_id}\n"
            f"Diagnoses: {self.diagnoses}\n"
            f"Prescriptions: {self.prescriptions}\n"
            f"Visit History: {self.visithistory}")  
    
    def add_diagnoses(self, diagnosed):
        self.diagnoses.append(diagnosed)
    
    def add_prescription(self, prescriptions):
        self.prescriptions.append(prescriptions)
    
    def add_visit(self, visit):
        self.visithistory.append(visit)
    
    def get_full_history(self):
        return str(self)
     #TODO: format individual prescription and diagnosis objects properly when Diagnoses/Prescription classes exist

class Account:
    def __init__(self, account_id, employee_id, password, role, is_active=True):
        self.account_id = account_id
        self.employee_id = employee_id
        self.password_hash = hashlib.sha256(password.encode()).hexdigest()
        self.role = role
        self.is_active = is_active
        self.last_login = None
    
    def verify_password(self, password):
        hashed_attempt = hashlib.sha256(password.encode()).hexdigest()
        if hashed_attempt == self.password_hash:
            self.last_login = datetime.now()
            return True
        return False

    def change_password(self, old_password, new_password):
        if self.verify_password(old_password):
            self.password_hash = hashlib.sha256(new_password.encode()).hexdigest()
            print("Password changed successfully")
        else:
            print("Invalid Old Password")

    def deactivate(self):
        self.is_active = False
        print(f"Account {self.account_id} has been deactivated")
    
    def __str__(self):
        return (f"Account ID: {self.account_id}\n"
            f"Employee ID: {self.employee_id}\n"
            f"Role: {self.role}\n"
            f"Is Active: {self.is_active}\n"
            f"Last Login: {self.last_login}")
    
    def get_accountinfo(self):
        return str(self)

class Receptionist(Employee):
    def __init__(self, employee_id, name, branch_id, phone, email, counter_number):
        super().__init__(employee_id, name, "Receptionist", branch_id, phone, email)
        self.counter_number = counter_number
        self.patients = []

    def __str__(self):
        return (super().__str__() + f"\nCounter Number: {self.counter_number}")

    def enter_patient(self, patient):
        for p in self.patients:
            if p.id_number == patient.id_number:
                print(f"Patient {patient.name} already exists in the system")
                return
        self.patients.append(patient)
        print(f"Patient {patient.name} successfully registered")

    def get_patient_info(self, patient_id):
        for p in self.patients:
            if p.patient_id == patient_id:
                print ("Patient found")
                return p.get_info()
        else:
            print("Patient not found")  

    def update_patient_info(self, patient_id, phone=None, email=None, emergency_contact=None):
        for p in self.patients:
            if p.patient_id == patient_id:
                p.update_info(phone, email, emergency_contact)
                print(f"Patient {p.name} updated successfully")
                return
        print("Patient not found")

    def book_appointment(self, appointment):
        # TODO: implement when Appointment class is built
        pass

class Doctor(Employee):
    def __init__(self, employee_id, name, branch_id, phone, email, specialization, office_number):
        super().__init__(employee_id, name, "Doctor", branch_id, phone, email)
        self.specialization = specialization
        self.office_number = office_number
        self.patient_list = []

    def __str__(self):
        return (super().__str__() +
                f"\nSpecialization: {self.specialization}"
                f"\nOffice Number: {self.office_number}")

    def get_patient_list(self):
        return [str(p) for p in self.patient_list]

    def diagnose_patient(self, patient, diagnosis):
        patient.medical_record.add_diagnoses(diagnosis)
        print(f"Diagnosis added for {patient.name}: {diagnosis}")

    def assign_prescription(self, patient, prescription):
        patient.medical_record.add_prescription(prescription)
        print(f"Prescription assigned to {patient.name}: {prescription}")

    def assign_appointment(self, appointment):
        # TODO: implement when Appointment class is built
        pass

class Nurse(Employee):
    def __init__(self, employee_id, name, branch_id, phone, email, assigned_doctor):
        super().__init__(employee_id, name, "Nurse", branch_id, phone, email)
        self.assigned_doctor = assigned_doctor
        self.assigned_patients = []

    def __str__(self):
        return (super().__str__() +
                f"\nAssigned Doctor: {self.assigned_doctor.name}")

    def check_patient_record(self, patient):
        return patient.medical_record.get_full_history()

    def update_patient_status(self, patient, visit_note):
        patient.medical_record.add_visit(visit_note)
        print(f"Patient {patient.name} status updated")

    def assign_equipment(self, patient, equipment):
        # TODO: implement when Equipment class is built
        pass

class HeadNurse(Nurse):
    def __init__(self, employee_id, name, branch_id, phone, email, assigned_doctor):
        super().__init__(employee_id, name, branch_id, phone, email, assigned_doctor)
        self.role = "HeadNurse"
        self.managed_nurses = []

    def __str__(self):
        return (super().__str__() +
                f"\nManaged Nurses: {len(self.managed_nurses)}")

    def add_nurse(self, nurse):
        self.managed_nurses.append(nurse)
        print(f"Nurse {nurse.name} added to team")

    def remove_nurse(self, nurse):
        if nurse in self.managed_nurses:
            self.managed_nurses.remove(nurse)
            print(f"Nurse {nurse.name} removed from team")
        else:
            print("Nurse not found in team")

    def assign_nurse(self, nurse, doctor):
        if nurse in self.managed_nurses:
            nurse.assigned_doctor = doctor
            print(f"Nurse {nurse.name} assigned to Dr. {doctor.name}")
        else:
            print("Nurse not found in team")

class Pharmacist(Employee):
    def __init__(self, employee_id, name, branch_id, phone, email, license_number):
        super().__init__(employee_id, name, "Pharmacist", branch_id, phone, email)
        self.license_number = license_number

    def __str__(self):
        return (super().__str__() +
                f"\nLicense Number: {self.license_number}")

    def check_patient_prescriptions(self, patient):
        return [p for p in patient.medical_record.prescriptions]

    def dispense_medication(self, patient, prescription):
        prescription.status = "dispensed"
        print(f"Medication dispensed to {patient.name}: {prescription}")

    def generate_bill(self, bill):
        # TODO: implement when Bill class is built
        pass

    def process_payment(self, bill):
        bill.status = "paid"
        print(f"Payment processed for bill {bill.bill_id}")

class Prescription:
    def __init__(self, prescription_id, medication_name, dosage, duration, issued_by, issued_to, date_issued):
        self.prescription_id = prescription_id
        self.medication_name = medication_name
        self.dosage = dosage
        self.duration = duration
        self.issued_by = issued_by       # Doctor object
        self.issued_to = issued_to       # Patient object
        self.date_issued = date_issued
        self.status = "pending"          # pending / dispensed

    def mark_dispensed(self):
        self.status = "dispensed"
        print(f"Prescription {self.prescription_id} marked as dispensed")

    def get_details(self):
        return str(self)

    def __str__(self):
        return (f"Prescription ID: {self.prescription_id}\n"
                f"Medication: {self.medication_name}\n"
                f"Dosage: {self.dosage}\n"
                f"Duration: {self.duration}\n"
                f"Issued By: {self.issued_by.name}\n"
                f"Issued To: {self.issued_to.name}\n"
                f"Date Issued: {self.date_issued}\n"
                f"Status: {self.status}")

class Appointment:
    def __init__(self, appointment_id, patient, doctor, date, time, description):
        self.appointment_id = appointment_id
        self.patient = patient           # Patient object
        self.doctor = doctor             # Doctor object
        self.date = date
        self.time = time
        self.description = description
        self.status = "scheduled"        # scheduled / completed / cancelled

    def cancel_appointment(self):
        if self.status == "scheduled":
            self.status = "cancelled"
            print(f"Appointment {self.appointment_id} cancelled")
        else:
            print(f"Appointment cannot be cancelled — current status: {self.status}")

    def update_appointment(self, date=None, time=None, description=None):
        if date:
            self.date = date
        if time:
            self.time = time
        if description:
            self.description = description
        print(f"Appointment {self.appointment_id} updated")

    def check_appointment(self):
        return str(self)

    def __str__(self):
        return (f"Appointment ID: {self.appointment_id}\n"
                f"Patient: {self.patient.name}\n"
                f"Doctor: {self.doctor.name}\n"
                f"Date: {self.date}\n"
                f"Time: {self.time}\n"
                f"Description: {self.description}\n"
                f"Status: {self.status}")

class Bill:
    def __init__(self, bill_id, patient, generated_by, date_generated):
        self.bill_id = bill_id
        self.patient = patient           # Patient object
        self.generated_by = generated_by # Pharmacist object
        self.date_generated = date_generated
        self.items = []                  # list of dicts {description, amount}
        self.total_amount = 0.0
        self.status = "unpaid"           # unpaid / paid

    def add_item(self, description, amount):
        self.items.append({"description": description, "amount": amount})
        self.calculate_total()
        print(f"Item added: {description} — ${amount:.2f}")

    def calculate_total(self):
        self.total_amount = sum(item["amount"] for item in self.items)
        return self.total_amount

    def mark_paid(self):
        if self.status == "unpaid":
            self.status = "paid"
            print(f"Bill {self.bill_id} marked as paid. Total: ${self.total_amount:.2f}")
        else:
            print(f"Bill {self.bill_id} is already paid")

    def __str__(self):
        item_lines = "\n".join(
            f"  - {item['description']}: ${item['amount']:.2f}" 
            for item in self.items
        )
        return (f"Bill ID: {self.bill_id}\n"
                f"Patient: {self.patient.name}\n"
                f"Generated By: {self.generated_by.name}\n"
                f"Date: {self.date_generated}\n"
                f"Items:\n{item_lines}\n"
                f"Total: ${self.total_amount:.2f}\n"
                f"Status: {self.status}")

class Equipment:
    def __init__(self, equipment_id, equipment_name, ward_id):
        self.equipment_id = equipment_id
        self.equipment_name = equipment_name
        self.ward_id = ward_id
        self.status = "available"        # available / in use / maintenance
        self.assigned_to = None          # Patient ID or None

    def assign(self, patient):
        if self.status == "available":
            self.status = "in use"
            self.assigned_to = patient.patient_id
            print(f"{self.equipment_name} assigned to {patient.name}")
        else:
            print(f"{self.equipment_name} is currently unavailable — status: {self.status}")

    def release(self):
        if self.status == "in use":
            self.status = "available"
            self.assigned_to = None
            print(f"{self.equipment_name} released and now available")
        else:
            print(f"{self.equipment_name} is not currently in use")

    def set_maintenance(self):
        self.status = "maintenance"
        self.assigned_to = None
        print(f"{self.equipment_name} set to maintenance mode")

    def __str__(self):
        return (f"Equipment ID: {self.equipment_id}\n"
                f"Equipment Name: {self.equipment_name}\n"
                f"Ward ID: {self.ward_id}\n"
                f"Status: {self.status}\n"
                f"Assigned To: {self.assigned_to}")

class Storage:
    def __init__(self, storage_id, branch_id):
        self.storage_id = storage_id
        self.branch_id = branch_id
        self.items = []                  # list of dicts {item_id, item_name, quantity, distributor_name, shipment_id, shipment_date}

    def add_shipment(self, item_id, item_name, quantity, distributor_name, shipment_id, shipment_date):
        for item in self.items:
            if item["item_id"] == item_id:
                item["quantity"] += quantity
                print(f"Stock updated: {item_name} — new quantity: {item['quantity']}")
                return
        self.items.append({
            "item_id": item_id,
            "item_name": item_name,
            "quantity": quantity,
            "distributor_name": distributor_name,
            "shipment_id": shipment_id,
            "shipment_date": shipment_date
        })
        print(f"New item added to storage: {item_name} — quantity: {quantity}")

    def check_stock(self, item_id):
        for item in self.items:
            if item["item_id"] == item_id:
                print(f"{item['item_name']} — quantity: {item['quantity']}")
                return item["quantity"]
        print("Item not found in storage")
        return 0

    def update_stock(self, item_id, quantity_used):
        for item in self.items:
            if item["item_id"] == item_id:
                if item["quantity"] >= quantity_used:
                    item["quantity"] -= quantity_used
                    print(f"{item['item_name']} stock updated — remaining: {item['quantity']}")
                else:
                    print(f"Insufficient stock for {item['item_name']} — available: {item['quantity']}")
                return
        print("Item not found in storage")

    def __str__(self):
        item_lines = "\n".join(
            f"  - {item['item_name']} (ID: {item['item_id']}) — qty: {item['quantity']}, distributor: {item['distributor_name']}"
            for item in self.items
        )
        return (f"Storage ID: {self.storage_id}\n"
                f"Branch ID: {self.branch_id}\n"
                f"Items:\n{item_lines}")

class Bed:
    def __init__(self, bed_id, ward_id):
        self.bed_id = bed_id
        self.ward_id = ward_id
        self.status = "available"        # available / occupied / maintenance
        self.assigned_patient = None     # Patient ID or None

    def assign_patient(self, patient):
        if self.status == "available":
            self.status = "occupied"
            self.assigned_patient = patient.patient_id
            print(f"Bed {self.bed_id} assigned to {patient.name}")
        else:
            print(f"Bed {self.bed_id} is unavailable — status: {self.status}")

    def free_bed(self):
        if self.status == "occupied":
            self.status = "available"
            self.assigned_patient = None
            print(f"Bed {self.bed_id} is now available")
        else:
            print(f"Bed {self.bed_id} is not currently occupied")

    def set_maintenance(self):
        self.status = "maintenance"
        self.assigned_patient = None
        print(f"Bed {self.bed_id} set to maintenance mode")

    def __str__(self):
        return (f"Bed ID: {self.bed_id}\n"
                f"Ward ID: {self.ward_id}\n"
                f"Status: {self.status}\n"
                f"Assigned Patient: {self.assigned_patient}")   

class Ward:
    def __init__(self, ward_id, ward_name, branch_id, bed_capacity):
        self.ward_id = ward_id
        self.ward_name = ward_name
        self.branch_id = branch_id
        self.bed_capacity = bed_capacity
        self.beds = []                   # list of Bed objects
        self.assigned_nurses = []        # list of Nurse objects

    def add_bed(self, bed):
        if len(self.beds) < self.bed_capacity:
            self.beds.append(bed)
            print(f"Bed {bed.bed_id} added to {self.ward_name}")
        else:
            print(f"Ward {self.ward_name} is at full capacity ({self.bed_capacity} beds)")

    def get_available_beds(self):
        available = [bed for bed in self.beds if bed.status == "available"]
        print(f"{len(available)} bed(s) available in {self.ward_name}")
        return available

    def assign_nurse(self, nurse):
        if nurse not in self.assigned_nurses:
            self.assigned_nurses.append(nurse)
            print(f"Nurse {nurse.name} assigned to {self.ward_name}")
        else:
            print(f"Nurse {nurse.name} is already assigned to {self.ward_name}")

    def get_ward_info(self):
        return str(self)

    def __str__(self):
        return (f"Ward ID: {self.ward_id}\n"
                f"Ward Name: {self.ward_name}\n"
                f"Branch ID: {self.branch_id}\n"
                f"Bed Capacity: {self.bed_capacity}\n"
                f"Beds Available: {len([b for b in self.beds if b.status == 'available'])}\n"
                f"Nurses Assigned: {len(self.assigned_nurses)}")

class Admission:
    def __init__(self, admission_id, patient, ward, bed, admitted_by, admission_date):
        self.admission_id = admission_id
        self.patient = patient           # Patient object
        self.ward = ward                 # Ward object
        self.bed = bed                   # Bed object
        self.admitted_by = admitted_by   # Staff object
        self.admission_date = admission_date
        self.discharge_date = None
        self.status = "active"           # active / discharged
        self.is_emergency = False

    def admit(self):
        self.bed.assign_patient(self.patient)
        print(f"Patient {self.patient.name} admitted to {self.ward.ward_name}, Bed {self.bed.bed_id}")

    def discharge(self):
        if self.status == "active":
            self.status = "discharged"
            self.discharge_date = datetime.now()
            self.bed.free_bed()
            print(f"Patient {self.patient.name} discharged from {self.ward.ward_name}")
        else:
            print(f"Patient {self.patient.name} is already discharged")

    def get_admission_info(self):
        return str(self)

    def __str__(self):
        return (f"Admission ID: {self.admission_id}\n"
                f"Patient: {self.patient.name}\n"
                f"Ward: {self.ward.ward_name}\n"
                f"Bed: {self.bed.bed_id}\n"
                f"Admitted By: {self.admitted_by.name}\n"
                f"Admission Date: {self.admission_date}\n"
                f"Discharge Date: {self.discharge_date}\n"
                f"Status: {self.status}\n"
                f"Is Emergency: {self.is_emergency}")

class EmergencyAdmission(Admission):
    def __init__(self, admission_id, patient, ward, bed, admitted_by, admission_date, condition, approximate_age, gender):
        super().__init__(admission_id, patient, ward, bed, admitted_by, admission_date)
        self.is_emergency = True
        self.condition = condition           # presenting condition
        self.approximate_age = approximate_age
        self.gender = gender
        self.registration_complete = False

    def complete_registration(self, patient):
        self.patient = patient
        self.registration_complete = True
        print(f"Registration completed for emergency patient: {patient.name}")

    def flag_incomplete(self):
        self.registration_complete = False
        print(f"Admission {self.admission_id} flagged as incomplete — full registration still required")

    def __str__(self):
        return (super().__str__() +
                f"\nCondition: {self.condition}\n"
                f"Approximate Age: {self.approximate_age}\n"
                f"Gender: {self.gender}\n"
                f"Registration Complete: {self.registration_complete}")

class Inpatient(Patient):
    def __init__(self, patient_id, name, phone, email, emergency_contact, id_type, id_number, medical_record, admission, ward, bed, admission_date):
        super().__init__(patient_id, name, phone, email, emergency_contact, id_type, id_number, medical_record)
        self.admission = admission       # Admission object
        self.ward = ward                 # Ward object
        self.bed = bed                   # Bed object
        self.admission_date = admission_date
        self.discharge_date = None

    def get_admission_info(self):
        return (f"Ward: {self.ward.ward_name}\n"
                f"Bed: {self.bed.bed_id}\n"
                f"Admission Date: {self.admission_date}\n"
                f"Discharge Date: {self.discharge_date}")

    def discharge(self):
        if self.discharge_date is None:
            self.discharge_date = datetime.now()
            self.bed.free_bed()
            print(f"Patient {self.name} discharged from {self.ward.ward_name}")
        else:
            print(f"Patient {self.name} is already discharged")

    def __str__(self):
        return (super().__str__() +
                f"\nWard: {self.ward.ward_name}\n"
                f"Bed: {self.bed.bed_id}\n"
                f"Admission Date: {self.admission_date}\n"
                f"Discharge Date: {self.discharge_date}")

class ICUPatient(Inpatient):
    def __init__(self, patient_id, name, phone, email, emergency_contact, id_type, id_number, medical_record, admission, ward, bed, admission_date, critical_level):
        super().__init__(patient_id, name, phone, email, emergency_contact, id_type, id_number, medical_record, admission, ward, bed, admission_date)
        self.critical_level = critical_level  # stable / critical / severe
        self.assigned_equipment = []

    def assign_equipment(self, equipment):
        if equipment.status == "available":
            equipment.assign(self)
            self.assigned_equipment.append(equipment)
            print(f"{equipment.equipment_name} assigned to ICU patient {self.name}")
        else:
            print(f"{equipment.equipment_name} is not available")

    def remove_equipment(self, equipment):
        if equipment in self.assigned_equipment:
            equipment.release()
            self.assigned_equipment.remove(equipment)
            print(f"{equipment.equipment_name} removed from ICU patient {self.name}")
        else:
            print(f"{equipment.equipment_name} not found in patient's assigned equipment")

    def update_critical_level(self, new_level):
        valid_levels = ["stable", "critical", "severe"]
        if new_level in valid_levels:
            self.critical_level = new_level
            print(f"Patient {self.name} critical level updated to {new_level}")
        else:
            print(f"Invalid critical level — use: stable, critical, or severe")

    def __str__(self):
        return (super().__str__() +
                f"\nCritical Level: {self.critical_level}\n"
                f"Assigned Equipment: {[e.equipment_name for e in self.assigned_equipment]}")

class GeneralPatient(Inpatient):
    def __init__(self, patient_id, name, phone, email, emergency_contact, id_type, id_number, medical_record, admission, ward, bed, admission_date):
        super().__init__(patient_id, name, phone, email, emergency_contact, id_type, id_number, medical_record, admission, ward, bed, admission_date)
        self.ward_type = "General"

    def __str__(self):
        return (super().__str__() +
                f"\nWard Type: {self.ward_type}")

class PrivatePatient(Inpatient):
    def __init__(self, patient_id, name, phone, email, emergency_contact, id_type, id_number, medical_record, admission, ward, bed, admission_date, room_number):
        super().__init__(patient_id, name, phone, email, emergency_contact, id_type, id_number, medical_record, admission, ward, bed, admission_date)
        self.room_number = room_number
        self.ward_type = "Private"
        self.premium_services = []

    def add_premium_service(self, service):
        self.premium_services.append(service)
        print(f"Premium service added for {self.name}: {service}")

    def get_room_info(self):
        return (f"Room Number: {self.room_number}\n"
                f"Ward Type: {self.ward_type}\n"
                f"Premium Services: {self.premium_services}")

    def __str__(self):
        return (super().__str__() +
                f"\nRoom Number: {self.room_number}\n"
                f"Ward Type: {self.ward_type}\n"
                f"Premium Services: {self.premium_services}")

class Management(Employee):
    def __init__(self, employee_id, name, branch_id, phone, email, department):
        super().__init__(employee_id, name, "Management", branch_id, phone, email)
        self.department = department

    def __str__(self):
        return (super().__str__() +
                f"\nDepartment: {self.department}")

    def hire_employee(self, staff_list, employee):
        staff_list.append(employee)
        print(f"{employee.name} has been hired as {employee.role}")

    def fire_employee(self, staff_list, employee_id):
        for employee in staff_list:
            if employee.employee_id == employee_id:
                staff_list.remove(employee)
                print(f"{employee.name} has been removed from staff")
                return
        print("Employee not found in staff list")
        # TODO (GUI): Add confirmation dialog before removing staff

    def transfer_employee(self, employee, new_branch_id):
        employee.branch_id = new_branch_id
        print(f"{employee.name} transferred to branch {new_branch_id}")

class Department:
    def __init__(self, department_id, department_name, branch_id, head_doctor):
        self.department_id = department_id
        self.department_name = department_name
        self.branch_id = branch_id
        self.head_doctor = head_doctor
        self.staff = []

    def add_staff(self, employee):
        if employee not in self.staff:
            self.staff.append(employee)
            print(f"{employee.name} added to {self.department_name}")
        else:
            print(f"{employee.name} is already in {self.department_name}")

    def remove_staff(self, employee_id):
        for employee in self.staff:
            if employee.employee_id == employee_id:
                self.staff.remove(employee)
                print(f"{employee.name} removed from {self.department_name}")
                return
        print("Employee not found in department")
        # TODO (GUI): Add confirmation dialog before removing staff

    def get_staff(self):
        return [str(s) for s in self.staff]

    def get_department_info(self):
        return str(self)

    def __str__(self):
        return (f"Department ID: {self.department_id}\n"
                f"Department Name: {self.department_name}\n"
                f"Branch ID: {self.branch_id}\n"
                f"Head Doctor: {self.head_doctor.name}\n"
                f"Staff Count: {len(self.staff)}")

class Branch:
    def __init__(self, branch_id, location):
        self.branch_id = branch_id
        self.location = location
        self.staff = []
        self.storage = None
        self.departments = []
        self.wards = []

    def add_staff(self, employee):
        if employee not in self.staff:
            self.staff.append(employee)
            print(f"{employee.name} added to branch {self.branch_id}")
        else:
            print(f"{employee.name} is already in this branch")

    def remove_staff(self, employee_id):
        for employee in self.staff:
            if employee.employee_id == employee_id:
                self.staff.remove(employee)
                print(f"{employee.name} removed from branch {self.branch_id}")
                return
        print("Employee not found in branch")

    def get_staff(self):
        return [str(s) for s in self.staff]

    def add_department(self, department):
        self.departments.append(department)
        print(f"Department {department.department_name} added to branch {self.branch_id}")

    def add_ward(self, ward):
        self.wards.append(ward)
        print(f"Ward {ward.ward_name} added to branch {self.branch_id}")

    def get_branch_info(self):
        return str(self)

    def __str__(self):
        return (f"Branch ID: {self.branch_id}\n"
                f"Location: {self.location}\n"
                f"Staff Count: {len(self.staff)}\n"
                f"Departments: {len(self.departments)}\n"
                f"Wards: {len(self.wards)}")

class Hospital:
    def __init__(self, hospital_name, established_date):
        self.hospital_name = hospital_name
        self.established_date = established_date
        self.branches = []
        self.departments = []

    def add_branch(self, branch):
        self.branches.append(branch)
        print(f"Branch {branch.branch_id} added to {self.hospital_name}")

    def get_branch(self, branch_id):
        for branch in self.branches:
            if branch.branch_id == branch_id:
                return branch
        print(f"Branch {branch_id} not found")
        return None

    def add_department(self, department):
        self.departments.append(department)
        print(f"Department {department.department_name} added to {self.hospital_name}")

    def get_department(self, department_id):
        for department in self.departments:
            if department.department_id == department_id:
                return department
        print(f"Department {department_id} not found")
        return None

    def get_all_staff(self):
        all_staff = []
        for branch in self.branches:
            all_staff.extend(branch.staff)
        return all_staff

    def get_all_patients(self):
        all_patients = []
        for branch in self.branches:
            for ward in branch.wards:
                for bed in ward.beds:
                    if bed.assigned_patient is not None:
                        all_patients.append(bed.assigned_patient)
        return all_patients

    def __str__(self):
        return (f"Hospital Name: {self.hospital_name}\n"
                f"Established: {self.established_date}\n"
                f"Branches: {len(self.branches)}\n"
                f"Departments: {len(self.departments)}")

class VitalSigns:
    def __init__(self, vitals_id, patient):
        self.vitals_id = vitals_id
        self.patient = patient
        self.readings = []

    def add_reading(self, heart_rate, blood_pressure_systolic,
                    blood_pressure_diastolic, oxygen_level,
                    temperature, timestamp=None):
        if timestamp is None:
            timestamp = datetime.now()
        reading = {
            "timestamp": timestamp,
            "heart_rate": heart_rate,
            "blood_pressure_systolic": blood_pressure_systolic,
            "blood_pressure_diastolic": blood_pressure_diastolic,
            "oxygen_level": oxygen_level,
            "temperature": temperature
        }
        self.readings.append(reading)
        print(f"Vitals recorded for {self.patient.name} at {timestamp}")

    def get_latest_reading(self):
        if self.readings:
            return self.readings[-1]
        print("No readings available")
        return None

    def get_all_readings(self):
        return self.readings

    def __str__(self):
        latest = self.get_latest_reading()
        if latest:
            return (f"Patient: {self.patient.name}\n"
                    f"Latest Reading at {latest['timestamp']}:\n"
                    f"  Heart Rate: {latest['heart_rate']} bpm\n"
                    f"  Blood Pressure: {latest['blood_pressure_systolic']}/{latest['blood_pressure_diastolic']} mmHg\n"
                    f"  Oxygen Level: {latest['oxygen_level']}%\n"
                    f"  Temperature: {latest['temperature']}°C")
        return f"No vitals recorded for {self.patient.name}"

class RiskScorer:
    def __init__(self, scorer_id):
        self.scorer_id = scorer_id
        self.thresholds = {
            "heart_rate":               {"min": 60,  "max": 100},
            "blood_pressure_systolic":  {"min": 90,  "max": 140},
            "blood_pressure_diastolic": {"min": 60,  "max": 90},
            "oxygen_level":             {"min": 95,  "max": 100},
            "temperature":              {"min": 36.1,"max": 37.2}
        }

    def score_reading(self, reading):
        score = 0
        flags = []

        if not (self.thresholds["heart_rate"]["min"] <= reading["heart_rate"] <= self.thresholds["heart_rate"]["max"]):
            score += 1
            flags.append(f"Heart Rate abnormal: {reading['heart_rate']} bpm")

        if not (self.thresholds["blood_pressure_systolic"]["min"] <= reading["blood_pressure_systolic"] <= self.thresholds["blood_pressure_systolic"]["max"]):
            score += 1
            flags.append(f"Systolic BP abnormal: {reading['blood_pressure_systolic']} mmHg")

        if not (self.thresholds["blood_pressure_diastolic"]["min"] <= reading["blood_pressure_diastolic"] <= self.thresholds["blood_pressure_diastolic"]["max"]):
            score += 1
            flags.append(f"Diastolic BP abnormal: {reading['blood_pressure_diastolic']} mmHg")

        if not (self.thresholds["oxygen_level"]["min"] <= reading["oxygen_level"] <= self.thresholds["oxygen_level"]["max"]):
            score += 2  # oxygen is weighted higher — most critical vital
            flags.append(f"Oxygen Level critical: {reading['oxygen_level']}%")

        if not (self.thresholds["temperature"]["min"] <= reading["temperature"] <= self.thresholds["temperature"]["max"]):
            score += 1
            flags.append(f"Temperature abnormal: {reading['temperature']}°C")

        return score, flags

    def assess_patient(self, vital_signs):
        reading = vital_signs.get_latest_reading()
        if reading is None:
            print("No readings available to assess")
            return None, []

        score, flags = self.score_reading(reading)

        if score == 0:
            risk_level = "Low"
        elif score <= 2:
            risk_level = "Moderate"
        elif score <= 4:
            risk_level = "High"
        else:
            risk_level = "Critical"

        print(f"Patient: {vital_signs.patient.name}")
        print(f"Risk Score: {score} — Risk Level: {risk_level}")
        for flag in flags:
            print(f"  ⚠ {flag}")

        return risk_level, flags

    def __str__(self):
        return f"RiskScorer ID: {self.scorer_id}"

class Alert:
    def __init__(self, alert_id, patient, risk_level, flags, timestamp=None):
        self.alert_id = alert_id
        self.patient = patient           # Patient object
        self.risk_level = risk_level     # Low / Moderate / High / Critical
        self.flags = flags               # list of abnormal readings
        self.timestamp = timestamp if timestamp else datetime.now()
        self.status = "active"           # active / acknowledged / resolved
        self.acknowledged_by = None      # Staff object

    def acknowledge(self, staff):
        if self.status == "active":
            self.status = "acknowledged"
            self.acknowledged_by = staff
            print(f"Alert {self.alert_id} acknowledged by {staff.name}")
        else:
            print(f"Alert {self.alert_id} is already {self.status}")

    def resolve(self, staff):
        if self.status in ["active", "acknowledged"]:
            self.status = "resolved"
            self.acknowledged_by = staff
            print(f"Alert {self.alert_id} resolved by {staff.name}")
        else:
            print(f"Alert {self.alert_id} is already resolved")

    def __str__(self):
        flag_lines = "\n".join(f"  ⚠ {f}" for f in self.flags)
        return (f"Alert ID: {self.alert_id}\n"
                f"Patient: {self.patient.name}\n"
                f"Risk Level: {self.risk_level}\n"
                f"Timestamp: {self.timestamp}\n"
                f"Status: {self.status}\n"
                f"Acknowledged By: {self.acknowledged_by.name if self.acknowledged_by else 'None'}\n"
                f"Flags:\n{flag_lines}")


def predict_complications(reading, flags):
    """Basic rule-based check for likely complications from a single vitals reading."""
    predictions = []

    hr   = reading["heart_rate"]
    bp_s = reading["blood_pressure_systolic"]
    bp_d = reading["blood_pressure_diastolic"]
    o2   = reading["oxygen_level"]
    temp = reading["temperature"]

    if o2 < 92:
        predictions.append("Risk of Hypoxia / Respiratory Failure")
    elif hr > 100 and o2 < 95:
        predictions.append("Risk of Respiratory Distress")

    if bp_s > 140 and hr > 100:
        predictions.append("Risk of Hypertensive Crisis")

    if bp_s < 90:
        predictions.append("Risk of Shock / Hypotension")

    if temp > 38 and hr > 100:
        predictions.append("Risk of Sepsis / Infection")
    elif temp > 37.2:
        predictions.append("Risk of Fever-related Complication")

    if len(flags) >= 4:
        predictions.append("Risk of Multi-organ Complication")

    return predictions

