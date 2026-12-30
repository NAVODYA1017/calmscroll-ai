from pathlib import Path
import joblib
import pandas as pd
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

BASE_DIR = Path(__file__).parent
APP_DIR = BASE_DIR / "app"

app = FastAPI(
    title="CalmScroll AI Backend",
    description="Predicts doom-scrolling risk and returns calm, research-backed tips.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

MODEL_PATH = BASE_DIR / "risk_model.pkl"
model = joblib.load(MODEL_PATH)

FEATURE_COLUMNS = [
    "daily_screen_time_hours",
    "social_media_hours",
    "sleep_hours",
    "app_opens_per_day",
    "stress_score",
]


class CheckInInput(BaseModel):
    daily_screen_time_hours: float = Field(..., ge=0, le=24, examples=[6.5])
    social_media_hours: float = Field(..., ge=0, le=24, examples=[3.5])
    sleep_hours: float = Field(..., ge=0, le=24, examples=[6.0])
    app_opens_per_day: int = Field(..., ge=0, le=1000, examples=[95])
    stress_score: int = Field(
        ..., ge=1, le=3, description="1 = Low, 2 = Medium, 3 = High", examples=[2]
    )


def get_research_tip(data: CheckInInput, risk_level: str) -> dict:
    if data.sleep_hours < 6.5:
        return {
            "calm_tip": (
                "Your sleep was a little short, which can make late-night scrolling "
                "harder to pause. Tonight, try charging your phone across the room "
                "and turning on Night Shift or lower brightness."
            ),
            "replacement_activity": (
                "Place your phone face-down on silent and take 5 slow breaths "
                "or read 2 pages of something relaxing."
            ),
            "research_basis": "Olson et al. (2022) & Sharpe et al. (sleep-doomscrolling link)",
        }

    if data.app_opens_per_day >= 80:
        return {
            "calm_tip": (
                "Lots of quick phone checks today — automatic habit loops happen to "
                "everyone. Try turning off non-essential notifications and keeping "
                "your phone silent and face-down for the next hour."
            ),
            "replacement_activity": (
                "Take a 60-second screen break: look out a window, stretch, or "
                "grab a glass of water."
            ),
            "research_basis": "Olson et al. (2022) high-compliance phone nudges",
        }

    if data.daily_screen_time_hours > 4.0 or data.social_media_hours > 2.0:
        return {
            "calm_tip": (
                "Screen time crept up today — zero guilt, just useful info. "
                "Moving social apps off your home screen and taking a 10-second "
                "pause before opening them makes cutting back much easier."
            ),
            "replacement_activity": (
                "Try a 5-minute offline swap: a quick walk, music without a screen, "
                "or messaging a friend directly instead of scrolling."
            ),
            "research_basis": "Pieh et al. (2025) 2h/4h thresholds & Mertens et al. (2026)",
        }

    if data.stress_score == 3:
        return {
            "calm_tip": (
                "Today feels heavy, and it is completely human to reach for your "
                "phone for comfort. Be kind to yourself — a short mindful pause "
                "often calms stress better than an endless feed."
            ),
            "replacement_activity": (
                "Try 2 minutes of slow breathing (in 4s, hold 4s, out 4s) or "
                "write down one thing that is on your mind."
            ),
            "research_basis": "Sharpe et al. (self-compassion & mindfulness buffers)",
        }

    if risk_level == "Low":
        return {
            "calm_tip": (
                "Steady, balanced day! Notice what helped you feel calm today — "
                "small sustainable habits work much better than strict rules."
            ),
            "replacement_activity": (
                "Keep your evening gentle: dim your screen 30 minutes before bed."
            ),
            "research_basis": "Henry et al. (2022) & Pieh et al. (2025)",
        }

    return {
        "calm_tip": (
            "Your urge risk is moderate right now. A gentle 10-second pause before "
            "opening social apps can help you choose intentionally."
        ),
        "replacement_activity": (
            "Drink some water, step away for 3 minutes, or set a gentle timer."
        ),
        "research_basis": "Mertens et al. (2026) & van Genugten et al. (2025) JITAI",
    }


@app.get("/health")
def health():
    return {
        "status": "running",
        "message": "CalmScroll AI server is live! Visit / for the app or /docs for the API.",
    }


@app.post("/predict")
def predict_risk(checkin: CheckInInput):
    row = pd.DataFrame(
        [
            [
                checkin.daily_screen_time_hours,
                checkin.social_media_hours,
                checkin.sleep_hours,
                checkin.app_opens_per_day,
                checkin.stress_score,
            ]
        ],
        columns=FEATURE_COLUMNS,
    )

    prob = float(model.predict_proba(row)[0][1])
    risk_percent = round(prob * 100, 1)

    if risk_percent < 40:
        risk_level = "Low"
    elif risk_percent < 70:
        risk_level = "Medium"
    else:
        risk_level = "High"

    tip_info = get_research_tip(checkin, risk_level)

    return {
        "risk_percent": risk_percent,
        "risk_level": risk_level,
        "reflective_question": "Before scrolling, ask gently: what do I actually need right now?",
        "calm_tip": tip_info["calm_tip"],
        "replacement_activity": tip_info["replacement_activity"],
        "research_basis": tip_info["research_basis"],
        "disclaimer": (
            "CalmScroll AI is a self-reflection tool, not therapy or medical advice. "
            "If you need urgent support, open 'Need Help Now' or visit https://findahelpline.com."
        ),
    }


# Serve the CalmScroll AI mobile-style web app at http://127.0.0.1:8000/
if APP_DIR.exists():
    app.mount("/static", StaticFiles(directory=APP_DIR), name="static")

    @app.get("/")
    def serve_app():
        return FileResponse(APP_DIR / "index.html")
else:
    @app.get("/")
    def home_fallback():
        return {
            "status": "running",
            "message": "CalmScroll AI API is live! Visit /docs to test /predict.",
        }
