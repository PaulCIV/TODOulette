import React, { useState, useEffect, useCallback, useRef } from "react";
import wheel from "./assets/roulette wheel.png";
import "./Dashboard.css";

// ── ANIMATED CARD DECK ────────────────────────────────────────────────────────
const CARD_SUITS = ["♠", "♥", "♦", "♣"];
const CARD_VALUES = ["A", "K", "Q", "J", "10", "9", "8", "7"];

function CardDeck({ spinning, onAnimationEnd }) {
  const [phase, setPhase] = useState("idle"); // idle | shuffle | reveal
  const [pickedCard, setPickedCard] = useState(null);
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 1255);
  const phaseRef = useRef("idle");

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth <= 1255);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const randomCard = () => ({
    suit: CARD_SUITS[Math.floor(Math.random() * CARD_SUITS.length)],
    value: CARD_VALUES[Math.floor(Math.random() * CARD_VALUES.length)],
  });

  useEffect(() => {
    if (spinning && phaseRef.current === "idle") {
      phaseRef.current = "shuffle";
      setPhase("shuffle");
      setPickedCard(null);
      // after shuffle, flip a card
      const t1 = setTimeout(() => {
        const card = randomCard();
        setPickedCard(card);
        phaseRef.current = "reveal";
        setPhase("reveal");
        // back to idle after reveal settles
        const t2 = setTimeout(() => {
          phaseRef.current = "idle";
          setPhase("idle");
          if (onAnimationEnd) onAnimationEnd();
        }, 900);
        return () => clearTimeout(t2);
      }, 1300);
      return () => clearTimeout(t1);
    }
  }, [spinning]);

  const isRed = (suit) => suit === "♥" || suit === "♦";

  // The 5 deck cards in a fan
  const deckCards = [
    { rotate: -20, x: -30, y: 10, z: 1 },
    { rotate: -10, x: -14, y: 4,  z: 2 },
    { rotate:   0, x:   0, y: 0,  z: 3 },
    { rotate:  10, x:  14, y: 4,  z: 4 },
    { rotate:  20, x:  30, y: 10, z: 5 },
  ];

  // During shuffle, cards fan out — tighter on mobile
  const shuffleOffsets = isMobile ? [
    { rotate: -18, x: -24, y: -10 },
    { rotate:  -8, x: -12, y: -18 },
    { rotate:   2, x:   0, y: -22 },
    { rotate:  10, x:  14, y: -16 },
    { rotate:  20, x:  26, y:  -8 },
  ] : [
    { rotate: -22, x: -36, y: -14 },
    { rotate: -10, x: -18, y: -26 },
    { rotate:   2, x:   0, y: -30 },
    { rotate:  12, x:  20, y: -22 },
    { rotate:  24, x:  38, y: -12 },
  ];

  const getCardStyle = (i) => {
    if (phase === "shuffle") {
      const off = shuffleOffsets[i];
      return {
        transform: `translateX(${off.x}px) translateY(${off.y}px) rotate(${off.rotate}deg)`,
        transition: `transform ${0.25 + i * 0.05}s cubic-bezier(0.34, 1.56, 0.64, 1)`,
        zIndex: deckCards[i].z,
      };
    }
    const base = deckCards[i];
    return {
      transform: `translateX(${base.x}px) translateY(${base.y}px) rotate(${base.rotate}deg)`,
      transition: phase === "reveal"
        ? `transform 0.35s cubic-bezier(0.34, 1.56, 0.64, 1) ${i * 0.04}s`
        : `transform 0.4s cubic-bezier(0.34, 1.56, 0.64, 1) ${i * 0.06}s`,
      zIndex: deckCards[i].z,
    };
  };

  return (
    <div className="card-deck-wrapper">
      {/* Deck fan */}
      <div className="card-deck-fan">
        {deckCards.map((_, i) => (
          <div key={i} className="playing-card playing-card--back" style={getCardStyle(i)}>
            <div className="card-back-pattern" />
          </div>
        ))}
      </div>

      {/* Picked card — flips in above the deck */}
      {pickedCard && (
        <div className={`playing-card playing-card--face picked-card ${phase === "reveal" ? "picked-card--in" : ""}`}>
          <span className={`card-corner card-corner--tl ${isRed(pickedCard.suit) ? "red" : ""}`}>
            {pickedCard.value}<br />{pickedCard.suit}
          </span>
          <span className={`card-center-suit ${isRed(pickedCard.suit) ? "red" : ""}`}>
            {pickedCard.suit}
          </span>
          <span className={`card-corner card-corner--br ${isRed(pickedCard.suit) ? "red" : ""}`}>
            {pickedCard.value}<br />{pickedCard.suit}
          </span>
        </div>
      )}
    </div>
  );
}

// ── ANIMATED DICE PAIR ────────────────────────────────────────────────────────
const DOT_POSITIONS = {
  1: [[50, 50]],
  2: [[25, 25], [75, 75]],
  3: [[25, 25], [50, 50], [75, 75]],
  4: [[25, 25], [75, 25], [25, 75], [75, 75]],
  5: [[25, 25], [75, 25], [50, 50], [25, 75], [75, 75]],
  6: [[25, 22], [75, 22], [25, 50], [75, 50], [25, 78], [75, 78]],
};

function Die({ value, rolling, delay = 0, settled = false }) {
  const dots = DOT_POSITIONS[value] || DOT_POSITIONS[1];
  return (
    <div
      className={`die ${rolling ? "die--rolling" : ""} ${settled ? "die--settled" : ""}`}
      style={{ animationDelay: rolling ? `${delay}s` : "0s" }}
    >
      <div className="die-face">
        {dots.map(([x, y], i) => (
          <div
            key={i}
            className="die-dot"
            style={{ left: `${x}%`, top: `${y}%`, transform: "translate(-50%, -50%)" }}
          />
        ))}
      </div>
    </div>
  );
}

function DicePair({ spinning }) {
  const [phase, setPhase] = useState("idle");
  const [values, setValues] = useState([3, 5]);
  const phaseRef = useRef("idle");
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 1255);

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth <= 1255);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  useEffect(() => {
    if (spinning && phaseRef.current === "idle") {
      phaseRef.current = "rolling";
      setPhase("rolling");
      // Randomise mid-roll a few times for flickering effect
      const flickers = [300, 600, 900, 1200];
      flickers.forEach((t) => {
        setTimeout(() => {
          setValues([
            Math.ceil(Math.random() * 6),
            Math.ceil(Math.random() * 6),
          ]);
        }, t);
      });
      setTimeout(() => {
        setValues([Math.ceil(Math.random() * 6), Math.ceil(Math.random() * 6)]);
        phaseRef.current = "settled";
        setPhase("settled");
        setTimeout(() => {
          phaseRef.current = "idle";
          setPhase("idle");
        }, 800);
      }, 1800);
    }
  }, [spinning]);

  const size = isMobile ? 70 : 110;

  return (
    <div className="dice-wrapper">
      <Die value={values[0]} rolling={phase === "rolling"} settled={phase === "settled"} delay={0} />
      <Die value={values[1]} rolling={phase === "rolling"} settled={phase === "settled"} delay={0.08} />
    </div>
  );
}


function ScrollPicker({ options, value, onChange }) {
  const containerRef = useRef(null);
  const itemHeight = 36;
  const visibleCount = 5;
  const selectedIndex = options.indexOf(String(value));

  const scrollToIndex = (index, smooth) => {
    if (containerRef.current) {
      containerRef.current.scrollTo({
        top: index * itemHeight,
        behavior: smooth ? "smooth" : "instant",
      });
    }
  };

  useEffect(() => {
    scrollToIndex(Math.max(0, selectedIndex), false);
  }, []);

  const handleScroll = () => {
    if (!containerRef.current) return;
    const index = Math.round(containerRef.current.scrollTop / itemHeight);
    const clamped = Math.max(0, Math.min(index, options.length - 1));
    if (options[clamped] !== value) onChange(options[clamped]);
  };

  const handleClick = (index) => {
    scrollToIndex(index, true);
    onChange(options[index]);
  };

  return (
    <div className="scroll-picker-wrapper">
      <div
        className="scroll-picker"
        ref={containerRef}
        onScroll={handleScroll}
        style={{ height: itemHeight * visibleCount }}
      >
        <div className="scroll-picker-pad" style={{ height: itemHeight * 2 }} />
        {options.map((opt, i) => (
          <div
            key={opt}
            className={"scroll-picker-item" + (opt === String(value) ? " active" : "")}
            style={{ height: itemHeight }}
            onClick={() => handleClick(i)}
          >
            {opt}
          </div>
        ))}
        <div className="scroll-picker-pad" style={{ height: itemHeight * 2 }} />
      </div>
      <div className="scroll-picker-highlight" style={{ top: itemHeight * 2, height: itemHeight }} />
    </div>
  );
}

// ── WHEEL PICKER POPOVER ──────────────────────────────────────────────────────
function WheelPickerPopover({ options, value, onChange, onClose }) {
  return (
    <div className="wheel-popover-overlay" onClick={onClose}>
      <div className="wheel-popover" onClick={(e) => e.stopPropagation()}>
        <ScrollPicker options={options} value={value} onChange={onChange} />
        <button className="wheel-popover-done" onClick={onClose}>Done</button>
      </div>
    </div>
  );
}

const HOUR_OPTIONS = Array.from({ length: 12 }, (_, i) => String(i + 1));
const MINUTE_OPTIONS = Array.from({ length: 59 }, (_, i) => String(i + 1).padStart(2, "0"));
const AMPM_OPTIONS = ["AM", "PM"];

// ── ADD TASK MODAL ────────────────────────────────────────────────────────────
function AddTaskModal({ onClose, onSubmit, existingTitles, initialValues }) {
  // Parse initialValues for edit mode
  const parseInitial = () => {
    if (!initialValues) return { h: "8", m: "30", ap: "AM", dur: "", unit: "minutes" };
    let h = "8", m = "30", ap = "AM", dur = "", unit = "minutes";
    if (initialValues.deadline) {
      const timePart = initialValues.deadline.split(" ")[1] || "";
      const [hh, mm] = timePart.split(":");
      let hNum = parseInt(hh, 10);
      ap = hNum >= 12 ? "PM" : "AM";
      if (hNum === 0) hNum = 12;
      else if (hNum > 12) hNum -= 12;
      h = String(hNum);
      m = mm && mm.length === 2 ? mm : "30";
    }
    if (initialValues.duration) {
      try {
        const arr = JSON.parse(initialValues.duration);
        if (arr[1] > 0) { dur = String(arr[1]); unit = "hours"; }
        else if (arr[0] > 0) { dur = String(arr[0]); unit = "minutes"; }
      } catch (e) {}
    }
    return { h, m, ap, dur, unit };
  };
  const iv = parseInitial();

  const [title, setTitle] = useState(initialValues ? initialValues.title || "" : "");
  const [hour, setHour] = useState(iv.h);
  const [minute, setMinute] = useState(iv.m);
  const [ampm, setAmpm] = useState(iv.ap);
  const [energy, setEnergy] = useState(initialValues ? initialValues.energy || null : null);
  const [duration, setDuration] = useState(iv.dur);
  const [durationUnit, setDurationUnit] = useState(iv.unit);
  const [titleError, setTitleError] = useState("");
  const [durationError, setDurationError] = useState("");

  // active popover: "hour" | "minute" | "ampm" | "unit" | null
  const [openPicker, setOpenPicker] = useState(null);

  const handleSubmit = () => {
    let valid = true;

    // Title validation
    if (title.trim() === "") {
      if (title === "") {
        setTitleError("Please add a title.");
      } else {
        setTitleError("Please add text to your title.");
      }
      valid = false;
    } else if (existingTitles.some((t) => t.trim().toLowerCase() === title.trim().toLowerCase())) {
      setTitleError("A task with this title already exists.");
      valid = false;
    } else {
      setTitleError("");
    }

    // Duration validation (optional, but if filled must be 1-999 integer)
    if (duration !== "") {
      const durNum = Number(duration);
      if (!/^\d+$/.test(duration.trim()) || durNum < 1 || durNum > 999) {
        setDurationError("Please type only numbers from 1-999.");
        valid = false;
      } else {
        setDurationError("");
      }
    } else {
      setDurationError("");
    }

    if (!valid) return;

    // Build deadline string: "HH:MM AM/PM" → convert to 24h for backend
    let h = parseInt(hour, 10);
    const m = minute;
    if (ampm === "PM" && h !== 12) h += 12;
    if (ampm === "AM" && h === 12) h = 0;
    const deadlineTime = `${String(h).padStart(2, "0")}:${m}:00`;
    // Use today's date for deadline
    const today = new Date();
    const dateStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
    const deadline = `${dateStr} ${deadlineTime}`;

    // Build duration array [minutes, hours]
    let durVal = duration === "" ? 0 : parseInt(duration, 10);
    const durationArr = durationUnit === "minutes" ? [durVal, 0] : [0, durVal];

    onSubmit({
      title: title.trim(),
      deadline,
      energy: energy !== null ? energy : 0,
      duration: JSON.stringify(durationArr),
    });
  };

  return (
    <div className="add-task-overlay">
      <div className="add-task-modal" onClick={(e) => e.stopPropagation()}>
        <button className="add-task-close" onClick={onClose}>✕</button>

        {/* TITLE */}
        <div className="atm-field">
          <label className="atm-label">Title <span className="atm-required">(required)</span></label>
          <input
            className={"atm-input" + (titleError ? " atm-input-error" : "")}
            type="text"
            value={title}
            maxLength={50}
            onChange={(e) => { setTitle(e.target.value); setTitleError(""); }}
            placeholder="Task name"
          />
          {titleError && <span className="atm-error-msg">{titleError}</span>}
        </div>

        {/* DEADLINE */}
        <div className="atm-field">
          <label className="atm-label">Deadline</label>
          <div className="atm-deadline-row">
            <button
              className="atm-picker-btn"
              onClick={() => setOpenPicker(openPicker === "hour" ? null : "hour")}
            >
              {hour}
            </button>
            <span className="atm-colon">:</span>
            <button
              className="atm-picker-btn"
              onClick={() => setOpenPicker(openPicker === "minute" ? null : "minute")}
            >
              {minute}
            </button>
            <button
              className="atm-picker-btn atm-ampm-btn"
              onClick={() => setOpenPicker(openPicker === "ampm" ? null : "ampm")}
            >
              {ampm}
            </button>
          </div>
        </div>

        {/* ESTIMATED EFFORT */}
        <div className="atm-field">
          <label className="atm-label">Estimated Effort</label>
          <div className="atm-energy-row">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                className={"atm-energy-btn" + (energy === n ? " selected" : "")}
                onClick={() => setEnergy(energy === n ? null : n)}
              >
                {n}
              </button>
            ))}
          </div>
          <div className="atm-energy-labels">
            <span className="atm-energy-label-left">Little Effort Required</span>
            <span className="atm-energy-label-spacer" />
            <span className="atm-energy-label-spacer" />
            <span className="atm-energy-label-spacer" />
            <span className="atm-energy-label-right">Strenuous Effort Required</span>
          </div>
        </div>

        {/* DURATION */}
        <div className="atm-field">
          <label className="atm-label">Duration</label>
          <div className="atm-duration-row">
            <input
              className={"atm-input atm-duration-input" + (durationError ? " atm-input-error" : "")}
              type="text"
              value={duration}
              maxLength={3}
              onChange={(e) => { setDuration(e.target.value); setDurationError(""); }}
              placeholder="e.g. 15"
            />
            <button
              className="atm-picker-btn atm-unit-btn"
              onClick={() => setOpenPicker(openPicker === "unit" ? null : "unit")}
            >
              {durationUnit}
            </button>
          </div>
          {durationError && <span className="atm-error-msg">{durationError}</span>}
        </div>

        <button className="atm-submit-btn" onClick={handleSubmit}>{initialValues ? "SAVE CHANGES" : "SUBMIT TASK"}</button>
      </div>

      {/* Pickers rendered as popovers */}
      {openPicker === "hour" && (
        <WheelPickerPopover
          options={HOUR_OPTIONS}
          value={hour}
          onChange={setHour}
          onClose={() => setOpenPicker(null)}
        />
      )}
      {openPicker === "minute" && (
        <WheelPickerPopover
          options={MINUTE_OPTIONS}
          value={minute}
          onChange={setMinute}
          onClose={() => setOpenPicker(null)}
        />
      )}
      {openPicker === "ampm" && (
        <WheelPickerPopover
          options={AMPM_OPTIONS}
          value={ampm}
          onChange={setAmpm}
          onClose={() => setOpenPicker(null)}
        />
      )}
      {openPicker === "unit" && (
        <WheelPickerPopover
          options={["minutes", "hours"]}
          value={durationUnit}
          onChange={setDurationUnit}
          onClose={() => setOpenPicker(null)}
        />
      )}
    </div>
  );
}

const INTAKE_QUESTIONS = [
  {
    key: "neuro",
    label: "Please check any that are applicable to you.",
    options: ["ADHD", "OCD", "Autism", "Anxiety", "Depression"],
    multi: true,
  },
  {
    key: "job",
    label: "Are you...",
    options: ["A student", "Employed", "Looking to boost my productivity in general"],
  },
  {
    key: "distract",
    label: "How long can you work on one task before you get distracted?",
    options: [
      "Only a few minutes",
      "Less than 30 minutes",
      "Less than an hour",
      "Less than 3 hours",
      "Many hours",
    ],
  },
  {
    key: "burn",
    label: "How long can you work/study/be productive for before you get mentally burnt out?",
    options: [
      "Only a few minutes",
      "Less than 30 minutes",
      "Less than an hour",
      "Less than 3 hours",
      "Many hours",
    ],
  },
  {
    key: "tired",
    label: "Do you get physically tired very easily?",
    options: ["Yes", "No", "Not sure"],
  },
  {
    key: "time",
    label: "When do you work best?",
    options: [
      "Early Morning (6-9AM)",
      "Brunch (10AM-12PM)",
      "Afternoon (1PM-4PM)",
      "Evening (5PM-8PM)",
      "Night (9PM-11PM)",
      "Night Owl (12AM-6AM)",
    ],
  },
  {
    key: "water",
    label: "Do you drink a lot of water often?",
    options: ["Yes", "No"],
  },
];

function buildSummary(data) {
  const jobMap = ["a student", "an employee", "someone looking to boost their productivity"];
  const distractMap = ["a few minutes", "30 minutes", "an hour", "3 hours", "many hours"];
  const burnMap = ["a few minutes", "30 minutes", "an hour", "3 hours", "many hours"];
  const timeMap = ["early in the morning", "around brunch time", "in the afternoon", "in the evening", "at night", "late at night"];

  const job = parseInt(data.job, 10);
  const neuro = parseInt(data.neuro, 10);
  const distract = parseInt(data.distract, 10);
  const burn = parseInt(data.burn, 10);
  const tired = parseInt(data.tired, 10);
  const time = parseInt(data.time, 10);

  let parts = [];
  const jobStr = job >= 0 ? jobMap[job] : null;
  const neuroOptions = ["ADHD", "OCD", "autism", "anxiety", "depression"];
  const neuroStr = neuro >= 0 ? neuroOptions[neuro] : null;

  if (jobStr && neuroStr) parts.push(`You're ${jobStr} with ${neuroStr}.`);
  else if (jobStr) parts.push(`You're ${jobStr}.`);
  else if (neuroStr) parts.push(`You have ${neuroStr}.`);

  if (distract >= 0 && burn >= 0) {
    parts.push(`You typically get distracted within ${distractMap[distract]} and burnt out within ${burnMap[burn]}.`);
  } else if (distract >= 0) {
    parts.push(`You typically get distracted within ${distractMap[distract]}.`);
  } else if (burn >= 0) {
    parts.push(`You typically get burnt out within ${burnMap[burn]}.`);
  }

  if (time >= 0) parts.push(`You work best ${timeMap[time]}.`);
  if (tired === 0) parts.push("You get physically tired easily.");

  if (parts.length === 0) return "Thanks for filling out the form!";
  return "Got it! " + parts.join(" ") + " Now, Todoulette should work better for you. Are you ready to begin?";
}

// ── MAIN DASHBOARD ────────────────────────────────────────────────────────────
export default function Dashboard({ users }) {
  const submitting = useRef(false);
  const [loading, setLoading] = useState(true);
  const [tasks, setTasks] = useState([]);
  const [spinning, setSpinning] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [coins, setCoins] = useState(0);
  const [avatarPath, setAvatarPath] = useState("");
  const [user, setUser] = useState(null);
  const [isWeekly, setIsWeekly] = useState(false);
  const [isSwitchingList, setIsSwitchingList] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingTask, setEditingTask] = useState(null); // task object being edited
  const [cyclingIndex, setCyclingIndex] = useState(null); // index highlighted during spin animation
  const cycleIntervalRef = useRef(null);
  const taskElemsRef = useRef([]); // refs to each rendered task div
  const [showHelp, setShowHelp] = useState(false);
  const [completedIds, setCompletedIds] = useState(new Set());
  const [activeGame, setActiveGame] = useState(() => {
    const cached = localStorage.getItem('activeGame');
    return cached ? parseInt(cached, 10) : 0;
  }); // 0=roulette, 5=cards, 6=dice

  // Intake form state
  const [modalStage, setModalStage] = useState(null);
  const [answers, setAnswers] = useState({});
  const [deciphering, setDeciphering] = useState(false);
  const [summaryText, setSummaryText] = useState("");
  const [skipWarning, setSkipWarning] = useState(false);
  const [submitAttempted, setSubmitAttempted] = useState(false);

  //NOTURD
  const [isNoteOpen, setIsNoteOpen] = useState(false);
  const [noteContent, setNoteContent] = useState("");

  useEffect(() => {
    const fetchNote = async () => {
        try {
            const response = await fetch("/CSE442/2026-Spring/cse-442k/backend/get_note.php");
            const data = await response.json();
            if (data.success) {
                setNoteContent(data.content);
            }
        } catch (err) {
            console.error("Failed to fetch note:", err);
        }
    };

    fetchNote();
}, []); // Runs once on mount

  const handleSaveNote = async (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault(); // Prevent new line
        try {
            await fetch("/CSE442/2026-Spring/cse-442k/backend/update_note.php", {
                method: "POST",
                headers: { "Content-Type": "application/x-www-form-urlencoded" },
                body: new URLSearchParams({ note_content: noteContent })
            });
            // Optional: Show a "Saved" indicator
        } catch (err) {
            console.error("Failed to save note:", err);
        }
    }
  };
  const isWeeklyRef = useRef(isWeekly);
  useEffect(() => { isWeeklyRef.current = isWeekly; }, [isWeekly]);

  const tasksRef = useRef(tasks);
  useEffect(() => { tasksRef.current = tasks; }, [tasks]);

  // FETCH ALL USER DATA ON LOAD
  useEffect(() => {
    const fetchAllData = async () => {
      try {
        const [userRes, coinsRes, tasksRes] = await Promise.all([
          fetch("/CSE442/2026-Spring/cse-442k/backend/get_user_info.php"),
          fetch("/CSE442/2026-Spring/cse-442k/backend/balance.php"),
          fetch("/CSE442/2026-Spring/cse-442k/backend/task_get.php"),
        ]);
        const userData = await userRes.json();
        const coinData = await coinsRes.json();
        const taskData = await tasksRes.json();

        if (!userData.success) {
          window.location.href = "/CSE442/2026-Spring/cse-442k/frontend/sprint2/login";
          return;
        }

        setUser(userData.data.username);
        setAvatarPath("/CSE442/2026-Spring/cse-442k/pfp_uploads/" + userData.data.pfp_path);
        if (coinData.success) setCoins(coinData.coins);
        if (taskData.tasks) setTasks(taskData.tasks);

        if (userData.data.form_id == -1) setModalStage("welcome");
      } catch (error) {
        console.error("Dashboard load error:", error);
      } finally {
        setLoading(false);
      }
    };
    const fetchActiveGame = async () => {
    try {
    const res = await fetch("/CSE442/2026-Spring/cse-442k/backend/fetch_items.php");
    const itemsData = await res.json();
    if (itemsData.items?.active !== undefined) {
      setActiveGame(itemsData.items.active);
      localStorage.setItem('activeGame', itemsData.items.active);
    }
  } catch (error) {
    console.error("fetchActiveGame error:", error);
  }
};
    fetchAllData();
    fetchActiveGame();
  }, []);

  // SWITCH LISTS
  const switchList = async () => {
    if (isSwitchingList) return;
    setIsSwitchingList(true);
    if (isWeekly) {
      try {
        const response = await fetch("/CSE442/2026-Spring/cse-442k/backend/task_get.php");
        const data = await response.json();
        setTasks(data.tasks || []);
        setIsWeekly(false);
        setSelectedIndex(null);
      } catch (error) {
        console.error("Error switching to daily list:", error);
      }
    } else {
      try {
        const response = await fetch("/CSE442/2026-Spring/cse-442k/backend/get_weekly_list.php", { method: "GET" });
        const data = await response.json();
        const normalized = (data.tasks || []).map((t, i) => ({ id: i, title: t }));
        setTasks(normalized);
        setIsWeekly(true);
        setSelectedIndex(null);
      } catch (error) {
        console.error("Error switching to weekly list:", error);
      }
    }
    setIsSwitchingList(false);
  };

  // SUBMIT NEW TASK FROM MODAL
  const handleAddTaskSubmit = useCallback(async ({ title, deadline, energy, duration }) => {
    if (submitting.current) return;
    submitting.current = true;

    const isDuplicate = tasksRef.current.some(
      (task) => task.title?.trim().toLowerCase() === title.toLowerCase()
    );
    if (isDuplicate) {
      submitting.current = false;
      return;
    }

    try {
      if (isWeeklyRef.current) {
        const response = await fetch(
          "/CSE442/2026-Spring/cse-442k/backend/add_weekly_task.php",
          {
            method: "POST",
            headers: { "Content-Type": "application/x-www-form-urlencoded" },
            body: new URLSearchParams({ task: title }),
          }
        );
        const data = await response.json();
        if (!data.success) throw new Error("Failed to create weekly task");
        setTasks((prev) => [...prev, { id: data.task_id, title, coin_reward: 100 }]);
      } else {
        const response = await fetch(
          "/CSE442/2026-Spring/cse-442k/backend/tasks_create.php",
          {
            method: "POST",
            headers: { "Content-Type": "application/x-www-form-urlencoded" },
            body: new URLSearchParams({ title, coin_reward: 100, deadline, energy, duration }),
          }
        );
        const data = await response.json();
        if (!data.success) throw new Error("Failed to create task");
        setTasks((prev) => [...prev, { id: data.task_id, title, coin_reward: 100, deadline, energy, duration }]);
      }
      setShowAddModal(false);
      setSelectedIndex(null);
    } catch (error) {
      console.error("Error adding task:", error);
    } finally {
      submitting.current = false;
    }
  }, []);

  // EDIT AN EXISTING TASK
  const handleEditTaskSubmit = useCallback(async ({ title, deadline, energy, duration }) => {
    if (submitting.current || !editingTask) return;
    submitting.current = true;
    try {
      const response = await fetch(
        "/CSE442/2026-Spring/cse-442k/backend/task_update.php",
        {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({ task_id: editingTask.id, title, deadline, energy, duration, weekly: isWeeklyRef.current ? "1" : "0" }),
        }
      );
      const data = await response.json();
      if (!data.success) throw new Error("Update failed");
      setTasks((prev) =>
        prev.map((t) =>
          t.id === editingTask.id ? { ...t, title, deadline, energy, duration } : t
        )
      );
      setEditingTask(null);
    } catch (error) {
      console.error("Error updating task:", error);
    } finally {
      submitting.current = false;
    }
  }, [editingTask]);

  // ── AUDIO HELPERS ────────────────────────────────────────────────────────
  const audioCtxRef = useRef(null);

  // Call inside a user-gesture handler; returns a promise that resolves once running
  const initAudio = async () => {
    try {
      if (!audioCtxRef.current || audioCtxRef.current.state === "closed") {
        audioCtxRef.current = new (window.AudioContext || window.webkitAudioContext)();
      }
      if (audioCtxRef.current.state === "suspended") {
        await audioCtxRef.current.resume();
      }
    } catch (e) {}
  };

  const playTick = () => {
    const ac = audioCtxRef.current;
    if (!ac) return;
    const doPlay = () => {
      try {
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        osc.connect(gain);
        gain.connect(ac.destination);
        osc.type = "sine";
        osc.frequency.setValueAtTime(480, ac.currentTime);
        osc.frequency.exponentialRampToValueAtTime(240, ac.currentTime + 0.04);
        gain.gain.setValueAtTime(0.4, ac.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.07);
        osc.start(ac.currentTime);
        osc.stop(ac.currentTime + 0.07);
      } catch (e) {}
    };
    if (ac.state === "suspended") {
      ac.resume().then(doPlay);
    } else {
      doPlay();
    }
  };

  const playWinSound = () => {
    const ac = audioCtxRef.current;
    if (!ac || ac.state !== "running") return;
    try {
      [[520, 0], [660, 0.13], [800, 0.26]].forEach(([freq, offset]) => {
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        osc.connect(gain);
        gain.connect(ac.destination);
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, ac.currentTime + offset);
        gain.gain.setValueAtTime(0.0, ac.currentTime + offset);
        gain.gain.linearRampToValueAtTime(0.45, ac.currentTime + offset + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + offset + 0.4);
        osc.start(ac.currentTime + offset);
        osc.stop(ac.currentTime + offset + 0.4);
      });

    } catch (e) { console.error("[Audio] playWinSound error:", e); }
  };

  // SPIN THE WHEEL
  const spinWheel = async () => {
    if (tasks.length === 0 || spinning) return;
    await initAudio(); // wait for context to be running before scheduling ticks
    // Only animate arrow if there are 2+ tasks
    const animate = tasksRef.current.length >= 2;
    setSpinning(true);
    setSelectedIndex(null);

    // Start cycling animation — each step plays its own tick inline
    if (animate) {
      let currentIdx = 0;
      const totalSteps = 28;
      const delays = Array.from({ length: totalSteps }, (_, i) => {
        const progress = i / (totalSteps - 1);
        const ease = 0.5 - 0.5 * Math.cos(Math.PI * progress);
        return Math.round(30 + (120 - 30) * Math.abs(ease * 2 - 1));
      });

      const scheduleNext = (stepIndex) => {
        if (stepIndex >= totalSteps) return;
        cycleIntervalRef.current = setTimeout(() => {
          currentIdx = (currentIdx + 1) % tasksRef.current.length;
          setCyclingIndex(currentIdx);
          playTick(); // fresh AudioContext each tick — always running
          scheduleNext(stepIndex + 1);
        }, delays[stepIndex]);
      };
      setCyclingIndex(0);
      playTick();
      scheduleNext(0);
    }

    try {
      const endpoint = isWeekly
        ? "/CSE442/2026-Spring/cse-442k/backend/spin_weekly_task.php"
        : "/CSE442/2026-Spring/cse-442k/backend/task_spin.php";
      const response = await fetch(endpoint);
      const data = await response.json();
      if (!data.success) throw new Error("Spin failed");
      const chosenTask = data.task;
      setTimeout(() => {
        clearTimeout(cycleIntervalRef.current);
        setSpinning(false);
        const currentTasks = tasksRef.current;
        // Weekly tasks may be returned as a plain string or object; normalise both
        const chosenTitle = typeof chosenTask === "string"
          ? chosenTask
          : (chosenTask.title ?? chosenTask.task ?? "");
        const index = isWeeklyRef.current
          ? currentTasks.findIndex(
              (task) => task.title?.trim().toLowerCase() === chosenTitle.trim().toLowerCase()
            )
          : currentTasks.findIndex((task) => task.id === chosenTask.id);
        // Land the arrow on the chosen task, then clear it after 2s
        setCyclingIndex(index);
        setSelectedIndex(index);
        try { playWinSound(); } catch (e) {}
        setTimeout(() => setCyclingIndex(null), 2000);
      }, 2000);
    } catch (error) {
      clearTimeout(cycleIntervalRef.current);
      setCyclingIndex(null);
      console.error("Spin error:", error);
      setSpinning(false);
    }
  };

  // COMPLETE A TASK
  const completeTask = async (task) => {
    const id = task.id;
    // Optimistically toggle the checkmark
    setCompletedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) { next.delete(id); } else { next.add(id); }
      return next;
    });
    try {
      const completion = await fetch("/CSE442/2026-Spring/cse-442k/backend/task_complete.php", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ task_id: id }),
      });
      let coinData = await completion.json();
      //const newCoins = await fetch("/CSE442/2026-Spring/cse-442k/backend/balance.php");
      // coinData = await newCoins.json();
      if (coinData.success) setCoins(coinData.coins);
    } catch (error) {
      console.error("Complete task error:", error);
      // Revert on failure
      setCompletedIds((prev) => {
        const next = new Set(prev);
        if (next.has(id)) { next.delete(id); } else { next.add(id); }
        return next;
      });
    }
  };

  // REMOVE A TASK
  const removeTask = async (indexToRemove) => {
    const taskToDelete = tasks[indexToRemove];
    try {
      let response;
      if (isWeekly) {
        response = await fetch(
          "/CSE442/2026-Spring/cse-442k/backend/delete_weekly_task.php",
          {
            method: "POST",
            headers: { "Content-Type": "application/x-www-form-urlencoded" },
            body: new URLSearchParams({ task: taskToDelete.title }),
          }
        );
      } else {
        response = await fetch(
          "/CSE442/2026-Spring/cse-442k/backend/task_delete.php",
          {
            method: "POST",
            headers: { "Content-Type": "application/x-www-form-urlencoded" },
            body: new URLSearchParams({ task_id: taskToDelete.id }),
          }
        );
      }
      const data = await response.json();
      if (!data.success) throw new Error("Delete failed");
      setTasks((prev) => prev.filter((_, i) => i !== indexToRemove));
      setSelectedIndex((prev) => {
        if (prev === indexToRemove) return null;
        if (prev > indexToRemove) return prev - 1;
        return prev;
      });
    } catch (error) {
      console.error("Delete error:", error);
    }
  };

  // ── INTAKE FORM HANDLERS ──────────────────────────────────────────────────
  const handleSkip = async () => {
    const body = new URLSearchParams({ job: -1, neuro: -1, distract: -1, burn: -1, tired: -1, time: -1, water: -1 });
    await fetch("/CSE442/2026-Spring/cse-442k/backend/intake.php", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
    });
    setModalStage(null);
  };

  const handleLetsDoIt = () => {
    setSkipWarning(false);
    setSubmitAttempted(false);
    setAnswers({});
    setModalStage("form");
  };

  const handleAnswer = (key, value, multi = false) => {
    if (multi) {
      setAnswers((prev) => {
        const current = Array.isArray(prev[key]) ? prev[key] : [];
        const already = current.includes(value);
        const updated = already ? current.filter((v) => v !== value) : [...current, value];
        return { ...prev, [key]: updated.length > 0 ? updated : undefined };
      });
    } else {
      setAnswers((prev) => ({ ...prev, [key]: prev[key] === value ? undefined : value }));
    }
  };

  const handleFormSubmit = async () => {
    const allBlank = INTAKE_QUESTIONS.every((q) => {
      const val = answers[q.key];
      return val === undefined || (Array.isArray(val) && val.length === 0);
    });

    if (allBlank) {
      if (!submitAttempted) { setSubmitAttempted(true); setSkipWarning(true); return; }
      else { handleSkip(); return; }
    }

    const body = new URLSearchParams();
    INTAKE_QUESTIONS.forEach((q) => {
      let val;
      if (q.multi) {
        const arr = answers[q.key];
        val = Array.isArray(arr) && arr.length > 0 ? arr[0] : -1;
      } else {
        val = answers[q.key] !== undefined ? answers[q.key] : -1;
      }
      body.append(q.key, val);
    });

    try {
      setSummaryText("Building summary...");
      setModalStage("summary");
      setDeciphering(true);

      const response = await fetch("/CSE442/2026-Spring/cse-442k/backend/intake.php", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body,
      });
      const data = await response.json();
      if (data.success) {
        setSummaryText(buildSummary(data.answers));
      } else {
        console.error("Intake submission failed:", data);
        setSummaryText("Sorry, we couldn't build your summary.");
      }
      setDeciphering(false);
    } catch (error) {
      console.error("Intake fetch error:", error);
      setDeciphering(false);
      setSummaryText("Sorry, we couldn't build your summary.");
    }
  };

  const handleGetStarted = () => setModalStage(null);

  // ── RENDER ────────────────────────────────────────────────────────────────
  return (
    <div className="landing">
      <header className="navbar">
        <div className="profile">
          <div
            className="avatar"
            style={{
              backgroundImage: avatarPath ? `url(${avatarPath})` : undefined,
              backgroundSize: "cover",
              backgroundPosition: "center",
            }}
          ></div>
          <div className="userblock">
            <div className="username">{user}</div>
            <div className="coins">
              <span className="coindot"></span>
              {coins}
            </div>
          </div>
        </div>
        <h1 className="logo">
          <span className="part1">Todo</span>
          <span className="part2">ulette</span>
        </h1>
        <div className="mobile-menu">
          <button className="hamburger" onClick={() => setMenuOpen(!menuOpen)}>☰</button>
          <div className={"dropdown " + (menuOpen ? "open" : "")}>
            <button onClick={() => (window.location.href = "/CSE442/2026-Spring/cse-442k/frontend/sprint2/home/")}>HOME</button>
            <button onClick={() => (window.location.href = "/CSE442/2026-Spring/cse-442k/frontend/Sprint3/friends/")}>FRIENDS</button>
            <button onClick={() => (window.location.href = "/CSE442/2026-Spring/cse-442k/frontend/sprint2/profile/")}>PROFILE</button>
            <button onClick={() => (window.location.href = "/CSE442/2026-Spring/cse-442k/frontend/sprint2/shop/")}>SHOP</button>
            <button onClick={() => (window.location.href = "/CSE442/2026-Spring/cse-442k/frontend/vent/")}>VENT</button>
            <button onClick={() => (window.location.href = "/CSE442/2026-Spring/cse-442k/frontend/Sprint3/tutorStudentView/")}>TUTOR</button>
          </div>
        </div>
      </header>

      <div className="divider"></div>

      {/* ── INTAKE MODAL ─────────────────────────────────────────── */}
      {modalStage !== null && (
        <div className="intake-overlay">
          <div className="intake-modal">
            {modalStage === "welcome" && (
              <>
                <p className="intake-welcome-text">
                  Welcome to Todoulette! Before you begin, let's fill out this quick form that'll personalize your experience:
                </p>
                <button className="intake-primary-btn" onClick={handleLetsDoIt}>Let's do it!</button>
                <button className="intake-skip-btn" onClick={handleSkip}>Skip form</button>
              </>
            )}
            {modalStage === "form" && (
              <div className="intake-form-container">
                <p className="intake-form-header">
                  This information will help Todoulette work better for you! All questions are optional and your answers will be kept private.
                </p>
                {INTAKE_QUESTIONS.map((q) => (
                  <div key={q.key} className="intake-question">
                    <p className="intake-question-label">{q.label}</p>
                    <div className="intake-options">
                      {q.options.map((opt, idx) => {
                        const isSelected = q.multi
                          ? Array.isArray(answers[q.key]) && answers[q.key].includes(idx)
                          : answers[q.key] === idx;
                        return (
                          <button
                            key={idx}
                            className={"intake-option-btn " + (isSelected ? "selected" : "")}
                            onClick={() => handleAnswer(q.key, idx, q.multi)}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
                {skipWarning && <p className="intake-skip-warning">Are you sure you want to skip the form?</p>}
                <button className="intake-submit-btn" onClick={handleFormSubmit}>Submit!</button>
              </div>
            )}
            {modalStage === "summary" && (
              <>
                <p className="intake-summary-text">{deciphering ? "Building summary..." : summaryText}</p>
                <button className="intake-how-btn" onClick={() => (window.location.href = "/CSE442/2026-Spring/cse-442k/frontend/sprint2/about/")}>
                  How does Todoulette work?
                </button>
                <button className="intake-primary-btn" onClick={handleGetStarted}>Get started!</button>
              </>
            )}
          </div>
        </div>
      )}

      {/* ── ADD TASK MODAL ────────────────────────────────────────── */}
      {showAddModal && (
        <AddTaskModal
          onClose={() => setShowAddModal(false)}
          onSubmit={handleAddTaskSubmit}
          existingTitles={tasks.map((t) => t.title)}
        />
      )}

      {/* ── EDIT TASK MODAL ───────────────────────────────────────── */}
      {editingTask && (
        <AddTaskModal
          onClose={() => setEditingTask(null)}
          onSubmit={handleEditTaskSubmit}
          existingTitles={tasks.filter((t) => t.id !== editingTask.id).map((t) => t.title)}
          initialValues={editingTask}
        />
      )}

      {/* ── MAIN DASHBOARD ────────────────────────────────────────── */}
      <div className="tasks-header">
        <h2 className="tasks-title">{isWeekly ? "WEEKLY TO-DO LIST" : "DAILY TO-DO"}</h2>
      </div>

      {/* ── HELP MODAL ───────────────────────────────────────────── */}
      {showHelp && (
        <div className="help-overlay" onClick={() => setShowHelp(false)}>
          <div className="help-modal" onClick={(e) => e.stopPropagation()}>
            <button className="help-modal-close" onClick={() => setShowHelp(false)}>✕</button>
            <h2 className="help-title">How to use your To-Do List</h2>
            <div className="help-section">
              <div className="help-icon">＋</div>
              <div>
                <p className="help-heading">Adding a task</p>
                <p className="help-body">Click the <strong>+ Add new task</strong> button at the bottom of your list. Fill in the title (required), and optionally set a deadline, effort level, and estimated duration. Hit <strong>Submit Task</strong> when you're done.</p>
              </div>
            </div>
            <div className="help-section">
              <div className="help-icon">✎</div>
              <div>
                <p className="help-heading">Editing a task</p>
                <p className="help-body">Click the <strong>task title</strong> to open it back up in the same form. Change whatever you like and hit <strong>Save Changes</strong> to update it.</p>
              </div>
            </div>
            <div className="help-section">
              <div className="help-icon">✕</div>
              <div>
                <p className="help-heading">Deleting a task</p>
                <p className="help-body">Click the small <strong>✕</strong> on the right side of any task to remove it from your list permanently.</p>
              </div>
            </div>
            <div className="help-section">
              <div className="help-icon">🎰</div>
              <div>
                <p className="help-heading">Spinning</p>
                <p className="help-body">Hit <strong>SPIN!</strong> to let Todoulette randomly pick a task for you. The arrow will cycle through your list and land on one — that's your next mission.</p>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="dashboard">
        <button className="help-btn" onClick={() => setShowHelp(true)} aria-label="Help">?</button>
        <div className="roulette">
          {activeGame === 5 ? (
            <CardDeck spinning={spinning} />
          ) : activeGame === 6 ? (
            <DicePair spinning={spinning} />
          ) : (
            <img
              src={wheel}
              alt="Wheel"
              className={"wheel-image " + (spinning ? "spinning" : "")}
            />
          )}
          <button
            className={"spin " + (tasks.length === 0 ? "disabled" : "")}
            onClick={spinWheel}
            disabled={tasks.length === 0}
            style={tasks.length === 0 ? { backgroundColor: "grey", cursor: "not-allowed" } : {}}
          >
            {activeGame === 5 ? "PICK!" : activeGame === 6 ? "ROLL!" : "SPIN!"}
          </button>
        </div>

        {loading ? (
          <div className="tasks">
            <p style={{ fontSize: "1.5rem", textAlign: "center" }}>Loading...</p>
          </div>
        ) : (
          <div className="tasks-with-arrow">
            {cyclingIndex !== null && tasks.length >= 2 && (() => {
              const el = taskElemsRef.current[cyclingIndex];
              const top = el ? el.offsetTop + el.offsetHeight / 2 - 10 : 0;
              return (
                <div
                  className="spin-arrow"
                  style={{ top: `${top}px` }}
                />
              );
            })()}
            <div className="tasks">
            {tasks.map((task, index) => {
              const isCompleted = completedIds.has(task.id);
              return (
                <div
                  key={task.id}
                  ref={(el) => { taskElemsRef.current[index] = el; }}
                  className={
                    "task task-row " +
                    (selectedIndex === index ? "selected " : "") +
                    (cyclingIndex === index && spinning ? "cycling " : "") +
                    (isCompleted ? "completed " : "")
                  }
                >
                  <button
                    className={"task-checkbox" + (isCompleted ? " task-checkbox--checked" : "")}
                    onClick={(e) => { e.stopPropagation(); if (!spinning) completeTask(task); }}
                    aria-label={isCompleted ? "Mark incomplete" : "Mark complete"}
                  >
                    {isCompleted && <span className="task-checkbox-check">✓</span>}
                  </button>
                  <span
                    className={"task-title-clickable" + (isCompleted ? " task-title--completed" : "")}
                    onClick={() => !spinning && !isCompleted && setEditingTask(task)}
                  >
                    {task.title}
                  </span>
                  <button
                    className="task-delete-btn"
                    onClick={(e) => { e.stopPropagation(); if (!spinning) removeTask(index); }}
                    aria-label="Delete task"
                  >
                    ✕
                  </button>
                </div>
              );
            })}
            <button
              className="task add-task-trigger"
              onClick={() => setShowAddModal(true)}
            >
              + Add new task
            </button>
            <button
              className="switch-list-btn"
              onClick={switchList}
              disabled={isSwitchingList}
              style={isSwitchingList ? { opacity: 0.6, cursor: "not-allowed" } : {}}
            >
              {isSwitchingList ? "SWITCHING..." : "SWITCH LISTS"}
            </button>
          </div>
          </div>
        )}
      </div>
    {/* Sticky Note Toggle Button */}
    {!isNoteOpen && (
        <button className="pull-up-note-btn" onClick={() => setIsNoteOpen(true)}>
            Pull up sticky note
        </button>
    )}

    {/* The Sticky Note */}
    {isNoteOpen && (
        <div className="sticky-note-container">
            <div className="sticky-note">
                <button className="close-note" onClick={() => setIsNoteOpen(false)}>&times;</button>
                <textarea
                    value={noteContent}
                    onChange={(e) => setNoteContent(e.target.value)}
                    onKeyDown={handleSaveNote}
                    placeholder="Write a note... (Press Enter to save)"
                />
            </div>
        </div>
    )}
    </div>
  );
}
