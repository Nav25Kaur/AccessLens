# AccessLens 🔍

**AI-Powered Web Accessibility Scanner**

AccessLens is a full-stack web accessibility scanner that analyzes websites for common accessibility issues and provides actionable results to help developers build more inclusive web experiences.

## 🚀 Features

* 🔍 Scan websites for accessibility violations
* ♿ Detect common WCAG-related accessibility issues
* 📊 Display accessibility violations in a clear format
* ⚠️ Show issue severity and descriptions
* 🔗 Provide links to remediation guidance
* 📄 Generate detailed accessibility reports
* 🖥️ Modern React-based dashboard
* ⚡ FastAPI backend for website scanning

## 🏗️ Architecture

```text
                    ┌─────────────────────┐
                    │      AccessLens     │
                    │    React Frontend   │
                    └──────────┬──────────┘
                               │
                               │ HTTP Request
                               ▼
                    ┌─────────────────────┐
                    │    FastAPI Backend  │
                    └──────────┬──────────┘
                               │
                               ▼
                    ┌─────────────────────┐
                    │ Accessibility Scan  │
                    │      using axe      │
                    └──────────┬──────────┘
                               │
                               ▼
                    ┌─────────────────────┐
                    │  Accessibility     │
                    │      Results       │
                    └─────────────────────┘
```

## 🛠️ Tech Stack

### Frontend

* React
* Vite
* JavaScript
* CSS

### Backend

* Python
* FastAPI
* Uvicorn
* Playwright
* axe-core

### Development Tools

* Git
* GitHub
* VS Code

## 📁 Project Structure

```text
AccessLens/
│
├── backend/
│   ├── main.py
│   ├── scanner/
│   │   ├── __init__.py
│   │   └── accessibility.py
│   │
│   └── axe-reports/
│       ├── example_com.html
│       ├── example_com.json
│       ├── www_wikipedia_org.html
│       └── www_wikipedia_org.json
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── App.css
│   │   ├── index.css
│   │   └── main.jsx
│   ├── package.json
│   └── vite.config.js
│
├── .gitignore
└── README.md
```

## ⚙️ How It Works

1. The user enters a website URL in the AccessLens frontend.
2. The React application sends the URL to the FastAPI backend.
3. The backend launches the website for analysis.
4. Accessibility checks are performed using axe-based scanning.
5. Detected violations are processed by the backend.
6. The results are returned to the frontend.
7. AccessLens displays the detected issues, their impact, descriptions, and remediation guidance.

## ▶️ Running the Project Locally

### 1. Clone the repository

```bash
git clone https://github.com/Nav25Kaur/AccessLens.git
cd AccessLens
```

### 2. Start the backend

```bash
cd backend
```

Create/activate the Python virtual environment and install the required dependencies.

On Windows:

```powershell
.\venv\Scripts\activate
```

Then start FastAPI:

```powershell
uvicorn main:app --reload
```

The backend will run at:

```text
http://127.0.0.1:8000
```

### 3. Start the frontend

Open another terminal:

```powershell
cd frontend
npm install
npm run dev
```

The frontend will be available at the local URL shown by Vite.

## 📊 Example Scan

AccessLens can identify accessibility issues such as:

* Missing semantic landmarks
* Missing or incorrect page structure
* Improperly labelled elements
* Color contrast problems
* Missing accessible names
* Other WCAG-related violations detected by the scanning engine

Each violation can include:

* Issue ID
* Impact/severity
* Description
* Recommended solution
* Documentation/remediation URL

## 🎯 Why AccessLens?

Web accessibility is essential for ensuring that websites can be used by people with different abilities and assistive technologies.

AccessLens aims to make accessibility testing easier for developers by providing a simple interface for scanning websites and understanding the problems that need to be fixed.

## 🔮 Future Improvements

* Accessibility score and overall dashboard
* WCAG 2.1/2.2 filtering
* Historical scan comparison
* Export reports as PDF
* Authentication and user accounts
* Scan history
* CI/CD accessibility testing
* Automated remediation suggestions using AI
* Lighthouse performance integration
* Multi-page website scanning

## 📌 Project Status

**Completed — Full-stack accessibility scanning MVP**

The current version demonstrates end-to-end website accessibility scanning with a React frontend and FastAPI backend.

## 👩‍💻 Author

**Navneet Kaur**

Built as a full-stack accessibility engineering project.
