import React, { useState } from "react";
import "./App.css";


const APP_DESCRIPTION =
  "Todoulette is a productivity app designed to help you stop overthinking and start doing. " +
  "Whether you're a student, a professional, or just someone trying to get things done — " +
  "Todoulette makes it easy to manage your tasks and tackle them one spin at a time.";

const HOW_IT_WORKS = [
  {
    number: "01",
    title: "Add your tasks",
    body: "Fill in your daily or weekly to-do list with anything on your plate — assignments, errands, work tasks, or personal goals.",
  },
  {
    number: "02",
    title: "Spin the wheel",
    body: "Can't decide where to start? Hit Spin and let Todoulette randomly pick a task for you, removing decision paralysis entirely.",
  },
  {
    number: "03",
    title: "Complete & earn",
    body: "Finish the task the wheel selected and earn coins. Spend them in the shop to unlock new avatars and profile customisations.",
  },
  {
    number: "04",
    title: "Personalised experience",
    body: "Your intake answers shape how Todoulette works for you — from focus time and burnout patterns to the time of day you work best.",
  },
];
// ─────────────────────────────────────────────────────────────────────────────

export default function About() {
  const [menuOpen, setMenuOpen] = useState(false);

  const handleGetStarted = async () => {
    try {
      const response = await fetch('/CSE442/2026-Spring/cse-442k/backend/get_user_info.php');
      if (response.ok) {
        window.location.href = '/CSE442/2026-Spring/cse-442k/frontend/sprint2/home/';
      } else {
        window.location.href = '/CSE442/2026-Spring/cse-442k/frontend/sprint2/signup/';
      }
    } catch (_error) { // eslint-disable-line no-unused-vars
      window.location.href = '/CSE442/2026-Spring/cse-442k/frontend/sprint2/signup/';
    }
  };

  return (
    <div className="landing">

      {/* ── NAVBAR ──────────────────────────────────────────────────────── */}
      <header className="navbar">

        <h1 className="logo">
          <span className="part1">Todo</span>
          <span className="part2">ulette</span>
        </h1>

        <div className="nav-buttons">
          <button onClick={() => (window.location.href = "/CSE442/2026-Spring/cse-442k/frontend/sprint2/signup/")}>SIGNUP</button>
          <button onClick={() => (window.location.href = "/CSE442/2026-Spring/cse-442k/frontend/sprint2/login/")}>LOGIN</button>
        </div>

        <div className="mobile-menu">
          <button className="hamburger" onClick={() => setMenuOpen(!menuOpen)}>☰</button>
          <div className={`dropdown ${menuOpen ? "open" : ""}`}>
            <button onClick={() => (window.location.href = "/CSE442/2026-Spring/cse-442k/frontend/sprint2/signup/")}>SIGNUP</button>
            <button onClick={() => (window.location.href = "/CSE442/2026-Spring/cse-442k/frontend/sprint2/login/")}>LOGIN</button>
          </div>
        </div>
      </header>

      <div className="divider" />

      {/* ── PAGE CONTENT ────────────────────────────────────────────────── */}
      <main className="about-page">

        {/* Hero blurb */}
        <section className="about-hero">
          <h2 className="about-title">About Todoulette</h2>
          <p className="about-description">{APP_DESCRIPTION}</p>
        </section>

        {/* How it works cards */}
        <section className="about-section">
          <h3 className="about-section-title">How it works</h3>
          <div className="about-cards">
            {HOW_IT_WORKS.map((step) => (
              <div className="about-card" key={step.number}>
                <span className="about-card-number">{step.number}</span>
                <h4 className="about-card-title">{step.title}</h4>
                <p className="about-card-body">{step.body}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Get started CTA */}
        <div className="about-cta">
          <button
            className="about-cta-btn"
            onClick={handleGetStarted}
          >
            Get started
          </button>
        </div>

      </main>
    </div>
  );
}
