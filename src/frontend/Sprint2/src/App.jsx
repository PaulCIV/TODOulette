import "./App.css";
import wheelImg from "./assets/roulette wheel.png";

function App() {
  return (
    <div className="landing">
      <header className="navbar">
        <h1 className="logo">Todoulette</h1>

        <div className="nav-buttons">
          <button>ABOUT</button>
          <button>SIGN-UP</button>
          <button>LOGIN</button>
        </div>
      </header>

      <div className="divider" />

      <main className="hero">
        <h2>Make Productivity Easy</h2>

        <button className="cta">GET STARTED</button>

        <div className="roulette">
          <img src={wheelImg} alt="Roulette Wheel" className="wheel-img" />
        </div>
      </main>
    </div>
  );
}

export default App;
