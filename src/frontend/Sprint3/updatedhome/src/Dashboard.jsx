import React, { useState, useEffect, useCallback } from "react";
import wheel from "./assets/roulette wheel.png";
import "./Dashboard.css";

export default function Dashboard({ users }) {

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

  //FETCH ALL USER DATA ON LOAD (USERNAME, PFP, COINS, TASKS)
  useEffect(() => {
    const fetchAllData = async () => {
      try {

        const [userRes, coinsRes, tasksRes] = await Promise.all([
          fetch("/CSE442/2026-Spring/cse-442k/backend/get_user_info.php"),
          fetch("/CSE442/2026-Spring/cse-442k/backend/balance.php"),
          fetch("/CSE442/2026-Spring/cse-442k/backend/task_get.php")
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

      } catch (error) {
        console.error("Dashboard load error:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchAllData();
  }, []);



  //SWITCH BETWEEN DAILY AND WEEKLY LISTS
  const switchList = async () => {
    if (isWeekly) {
      // Switch back to daily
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
      // Switch to weekly
      try {
        const response = await fetch(
          "/CSE442/2026-Spring/cse-442k/backend/get_weekly_list.php",
          {
            method: "GET"
          }
        );
        const data = await response.json();
        // Normalize task shape so every task has a `title` field
        const normalized = (data.tasks || []).map((t, i) => ({
          id: i,
          title: t
        }));
        setTasks(normalized);
        setTasks(normalized);
        setIsWeekly(true);
        setSelectedIndex(null);
        setDuplicateWarning(false);
      } catch (error) {
        console.error("Error switching to weekly list:", error);
      }
    }
  };

  //ADD A TASK (shared logic for Enter key and button click)
  const addTask = useCallback(async () => {

    if (newTask.trim() === "") return;

    const trimmedTask = newTask.trim();

    const isDuplicate = tasks.some(
      task => task.title?.trim().toLowerCase() === trimmedTask.toLowerCase()
    );

    if (isDuplicate) {
      setDuplicateWarning(true);
      return;
    }

    setDuplicateWarning(false);

    try {
      if (isWeekly) {
        // Add to weekly list
        const response = await fetch(
          "/CSE442/2026-Spring/cse-442k/backend/add_weekly_task.php",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/x-www-form-urlencoded",
            },
            body: new URLSearchParams({
              task: trimmedTask,
            }),
          }
        );

        const data = await response.json();

        if (!data.success) throw new Error("Failed to create weekly task");

        setTasks(prev => [
          ...prev,
          {
            id: data.task_id,
            title: trimmedTask,
          }
        ]);

      } else {
        // Add to daily list
        const response = await fetch(
          "/CSE442/2026-Spring/cse-442k/backend/tasks_create.php",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/x-www-form-urlencoded",
            },
            body: new URLSearchParams({
              title: trimmedTask,
              coin_reward: 100,
            }),
          }
        );

        const data = await response.json();

        if (!data.success) throw new Error("Failed to create task");

        setTasks(prev => [
          ...prev,
          {
            id: data.task_id,
            title: trimmedTask,
            coin_reward: 100
          }
        ]);
      }

      setNewTask("");
      setSelectedIndex(null);

    } catch (error) {
      console.error("Error adding task:", error);
    }

  }, [newTask, tasks, isWeekly]);

  // handleKeyDown delegates to addTask
  const handleKeyDown = useCallback((e) => {
    if (e.key === "Enter") addTask();
  }, [addTask]);

  //SPIN THE WHEEL TO RANDOMLY SELECT A TASK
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

        const index = tasks.findIndex(
          task => task.id === chosenTask.id
        );

        setSelectedIndex(index);

      }, 2000);

    } catch (error) {
      console.error("Spin error:", error);
      setSpinning(false);
    }
  };

  //REMOVE A TASK WHEN CLICKED
  const removeTask = async (indexToRemove) => {
  const taskToDelete = tasks[indexToRemove];

  try {
    let response;

    if (isWeekly) {
      response = await fetch(
        "/CSE442/2026-Spring/cse-442k/backend/delete_weekly_task.php",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/x-www-form-urlencoded",
          },
          body: new URLSearchParams({
            task: taskToDelete.title,
          }),
        }
      );
    } else {
      response = await fetch(
        "/CSE442/2026-Spring/cse-442k/backend/task_delete.php",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/x-www-form-urlencoded",
          },
          body: new URLSearchParams({
            task_id: taskToDelete.id,
          }),
        }
      );
    }

    const data = await response.json();
    if (!data.success) throw new Error("Delete failed");

    setTasks(prev => prev.filter((_, i) => i !== indexToRemove));
    setSelectedIndex(prev => {
      if (prev === indexToRemove) return null;
      if (prev > indexToRemove) return prev - 1;
      return prev;
    });

  } catch (error) {
    console.error("Delete error:", error);
  }
};

  return (
    <div className="landing">

      <header className="navbar">

        <div className="profile">
          <div
            className="avatar"
            style={{
              backgroundImage: avatarPath ? `url(${avatarPath})` : undefined,
              backgroundSize: "cover",
              backgroundPosition: "center"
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

        <div className="nav-buttons">
          <button onClick={() => window.location.href="/CSE442/2026-Spring/cse-442k/frontend/sprint2/home/"}>HOME</button>
          <button onClick={() => window.location.href="/CSE442/2026-Spring/cse-442k/frontend/sprint2/profile/"}>PROFILE</button>
          <button onClick={() => window.location.href="/CSE442/2026-Spring/cse-442k/frontend/sprint2/shop/"}>SHOP</button>
        </div>

        <div className="mobile-menu">
          <button className="hamburger" onClick={() => setMenuOpen(!menuOpen)}>
            ☰
          </button>

          <div className={`dropdown ${menuOpen ? "open" : ""}`}>
            <button onClick={() => window.location.href="/CSE442/2026-Spring/cse-442k/frontend/sprint2/home/"}>HOME</button>
            <button onClick={() => window.location.href="/CSE442/2026-Spring/cse-442k/frontend/sprint2/profile/"}>PROFILE</button>
            <button onClick={() => window.location.href="/CSE442/2026-Spring/cse-442k/frontend/sprint2/shop/"}>SHOP</button>
          </div>
        </div>

      </header>

      <div className="divider"></div>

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
            style={tasks.length === 0 ? { backgroundColor: "grey", cursor: "not-allowed" } : {}}
          >
            SPIN!
          </button>
        </div>

        {loading ? (
          <div className="tasks">
            <p style={{ fontSize: "1.5rem", textAlign: "center" }}>Loading...</p>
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
              <p className="duplicate-warning" style={{ color: "red", margin: "4px 0" }}>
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

            <button className="add-task-btn" onClick={addTask}>
              +Add new task
            </button>

            <button className="switch-list-btn" onClick={switchList}>
              SWITCH LISTS
            </button>

          </div>
        )}

      </div>

    </div>
  );
}
