"""Basic smoke tests for CalmScroll AI (no extra packages needed).

Run from inside ai_backend with:
    python test_api.py
"""
from pathlib import Path
from main import APP_DIR, CheckInInput, health, predict_risk


def test_app_files_exist():
    for filename in ("index.html", "styles.css", "app.js"):
        path = APP_DIR / filename
        assert path.exists(), f"Missing {path}"
    print("[PASS] All frontend files exist in app/")


def test_health():
    res = health()
    assert res["status"] == "running"
    print("[PASS] Health check works")


def test_predict_calm_day():
    res = predict_risk(
        CheckInInput(
            daily_screen_time_hours=2.0,
            social_media_hours=0.8,
            sleep_hours=8.0,
            app_opens_per_day=25,
            stress_score=1,
        )
    )
    assert 0 <= res["risk_percent"] <= 100
    assert res["risk_level"] in {"Low", "Medium", "High"}
    assert "findahelpline.com" in res["disclaimer"]
    print(f"[PASS] Calm Day -> {res['risk_percent']}% ({res['risk_level']})")


def test_predict_high_risk_day():
    res = predict_risk(
        CheckInInput(
            daily_screen_time_hours=9.5,
            social_media_hours=5.5,
            sleep_hours=5.0,
            app_opens_per_day=140,
            stress_score=3,
        )
    )
    assert res["risk_percent"] >= 50
    assert "Olson" in res["research_basis"]
    print(f"[PASS] High-Risk Day -> {res['risk_percent']}% ({res['risk_level']})")


if __name__ == "__main__":
    test_app_files_exist()
    test_health()
    test_predict_calm_day()
    test_predict_high_risk_day()
    print("\nAll CalmScroll AI tests passed!")
