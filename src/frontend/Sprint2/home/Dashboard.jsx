import React, { useState, useEffect } from "react";
import wheel from "./assets/roulette wheel.png"
import "./Dashboard.css"

export default function Dashboard({ users }) {
  const [tasks, setTasks] = useState([]);
  const [newTask, setNewTask] = useState("");
  const [spinning, setSpinning] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [coins, setCoins] = useState(0);
  const [avatarPath, setAvatarPath] = useState("");

  const [user, setUser] = useState(null);

  useEffect(() => {
    const fetchUserInfo = async () => {
      try {
        const response = await fetch(
          "/CSE442/2026-Spring/cse-442k/backend/get_user_info.php"
        );

        const data = await response.json();

        if (!data.success) {
          window.location.href =
            "/CSE442/2026-Spring/cse-442k/frontend/sprint2/login";
          return;
        }

        setAvatarPath("/CSE442/2026-Spring/cse-442k/pfp_uploads/" + data.data.pfp_path);
        setUser(data.data.username);

      } catch (error) {
        console.error("Error fetching user info:", error);
      }

      
    };

    fetchUserInfo();
  }, []);

  useEffect(() => {
    const fetchCoins = async () => {
      try {
        const response = await fetch(
          "/CSE442/2026-Spring/cse-442k/backend/balance.php"
        );

        const data = await response.json();

        if (!data.success) {
          throw new Error("Failed to fetch balance");
        }

        setCoins(data.coins);

      } catch (error) {
        console.error("Error fetching coins:", error);
      }
    };

  fetchCoins();
}, []);

  useEffect(() => {
    const fetchTasks = async () => {

      try {
        const response = await fetch(
          "/CSE442/2026-Spring/cse-442k/backend/task_get.php"
        );

        if (!response.ok) {
          throw new Error("Failed to fetch tasks");
        }

        const data = await response.json();

        setTasks(data.tasks);

      } catch (error) {
        console.error("Error fetching tasks:", error);
      }
    };

    fetchTasks();
  }, [users]);

  const handleKeyDown = async (e) => {
    if (e.key === "Enter" && newTask.trim() !== "") {
      const trimmedTask = newTask.trim();

      // 🔹 Check for duplicates (case-insensitive)
      const isDuplicate = tasks.some(
        task => task.title.trim().toLowerCase() === trimmedTask.toLowerCase()
      );

      if (isDuplicate) {
        console.warn("Duplicate task not allowed");
        return; // Stop execution if duplicate found
      }
      
      try {
        const response = await fetch(
          "/CSE442/2026-Spring/cse-442k/backend/tasks_create.php",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/x-www-form-urlencoded",
            },
            body: new URLSearchParams({
              title: newTask,
              coin_reward: 100,
            }),
          }
        );

        const data = await response.json();

        if (!data.success) {
          throw new Error("Failed to create task");
        }

        const newTaskObject = {
          id: data.task_id,
          title: newTask,
          coin_reward: 100,
        };

        setTasks(prev => [...prev, newTaskObject]);

        setNewTask("");
        setSelectedIndex(null);

      } catch (error) {
        console.error("Error adding task:", error);
      }
    }
  };

  const spinWheel = async () => {
    if (tasks.length === 0) return;
    if (spinning) return;

    setSpinning(true);
    setSelectedIndex(null);

    try {
      const response = await fetch(
        "/CSE442/2026-Spring/cse-442k/backend/task_spin.php",
        {
          method: "GET",
        }
      );

      const data = await response.json();

      if (!data.success) {
        throw new Error("Spin failed");
      }

      const chosenTask = data.task;

      // Wait for wheel animation to finish
      setTimeout(() => {
        setSpinning(false);

        // Find index of returned task in current task list
        const index = tasks.findIndex(
          (task) => task.id === chosenTask.id
        );

        setSelectedIndex(index);
      }, 2000); // must match CSS spin duration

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

      if (!data.success) {
        throw new Error("Delete failed");
      }

      // Only remove from UI if backend confirms success
      setTasks(tasks.filter((_, i) => i !== indexToRemove));

      // Fix selected index if needed
      if (selectedIndex === indexToRemove) {
        setSelectedIndex(null);
      } else if (selectedIndex > indexToRemove) {
        setSelectedIndex(selectedIndex - 1);
      }

    } catch (error) {
      console.error("Delete error:", error);
    }
  };

  if (!user) return null;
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
            <div className="username">{user?.username}</div>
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

        {/* Desktop Nav Buttons */}
        <div className="nav-buttons">
          <button onClick={() => window.location.href = "/CSE442/2026-Spring/cse-442k/frontend/sprint2/home/"}>HOME</button>
          <button onClick={() => window.location.href = "/CSE442/2026-Spring/cse-442k/frontend/sprint2/profile/"}>PROFILE</button>
          <button onClick={() => window.location.href = "/CSE442/2026-Spring/cse-442k/frontend/sprint2/shop/"}>SHOP</button>
        </div>

        {/* Mobile Nav Hamburger */}
        <div className="mobile-menu">
          <button className="hamburger" onClick={() => setMenuOpen(!menuOpen)}>
            ☰
          </button>

          <div className={`dropdown ${menuOpen ? "open" : ""}`}>
            <button onClick={() => window.location.href = "/CSE442/2026-Spring/cse-442k/frontend/sprint2/home/"}>HOME</button>
            <button onClick={() => window.location.href = "/CSE442/2026-Spring/cse-442k/frontend/sprint2/profile/"}>PROFILE</button>
            <button onClick={() => window.location.href = "/CSE442/2026-Spring/cse-442k/frontend/sprint2/shop/"}>SHOP</button>
          </div>
        </div>
      </header>

      <div className="divider"></div>
      
      <h2 className="tasks-title">TASKS TO DO</h2>

      {/* Dashboard */}
      <div className="dashboard">
        {/* Roulette */}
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

        {/* Tasks */}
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
