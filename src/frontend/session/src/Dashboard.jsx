import React, { useState, useEffect, useCallback } from "react";

import wheel from "./assets/roulette wheel.png";
import "./Dashboard.css";
import Pusher from 'pusher-js';

export default function Dashboard({ users }) {
  const urlParams = new URLSearchParams(window.location.search);
  const sessionId = urlParams.get('id');

  const [tasks, setTasks] = useState([]);
  const [newTask, setNewTask] = useState("");
  const [spinning, setSpinning] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [coins, setCoins] = useState(0);
  const [avatarPath, setAvatarPath] = useState("");
  const [user, setUser] = useState(null);

  const [sessionStatus, setSessionStatus] = useState("waiting"); // waiting, active, finished
  const [myScore, setMyScore] = useState(0);
  const [opponentScore, setOpponentScore] = useState(0);
  const [isLocked, setIsLocked] = useState(false);
  const [messages, setMessages] = useState([]);
  const [currentMsg, setCurrentMsg] = useState("");
  const [opponentName, setOpponentName] = useState("Opponent");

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
      }
    };

    fetchAllData();
  }, []);

  useEffect(() => {
    if (!user) return;

    const pusher = new Pusher('YOUR_APP_KEY', { cluster: 'us2' });
    const channel = pusher.subscribe(`session-${sessionId}`); // Use the ID from URL/props

    // When the second player joins
    channel.bind('player-joined', (data) => {
        setOpponentName(data.username);
        initializeGame(); // Call your backend to get the 10 tasks
    });

    // When someone sends a chat message
    channel.bind('new-message', (data) => {
        setMessages(prev => [...prev, data]);
    });

    // When the wheel spins (so both see it land on the same task)
    channel.bind('task-selected', (data) => {
        setSelectedIndex(data.index);
        startLockTimer(); // Start the 1-minute lock
    });

    // When someone completes a task
    channel.bind('score-update', (data) => {
        if (data.username === user) setMyScore(data.score);
        else setOpponentScore(data.score);
        setSelectedIndex(null); // Reset for next spin
    });

    return () => {
        // Disqualification logic: trigger a "leave" event before unmounting
        fetch("/backend/session_leave.php", { method: "POST", body: new URLSearchParams({ sessionId }) });
        pusher.unsubscribe(`session-${sessionId}`);
    };
  }, [user]);

  const handleKeyDown = useCallback(async (e) => {

    if (e.key !== "Enter" || newTask.trim() === "") return;

    const trimmedTask = newTask.trim();

    const isDuplicate = tasks.some(
      task => task.title.trim().toLowerCase() === trimmedTask.toLowerCase()
    );

    if (isDuplicate) return;

    try {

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

      setNewTask("");
      setSelectedIndex(null);

    } catch (error) {
      console.error("Error adding task:", error);
    }

  }, [newTask, tasks]);

  const spinWheel = async () => {

    if (tasks.length === 0 || spinning) return;

    setSpinning(true);
    setSelectedIndex(null);

    try {

      const response = await fetch(
        "/CSE442/2026-Spring/cse-442k/backend/task_spin.php"
      );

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

  const removeTask = async (indexToRemove) => {

    const taskToDelete = tasks[indexToRemove];

    try {

      const response = await fetch(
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

  if (!user) return null;

  return (

    <div className="landing">
      {/* WAITING OVERLAY */}
      {sessionStatus === "waiting" && (
      <div className="waiting-overlay">
        <h2>Waiting for friend to join...</h2>
        <div className="spinner"></div>
      </div>
      )}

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

      <h2 className="tasks-title">TASKS TO DO</h2>

      <div className="dashboard">

        <div className="roulette">
          <img
            src={wheel}
            alt="Wheel"
            className={`wheel-image ${spinning ? "spinning" : ""}`}
          />
          <button className="spin" onClick={spinWheel}>
            Spin!
          </button>
        </div>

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

          <input
            type="text"
            className="task add"
            placeholder="+ Add new task"
            value={newTask}
            onChange={(e) => setNewTask(e.target.value)}
            onKeyDown={handleKeyDown}
            maxLength={50}
          />

        </div>
      </div>
    </div>
  );
}
