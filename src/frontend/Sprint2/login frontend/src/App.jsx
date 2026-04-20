import React, { useState } from "react";

export default function Login({onSubmit}) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotError, setForgotError] = useState("");
  const [forgotSuccess, setForgotSuccess] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();

    //connect with backend

    setError("");
    try {
      const response = await fetch("/CSE442/2026-Spring/cse-442k/backend/login.php", {
        method: "POST",
        headers: {
                    "Content-Type": "application/x-www-form-urlencoded"
                },
        body: new URLSearchParams ({
          username, 
          password, 
        }),
      });

      const data = await response.json();

      //login fails
      if (!response.ok) {
        setError("Login failed: Invalid Username or Password");
        return;
      }
      //successful login, store and go to home page
        localStorage.setItem("token", data.token);
        localStorage.setItem("user", JSON.stringify(data.user));
        //localStorage.setItem("coins", data.user.coins);

        //if (data.success) {
        //  localStorage.setItem("username", data.user.username);
        //  localStorage.setItem("coins", data.user.coins);
        //}
        //nav to homepage
        window.location.href = "/CSE442/2026-Spring/cse-442k/frontend/sprint2/home/";
        
    }catch {
      setError("Error")
    }

  };

  const handleForgotPasswordClick = () => {
    setShowForgotModal(true);
    setForgotError("");
    setForgotSuccess("");
    setForgotEmail("");
  };

  const handleForgotPasswordSubmit = async (e) => {
    e.preventDefault();

    setForgotError("");
    setForgotSuccess("");

    // Validate email is not empty
    if (!forgotEmail.trim()) {
      setForgotError("Please enter your email address.");
      return;
    }

    try {
      const response = await fetch("/CSE442/2026-Spring/cse-442k/backend/request_reset_password.php", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ email: forgotEmail })
      });

      const data = await response.json();

      // Always show the same success message regardless of result
      setForgotSuccess("If an account with that email exists, a reset link has been sent");
      setForgotEmail("");
    } catch {
      setForgotError("An error occurred. Please try again.");
    }
  };

  const handleCloseForgotModal = () => {
    setShowForgotModal(false);
    setForgotError("");
    setForgotSuccess("");
    setForgotEmail("");
  };

  return (
    <div className="page">
      <header class="navbar" >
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
          <button type="button" className="forgot" onClick={handleForgotPasswordClick}>FORGOT PASSWORD</button>
        </div>

        <p className="signup-text">DON'T HAVE AN ACCOUNT?</p>
        <button onClick={() => window.location.href = "/CSE442/2026-Spring/cse-442k/frontend/sprint2/signup/"} type="button" className="signup">SIGN UP NOW! </button>
      </form>

      {showForgotModal && (
        <div className="modal-overlay" onClick={handleCloseForgotModal}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close" onClick={handleCloseForgotModal}>×</button>
            <h2>Reset Password</h2>
            <p>Enter your email address and we'll send you a link to reset your password.</p>
            
            <form onSubmit={handleForgotPasswordSubmit}>
              {forgotError && <p style={{ color: "red" }}>{forgotError}</p>}
              {forgotSuccess && <p style={{ color: "green" }}>{forgotSuccess}</p>}
              
              <label htmlFor="forgot-email">EMAIL</label>
              <input
                id="forgot-email"
                type="email"
                placeholder="Enter your email"
                value={forgotEmail}
                onChange={(e) => setForgotEmail(e.target.value)}
              />

              <button type="submit" className="submit">Send Reset Link</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}