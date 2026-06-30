import os
from fastapi import FastAPI, HTTPException, Body
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pydantic import BaseModel
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

from app.gemini_client import GeminiClient

app = FastAPI(
    title="Last-Minute Life Saver API",
    description="Backend API for unscrambling chaotic schedules using Gemini structured outputs.",
    version="1.0.0"
)

# CORS middleware config
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

client = GeminiClient()

class DumpRequest(BaseModel):
    text: str

class ActionPlanRequest(BaseModel):
    title: str
    original_context: str | None = None
    context: str | None = None

    @property
    def get_context(self) -> str:
        return self.original_context or self.context or ""

@app.get("/api/config-check")
def config_check():
    """
    Checks if the backend has been configured with a Gemini API key.
    """
    configured = client.is_configured()
    return {
        "configured": configured,
        "message": "Gemini API key is configured and ready." if configured else "Missing GEMINI_API_KEY environment variable. Please set it in your .env file."
    }

@app.post("/api/unscramble")
async def unscramble(payload: DumpRequest):
    """
    Unscrambles a messy schedule text and returns a list of prioritized, structured tasks.
    """
    if not client.is_configured():
        raise HTTPException(
            status_code=503,
            detail="GEMINI_API_KEY is not set. Please create a .env file with GEMINI_API_KEY=your_key and restart the server."
        )

    if not payload.text.strip():
        raise HTTPException(status_code=400, detail="Dump text cannot be empty.")

    try:
        tasks = await client.extract_tasks(payload.text)
        return {"tasks": tasks}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/action-plan")
async def action_plan(payload: ActionPlanRequest):
    """
    Executes a Micro-Agent for a single task to generate a 3-step action plan and a starter draft.
    """
    if not client.is_configured():
        raise HTTPException(
            status_code=503,
            detail="GEMINI_API_KEY is not set. Please create a .env file with GEMINI_API_KEY=your_key and restart the server."
        )

    if not payload.title.strip():
        raise HTTPException(status_code=400, detail="Task title cannot be empty.")

    try:
        plan = await client.generate_action_plan(payload.title, payload.get_context)
        return plan
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# Mount static files directory
# Note: Ensure static folder exists and contains files
static_dir = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "static")
if not os.path.exists(static_dir):
    os.makedirs(static_dir)

app.mount("/static", StaticFiles(directory=static_dir), name="static")

@app.get("/")
def read_root():
    """
    Serves the main single-page application dashboard.
    """
    index_path = os.path.join(static_dir, "index.html")
    if os.path.exists(index_path):
        return FileResponse(index_path)
    return {
        "status": "online",
        "message": "FastAPI is running, but index.html was not found in the static directory. Please create static/index.html."
    }
