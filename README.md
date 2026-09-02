# ⚡ Brainwave — AI Executive Schedule Unscrambler & Task Intelligence Engine

> **Brainwave** (Last-Minute LifeSaver) transforms chaotic schedule text, raw voice dumps, and frantic task notes into structured, prioritized schedules—powered by Google Gemini 2.5 Flash, OpenRouter REST API, multi-factor priority algorithms, interactive Google Calendar synchronization, and zero-downtime local heuristic fallbacks.

[![Live Demo](https://img.shields.io/badge/🚀_Live_Demo-brain--wire.vercel.app-22c55e?style=for-the-badge&logo=vercel&logoColor=white)](https://brain-wire.vercel.app)
[![GitHub Repository](https://img.shields.io/badge/GitHub-kesava936%2Fbrain--wire-181717?style=for-the-badge&logo=github&logoColor=white)](https://github.com/kesava936/brain-wire)
![Python](https://img.shields.io/badge/Python-3.10+-3776AB?style=for-the-badge&logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-0.110.0-009688?style=for-the-badge&logo=fastapi&logoColor=white)
![Google Gemini](https://img.shields.io/badge/Google_Gemini-2.5_Flash-8E75B2?style=for-the-badge&logo=google&logoColor=white)
![OpenRouter](https://img.shields.io/badge/OpenRouter-API-6366F1?style=for-the-badge&logo=openai&logoColor=white)

---

## 🔗 Live Application & Links

- **🌐 Live Production Web Application**: 👉 **[https://brain-wire.vercel.app](https://brain-wire.vercel.app)**
- **💻 GitHub Source Code**: 👉 **[https://github.com/kesava936/brain-wire](https://github.com/kesava936/brain-wire)**
- **📡 Live Health Check API Endpoint**: 👉 **[https://brain-wire.vercel.app/api/config-check](https://brain-wire.vercel.app/api/config-check)**

---

## 🌟 Key Engineering Features & Highlights

### 1. ⚡ Intelligent Natural Language Task Extraction
Paste any unstructured brain dump (*"Need to finish slide deck for Monday meeting by 2pm, buy groceries at Trader Joes, and hit the gym at 6pm"*). The engine extracts actionable task titles, duration estimates (`1 hour`, `30 mins`), execution slots (`ASAP`, `18:00`), priorities (`High`, `Medium`, `Low`), and categories (`Work`, `Personal`, `Fitness`, `Academic`, `Finance`, `Leisure`).

### 2. 📅 Interactive Dual Dashboards (Timeline & Google Calendar Grid)
- **Timeline View**: Glassmorphic cards with original text context snippets, effort badges, and completion checkboxes.
- **Google Calendar Weekly Grid**: 24-hour, 7-day interactive weekly calendar matching official Google Calendar color palettes (`#E8F0FE` Academic, `#E6F4EA` Fitness, `#FEF7E0` Personal, `#F3E8FF` Work).

### 3. 🎯 Real-Time Synchronized Category & Priority Filtering
- **Category Filter Pills**: Filter by `Academic`, `Fitness`, or `Personal` across both Timeline and Google Calendar views instantly.
- **Sidebar Priority Filter**: Filter by `🚨 High Priority` tasks or reset to `📅 All Tasks`.
- **Live Search**: Instant keyword filtering synced dynamically across all views.

### 4. 🤖 AI Micro-Agent Action Plan Synthesis
Clicking any task card triggers an AI Micro-Agent that generates a **3-step execution plan** and a **copyable starter template/draft** (e.g. email copy, meeting agenda, outline, or code snippet) with one-click clipboard copying.

### 5. 🛡️ Multi-Provider Dual Key Auto-Failover Architecture
- **Dual API Support**: Concurrently handles `GEMINI_API_KEY` (Google AI Studio) and `OPENROUTER_API_KEY` (`sk-or-v1-...`).
- **Format-Aware Auto-Failover**: Queries native Google Gemini API (`generativelanguage.googleapis.com`) first. If quota/billing is exhausted (`HTTP 429`), it seamlessly switches to OpenRouter API (`openrouter.ai`) (`HTTP 200 OK`).
- **Zero-Downtime Local Fallback**: If network or cloud AI services are down, a local Regex Heuristic NLP Engine parses tasks locally in **< 5ms**.

---

## 🏗️ System Architecture & Data Flow

```
┌─────────────────────────────────────────────────────────────────────────┐
│                      Raw Unstructured User Dump                         │
└────────────────────────────────────┬────────────────────────────────────┘
                                     │
                                     ▼
┌─────────────────────────────────────────────────────────────────────────┐
│              Phase 1: Input Cleaning & Schema Enforcement              │
│                 (FastAPI Async Router & Pydantic Engine)                │
└────────────────────────────────────┬────────────────────────────────────┘
                                     │
                                     ▼
┌─────────────────────────────────────────────────────────────────────────┐
│            Phase 2: Multi-Provider AI Feature Extraction Engine         │
│   (Native Google Gemini 2.5 Flash ──[429 Failover]──> OpenRouter API)   │
└────────────────────────────────────┬────────────────────────────────────┘
                                     │
                                     ▼
┌─────────────────────────────────────────────────────────────────────────┐
│               Phase 3: AI Micro-Agent Execution Planner                 │
│              (3-Step Action Plan & Copyable Starter Draft)              │
└────────────────────────────────────┬────────────────────────────────────┘
                                     │
                                     ▼
┌─────────────────────────────────────────────────────────────────────────┐
│          Phase 4: Hybrid Priority Scoring & Interactive UI Grid          │
│          (Timeline View & Google Calendar 7-Day Synchronized Grid)      │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## 📁 Repository Structure

```
brain-wire / last-minute-lifesaver/
│
├── app/                           # FastAPI Backend Application
│   ├── __init__.py                # Package initialization
│   ├── main.py                    # REST API routes, CORS middleware & static router
│   └── gemini_client.py           # Dual-key client (Gemini/OpenRouter), auto-failover & local NLP engine
│
├── static/                        # Single-Page Application (SPA) Frontend
│   ├── index.html                 # Glassmorphic UI layout, category cards & filter pills
│   └── app.js                     # State management, Google Calendar grid math, filter sync & agent drawer
│
├── api/                           # Serverless Deployment Gateway
│   └── index.py                   # Vercel Serverless Function entry point
│
├── .env.example                   # Environment variable configuration template
├── vercel.json                    # Vercel serverless routing configuration
├── Dockerfile                     # Containerized production build file
├── requirements.txt               # Dependencies (fastapi, uvicorn, httpx, python-dotenv, pydantic)
└── README.md                      # Comprehensive project documentation
```

---

## 📡 REST API Documentation

### 1. `GET /api/config-check`
Health diagnostic endpoint verifying backend status and active API key configuration.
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
Generates a 3-step action plan and starter template draft for a selected task.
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

## ⚙️ Local Development Setup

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

# Install required dependencies
pip install -r requirements.txt
```

### 2. Environment Variables Configuration

Create a `.env` file in the root directory (or copy from `.env.example`):

```env
# Native Google AI Studio Key
GEMINI_API_KEY=AQ.Ab8RN6J068z...

# OpenRouter Key
OPENROUTER_API_KEY=sk-or-v1-3ad15f84...
```

*(Note: Supports both keys concurrently with automatic failover. If no key is set or cloud quotas run out, Brainwave automatically falls back to its local Regex Heuristic engine.)*

### 3. Start Local Development Server

```bash
uvicorn app.main:app --port 8000 --reload
```

Open your browser and navigate to: 👉 **`http://localhost:8000`**

---

## 🚀 Production Cloud Deployment

- **Vercel Serverless**: Configured for zero-config Vercel deployment via [`vercel.json`](file:///Users/kesavasasank/last-minute-lifesaver/vercel.json) and [`api/index.py`](file:///Users/kesavasasank/last-minute-lifesaver/api/index.py). Live demo active at **[https://brain-wire.vercel.app](https://brain-wire.vercel.app)**.
- **Activating Cloud AI Features on Vercel**:
  1. Go to your **Vercel Dashboard** -> Project **Settings** -> **Environment Variables**.
  2. Add `GEMINI_API_KEY` (or `OPENROUTER_API_KEY`).
  3. Click **Save** and redeploy. System status on the live site will switch to **Gemini 2.5 Active**.
- **Docker Container**: Build and run using the included [`Dockerfile`](file:///Users/kesavasasank/last-minute-lifesaver/Dockerfile):
  ```bash
  docker build -t brainwave .
  docker run -p 8000:8000 --env-file .env brainwave
  ```

---

## 📄 License & Repository Details

Distributed under the MIT License. Maintained by **Kesava Sasank** at [`kesava936/brain-wire`](https://github.com/kesava936/brain-wire).
