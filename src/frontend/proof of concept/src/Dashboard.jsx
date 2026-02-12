import React, { useState } from "react";
import wheel from "./assets/roulette wheel.png"

export default function Dashboard({ user }) {
  const [tasks, setTasks] = useState([]);
  const [newTask, setNewTask] = useState("");
  const [spinning, setSpinning] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(null);

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && newTask.trim() !== "") {
      setTasks([...tasks, newTask]); // add ABOVE input
      setNewTask("");
      setSelectedIndex(null);
    }
  };

  const spinWheel = () => {
    if (tasks.length === 0) return;

    setSelectedIndex(null);

    const slices = tasks.length;
    const randomIndex = Math.floor(Math.random() * slices);

    if (spinning) return; // prevent spam clicking
    setSpinning(true);

    setTimeout(() => {
      setSpinning(false);
      setSelectedIndex(randomIndex);
    }, 2000); // must match animation duration    
  };

  const removeTask = (indexToRemove) => {
    setTasks(tasks.filter((_, i) => i !== indexToRemove));

    // Reset selection if needed
    if (selectedIndex === indexToRemove) {
      setSelectedIndex(null);
    } else if (selectedIndex > indexToRemove) {
      setSelectedIndex(selectedIndex - 1);
    }
  };

  return (
    <div className="page">
      {/* Top Bar */}
      <div className="top-bar">
        <div class="user">
          👤 {user.username} <span>1,000 🪙</span>
        </div>
    
        <h1 class="title">Todoulette</h1>

        <div class="nav">
          <button>HOME</button>
          <button>PROFILE</button>
          <button>SHOP</button>
        </div>
      </div>

      <div class="divider"></div>

      <h2 className="tasks-title">TASKS TO DO</h2>

      {/* Dashboard */}
      <div className="dashboard">
        {/* Roulette */}
        <div class="roulette">
          <img
            src={wheel}
            alt="Wheel"
            className={`wheel-image ${spinning ? "spinning" : ""}`}
          />
          <button class="spin" onClick={spinWheel}>
            Spin!
          </button>
        </div>

        {/* Tasks */}
        <div className="tasks">
          {tasks.map((task, index) => (
            <button
              key={index}
              className={`task ${selectedIndex === index ? "selected" : ""}`}
              onClick={() => removeTask(index)}
            >
              {task}
            </button>
          ))
        }

        <input
          type="text"
          className="task add"
          placeholder="+ Add new task"
          value={newTask}
          onChange={(e) => setNewTask(e.target.value)}
          onKeyDown={handleKeyDown}
        />
        </div>
      </div>
    </div>
  );
}
