# ⚡ Last-Minute Life Saver

A premium, dark-themed productivity web application designed to help you instantly unscramble chaotic schedules, tasks, and notes, organizing them into a structured timeline and providing micro-agent assistance to tackle them.

Built using **Python (FastAPI)** for the backend, **Tailwind CSS v4 CDN** for the frontend, and the **Google Gemini 2.5 Flash** model for intelligent scheduling and plan drafting.

---

## Key Features

1. **Chaos Input Engine**: A clean, glowing interface where you can dump chaotic, unstructured notes or schedules (e.g. *"Meeting with boss at 2pm, need to buy milk, plan Sarah's birthday by 5pm..."*).
2. **AI Timeline Extraction**: Uses Gemini structured outputs to parse raw text, assign priorities (**High**, **Medium**, **Low**), estimate task durations, and organize them chronologically.
3. **AI Micro-Agent Execution**: Run an individual AI Micro-Agent on any task to generate:
   - An immediate, actionable **3-step execution plan** with checkboxes.
   - An instant **actionable starter template / draft** (e.g. drafted email, script, or check-off checklist) ready to copy to your clipboard with one click.
4. **Configuration Check**: Proactively notifies you via the UI if the Gemini API key is missing.

---

## Tech Stack

- **Backend**: FastAPI, Uvicorn, HTTPX
- **Frontend**: Plain HTML5, Tailwind CSS v4 (Play CDN), Vanilla JavaScript
- **AI Model**: Google Gemini 2.5 Flash

---

## Installation & Setup

Follow these steps to run the application locally:

### 1. Prerequisites
Ensure you have **Python 3.10+** and `pip` installed on your machine.

### 2. Set Up Virtual Environment
Initialize a clean Python virtual environment and install the required dependencies:

```bash
# Create virtual environment
python3 -m venv venv

# Activate virtual environment
# On macOS/Linux:
source venv/bin/activate
# On Windows (cmd):
# venv\Scripts\activate.bat
# On Windows (PowerShell):
# .\venv\Scripts\Activate.ps1

# Install requirements
pip install -r requirements.txt
```

### 3. Configure Gemini API Key
Obtain an API key from [Google AI Studio](https://aistudio.google.com/). 

In the root of the project, edit the `.env` file (or copy `.env.example`) and insert your API key:
```env
GEMINI_API_KEY=your_actual_api_key_here
```

### 4. Run the Application
Start the Uvicorn development server:

```bash
uvicorn app.main:app --reload
```

The server will run on `http://127.0.0.1:8000`.

### 5. Access the Web Dashboard
Open your web browser and navigate to:
👉 **[http://localhost:8000](http://localhost:8000)**

---

## Project Structure

```
├── app/
│   ├── __init__.py
│   ├── gemini_client.py  # Gemini API interaction (Structured outputs)
│   └── main.py           # FastAPI endpoints and static file hosting
├── static/
│   ├── index.html        # Glassmorphic dashboard UI
│   └── app.js            # Client-side state and rendering logic
├── .env                  # Local environment configuration (GIT IGNORED)
├── .env.example          # Environment variable template
├── requirements.txt      # Python dependencies
└── README.md             # Project documentation
```

---

## How to Test Without Typing
We've included **Quick Fill Chips** on the left side of the dashboard:
1. Click **💼 Corporate Mess** or **🎓 Student Deadline Crunch** to populate the input engine with sample chaotic logs.
2. Click **Unscramble Chaos** to watch the timeline populate instantly!
3. Click **Run Micro-Agent** on any card to see a custom 3-step action plan and template.
