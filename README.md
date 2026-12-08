# Hospital Management System with AI Assistance

My final-year Computing Science project (Coventry University, via PSB Academy, 2026). It is a web app that gives hospital staff a dashboard suited to their role.

> This is a student project, not a real medical system. Use fake patient data only. The live demo is currently offline.

## What it does

| Role | Main tasks |
|---|---|
| Nurse | Record vital signs, review alerts, write visit notes |
| Doctor | Diagnose, prescribe, manage appointments, view discharge summaries |
| Receptionist | Register patients, book appointments, handle billing |
| Pharmacist | Dispense prescriptions, manage stock |
| Management | View reports, staff accounts, inventory and audit log |

It also includes:

- **Vital sign alerts:** fixed rules flag abnormal readings and possible complications. This is not machine learning.
- **AI chat assistant:** answers questions by adding current database records to a prompt sent to OpenAI.

## Built with

- **Frontend:** React, Vite, Tailwind CSS
- **Backend:** Python, FastAPI, SQLAlchemy
- **Database:** SQLite locally, PostgreSQL when deployed
- **AI:** OpenAI API

## Run it locally

You need Python 3.11 or newer and Node.js 22.12 or newer.

**Backend**

```bash
cd hms-web/backend
pip install -r requirements.txt
uvicorn main:app --reload
```

The AI chat needs an `OPENAI_API_KEY` environment variable. The rest of the app runs without it.

**Frontend** (in a second terminal)

```bash
cd hms-web/frontend
npm install
npm run dev
```

Then open http://localhost:5173.

**Demo logins** (for local use only)

| Role | ID | Password |
|---|---|---|
| Nurse | E001 | nurse123 |
| Doctor | E002 | doctor123 |
| Receptionist | E003 | recep123 |
| Pharmacist | E004 | pharma123 |
| Management | E005 | mgmt123 |

## Known limitations

- The backend checks that a user is logged in, but does not enforce their role.
- The login signing key is written in the code, so logins can be forged.
- Dispensing a prescription does not reduce medicine stock.
- The same doctor can be booked twice for one time slot.
- Impossible vital sign values are accepted.

## What I would improve next

1. Enforce roles in the backend and move secrets into environment variables.
2. Fix the stock, booking and input checks.
3. Add automated tests.
