import React, { useState, useEffect, useCallback, useRef } from "react";
import wheel from "./assets/roulette wheel.png";
import "./Dashboard.css";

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
  const distractMap = [
    "a few minutes",
    "30 minutes",
    "an hour",
    "3 hours",
    "many hours",
  ];
  const burnMap = [
    "a few minutes",
    "30 minutes",
    "an hour",
    "3 hours",
    "many hours",
  ];
  const timeMap = [
    "early in the morning",
    "around brunch time",
    "in the afternoon",
    "in the evening",
    "at night",
    "late at night",
  ];

  const job = parseInt(data.job, 10);
  const neuro = parseInt(data.neuro, 10);
  const distract = parseInt(data.distract, 10);
  const burn = parseInt(data.burn, 10);
  const tired = parseInt(data.tired, 10);
  const time = parseInt(data.time, 10);
  const water = parseInt(data.water, 10);

  let parts = [];

  // Job / neuro opener
  const jobStr = job >= 0 ? jobMap[job] : null;
  const neuroOptions = ["ADHD", "OCD", "autism", "anxiety", "depression"];
  const neuroStr = neuro >= 0 ? neuroOptions[neuro] : null;

  if (jobStr && neuroStr) {
    parts.push(`You're ${jobStr} with ${neuroStr}.`);
  } else if (jobStr) {
    parts.push(`You're ${jobStr}.`);
  } else if (neuroStr) {
    parts.push(`You have ${neuroStr}.`);
  }

  // Distract / burn
  if (distract >= 0 && burn >= 0) {
    parts.push(
      `You typically get distracted within ${distractMap[distract]} and burnt out within ${burnMap[burn]}.`
    );
  } else if (distract >= 0) {
    parts.push(`You typically get distracted within ${distractMap[distract]}.`);
  } else if (burn >= 0) {
    parts.push(`You typically get burnt out within ${burnMap[burn]}.`);
  }

  // Time of day
  if (time >= 0) {
    parts.push(`You work best ${timeMap[time]}.`);
  }

  // Tired
  if (tired === 0) {
    parts.push("You get physically tired easily.");
  }

  // Water (omit from summary per tests — not shown in expected output)

  if (parts.length === 0) {
    return "Thanks for filling out the form!";
  }

  return (
    "Got it! " +
    parts.join(" ") +
    " Now, Todoulette should work better for you. Are you ready to begin?"
  );
}

// Modal stages: "welcome" | "form" | "summary" | null (hidden)
export default function Dashboard({ users }) {
  const submitting = useRef(false);
  const [loading, setLoading] = useState(true);
  const [tasks, setTasks] = useState([]);
  const [newTask, setNewTask] = useState("");
  const [spinning, setSpinning] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [coins, setCoins] = useState(0);
  const [avatarPath, setAvatarPath] = useState("");
  const [user, setUser] = useState(null);
  const [isWeekly, setIsWeekly] = useState(false);
  const [duplicateWarning, setDuplicateWarning] = useState(false);
  const [isSwitchingList, setIsSwitchingList] = useState(false);

  // Intake form state
  const [modalStage, setModalStage] = useState(null); // null | "welcome" | "form" | "summary"
  const [answers, setAnswers] = useState({}); // { neuro: 3, job: 0, ... }
  const [summaryText, setSummaryText] = useState("");
  const [skipWarning, setSkipWarning] = useState(false);
  const [submitAttempted, setSubmitAttempted] = useState(false);
  
  const isWeeklyRef = useRef(isWeekly);
  useEffect(() => { isWeeklyRef.current = isWeekly; }, [isWeekly]);

  const tasksRef = useRef(tasks);
  useEffect(() => { tasksRef.current = tasks; }, [tasks]);

  // FETCH ALL USER DATA ON LOAD (USERNAME, PFP, COINS, TASKS)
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
          window.location.href =
            "/CSE442/2026-Spring/cse-442k/frontend/sprint2/login";
          return;
        }

        setUser(userData.data.username);
        setAvatarPath(
          "/CSE442/2026-Spring/cse-442k/pfp_uploads/" + userData.data.pfp_path
        );
        if (coinData.success) {
          setCoins(coinData.coins);
        }
        if (taskData.tasks) {
          setTasks(taskData.tasks);
        }

        let intakeDone = false;
        // Check if intake form has been completed/skipped for this user
        if (userData.data.form_id != -1) {
          intakeDone = true;
        }
        
        if (!intakeDone) {
          setModalStage("welcome");
        }
      } catch (error) {
        console.error("Dashboard load error:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchAllData();
  }, []);

  // SWITCH BETWEEN DAILY AND WEEKLY LISTS
  const switchList = async () => {
    if (isSwitchingList) return;
    setIsSwitchingList(true);

    if (isWeekly) {
      try {
        const response = await fetch(
          "/CSE442/2026-Spring/cse-442k/backend/task_get.php"
        );
        const data = await response.json();
        setTasks(data.tasks || []);
        setIsWeekly(false);
        setSelectedIndex(null);
        setDuplicateWarning(false);
      } catch (error) {
        console.error("Error switching to daily list:", error);
      }
    } else {
      try {
        const response = await fetch(
          "/CSE442/2026-Spring/cse-442k/backend/get_weekly_list.php",
          { method: "GET" }
        );
        const data = await response.json();
        const normalized = (data.tasks || []).map((t, i) => ({
          id: i,
          title: t,
        }));
        setTasks(normalized);
        setIsWeekly(true);
        setSelectedIndex(null);
        setDuplicateWarning(false);
      } catch (error) {
        console.error("Error switching to weekly list:", error);
      }
    }

    setIsSwitchingList(false);
  };

  // ADD A TASK
  const addTask = useCallback(async () => {
    if (newTask.trim() === "" || submitting.current) return;
    submitting.current = true;
    if (newTask.trim() === "") return;
    const trimmedTask = newTask.trim();
    const isDuplicate = tasks.some(
      (task) => task.title?.trim().toLowerCase() === trimmedTask.toLowerCase()
    );
    if (isDuplicate) {
      setDuplicateWarning(true);
      submitting.current = false;
      return;
    }
    setDuplicateWarning(false);
    try {
      if (isWeeklyRef.current) {
        const response = await fetch(
          "/CSE442/2026-Spring/cse-442k/backend/add_weekly_task.php",
          {
            method: "POST",
            headers: { "Content-Type": "application/x-www-form-urlencoded" },
            body: new URLSearchParams({ task: trimmedTask }),
          }
        );
        const data = await response.json();
        if (!data.success) throw new Error("Failed to create weekly task");
        setTasks((prev) => [...prev, { id: data.task_id, title: trimmedTask, coin_reward: 100 }]);
      } else {
        const response = await fetch(
          "/CSE442/2026-Spring/cse-442k/backend/tasks_create.php",
          {
            method: "POST",
            headers: { "Content-Type": "application/x-www-form-urlencoded" },
            body: new URLSearchParams({ title: trimmedTask, coin_reward: 100 }),
          }
        );
        const data = await response.json();
        if (!data.success) throw new Error("Failed to create task");
        setTasks((prev) => [
          ...prev,
          { id: data.task_id, title: trimmedTask, coin_reward: 100 },
        ]);
      }
      setNewTask("");
      setSelectedIndex(null);
    } catch (error) {
      console.error("Error adding task:", error);
    } finally {
      submitting.current = false;
    }
  }, [newTask, tasks]);

  const handleKeyDown = useCallback(
    (e) => {
      if (e.key === "Enter") addTask();
    },
    [addTask]
  );

  // SPIN THE WHEEL
  const spinWheel = async () => {
    if (tasks.length === 0 || spinning) return;
    setSpinning(true);
    setSelectedIndex(null);
    try {
      const endpoint = isWeekly
        ? "/CSE442/2026-Spring/cse-442k/backend/spin_weekly_task.php"
        : "/CSE442/2026-Spring/cse-442k/backend/task_spin.php";
      const response = await fetch(endpoint);
      const data = await response.json();
      if (!data.success) throw new Error("Spin failed");
      const chosenTask = data.task;
      setTimeout(() => {
        setSpinning(false);
        const currentTasks = tasksRef.current;
        const index = isWeeklyRef.current
          ? currentTasks.findIndex((task) => task.title === chosenTask.title)
          : currentTasks.findIndex((task) => task.id === chosenTask.id);
        setSelectedIndex(index);
      }, 2000);
    } catch (error) {
      console.error("Spin error:", error);
      setSpinning(false);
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
  const body = new URLSearchParams({
    job:      -1,
    neuro:    -1,
    distract: -1,
    burn:     -1,
    tired:    -1,
    time:     -1,
    water:    -1,
  });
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
        const updated = already
          ? current.filter((v) => v !== value)
          : [...current, value];
        return { ...prev, [key]: updated.length > 0 ? updated : undefined };
      });
    } else {
      setAnswers((prev) => ({
        ...prev,
        [key]: prev[key] === value ? undefined : value,
      }));
    }
  };

  const handleFormSubmit = async () => {
    const allBlank = INTAKE_QUESTIONS.every((q) => {
      const val = answers[q.key];
      return val === undefined || (Array.isArray(val) && val.length === 0);
    });

    if (allBlank) {
      if (!submitAttempted) {
        setSubmitAttempted(true);
        setSkipWarning(true);
        return;
      } else {
        handleSkip();
        return;
      }
    }

    // Build POST body — unanswered questions send -1
    // For neuro (multi), send the first selected index (matching backend's single-value contract)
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
      const response = await fetch(
        "/CSE442/2026-Spring/cse-442k/backend/intake.php",
        {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body,
        }
      );
      const data = await response.json();
      if (data.success) {
        const summary = buildSummary(data.answers);
        setSummaryText(summary);
        setModalStage("summary");
      } else {
        console.error("Intake submission failed:", data);
      }
    } catch (error) {
      console.error("Intake fetch error:", error);
    }
  };

  const handleGetStarted = () => {
    setModalStage(null);
  };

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

        <div className="nav-buttons">
          <button
            onClick={() =>
              (window.location.href =
                "/CSE442/2026-Spring/cse-442k/frontend/Sprint3/friends/")
            }
          >
            FRIENDS
          </button>
          </div>
        </div>
        <h1 className="logo">
          <span className="part1">Todo</span>
          <span className="part2">ulette</span>
        </h1>
        <div className="nav-buttons">
          <button
            onClick={() =>
              (window.location.href =
                "/CSE442/2026-Spring/cse-442k/frontend/sprint2/home/")
            }
          >
            HOME
          </button>
          <button
            onClick={() =>
              (window.location.href =
                "/CSE442/2026-Spring/cse-442k/frontend/sprint2/profile/")
            }
          >
            PROFILE
          </button>
          <button
            onClick={() =>
              (window.location.href =
                "/CSE442/2026-Spring/cse-442k/frontend/sprint2/shop/")
            }
          >
            SHOP
          </button>
        </div>
        <div className="mobile-menu">
          <button className="hamburger" onClick={() => setMenuOpen(!menuOpen)}>
            ☰
          </button>
          <div className={`dropdown ${menuOpen ? "open" : ""}`}>
            <button
              onClick={() =>
                (window.location.href =
                  "/CSE442/2026-Spring/cse-442k/frontend/sprint2/home/")
              }
            >
              HOME
            </button>
            <button
              onClick={() =>
                (window.location.href =
                  "/CSE442/2026-Spring/cse-442k/frontend/Sprint3/friends/")
              }
            >
              FRIENDS
            </button>
            <button
              onClick={() =>
                (window.location.href =
                  "/CSE442/2026-Spring/cse-442k/frontend/sprint2/profile/")
              }
            >
              PROFILE
            </button>
            <button
              onClick={() =>
                (window.location.href =
                  "/CSE442/2026-Spring/cse-442k/frontend/sprint2/shop/")
              }
            >
              SHOP
            </button>
          </div>
        </div>
      </header>

      <div className="divider"></div>

      {/* ── INTAKE MODAL OVERLAY ─────────────────────────────────────────── */}
      {modalStage !== null && (
        <div className="intake-overlay">
          <div className="intake-modal">

            {/* WELCOME STAGE */}
            {modalStage === "welcome" && (
              <>
                <p className="intake-welcome-text">
                  Welcome to Todoulette! Before you begin, let's fill out this
                  quick form that'll personalize your experience:
                </p>
                <button className="intake-primary-btn" onClick={handleLetsDoIt}>
                  Let's do it!
                </button>
                <button className="intake-skip-btn" onClick={handleSkip}>
                  Skip form
                </button>
              </>
            )}

            {/* FORM STAGE */}
            {modalStage === "form" && (
              <div className="intake-form-container">
                <p className="intake-form-header">
                  This information will help Todoulette work better for you! All
                  questions are optional and your answers will be kept private.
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
                            className={`intake-option-btn ${isSelected ? "selected" : ""}`}
                            onClick={() => handleAnswer(q.key, idx, q.multi)}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}

                {skipWarning && (
                  <p className="intake-skip-warning">
                    Are you sure you want to skip the form?
                  </p>
                )}

                <button className="intake-submit-btn" onClick={handleFormSubmit}>
                  Submit!
                </button>
              </div>
            )}

            {/* SUMMARY STAGE */}
            {modalStage === "summary" && (
              <>
                <p className="intake-summary-text">{summaryText}</p>
                <button
                  className="intake-how-btn"
                  onClick={() =>
                    (window.location.href =
                      "/CSE442/2026-Spring/cse-442k/frontend/sprint2/about/")
                  }
                >
                  How does Todoulette work?
                </button>
                <button
                  className="intake-primary-btn"
                  onClick={handleGetStarted}
                >
                  Get started!
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* ── MAIN DASHBOARD ────────────────────────────────────────────────── */}
      <div className="tasks-header">
        <h2 className="tasks-title">
          {isWeekly ? "WEEKLY TO-DO LIST" : "DAILY TO-DO"}
        </h2>
      </div>

      <div className="dashboard">
        <div className="roulette">
          <img
            src={wheel}
            alt="Wheel"
            className={`wheel-image ${spinning ? "spinning" : ""}`}
          />
          <button
            className={`spin ${tasks.length === 0 ? "disabled" : ""}`}
            onClick={spinWheel}
            disabled={tasks.length === 0}
            style={
              tasks.length === 0
                ? { backgroundColor: "grey", cursor: "not-allowed" }
                : {}
            }
          >
            SPIN!
          </button>
        </div>

        {loading ? (
          <div className="tasks">
            <p style={{ fontSize: "1.5rem", textAlign: "center" }}>
              Loading...
            </p>
          </div>
        ) : (
          <div className="tasks">
            {tasks.map((task, index) => (
              <button
                key={task.id}
                className={`task ${selectedIndex === index ? "selected" : ""}`}
                onClick={() => removeTask(index)}
              >
                {task.title}
              </button>
            ))}
            {duplicateWarning && (
              <p
                className="duplicate-warning"
                style={{ color: "red", margin: "4px 0" }}
              >
                Duplicate tasks are not allowed.
              </p>
            )}
            <input
              type="text"
              className="task add"
              placeholder="+ Add new task"
              value={newTask}
              onChange={(e) => {
                setNewTask(e.target.value);
                setDuplicateWarning(false);
              }}
              onKeyDown={handleKeyDown}
              maxLength={50}
            />
            <button
              className="switch-list-btn"
              onClick={switchList}
              disabled={isSwitchingList}
              style={isSwitchingList ? { opacity: 0.6, cursor: "not-allowed" } : {}}
            >
              {isSwitchingList ? "SWITCHING..." : "SWITCH LISTS"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
