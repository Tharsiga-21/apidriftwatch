<div align="center">

![Banner](https://capsule-render.vercel.app/api?type=waving&color=F59E0B&height=220&section=header&text=API%20DriftWatch&fontSize=60&fontColor=0C0A09&animation=fadeIn)

[![Typing](https://readme-typing-svg.demolab.com?font=Fira+Code&size=24&duration=3000&pause=1000&color=F59E0B&center=true&vCenter=true&width=800&lines=Know+what+your+API+changes+could+break;Detect+breaking+changes+before+deployment;Find+the+apps+that+depend+on+your+API)](https://git.io/typing-svg)

![Python](https://img.shields.io/badge/Python-3.12+-F59E0B?logo=python&logoColor=1C1917)
![FastAPI](https://img.shields.io/badge/FastAPI-backend-F59E0B?logo=fastapi&logoColor=1C1917)
![React](https://img.shields.io/badge/React-frontend-F59E0B?logo=react&logoColor=1C1917)
![Tests](https://img.shields.io/badge/tests-15%20passing-F59E0B?logo=pytest&logoColor=1C1917)

[![Backend status](https://img.shields.io/website?url=https%3A%2F%2Fapidriftwatch.onrender.com%2Fhealth&label=backend&up_message=online&down_message=offline&up_color=F59E0B&down_color=red&labelColor=1C1917&style=for-the-badge)](https://apidriftwatch.onrender.com/docs)

[**Live App**](https://apidriftwatch-nine.vercel.app) · [**Live Backend**](https://apidriftwatch.onrender.com) · [**API Docs**](https://apidriftwatch.onrender.com/docs)

</div>

---

## ✨ What it does

API DriftWatch compares two versions of an OpenAPI specification and answers the questions developers ask before releasing a change:

| Question | What DriftWatch shows |
| --- | --- |
| What changed? | Added, removed and modified endpoints, parameters and fields, including nested fields and array responses |
| Is it dangerous? | Each change labelled **breaking** or **non-breaking** |
| Who will it affect? | Dependent applications that read the changed fields |
| How risky is it? | A score from 0 to 100 with a level: none, low, medium or high |
| What should I test? | A regression test suggestion for each change |

> **Example:** removing `restaurant_name` from `GET /restaurants` is flagged as breaking, and the Restaurant Web App is listed as affected.

---

## 🧭 How it works

```mermaid
flowchart LR
    A[Old API spec] --> C
    B[New API spec] --> C
    D[Dependency file<br/>optional] --> E
    C[Parse and compare] --> E[Find affected apps]
    E --> F[Risk score]
    E --> G[Test suggestions]
    C --> H[Change report]
    H --> I[Dashboard]
```

---

## 🖥️ Dashboard

- **Upload** the old and new specs (JSON or YAML), plus an optional dependency file
- **Compare** to see the breaking and non-breaking changes, the affected applications, the risk level, and the suggested tests
- **AI Intelligence** page with the findings, recommended actions and release recommendation
- **Dark and light themes**, switchable from the top bar

---

## 🛠️ Built with

<div align="center">

[![My Skills](https://skillicons.dev/icons?i=python,fastapi,react,ts,tailwind,git,github,vscode,vercel&theme=dark)](https://skillicons.dev)

</div>

---

## 🚀 Quick start

<details>
<summary><b>Run the backend locally</b></summary>

From the project root in PowerShell:

```powershell
cd backend
py -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
python -m uvicorn app.main:app --reload
```

Open **http://127.0.0.1:8000/docs** and try the endpoints there.

</details>

<details>
<summary><b>Run the frontend locally</b></summary>

In a second PowerShell window:

```powershell
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173**. The frontend calls the live backend by default.

</details>

<details>
<summary><b>Run the tests</b></summary>

From the `backend` folder, with the virtual environment active:

```powershell
pytest -v
```

</details>

---

## 🔌 Endpoints

| Method | Endpoint | Purpose | Upload fields |
| --- | --- | --- | --- |
| `GET` | `/` | Status message | none |
| `GET` | `/health` | Health check | none |
| `POST` | `/api/compare` | Returns the changes | `old_spec`, `new_spec` |
| `POST` | `/api/impact` | Returns changes, affected apps, risk, tests and intelligence | `old_spec`, `new_spec`, optional `dependencies` |

---

## 📦 Dependency file

This file tells DriftWatch which applications use your API and which fields they read. If you don't upload one, the backend uses built-in sample applications.

```json
{
  "apps": [
    {
      "app": "Delivery Tracker",
      "uses": {"GET /orders": ["status", "order_id"]}
    },
    {
      "app": "Food Ordering App",
      "uses": {"GET /restaurant": ["delivery_time", "restaurant_name"]}
    }
  ]
}
```

- Each entry in `apps` is one application.
- Endpoint names must match the format `METHOD /path` exactly, such as `GET /orders`. `GET /restaurant` and `GET /restaurants` are different endpoints.
- Nested fields use dotted names, such as `address.city`.

---

## 🗂️ Project structure

```
apidriftwatch/
├── frontend/                        React + TypeScript dashboard
│   └── src/
│       ├── App.tsx                  Dashboard and results
│       ├── App.css                  Dark and light themes
│       ├── services/api.ts          Calls the backend
│       └── components/
│           └── IntroSplash.tsx      Intro screen
├── backend/                         Python FastAPI backend
│   ├── app/
│   │   ├── main.py                  API routes
│   │   ├── parser.py                Reads OpenAPI files, nested fields and arrays
│   │   ├── analyzer.py              Compares two versions
│   │   ├── impact_analyzer.py       Finds affected apps
│   │   ├── risk_scorer.py           Calculates risk
│   │   ├── test_generator.py        Suggests regression tests
│   │   └── intelligence.py          Explanations and release recommendation
│   ├── tests/
│   │   ├── test_parser.py
│   │   ├── test_arrays.py
│   │   ├── test_analyzer.py
│   │   ├── test_impact.py
│   │   └── test_intelligence.py
│   └── requirements.txt
├── sample-data/                     Example specs and dependency files
├── docs/                            Architecture notes
├── LICENSE
└── README.md
```

---

## ⚠️ Limitations

- **Nested depth:** objects are compared down to five levels. Deeper fields are not reported.
- **Possible renames** are a guess. They're flagged only when exactly one field of a type is removed and exactly one of the same type is added on the same endpoint. Anything ambiguous is reported as a removal and an addition.
- **Dependencies are manual.** The teams that own the applications must supply the dependency file. DriftWatch can't detect it automatically.
- **Only the 200 response** is compared for response fields. Other status codes are not checked.
- **Supported formats:** OpenAPI 3, including `$ref` references to schemas in the same file. Swagger 2.0 and references to other files are not supported.
- **Free hosting:** the backend sleeps when idle, so the first comparison can take up to a minute.

---

## 👥 Team

| Role | Name |
| --- | --- |
| Backend | Tharsiga-21 |
| Frontend | Saishrruthi |

---

<div align="center">

Built for the WEB WORKS hackathon 2026

</div>
