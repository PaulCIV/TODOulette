import "./App.css";
import wheelImg from "./assets/roulette wheel.png";

function App() {
  return (
    <div className="landing">
      <header className="navbar">
        <h1 className="logo">
          <span className="part1">Todo</span>
          <span className="part2">ulette</span>
        </h1>

        <div className="nav-buttons">
          <button onClick={() => window.location.href = "https://aptitude.cse.buffalo.edu/CSE442/2026-Spring/cse-442k/frontend/sprint2/signup/"}>ABOUT</button>
          <button onClick={() => window.location.href = "https://aptitude.cse.buffalo.edu/CSE442/2026-Spring/cse-442k/frontend/sprint2/signup/"}>SIGN-UP</button>
          <button onClick={() => window.location.href = "https://aptitude.cse.buffalo.edu/CSE442/2026-Spring/cse-442k/frontend/sprint2/login/"}>LOGIN</button>
        </div>
      </header>

      <div className="divider" />

      <main className="hero">
        <h2>Make Productivity Easy</h2>

        <button className="cta" onClick={() => window.location.href = "https://aptitude.cse.buffalo.edu/CSE442/2026-Spring/cse-442k/frontend/sprint2/login/"}>GET STARTED</button>

        <div className="roulette">
          <img src={wheelImg} alt="Roulette Wheel" className="wheel-img" />
        </div>
      </main>
    </div>
  );
}

export default App;
