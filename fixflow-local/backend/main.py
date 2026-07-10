from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy import create_engine, Column, Integer, String, JSON, DateTime
from sqlalchemy.orm import declarative_base, sessionmaker
from datetime import datetime
from PIL import Image
from pydantic import BaseModel
from typing import Optional
import io
import os
import time
import json
import shutil
from google import genai
from google.genai import types

# --- FOLDER SETUP FOR IMAGE STORAGE ---
os.makedirs("uploads", exist_ok=True)

# --- DATABASE SETUP (SQLite) ---
SQLALCHEMY_DATABASE_URL = "sqlite:///./fixflow.db"
engine = create_engine(SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

class Case(Base):
    __tablename__ = "cases"
    id = Column(Integer, primary_key=True, index=True)
    status = Column(String, default="Investigating")
    created_at = Column(DateTime, default=datetime.utcnow)
    full_data = Column(JSON, default={})

Base.metadata.create_all(bind=engine)

# --- APP SETUP ---
app = FastAPI()
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount the uploads folder so the React app can load the images
app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")

# 🚨 PASTE YOUR GEMINI API KEY HERE 🚨
os.environ["GEMINI_API_KEY"] = "YOUR_GEMINI_API_KEY_HERE"
client = genai.Client(api_key=os.environ["GEMINI_API_KEY"])

# --- ENDPOINTS ---

@app.post("/api/v1/cases/new")
def create_case():
    db = SessionLocal()
    new_case = Case(status="Investigating", full_data={
        "case_details": {"status": "Investigating", "current_best_guess": "Awaiting Evidence", "evidence_image_url": None},
        "device_details": {"brand": "Unknown", "model_number": "Unknown", "device_type": "Unknown"},
        "timeline": [{"time": datetime.utcnow().isoformat(), "event": "Case Created in Database"}],
        "extracted_evidence": [],
        "probabilities": [],
        "costs": {"difficulty": "Pending AI Assessment"},
        "health": {},
        "savings": 0,
        "action_state": {}
    })
    db.add(new_case)
    db.commit()
    db.refresh(new_case)
    db.close()
    return {"case_id": new_case.id}

@app.post("/api/v1/extract_sticker")
async def extract_sticker(file: UploadFile = File(...)):
    """Analyzes device stickers, saves them, and extracts data."""
    try:
        file_ext = file.filename.split('.')[-1] if '.' in file.filename else 'jpg'
        file_path = f"uploads/sticker_{int(time.time())}.{file_ext}"
        
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
            
        image = Image.open(file_path)
        prompt = """
        Extract the device brand and specific model number from this image (which is likely a device sticker, label, or screen).
        Return ONLY a valid JSON object matching this structure exactly:
        {"brand": "Extracted Brand", "model": "Extracted Model Number"}
        If you cannot clearly read a brand or model, return "Unknown" for that specific field.
        """
        response = client.models.generate_content(
            model='gemini-2.5-flash',
            contents=[image, prompt],
            config=types.GenerateContentConfig(response_mime_type="application/json")
        )
        ai_data = json.loads(response.text.replace('```json', '').replace('```', '').strip())
        ai_data["image_url"] = f"/{file_path}"
        return ai_data
    except Exception as e:
        return {"brand": "Unknown", "model": "Unknown", "error": str(e)}

@app.post("/api/v1/cases/{case_id}/upload_evidence")
async def upload_evidence(
    case_id: int, 
    file: UploadFile = File(...),
    brand: Optional[str] = Form(None),
    model: Optional[str] = Form(None),
    device_type: Optional[str] = Form(None),
    issue: Optional[str] = Form(None)
):
    db = SessionLocal()
    case = db.query(Case).filter(Case.id == case_id).first()
    if not case:
        db.close()
        raise HTTPException(status_code=404, detail="Case not found")

    file_ext = file.filename.split('.')[-1] if '.' in file.filename else 'jpg'
    file_path = f"uploads/evidence_{case_id}_{int(time.time())}.{file_ext}"
    
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    case_data = dict(case.full_data)
    case_data["timeline"].append({"time": datetime.utcnow().isoformat(), "event": "Evidence Image Uploaded", "image_url": f"/{file_path}"})
    case.full_data = case_data
    db.commit()
    
    image = Image.open(file_path)
    user_hints = f"User noted this is a {brand or 'Unknown'} {model or 'Unknown'} ({device_type or 'Device'}). Reported issue category: {issue or 'Unknown'}."
    
    prompt = f"""
    You are an expert hardware diagnostic AI. Analyze this device image.
    {user_hints}
    Return a detailed JSON object exactly matching this structure:
    {{
      "brand": "Detected or confirmed brand",
      "model": "Detected or confirmed model",
      "error_code": "Main issue (e.g. 'Broken Screen', 'BSOD', 'Display Defect')",
      "next_steps": "Detailed paragraph of technician instructions",
      "ai_reasoning": "Explain WHY you think this is the issue based on visual cues",
      "difficulty": "Low / Medium / High - <short reason why>",
      "probabilities": [
        {{"cause": "Primary cause", "prob": 88}},
        {{"cause": "Secondary cause", "prob": 12}}
      ],
      "health": {{"battery": "Healthy", "display": "Critical"}}
    }}
    """
    
    response = client.models.generate_content(
        model='gemini-2.5-flash',
        contents=[image, prompt],
        config=types.GenerateContentConfig(response_mime_type="application/json")
    )
    
    try:
        ai_data = json.loads(response.text.replace('```json', '').replace('```', '').strip())
    except:
        ai_data = {}
        
    data = dict(case.full_data)
    data["device_details"] = {
        "brand": brand if brand and brand != "Unknown" else ai_data.get("brand", "Unknown"), 
        "model_number": model if model and model != "Unknown" else ai_data.get("model", "Unknown"),
        "device_type": device_type if device_type and device_type != "Unknown" else "Device"
    }
    data["case_details"]["current_best_guess"] = ai_data.get("error_code", "Analysis Complete")
    data["case_details"]["status"] = "Analysis Complete"
    data["case_details"]["evidence_image_url"] = f"/{file_path}"
    
    data["extracted_evidence"] = [{
        "ai_confidence_reasoning": ai_data.get("ai_reasoning", "AI completed visual assessment."),
        "case_routing": {"next_action": ai_data.get("next_steps", "Manual review required.")}
    }]
    
    data["probabilities"] = ai_data.get("probabilities", [{"cause": "Unknown Issue", "prob": 100}])
    data["costs"] = {"difficulty": ai_data.get("difficulty", "Medium - Standard procedures apply")}
    data["health"] = ai_data.get("health", {})
    data["timeline"].append({"time": datetime.utcnow().isoformat(), "event": "Vision Model Execution Complete"})
    
    case.full_data = data
    db.commit()
    db.close()
    
    return {"status": "success", "case_id": case_id}

@app.post("/api/v1/cases/{case_id}/step_image")
async def upload_step_image(case_id: int, file: UploadFile = File(...), step_text: str = Form(...)):
    """Allows users to upload a photo during a repair step."""
    db = SessionLocal()
    case = db.query(Case).filter(Case.id == case_id).first()
    if not case:
        db.close()
        raise HTTPException(status_code=404, detail="Case not found")

    file_ext = file.filename.split('.')[-1] if '.' in file.filename else 'jpg'
    file_path = f"uploads/step_{case_id}_{int(time.time())}.{file_ext}"
    
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    image_url = f"/{file_path}"
    db.close()
    return {"status": "success", "image_url": image_url}


class StepGenerationRequest(BaseModel):
    device_model: str
    current_step: str
    status: str
    feedback: str
    image_url: Optional[str] = None
    failed_count: int

@app.post("/api/v1/cases/{case_id}/generate_step")
def generate_next_step(case_id: int, req: StepGenerationRequest):
    """The AI Engine determining the next repair step dynamically."""
    
    contents = []
    
    # If the user uploaded a picture during the step, load it into the AI's context!
    if req.image_url and os.path.exists(req.image_url.strip("/")):
        img = Image.open(req.image_url.strip("/"))
        contents.append(img)
        
    prompt = f"""
    You are an expert hardware repair assistant guiding a user through repairing a {req.device_model}.
    The user just attempted this step: "{req.current_step}".
    The outcome of this step was: {req.status.upper()}.
    The user's manual feedback (if any): "{req.feedback}".
    They have skipped or failed {req.failed_count} steps so far.
    
    Analyze the situation (and the attached image if provided) and determine the absolute best NEXT step for the user.
    If the issue seems completely resolved, give them a final check/congratulations step of type "info".
    If they have failed multiple times or the image shows severe damage, advise them to seek professional help (type: "info").
    
    Return a strict JSON object with EXACTLY these three keys:
    1. "text": (string) The clear, concise instructions for the next step.
    2. "type": (string) Must be exactly one of: "hardware", "software", or "info".
    3. "youtube_query": (string) A highly specific 3-5 word search query for a YouTube tutorial related to this exact new step. (e.g. "{req.device_model} screen replacement guide").
    """
    
    contents.append(prompt)

    try:
        response = client.models.generate_content(
            model='gemini-2.5-flash',
            contents=contents,
            config=types.GenerateContentConfig(response_mime_type="application/json")
        )
        ai_data = json.loads(response.text.replace('```json', '').replace('```', '').strip())
        return ai_data
    except Exception as e:
        print(f"AI Generation Failed: {e}")
        raise HTTPException(status_code=500, detail="Failed to generate AI step")

class SyncRequest(BaseModel):
    timeline: list
    action_state: dict

@app.post("/api/v1/cases/{case_id}/sync")
def sync_case(case_id: int, req: SyncRequest):
    db = SessionLocal()
    case = db.query(Case).filter(Case.id == case_id).first()
    if case:
        data = dict(case.full_data)
        data["timeline"] = req.timeline
        data["action_state"] = req.action_state
        case.full_data = data
        db.commit()
    db.close()
    return {"status": "synced"}

# --- DASHBOARD & ANALYTICS ---

@app.get("/api/v1/dashboard/home")
def get_home_dashboard():
    db = SessionLocal()
    cases = db.query(Case).order_by(Case.id.desc()).all()
    
    total_cases = len(cases)
    resolved_cases = [c for c in cases if c.status == "Resolved"]
    pro_cases = [c for c in cases if c.status == "Sent to Pro"]
    unresolved_cases = [c for c in cases if c.status == "Unresolved"]
    
    num_resolved = len(resolved_cases)
    num_pro = len(pro_cases)
    num_unresolved = len(unresolved_cases)
    
    total_saved = sum([c.full_data.get("savings", 0) for c in resolved_cases])
    avg_saved = (total_saved / num_resolved) if num_resolved > 0 else 0
    
    total_closed = num_resolved + num_pro + num_unresolved
    ai_success = (num_resolved / total_closed * 100) if total_closed > 0 else 0
    
    recent = []
    for c in cases[:5]:
        brand = c.full_data.get("device_details", {}).get("brand", "")
        model = c.full_data.get("device_details", {}).get("model_number", "")
        action_state_model = c.full_data.get("action_state", {}).get("modelInput", "")
        device_name = action_state_model if action_state_model else f"{brand} {model}".strip() 
        if not device_name or device_name.lower() in ["unknown unknown", "unknown", ""]:
             device_name = "Unspecified Device"

        recent.append({
            "id": c.id,
            "device": device_name,
            "status": c.status,
            "device_type": c.full_data.get("device_details", {}).get("device_type", "Unknown")
        })
        
    db.close()
    return {
        "total_cases": total_cases,
        "resolved_cases": num_resolved,
        "pro_cases": num_pro,
        "unresolved_cases": num_unresolved,
        "total_saved": total_saved,
        "avg_saved": avg_saved,
        "ai_success": ai_success,
        "recent_cases": recent
    }

@app.get("/api/v1/cases/{case_id}/dashboard")
def get_dashboard(case_id: int):
    db = SessionLocal()
    case = db.query(Case).filter(Case.id == case_id).first()
    db.close()
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")
    
    case_data = dict(case.full_data)
    case_data["id"] = case.id
    case_data["db_status"] = case.status
    return case_data

# --- CASE RECORDS MANAGEMENT ---

@app.get("/api/v1/cases")
def get_all_cases():
    db = SessionLocal()
    cases = db.query(Case).order_by(Case.id.desc()).all()
    results = []
    for c in cases:
        brand = c.full_data.get("device_details", {}).get("brand", "")
        model = c.full_data.get("device_details", {}).get("model_number", "")
        action_state_model = c.full_data.get("action_state", {}).get("modelInput", "")
        device_name = action_state_model if action_state_model else f"{brand} {model}".strip()
        if not device_name or device_name.lower() in ["unknown unknown", "unknown", ""]:
             device_name = "Unspecified Device"

        results.append({
            "id": c.id,
            "device": device_name,
            "device_type": c.full_data.get("device_details", {}).get("device_type", "Unknown"),
            "issue": c.full_data.get("case_details", {}).get("current_best_guess", "Unknown"),
            "status": c.status,
            "savings": c.full_data.get("savings", 0),
            "created_at": c.created_at.isoformat()
        })
    db.close()
    return results

@app.delete("/api/v1/cases/{case_id}")
def delete_case(case_id: int):
    db = SessionLocal()
    case = db.query(Case).filter(Case.id == case_id).first()
    if case:
        db.delete(case)
        db.commit()
    db.close()
    return {"status": "deleted"}

class ResolveRequest(BaseModel):
    savings: int
    status: str

@app.post("/api/v1/cases/{case_id}/resolve")
def resolve_case(case_id: int, req: ResolveRequest):
    db = SessionLocal()
    case = db.query(Case).filter(Case.id == case_id).first()
    if not case:
        db.close()
        raise HTTPException(status_code=404, detail="Case not found")
    
    case.status = req.status
    data = dict(case.full_data)
    data["case_details"]["status"] = req.status
    data["savings"] = req.savings
    
    event_msg = f"Case closed as '{req.status}'."
    if req.status == 'Resolved':
        event_msg += f" Est Savings: ₹{req.savings}"
        
    data["timeline"].append({"time": datetime.utcnow().isoformat(), "event": event_msg})
    
    case.full_data = data
    db.commit()
    db.close()
    return {"status": "success"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)