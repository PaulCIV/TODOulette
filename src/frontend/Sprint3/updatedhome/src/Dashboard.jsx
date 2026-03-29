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

  //ADD NEW TASK ON ENTER KEY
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

  //SPIN THE WHEEL TO RANDOMLY SELECT A TASK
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

  //REMOVE A TASK WHEN CLICKED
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

  // if (!user) return null;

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
      
      <h2 className="tasks-title">TASKS TO DO</h2>
      //LOADING BEGIN
      {loading ? (
        <div><p>Loading...</p></div>
      ) : (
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
      )}
      //LOADING END
    </div>
  );
}
