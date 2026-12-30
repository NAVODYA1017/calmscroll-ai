# CalmScroll AI

**A calm, shame-free, research-backed digital wellbeing app powered by Machine Learning (Random Forest) and FastAPI.**

CalmScroll AI helps young adults (ages 18–30) notice doom-scrolling patterns, estimate daily doom-scrolling risk from 5 habit inputs, pause for 10 seconds before opening infinite-scroll feeds, and replace mindless scrolling with gentle offline habits — without guilt messages or streak penalties.

---

## Key Features

1. **First-Launch Consent & Privacy Gate** — Plain-English privacy notice explaining that personal journals, mood logs, and trigger notes stay locally on the user's device (`localStorage`), plus a clear non-medical disclaimer.
2. **Daily Check-In + Live Random Forest AI Risk Predictor** — Logs mood (1–5), urge (1–5), hours slept, screen time, social media hours, phone opens, and stress level, then calls `/predict` on FastAPI to return:
   - Real-time **Doom-Scroll Risk %** (`Low`, `Medium`, `High`)
   - A **reflective question** (*Wellspent*-inspired)
   - A **calm, research-backed tip** + **offline replacement activity**
   - Exact **paper citation** backing the suggestion
3. **10-Second Mindful Pause Simulator** — Interactive breathing ring before opening a tempting app, offering shame-free choices (*Close App & Do a Calm Swap* or *Open Mindfully — No Guilt*).
4. **Instant Trigger Log** — 10-second urge logging (App, Trigger Category including *FOMO / News Worry*, Context, Urge Intensity, Outcome) with automatic top-trigger pattern summary.
5. **Calm Progress Dashboard & Screen-Time Goal** — Simple, guilt-free overview (check-ins, mindful pauses, average screen time, average sleep) and a customizable daily target informed by the `<= 2 h/day` research benchmark.
6. **"Need Help Now" Crisis Support Modal** — Always 1 tap away from the header, with country selector (`TODO-VERIFY` placeholders until verified locally), a direct link to [findahelpline.com](https://findahelpline.com/), and a 5-4-3-2-1 grounding exercise.

---

## Architecture

```mermaid
flowchart LR
    U["User (Mobile-Style Web App)"] -->|"Saves journals locally (localStorage)"| L["On-Device Privacy Storage"]
    U -->|"POST /predict (5 habit numbers)"| API["FastAPI Server (main.py)"]
    API -->|"predict_proba()"| RF["Random Forest Model (risk_model.pkl)"]
    RF -->|"Risk % + Level"| RULES["Research-Backed Tip Engine (6 Studies)"]
    RULES -->|"JSON: Risk %, Tip, Swap, Citation"| U
```

---

## Machine Learning Pipeline & Evaluation

- **Dataset:** Public Kaggle dataset [`Smartphone_Usage_And_Addiction_Analysis_7500_Rows.csv`](https://www.kaggle.com/datasets/rushikeshjadhav22/smartphone-usage-and-addiction-analysis-7500-rows) (7,500 rows × 16 columns).
  - *Transparency note:* This is a simulated/synthetic public dataset used to prototype and benchmark the ML pipeline. The `addiction_level` column (819 missing values) was excluded to prevent target leakage.
- **5 Input Features:** `daily_screen_time_hours`, `social_media_hours`, `sleep_hours`, `app_opens_per_day`, `stress_score` (`Low=1`, `Medium=2`, `High=3`).
- **Validation Split:** 80% Train (`6,000` rows) / 20% Stratified Test (`1,500` rows), `random_state=42`.

| Model | Test Accuracy | Class 0 F1 (Low Risk) | Class 1 F1 (High Risk) | Macro F1 | Selected |
| :--- | :---: | :---: | :---: | :---: | :---: |
| Logistic Regression (Baseline) | `89.20%` | `0.81` | `0.92` | `0.87` | — |
| **Random Forest (`n_estimators=100`)** | **`93.33%`** | **`0.89`** | **`0.95`** | **`0.92`** | **Winner (`risk_model.pkl`)** |

### Feature Importance

The Random Forest model ranked `daily_screen_time_hours` (~53%) and `social_media_hours` (~38%) as the strongest predictors, followed by `sleep_hours`, `app_opens_per_day`, and `stress_score`.

![Feature Importance Chart](docs/feature_importance.png)

---

## Research Foundation (6 Peer-Reviewed Papers)

Every UI decision, tip threshold, and safety boundary in CalmScroll AI maps to peer-reviewed literature:

| Paper | Key Evidence Used in CalmScroll AI |
| :--- | :--- |
| **Pieh et al. (2025)** (*BMC Medicine*, 23:107) | 3-week RCT (N=111, ages 18–29) showed reducing leisure screen time toward `<= 2 h/day` reduced depression (-27%), insomnia (-18%), and stress (-16%) and boosted well-being (+14%), while risk rose sharply past `4 h/day`. |
| **Olson et al. (2022)** (*Int J Ment Health Addict*) | 10-strategy phone-nudge RCT (Study 2 N=70) cut screen time by 57 min/day and improved sleep quality. Powers CalmScroll's highest-compliance tips (mute non-essential notifications, phone face-down/silent, charge across the room, move social apps off home screen). |
| **Mertens et al. (2026)** (*JMIR mHealth uHealth*, 14:e56824) | 3-week *Wellspent* RCT (N=70) cut target social media use by ~29 min/day using mindful friction pauses, reflective prompts, and behavior substitution. *(COI noted: authors affiliated with Wellspent GmbH.)* |
| **Sharpe et al.** (*Scoping Review*, 17 studies) | Links doom scrolling with insomnia, stress, FOMO, and emotional coping; highlights self-compassion and mindfulness as protective buffers. |
| **van Genugten et al. (2025)** (*Frontiers in Digital Health*, 7:1460167) | Systematic review of mental-health JITAIs: 4 of 5 systems used decision-tree ML models (validating Random Forest), and authors note digital self-help tools suit low-risk self-regulation rather than acute clinical crises. |
| **Henry et al. (2022)** (*JMIR Form Res*, 6(10):e39869) | Adjacent review of 170 problematic-pornography-use apps (referenced for V2 and general habit design): supports shame-free design (avoiding rigid streak penalties that may trigger guilt), simple stats, and instant urge logging. |

---

## Run Locally (3 Steps)

**Prerequisites:** Python 3.11+

```bash
# 1. Install dependencies
pip install -r requirements.txt

# 2. Run smoke tests against risk_model.pkl
python test_api.py

# 3. Start the live CalmScroll AI app & API
uvicorn main:app --reload
```

- **Mobile-Style App:** `http://127.0.0.1:8000`
- **Interactive API Docs (Swagger):** `http://127.0.0.1:8000/docs`

---

## Privacy & Safety Disclaimer

- **Privacy:** All check-in journals, trigger logs, and screen-time goals stay locally on the user's device (`localStorage`).
- **Not Medical Advice:** CalmScroll AI is an educational wellbeing and self-reflection project, **not** therapy, diagnosis, or medical care. Crisis helpline entries are marked `TODO-VERIFY` until verified locally; users in distress are directed to [findahelpline.com](https://findahelpline.com/).
