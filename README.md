# AccessLens 🔍

**AI-powered web accessibility scanner**

AccessLens is a full-stack web application that analyzes websites for accessibility issues and provides developers with actionable information to improve accessibility and usability.

## 🚀 Features

* Scan any public website URL
* Automated accessibility testing using **axe-core**
* Detect accessibility violations
* Display violation severity and descriptions
* Generate detailed accessibility reports
* Backend REST API using FastAPI
* Interactive frontend built with React
* Clean and responsive dashboard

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

### Tools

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
│   └── axe-reports/
│
├── frontend/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── App.css
│   │   └── main.jsx
│   ├── package.json
│   └── vite.config.js
│
└── README.md
```

## ⚙️ How to Run

### 1. Clone the repository

```bash
git clone https://github.com/Nav25Kaur/AccessLens.git
cd AccessLens
```

### 2. Start the backend

```bash
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload
```

### 3. Start the frontend

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Then open the local URL displayed by Vite in your browser.

## 🔎 How It Works

```text
User enters website URL
          ↓
     React Frontend
          ↓
      FastAPI API
          ↓
   Playwright loads page
          ↓
      axe-core scan
          ↓
 Accessibility violations
          ↓
     Results dashboard
```

## 🎯 Purpose

The goal of AccessLens is to make website accessibility testing easier for developers by providing a simple interface for identifying accessibility problems and understanding what needs to be improved.

## 📌 Future Improvements

* Accessibility score and visual analytics
* Historical scan comparison
* PDF report generation
* WCAG guideline mapping
* Authentication and user accounts
* Database for storing scan history
* CI/CD accessibility testing

## 👩‍💻 Author

**Navneet Kaur**

GitHub: https://github.com/Nav25Kaur
