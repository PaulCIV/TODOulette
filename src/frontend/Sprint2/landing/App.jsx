import "./App.css";
import wheelImg from "./assets/roulette wheel.png";
import React, { useState } from "react";


function App() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="landing">
      <header className="navbar">
        <h1 className="logo">
          <span className="part1">Todo</span>
          <span className="part2">ulette</span>
        </h1>

        <div className="nav-buttons">
          <button onClick={() => window.location.href = "/CSE442/2026-Spring/cse-442k/frontend/sprint2/about/"}>ABOUT</button>
          <button onClick={() => window.location.href = "/CSE442/2026-Spring/cse-442k/frontend/sprint2/signup/"}>SIGN-UP</button>
          <button onClick={() => window.location.href = "/CSE442/2026-Spring/cse-442k/frontend/sprint2/login/"}>LOGIN</button>
        </div>

        <div className="mobile-menu">
          <button className="hamburger" onClick={() => setMenuOpen(!menuOpen)}>
            ☰
          </button>

          <div className={`dropdown ${menuOpen ? "open" : ""}`}>
            <button onClick={() => window.location.href = "/CSE442/2026-Spring/cse-442k/frontend/sprint2/about/"}>ABOUT</button>
            <button onClick={() => window.location.href = "/CSE442/2026-Spring/cse-442k/frontend/sprint2/signup/"}>SIGN-UP</button>
            <button onClick={() => window.location.href = "/CSE442/2026-Spring/cse-442k/frontend/sprint2/login/"}>LOGIN</button>
          </div>
        </div>
      </header>

      <div className="divider" />

      <main className="hero">
        <h2>Make Productivity Easy</h2>

        <button className="cta" onClick={() => window.location.href = "/CSE442/2026-Spring/cse-442k/frontend/sprint2/login/"}>GET STARTED</button>

        <div className="roulette">
          <img src={wheelImg} alt="Roulette Wheel" className="wheel-img" />
        </div>
      </main>
    </div>
  );
}

export default App;
