import { useState } from 'react'
import './App.css'
import heroMockup from "./assets/hero-mockup.png";
import rouletteImg from "./assets/roulette.png";
import trophyImg from "./assets/trophy.png";
import adhdImg from "./assets/adhd.png";


function App() {
  const [menuOpen, setMenuOpen] = useState(false);


  return (
    <div className="about">
      <header className="navbar">

        <h1 className="logo">
          <span className="part1">Todo</span>
          <span className="part2">ulette</span>
        </h1>

        {/* Desktop Nav Buttons */}
        <div className="nav-buttons">
          <button onClick={() => window.location.href = "https://aptitude.cse.buffalo.edu/CSE442/2026-Spring/cse-442k/frontend/sprint2/signup/"}>SIGN-UP</button>
          <button onClick={() => window.location.href = "https://aptitude.cse.buffalo.edu/CSE442/2026-Spring/cse-442k/frontend/sprint2/login/"}>LOGIN</button>
        </div>

        {/* Mobile Nav Hamburger */}
        <div className="mobile-menu">
          <button className="hamburger" onClick={() => setMenuOpen(!menuOpen)}>
            ☰
          </button>

          <div className={`dropdown ${menuOpen ? "open" : ""}`}>
            <button onClick={() => window.location.href = "https://aptitude.cse.buffalo.edu/CSE442/2026-Spring/cse-442k/frontend/sprint2/signup/"}>SIGN-UP</button>
            <button onClick={() => window.location.href = "https://aptitude.cse.buffalo.edu/CSE442/2026-Spring/cse-442k/frontend/sprint2/login/"}>LOGIN</button>
          </div>
        </div>
      </header>

      <div className="divider"></div>

      <section className="hero">
        <div className="hero-left">
          <h1>Make Productivity Easy</h1>
          <h2>
            Use Roulette to take control
            <br />
            of your productivity
          </h2>

          <button className="cta-btn" onClick={() => window.location.href = "https://aptitude.cse.buffalo.edu/CSE442/2026-Spring/cse-442k/frontend/sprint2/login/"}>GET STARTED</button>
        </div>

        <div className="hero-right">
          <img src={heroMockup} alt="App Preview" />
        </div>
      </section>

      <div className="divider"></div>

      <section className="features">
        <div className="feature">
          <img src={rouletteImg} alt="Spin to decide" />
          <h3>Spin To Decide Tasks</h3>
        </div>

        <div className="feature">
          <img src={trophyImg} alt="Gamify schedule" />
          <h3>Gamify your Schedule</h3>
        </div>

        <div className="feature">
          <img src={adhdImg} alt="Boost productivity" />
          <h3>Boost Productivity</h3>
        </div>
      </section>

    </div>


  )
}

export default App
