# ⚡ Brainwave / LifeSaver - AI Schedule Unscrambler & Task Intelligence Engine

> **Brainwave** (LifeSaver) unscramble chaotic schedule text, frantic brain dumps, and raw notes into prioritized structured tasks—combining Google Gemini 2.5 Flash structured outputs, multi-factor priority scoring, AI micro-agent action plan synthesis, and zero-downtime local heuristic fallbacks.

[![GitHub Repository](https://img.shields.io/badge/GitHub-kesava936%2Fbrain--wire-181717?style=for-the-badge&logo=github&logoColor=white)](https://github.com/kesava936/brain-wire)
![Python](https://img.shields.io/badge/Python-3.10+-3776AB?style=for-the-badge&logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-0.110.0-009688?style=for-the-badge&logo=fastapi&logoColor=white)
![Google Gemini](https://img.shields.io/badge/Google_Gemini-2.5_Flash-8E75B2?style=for-the-badge&logo=google&logoColor=white)
![OpenRouter](https://img.shields.io/badge/OpenRouter-API-6366F1?style=for-the-badge&logo=openai&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)

---

## 🌟 Core Features & Live Experience

- **⚡ Unscramble Engine**: Paste any unstructured schedule dump (e.g. *"Need to finish slides by 2pm, hit the gym tonight, buy groceries at Trader Joes, and pay rent by Friday"*). The system extracts distinct actionable tasks, computes duration estimates, assigns logical execution windows, and tags categories automatically.
- **📅 Dual Dashboard Views (Timeline & Google Calendar)**:
  - **Timeline View**: Glassmorphic task cards sorted by priority with category chips, original context snippets, and instant task completion toggling.
  - **Google Calendar Weekly Grid**: Full 24-hour, 7-day interactive weekly calendar grid color-coded matching official Google Calendar design specs (`#E8F0FE` Academic Blue, `#E6F4EA` Fitness Green, `#FEF7E0` Personal Yellow, `#F3E8FF` Work Purple).
- **🎯 Synchronized Interactive Filtering**:
  - **Category Pills**: Filter by `Academic`, `Fitness`, or `Personal` across both Timeline and Google Calendar views simultaneously.
  - **Sidebar Priority Filter**: Filter by `🚨 High Priority` tasks or restore `📅 All Tasks`.
  - **Live Search**: Instant keyword search dynamically filtering task items across both views.
- **🤖 AI Micro-Agent Action Plans**: Clicking any task card opens an AI execution plan drawer generating a **3-step step-by-step action plan** and an **immediate starter template/draft** (e.g., email copy, meeting outline, or code snippet) with one-click clipboard copying.
- **🛡️ Multi-Provider Dual Key Auto-Failover**:
  - Supports `GEMINI_API_KEY` (native Google AI Studio keys) and `OPENROUTER_API_KEY` (`sk-or-v1-...`) concurrently.
  - Automatically queries native Google Gemini API first; if quota is depleted (`HTTP 429`) or errors occur, it instantly performs failover to OpenRouter (`HTTP 200 OK`).
  - Includes a zero-downtime local Regex Heuristic NLP Engine fallback (< 5ms execution) if network connections or cloud providers are unreachable.

---

## 🏗️ System Pipeline & Architecture

```
       ┌─────────────────────────────────────────────────────────┐
       │                Raw Unstructured User Dump               │
       └────────────────────────────┬────────────────────────────┘
                                    │
                                    ▼
       ┌─────────────────────────────────────────────────────────┐
       │       Phase 1: Input Cleaning & Schema Validation       │
       │       (FastAPI, Pydantic Schema, Health Check)          │
       └────────────────────────────┬────────────────────────────┘
                                    │
                                    ▼
       ┌─────────────────────────────────────────────────────────┐
       │       Phase 2: Multi-Factor Category & Task Feature     │
       │   (Gemini 2.5 Flash / OpenRouter / Local Fallback)     │
       └────────────────────────────┬────────────────────────────┘
                                    │
                                    ▼
       ┌─────────────────────────────────────────────────────────┐
       │       Phase 3: AI Micro-Agent Plan & Draft Generator    │
       │       (3-Step Action Plan & Copyable Starter Draft)     │
       └────────────────────────────┬────────────────────────────┘
                                    │
                                    ▼
       ┌─────────────────────────────────────────────────────────┐
       │       Phase 4: Hybrid Priority Scoring & Calendar Grid  │
       │     (Google Calendar 7-Day Grid & Category Filters)     │
       └────────────────────────────┴────────────────────────────┘
```

---

## 📁 Project Architecture & File Structure

```
brain-wire / last-minute-lifesaver/
│
├── app/                           # FastAPI Backend Application
│   ├── __init__.py                # Module initialization
│   ├── main.py                    # REST API routes, CORS middleware & static file server
│   └── gemini_client.py           # Dual-key client (Gemini/OpenRouter), auto-failover & local NLP engine
│
├── static/                        # Frontend Web Client
│   ├── index.html                 # iOS glassmorphism Single-Page App, header bar & filter pills
│   └── app.js                     # State management, Google Calendar grid math, filter sync & execution drawer
│
├── api/                           # Serverless Deployment Gateway
│   └── index.py                   # Vercel Serverless Function entry point
│
├── .env.example                   # Environment variable template
├── .gitignore                     # Git tracking exclusions (.env, __pycache__, node_modules)
├── vercel.json                    # Vercel serverless routing configuration
├── Dockerfile                     # Containerized deployment blueprint
├── requirements.txt               # Dependencies (fastapi, uvicorn, httpx, python-dotenv, pydantic)
└── README.md                      # Complete project documentation
```

---

## 📡 REST API Specifications

### 1. `GET /api/config-check`
Checks backend API key configuration status.
- **Response `200 OK`**:
```json
{
  "configured": true,
  "message": "Gemini API key is configured and ready."
}
```

### 2. `POST /api/unscramble`
Extracts structured tasks from raw user schedule dumps.
- **Request Body**:
```json
{
  "text": "Need to finish slide deck for Monday meeting by 2pm, buy groceries at Trader Joes, and hit the gym at 6pm."
}
```
- **Response `200 OK`**:
```json
{
  "tasks": [
    {
      "title": "Finish slide deck for Monday meeting",
      "original_context": "Need to finish the slide deck for Monday meeting by 2pm",
      "priority": "High",
      "time_estimate": "2 hours",
      "suggested_time": "ASAP",
      "category": "Work"
    },
    {
      "title": "Buy groceries at Trader Joes",
      "original_context": "buy groceries at Trader Joes",
      "priority": "Medium",
      "time_estimate": "45 mins",
      "suggested_time": "Evening",
      "category": "Personal"
    },
    {
      "title": "Hit the gym",
      "original_context": "hit the gym at 6pm",
      "priority": "Medium",
      "time_estimate": "1 hour",
      "suggested_time": "18:00",
      "category": "Fitness"
    }
  ]
}
```

### 3. `POST /api/action-plan`
Executes an AI Micro-Agent for a single task to generate a 3-step action plan and starter template draft.
- **Request Body**:
```json
{
  "title": "Finish slide deck for Monday meeting",
  "original_context": "Need to finish the slide deck for Monday meeting by 2pm"
}
```
- **Response `200 OK`**:
```json
{
  "step_1": "Review existing slide deck content and identify incomplete sections.",
  "step_2": "Gather necessary data, graphics, and key bullet points for the presentation.",
  "step_3": "Populate remaining slides and rehearse presentation timing.",
  "draft": "Subject: Monday Sync Agenda & Presentation Outline\n\n1. Project Overview\n2. Key Metrics & Achievements\n3. Next Steps & Q&A"
}
```

---

## ⚙️ Local Setup & Execution Guide

### 1. Clone & Set Up Virtual Environment

```bash
git clone https://github.com/kesava936/brain-wire.git
cd brain-wire

# Create virtual environment
python3 -m venv venv

# Activate virtual environment
# macOS/Linux:
source venv/bin/activate
# Windows (PowerShell):
# .\venv\Scripts\Activate.ps1

# Install dependencies
pip install -r requirements.txt
```

### 2. Configure Credentials (`.env`)

Create a `.env` file in the root directory:

```env
# Google AI Studio API Key (Native Gemini 2.5 Flash)
GEMINI_API_KEY=AQ.Ab8RN6J068z...

# OpenRouter API Key (Supports OpenRouter model routing)
OPENROUTER_API_KEY=sk-or-v1-3ad15f84...
```

*(Note: If no key is set or cloud quotas run out, Brainwave automatically falls back to its local Regex Heuristic engine without crashing.)*

### 3. Launch Development Server

```bash
uvicorn app.main:app --port 8000 --reload
```

### 4. Open in Browser

Open your browser and navigate to:
👉 **`http://localhost:8000`**

---

## 🚀 Cloud & Production Deployment

- **Vercel Serverless**: The application includes [`api/index.py`](file:///Users/kesavasasank/last-minute-lifesaver/api/index.py) and [`vercel.json`](file:///Users/kesavasasank/last-minute-lifesaver/vercel.json) ready for one-click deployment on Vercel.
- **Docker Container**: Build and launch the containerized application using the included [`Dockerfile`](file:///Users/kesavasasank/last-minute-lifesaver/Dockerfile):
  ```bash
  docker build -t brainwave .
  docker run -p 8000:8000 --env-file .env brainwave
  ```

---

## 📄 License & Repository

Distributed under the MIT License. Repository maintained at [`kesava936/brain-wire`](https://github.com/kesava936/brain-wire).
