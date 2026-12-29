<div align="center">

![Banner](https://capsule-render.vercel.app/api?type=waving&color=F59E0B&height=220&section=header&text=API%20DriftWatch&fontSize=60&fontColor=0C0A09&animation=fadeIn)
[![Typing](https://readme-typing-svg.demolab.com?font=Fira+Code&size=24&duration=3000&pause=1000&color=F59E0B&center=true&vCenter=true&width=800&lines=Know+what+your+API+changes+could+break;Detect+breaking+changes+before+deployment;Find+the+apps+that+depend+on+your+API)](https://git.io/typing-svg)

![Python](https://img.shields.io/badge/Python-3.12+-F59E0B?logo=python&logoColor=1C1917)
![FastAPI](https://img.shields.io/badge/FastAPI-backend-F59E0B?logo=fastapi&logoColor=1C1917)
![React](https://img.shields.io/badge/React-frontend-F59E0B?logo=react&logoColor=1C1917)
![Tests](https://img.shields.io/badge/tests-pytest-F59E0B?logo=pytest&logoColor=1C1917)

[![Backend status](https://img.shields.io/website?url=https%3A%2F%2Fapidriftwatch.onrender.com%2Fhealth&label=backend&up_message=online&down_message=offline&up_color=F59E0B&down_color=red&labelColor=1C1917&style=for-the-badge)](https://apidriftwatch.onrender.com/docs)

[**Live Backend**](https://apidriftwatch.onrender.com) · [**API Docs**](https://apidriftwatch.onrender.com/docs)

</div>

---

## ✨ What it does

API DriftWatch compares two versions of an OpenAPI specification and answers the questions developers ask before releasing a change:

| Question | What DriftWatch shows |
| --- | --- |
| What changed? | Added, removed and modified endpoints, parameters and fields |
| Is it dangerous? | Each change labelled **breaking** or **non-breaking** |
| Who will it affect? | Dependent applications that read the changed fields |
| How risky is it? | A score from 0 to 100 with a level: none, low, medium or high |
| What should I test? | A regression test suggestion for each change |

> **Example:** removing `delivery_time` from `GET /restaurant` is flagged as breaking, and the Food Ordering App is listed as affected.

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
```

---

## 📊 Developer stats

<div align="center">

![Stats](https://github-readme-stats.vercel.app/api?username=Tharsiga-21&show_icons=true&title_color=F59E0B&icon_color=F59E0B&text_color=E7E5E4&bg_color=1C1917&border_color=F59E0B)
![Languages](https://github-readme-stats.vercel.app/api/top-langs/?username=Tharsiga-21&layout=compact&title_color=F59E0B&text_color=E7E5E4&bg_color=1C1917&border_color=F59E0B)

</div>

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
uvicorn app.main:app --reload
```

Open **http://127.0.0.1:8000/docs** and try the endpoints there.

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
| `POST` | `/api/impact` | Returns changes, affected apps, risk and tests | `old_spec`, `new_spec`, optional `dependencies` |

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
- Endpoint names must match the format `METHOD /path`, such as `GET /orders`.
- Nested fields use dotted names, such as `address.city`.

---

## 🗂️ Project structure

```
apidriftwatch/
├── frontend/                    React frontend
├── backend/                     Python FastAPI backend
│   ├── app/
│   │   ├── main.py              API routes
│   │   ├── parser.py            Reads OpenAPI files, including nested fields
│   │   ├── analyzer.py          Compares two versions
│   │   ├── impact_analyzer.py   Finds affected apps
│   │   ├── risk_scorer.py       Calculates risk
│   │   └── test_generator.py    Suggests regression tests
│   ├── tests/
│   │   ├── test_parser.py
│   │   ├── test_analyzer.py
│   │   └── test_impact.py
│   └── requirements.txt
├── sample-data/                 Example specs and dependency file
├── docs/                        Architecture notes
├── LICENSE
└── README.md
```

---

## ⚠️ Limitations

- **Nested depth:** objects are compared down to five levels. Deeper fields are not reported.
- **Possible renames** are a guess. They're flagged only when exactly one field of a type is removed and exactly one of the same type is added on the same endpoint. Anything ambiguous is reported as a removal and an addition.
- **Dependencies are manual.** The teams that own the applications must supply the dependency file. DriftWatch can't detect it automatically.
- **Supported formats:** OpenAPI 3, including `$ref` references to schemas in the same file. Swagger 2.0 and references to other files are not supported.

---

## 👥 Team

| Role | Name |
| --- | --- |
| Backend | Tharsiga-21 |
| Frontend | [teammate's name] |

---

<div align="center">

Built for the WEB WORKS hackathon 2026

</div>
