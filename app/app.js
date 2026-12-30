// CalmScroll AI — Frontend Logic (100% local privacy storage + live FastAPI AI)

const STORAGE_KEYS = {
  consent: "calmscroll_consent_v1",
  checkins: "calmscroll_checkins_v1",
  triggers: "calmscroll_triggers_v1",
  pauses: "calmscroll_pauses_v1",
  goalHours: "calmscroll_goal_hours_v1",
};

// Placeholder helpline directory (strictly marked TODO-VERIFY — never invent numbers)
const HELPLINES = {
  Global: {
    name: "International Confidential Helplines",
    number: "Use findahelpline.com for verified local numbers",
    note: "Free, confidential support from trained counselors in 130+ countries.",
  },
  "Sri Lanka": {
    name: "Sri Lanka National Mental Health Support",
    number: "TODO-VERIFY (verify local hotline before public launch)",
    note: "Please use findahelpline.com below to get the verified, active helpline for Sri Lanka.",
  },
  "United States": {
    name: "United States Crisis Support",
    number: "TODO-VERIFY (verify local hotline before public launch)",
    note: "Please use findahelpline.com below to view verified US call & text helplines.",
  },
  "United Kingdom": {
    name: "United Kingdom Mental Health Support",
    number: "TODO-VERIFY (verify local hotline before public launch)",
    note: "Please use findahelpline.com below for verified UK support lines.",
  },
  India: {
    name: "India Mental Health Support",
    number: "TODO-VERIFY (verify local hotline before public launch)",
    note: "Please use findahelpline.com below for verified support lines in India.",
  },
  Australia: {
    name: "Australia Crisis Support",
    number: "TODO-VERIFY (verify local hotline before public launch)",
    note: "Please use findahelpline.com below for verified Australian helplines.",
  },
  Canada: {
    name: "Canada Crisis Support",
    number: "TODO-VERIFY (verify local hotline before public launch)",
    note: "Please use findahelpline.com below for verified Canadian helplines.",
  },
  Other: {
    name: "Local Support Directory",
    number: "TODO-VERIFY via findahelpline.com",
    note: "Tap the button below to find free, verified support in your country.",
  },
};

const MOOD_LABELS = ["", "Heavy", "Low", "Okay", "Good", "Calm & Great"];
const URGE_LABELS = ["", "Very Mild", "Mild", "Noticeable", "Strong", "Intense"];

// Safe JSON storage helpers
function loadList(key) {
  try {
    return JSON.parse(localStorage.getItem(key) || "[]");
  } catch {
    return [];
  }
}

function saveList(key, items) {
  localStorage.setItem(key, JSON.stringify(items));
}

// ==================== 1. CONSENT SCREEN ====================
const consentScreen = document.getElementById("consent-screen");
const consentCheckbox = document.getElementById("consent-checkbox");
const consentContinueBtn = document.getElementById("consent-continue-btn");

function initConsent() {
  const accepted = localStorage.getItem(STORAGE_KEYS.consent) === "true";
  if (!accepted) {
    consentScreen.classList.remove("hidden");
  }
  consentCheckbox.addEventListener("change", () => {
    consentContinueBtn.disabled = !consentCheckbox.checked;
  });
  consentContinueBtn.addEventListener("click", () => {
    localStorage.setItem(STORAGE_KEYS.consent, "true");
    consentScreen.classList.add("hidden");
  });
}

// ==================== 2. BOTTOM NAVIGATION ====================
function initTabs() {
  const navButtons = document.querySelectorAll(".nav-btn");
  const panels = document.querySelectorAll(".tab-panel");

  navButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetId = btn.dataset.tab;
      navButtons.forEach((b) => b.classList.toggle("active", b === btn));
      panels.forEach((p) => p.classList.toggle("active", p.id === targetId));
      if (targetId === "tab-progress") renderProgress();
      if (targetId === "tab-log") renderTriggers();
    });
  });
}

// ==================== 3. HOME DAILY CHECK-IN + LIVE AI ====================
let selectedStress = 2;

function initCheckInForm() {
  const moodInput = document.getElementById("mood-input");
  const moodValue = document.getElementById("mood-value");
  const urgeInput = document.getElementById("urge-input");
  const urgeValue = document.getElementById("urge-value");

  moodInput.addEventListener("input", () => {
    const v = Number(moodInput.value);
    moodValue.textContent = `${v} / 5 — ${MOOD_LABELS[v]}`;
  });

  urgeInput.addEventListener("input", () => {
    const v = Number(urgeInput.value);
    urgeValue.textContent = `${v} / 5 — ${URGE_LABELS[v]}`;
  });

  const stressButtons = document.querySelectorAll(".seg-btn");
  stressButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      selectedStress = Number(btn.dataset.stress);
      stressButtons.forEach((b) => b.classList.toggle("active", b === btn));
    });
  });

  const form = document.getElementById("checkin-form");
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const analyzeBtn = document.getElementById("analyze-btn");
    analyzeBtn.disabled = true;
    analyzeBtn.textContent = "Asking CalmScroll AI...";

    const payload = {
      daily_screen_time_hours: Number(document.getElementById("screen-hours").value),
      social_media_hours: Number(document.getElementById("social-hours").value),
      sleep_hours: Number(document.getElementById("sleep-hours").value),
      app_opens_per_day: Number(document.getElementById("app-opens").value),
      stress_score: selectedStress,
    };

    let aiResult;
    let usedLiveApi = true;

    try {
      const response = await fetch("/predict", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!response.ok) throw new Error("API returned an error");
      aiResult = await response.json();
    } catch {
      // Graceful offline fallback so the app still works calmly without the server
      usedLiveApi = false;
      const simpleScore = Math.min(
        95,
        Math.max(
          10,
          Math.round(payload.daily_screen_time_hours * 8 + payload.social_media_hours * 7)
        )
      );
      const level = simpleScore < 40 ? "Low" : simpleScore < 70 ? "Medium" : "High";
      aiResult = {
        risk_percent: simpleScore,
        risk_level: level,
        reflective_question: "Before scrolling, ask gently: what do I actually need right now?",
        calm_tip:
          "Your check-in is saved locally! Start the FastAPI server (uvicorn main:app --reload) for your Random Forest AI prediction.",
        replacement_activity: "Take 5 slow breaths, stretch, or drink a glass of water.",
        research_basis: "Offline fallback — Mertens et al. (2026) & Olson et al. (2022)",
        disclaimer:
          "CalmScroll AI is a self-reflection tool, not therapy or medical advice. Open 'Need Help Now' anytime.",
      };
    }

    // Save locally on-device
    const checkins = loadList(STORAGE_KEYS.checkins);
    checkins.unshift({
      timestamp: new Date().toISOString(),
      mood: Number(moodInput.value),
      urge: Number(urgeInput.value),
      note: document.getElementById("checkin-note").value.trim(),
      ...payload,
      risk_percent: aiResult.risk_percent,
      risk_level: aiResult.risk_level,
    });
    saveList(STORAGE_KEYS.checkins, checkins.slice(0, 60));

    renderAiResult(aiResult, usedLiveApi);
    document.getElementById("checkin-note").value = "";
    analyzeBtn.disabled = false;
    analyzeBtn.textContent = "Save Check-In & Ask CalmScroll AI";
  });
}

function renderAiResult(data, usedLiveApi) {
  const card = document.getElementById("ai-result-card");
  const title = document.getElementById("ai-risk-title");
  const badge = document.getElementById("ai-risk-badge");
  const pct = document.getElementById("ai-risk-percent");
  const bar = document.getElementById("ai-risk-bar");

  const levelKey = (data.risk_level || "Medium").toLowerCase();
  title.textContent = `${data.risk_level} Doom-Scroll Risk`;
  pct.textContent = `${data.risk_percent}%`;

  badge.className = `risk-ring risk-${levelKey}`;
  bar.className = `progress-fill risk-${levelKey}-bg`;
  bar.style.width = `${Math.min(100, Math.max(4, data.risk_percent))}%`;

  document.getElementById("ai-reflection").textContent = data.reflective_question;
  document.getElementById("ai-tip").textContent = data.calm_tip;
  document.getElementById("ai-swap").textContent = data.replacement_activity;
  document.getElementById("ai-research-basis").textContent = `Evidence: ${data.research_basis}`;
  document.getElementById("ai-source-tag").textContent = usedLiveApi
    ? "Live Random Forest AI"
    : "Offline Mode";
  document.getElementById("ai-disclaimer").textContent = data.disclaimer;

  card.classList.remove("hidden");
  card.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

// ==================== 4. 10-SECOND MINDFUL PAUSE SIMULATOR ====================
let pauseInterval = null;

function initPauseSimulator() {
  const startBtn = document.getElementById("start-pause-btn");
  const circle = document.getElementById("breath-circle");
  const timerEl = document.getElementById("pause-timer");
  const phaseEl = document.getElementById("pause-phase");
  const choiceBox = document.getElementById("pause-choice-box");
  const feedback = document.getElementById("pause-feedback");

  startBtn.addEventListener("click", () => {
    if (pauseInterval) clearInterval(pauseInterval);
    let secondsLeft = 10;

    feedback.classList.add("hidden");
    choiceBox.classList.add("hidden");
    startBtn.disabled = true;
    startBtn.textContent = "Pausing gently...";

    timerEl.textContent = secondsLeft;
    phaseEl.textContent = "Breathe in...";
    circle.className = "breath-circle inhale";

    pauseInterval = setInterval(() => {
      secondsLeft -= 1;
      if (secondsLeft > 0) {
        timerEl.textContent = secondsLeft;
        const inhale = secondsLeft % 4 >= 2;
        phaseEl.textContent = inhale ? "Breathe in..." : "Breathe out...";
        circle.className = `breath-circle ${inhale ? "inhale" : "exhale"}`;
      } else {
        clearInterval(pauseInterval);
        pauseInterval = null;
        timerEl.textContent = "Done";
        phaseEl.textContent = "You paused!";
        circle.className = "breath-circle";
        startBtn.disabled = false;
        startBtn.textContent = "Start Another 10-Second Pause";
        choiceBox.classList.remove("hidden");
      }
    }, 1000);
  });

  function recordPause(outcome, message) {
    const appName = document.getElementById("pause-app-select").value;
    const pauses = loadList(STORAGE_KEYS.pauses);
    pauses.unshift({
      timestamp: new Date().toISOString(),
      app: appName,
      outcome,
    });
    saveList(STORAGE_KEYS.pauses, pauses.slice(0, 100));

    choiceBox.classList.add("hidden");
    feedback.textContent = message;
    feedback.classList.remove("hidden");
  }

  document.getElementById("pause-close-btn").addEventListener("click", () => {
    recordPause(
      "closed_app",
      "Nice pause! Try a quick 2-minute swap: stretch your shoulders, sip water, or message a friend directly."
    );
  });

  document.getElementById("pause-continue-btn").addEventListener("click", () => {
    recordPause(
      "opened_mindfully",
      "Zero guilt — pausing for 10 seconds to choose intentionally is already a real habit win."
    );
  });
}

// ==================== 5. INSTANT TRIGGER LOG ====================
let selectedTriggerCategory = "Boredom";
let selectedTriggerContext = "In Bed";

function initTriggerLog() {
  const categoryChips = document.querySelectorAll("#trigger-category-chips .chip");
  categoryChips.forEach((chip) => {
    chip.addEventListener("click", () => {
      selectedTriggerCategory = chip.dataset.value;
      categoryChips.forEach((c) => c.classList.toggle("active", c === chip));
    });
  });

  const contextChips = document.querySelectorAll("#trigger-context-chips .chip");
  contextChips.forEach((chip) => {
    chip.addEventListener("click", () => {
      selectedTriggerContext = chip.dataset.value;
      contextChips.forEach((c) => c.classList.toggle("active", c === chip));
    });
  });

  const urgeSlider = document.getElementById("trigger-urge");
  const urgeLabel = document.getElementById("trigger-urge-val");
  urgeSlider.addEventListener("input", () => {
    urgeLabel.textContent = `${urgeSlider.value} / 5`;
  });

  const form = document.getElementById("trigger-form");
  const toast = document.getElementById("trigger-toast");

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const triggers = loadList(STORAGE_KEYS.triggers);
    triggers.unshift({
      timestamp: new Date().toISOString(),
      app: document.getElementById("trigger-app").value,
      category: selectedTriggerCategory,
      context: selectedTriggerContext,
      urge: Number(urgeSlider.value),
      outcome: document.getElementById("trigger-outcome").value,
      note: document.getElementById("trigger-note").value.trim(),
    });
    saveList(STORAGE_KEYS.triggers, triggers.slice(0, 100));

    document.getElementById("trigger-note").value = "";
    toast.textContent = "Trigger saved locally! Spotting your pattern is the first step to changing it.";
    toast.classList.remove("hidden");
    renderTriggers();
  });
}

function renderTriggers() {
  const triggers = loadList(STORAGE_KEYS.triggers);
  const summaryEl = document.getElementById("top-trigger-summary");
  const listEl = document.getElementById("trigger-list");

  if (!triggers.length) {
    summaryEl.textContent = "Log your first urge above to discover your most common trigger.";
    listEl.innerHTML = "";
    return;
  }

  // Find most common trigger category
  const counts = {};
  triggers.forEach((t) => {
    counts[t.category] = (counts[t.category] || 0) + 1;
  });
  const top = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
  summaryEl.textContent = `Most frequent pattern so far: ${top[0]} (${top[1]} logged)`;

  listEl.innerHTML = triggers
    .slice(0, 8)
    .map((t) => {
      const time = new Date(t.timestamp).toLocaleString([], {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
      return `
        <div class="history-item">
          <div class="history-top">
            <span>${escapeHtml(t.app)} &middot; ${escapeHtml(t.category)}</span>
            <span>Urge ${t.urge}/5</span>
          </div>
          <div class="history-meta">${escapeHtml(t.context)} &middot; ${escapeHtml(t.outcome)} &middot; ${time}</div>
          ${t.note ? `<div class="history-meta">"${escapeHtml(t.note)}"</div>` : ""}
        </div>
      `;
    })
    .join("");
}

// ==================== 6. PROGRESS, TREND CHART & GOALS ====================
let activeChartMetric = "risk";

function initProgress() {
  const savedGoal = localStorage.getItem(STORAGE_KEYS.goalHours) || "2.0";
  document.getElementById("goal-hours-input").value = savedGoal;

  document.getElementById("save-goal-btn").addEventListener("click", () => {
    const val = document.getElementById("goal-hours-input").value;
    localStorage.setItem(STORAGE_KEYS.goalHours, val);
    document.getElementById("goal-status").textContent = `Goal updated to ${val} hours/day — steady progress over perfection.`;
    renderTrendChart();
  });

  const chartTabs = document.querySelectorAll(".chart-tab");
  chartTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      activeChartMetric = tab.dataset.metric;
      chartTabs.forEach((t) => t.classList.toggle("active", t === tab));
      renderTrendChart();
    });
  });

  document.getElementById("load-demo-btn").addEventListener("click", () => {
    const now = Date.now();
    const dayMs = 24 * 60 * 60 * 1000;
    const sampleCheckins = [
      {
        timestamp: new Date(now - 0 * dayMs).toISOString(),
        mood: 4,
        urge: 2,
        note: "Charged phone across the room — woke up rested",
        daily_screen_time_hours: 2.5,
        social_media_hours: 1.0,
        sleep_hours: 7.8,
        app_opens_per_day: 32,
        stress_score: 1,
        risk_percent: 14.0,
        risk_level: "Low",
      },
      {
        timestamp: new Date(now - 1 * dayMs).toISOString(),
        mood: 4,
        urge: 2,
        note: "Moved Instagram off home screen",
        daily_screen_time_hours: 3.4,
        social_media_hours: 1.6,
        sleep_hours: 7.2,
        app_opens_per_day: 48,
        stress_score: 2,
        risk_percent: 32.0,
        risk_level: "Low",
      },
      {
        timestamp: new Date(now - 2 * dayMs).toISOString(),
        mood: 3,
        urge: 3,
        note: "Used the 10-second pause twice before bed",
        daily_screen_time_hours: 4.8,
        social_media_hours: 2.4,
        sleep_hours: 6.6,
        app_opens_per_day: 68,
        stress_score: 2,
        risk_percent: 49.0,
        risk_level: "Medium",
      },
      {
        timestamp: new Date(now - 3 * dayMs).toISOString(),
        mood: 3,
        urge: 4,
        note: "Busy assignment evening",
        daily_screen_time_hours: 6.2,
        social_media_hours: 3.5,
        sleep_hours: 6.0,
        app_opens_per_day: 92,
        stress_score: 2,
        risk_percent: 68.0,
        risk_level: "Medium",
      },
      {
        timestamp: new Date(now - 4 * dayMs).toISOString(),
        mood: 2,
        urge: 5,
        note: "Late-night scrolling in bed",
        daily_screen_time_hours: 8.4,
        social_media_hours: 4.8,
        sleep_hours: 5.2,
        app_opens_per_day: 128,
        stress_score: 3,
        risk_percent: 91.0,
        risk_level: "High",
      },
    ];
    saveList(STORAGE_KEYS.checkins, sampleCheckins);

    if (!loadList(STORAGE_KEYS.pauses).length) {
      saveList(STORAGE_KEYS.pauses, [
        { timestamp: new Date(now - 1 * dayMs).toISOString(), app: "Instagram", outcome: "closed_app" },
        { timestamp: new Date(now - 2 * dayMs).toISOString(), app: "TikTok", outcome: "closed_app" },
        { timestamp: new Date(now - 2 * dayMs).toISOString(), app: "YouTube Shorts", outcome: "opened_mindfully" },
      ]);
    }

    renderProgress();
  });

  document.getElementById("reset-data-btn").addEventListener("click", () => {
    if (confirm("Clear all locally saved check-ins, triggers, and pause logs on this device?")) {
      Object.values(STORAGE_KEYS).forEach((k) => localStorage.removeItem(k));
      location.reload();
    }
  });
}

function renderTrendChart() {
  const wrap = document.getElementById("trend-chart-wrap");
  const titleEl = document.getElementById("chart-title");
  const captionEl = document.getElementById("chart-caption");
  const checkins = loadList(STORAGE_KEYS.checkins);
  const goalHours = Number(localStorage.getItem(STORAGE_KEYS.goalHours) || "2.0");

  const config = {
    risk: {
      title: "AI Risk % Trend",
      caption: "Dashed lines mark 40% (Medium) & 70% (High) risk.",
      maxY: 100,
      unit: "%",
      getValue: (c) => Number(c.risk_percent || 0),
      refs: [
        { val: 40, label: "40%", color: "#c9822b" },
        { val: 70, label: "70%", color: "#be5d47" },
      ],
    },
    screen: {
      title: "Daily Screen Time (hrs)",
      caption: `Green dashed line shows your ${goalHours}h daily goal (Pieh et al., 2025).`,
      maxY: Math.max(10, goalHours + 2, ...checkins.slice(0, 7).map((c) => Number(c.daily_screen_time_hours || 0) + 1)),
      unit: "h",
      getValue: (c) => Number(c.daily_screen_time_hours || 0),
      refs: [{ val: goalHours, label: `Goal ${goalHours}h`, color: "#2d7a5f" }],
    },
    sleep: {
      title: "Sleep Duration (hrs)",
      caption: "Dashed line marks 7h restorative sleep target.",
      maxY: 10,
      unit: "h",
      getValue: (c) => Number(c.sleep_hours || 0),
      refs: [{ val: 7, label: "7h", color: "#2d7a5f" }],
    },
  }[activeChartMetric];

  titleEl.textContent = config.title;
  captionEl.textContent = config.caption;

  if (!checkins.length) {
    wrap.innerHTML = `
      <div class="chart-empty">
        Log a check-in on <strong>Home</strong> to see your trend chart here — or click <strong>Load 5 Sample Days</strong> below to preview!
      </div>
    `;
    return;
  }

  // Chronological order (oldest -> newest), up to 7 points
  const items = checkins.slice(0, 7).reverse();
  const W = 360;
  const H = 170;
  const padL = 34;
  const padR = 18;
  const padT = 22;
  const padB = 30;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const yPos = (val) => padT + plotH - (Math.min(config.maxY, Math.max(0, val)) / config.maxY) * plotH;
  const xPos = (i) =>
    items.length === 1 ? padL + plotW / 2 : padL + (i / (items.length - 1)) * plotW;

  const points = items.map((c, i) => {
    const val = config.getValue(c);
    const dt = new Date(c.timestamp);
    const label = dt.toLocaleDateString([], { month: "short", day: "numeric" });
    let dotColor = "#2d6a5f";
    if (activeChartMetric === "risk") {
      dotColor = val < 40 ? "#2d7a5f" : val < 70 ? "#c9822b" : "#be5d47";
    }
    return { x: xPos(i), y: yPos(val), val, label, dotColor };
  });

  const linePoints = points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
  const areaPath =
    points.length > 1
      ? `M ${points[0].x.toFixed(1)} ${(padT + plotH).toFixed(1)} ` +
        points.map((p) => `L ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ") +
        ` L ${points[points.length - 1].x.toFixed(1)} ${(padT + plotH).toFixed(1)} Z`
      : "";

  const refLinesSvg = config.refs
    .map((r) => {
      const ry = yPos(r.val).toFixed(1);
      return `
        <line x1="${padL}" y1="${ry}" x2="${W - padR}" y2="${ry}"
              stroke="${r.color}" stroke-width="1.2" stroke-dasharray="4 4" opacity="0.65" />
        <text x="${W - padR}" y="${(Number(ry) - 3).toFixed(1)}" text-anchor="end"
              font-size="9.5" font-weight="600" fill="${r.color}">${r.label}</text>
      `;
    })
    .join("");

  const yTicks = [0, Math.round(config.maxY / 2), Math.round(config.maxY)]
    .map((t) => {
      const ty = yPos(t).toFixed(1);
      return `
        <line x1="${padL}" y1="${ty}" x2="${W - padR}" y2="${ty}" stroke="#dce6e1" stroke-width="1" />
        <text x="${padL - 6}" y="${(Number(ty) + 3).toFixed(1)}" text-anchor="end"
              font-size="9.5" fill="#5c6f69">${t}</text>
      `;
    })
    .join("");

  const dotsSvg = points
    .map((p) => {
      const valText =
        activeChartMetric === "risk" ? `${Math.round(p.val)}%` : `${p.val.toFixed(1)}${config.unit}`;
      return `
        <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4.8"
                fill="${p.dotColor}" stroke="#ffffff" stroke-width="2" />
        <text x="${p.x.toFixed(1)}" y="${(p.y - 9).toFixed(1)}" text-anchor="middle"
              font-size="10" font-weight="700" fill="#1f2d29">${valText}</text>
        <text x="${p.x.toFixed(1)}" y="${H - 9}" text-anchor="middle"
              font-size="9.5" fill="#5c6f69">${p.label}</text>
      `;
    })
    .join("");

  wrap.innerHTML = `
    <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${config.title}">
      <defs>
        <linearGradient id="calmAreaGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#2d6a5f" stop-opacity="0.22" />
          <stop offset="100%" stop-color="#2d6a5f" stop-opacity="0.01" />
        </linearGradient>
      </defs>
      ${yTicks}
      ${refLinesSvg}
      ${areaPath ? `<path d="${areaPath}" fill="url(#calmAreaGrad)" />` : ""}
      ${
        points.length > 1
          ? `<polyline fill="none" stroke="#2d6a5f" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" points="${linePoints}" />`
          : ""
      }
      ${dotsSvg}
    </svg>
  `;
}

function renderProgress() {
  const checkins = loadList(STORAGE_KEYS.checkins);
  const pauses = loadList(STORAGE_KEYS.pauses);

  document.getElementById("stat-checkins").textContent = checkins.length;
  document.getElementById("stat-pauses").textContent = pauses.length;

  if (checkins.length) {
    const avgScreen =
      checkins.reduce((sum, c) => sum + Number(c.daily_screen_time_hours || 0), 0) / checkins.length;
    const avgSleep =
      checkins.reduce((sum, c) => sum + Number(c.sleep_hours || 0), 0) / checkins.length;
    document.getElementById("stat-avg-screen").textContent = avgScreen.toFixed(1);
    document.getElementById("stat-avg-sleep").textContent = avgSleep.toFixed(1);
  } else {
    document.getElementById("stat-avg-screen").textContent = "--";
    document.getElementById("stat-avg-sleep").textContent = "--";
  }

  renderTrendChart();

  const listEl = document.getElementById("checkin-history-list");
  if (!checkins.length) {
    listEl.innerHTML = `<div class="muted tiny-note">No check-ins yet. Complete one on the Home tab!</div>`;
    return;
  }

  listEl.innerHTML = checkins
    .slice(0, 8)
    .map((c) => {
      const time = new Date(c.timestamp).toLocaleString([], {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
      return `
        <div class="history-item">
          <div class="history-top">
            <span>AI Risk: ${c.risk_percent}% (${escapeHtml(c.risk_level)})</span>
            <span>${time}</span>
          </div>
          <div class="history-meta">
            Screen ${c.daily_screen_time_hours}h &middot; Social ${c.social_media_hours}h &middot; Sleep ${c.sleep_hours}h &middot; Mood ${c.mood}/5
          </div>
          ${c.note ? `<div class="history-meta">"${escapeHtml(c.note)}"</div>` : ""}
        </div>
      `;
    })
    .join("");
}

// ==================== 7. "NEED HELP NOW" MODAL ====================
function initHelpModal() {
  const modal = document.getElementById("help-modal");
  const openBtn = document.getElementById("open-help-btn");
  const closeBtn = document.getElementById("close-help-btn");
  const countrySelect = document.getElementById("country-select");

  function updateHelpline() {
    const info = HELPLINES[countrySelect.value] || HELPLINES.Global;
    document.getElementById("helpline-name").textContent = info.name;
    document.getElementById("helpline-number").textContent = info.number;
    document.getElementById("helpline-note").textContent = info.note;
  }

  openBtn.addEventListener("click", () => {
    updateHelpline();
    modal.classList.remove("hidden");
  });

  closeBtn.addEventListener("click", () => modal.classList.add("hidden"));
  modal.addEventListener("click", (e) => {
    if (e.target === modal) modal.classList.add("hidden");
  });
  countrySelect.addEventListener("change", updateHelpline);
}

// Prevent HTML injection in user notes
function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// Boot app
document.addEventListener("DOMContentLoaded", () => {
  initConsent();
  initTabs();
  initCheckInForm();
  initPauseSimulator();
  initTriggerLog();
  initProgress();
  initHelpModal();
});
