import React, { useState } from "react";
import ReactDOM from "react-dom";

function ForgotPasswordModal({ onClose }) {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState("idle"); // idle | loading | success | error
  const [errorMsg, setErrorMsg] = useState("");

  const isValidEmail = (val) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val);

  const handleSubmit = async () => {
    if (!isValidEmail(email)) {
      setErrorMsg("Please enter a valid email address.");
      return;
    }
    setErrorMsg("");
    setStatus("loading");
    try {
      const response = await fetch(
        "/CSE442/2026-Spring/cse-442k/backend/request_new_password.php",
        {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({ email }),
        }
      );
      if (!response.ok) {
        setStatus("error");
        setErrorMsg("Something went wrong. Please try again.");
      } else {
        setStatus("success");
      }
    } catch (err) {
      setStatus("error");
      setErrorMsg("Network error. Please try again.");
    }
  };

  return ReactDOM.createPortal(
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>
        {status === "success" ? (
          <>
            <h3>EMAIL SENT!</h3>
            <p className="modal-subtext">
              If that email is in our system, you'll receive a password reset link shortly.
            </p>
            <button className="submit" onClick={onClose}>CLOSE</button>
          </>
        ) : (
          <>
            <h3>FORGOT PASSWORD</h3>
            <p className="modal-subtext">Enter your email and we'll send you a reset link.</p>

            {errorMsg && <p style={{ color: "red", margin: "0 0 0.5rem" }}>{errorMsg}</p>}

            <label>EMAIL</label>
            <input
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
              disabled={status === "loading"}
            />

            <div className="modal-actions">
              <button
                className="submit"
                onClick={handleSubmit}
                disabled={status === "loading"}
              >
                {status === "loading" ? "SENDING..." : "SEND RESET LINK"}
              </button>
              <button className="forgot" onClick={onClose} disabled={status === "loading"}>
                CANCEL
              </button>
            </div>
          </>
        )}
      </div>
    </div>,
    document.body
  );
}

export default function Login({ onSubmit }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [showForgot, setShowForgot] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    try {
      const response = await fetch("/CSE442/2026-Spring/cse-442k/backend/login.php", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ username, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError("Login failed: Invalid Username or Password");
        return;
      }

      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));
      window.location.href = "/CSE442/2026-Spring/cse-442k/frontend/sprint2/home/";
    } catch (err) {
      setError("Error");
    }
  };

  return (
    <div className="page">
      <header className="navbar">
        <h1>
          <span className="todo">Todo</span>
          <span className="ulette">ulette</span>
        </h1>
      </header>
      <div className="divider"></div>
      <h2>LOG IN AND WIN BIG</h2>

      <form className="login-box" onSubmit={handleSubmit}>
        {error && <p style={{ color: "red" }}>{error}</p>}

        <label>USERNAME</label>
        <input
          type="text"
          placeholder="..."
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          required
        />

        <label>PASSWORD</label>
        <input
          type="password"
          placeholder="..."
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />

        <div className="actions">
          <button type="submit" className="submit">SUBMIT</button>
          <button
            type="button"
            className="forgot"
            onClick={() => setShowForgot(true)}
          >
            FORGOT PASSWORD
          </button>
        </div>

        <p className="signup-text">DON'T HAVE AN ACCOUNT?</p>
        <button
          onClick={() =>
            (window.location.href =
              "/CSE442/2026-Spring/cse-442k/frontend/sprint2/signup/")
          }
          type="button"
          className="signup"
        >
          SIGN UP NOW!
        </button>
      </form>

      {showForgot && <ForgotPasswordModal onClose={() => setShowForgot(false)} />}
    </div>
  );
}
