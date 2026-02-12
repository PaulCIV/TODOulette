import React, { useState } from "react";

export default function Login({ onLogin }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();

    // accept ANY username/password
    onLogin({ username });
  };

  return (
    <div className="page">
      <h1>Todoulette</h1>
      <div className="divider"></div>
      <h2>LOG IN AND WIN BIG</h2>

      <form className="login-box" onSubmit={handleSubmit}>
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
          <button className="submit">Log in</button>
          <button className="forgot">FORGOT PASSWORD</button>
        </div>

        <p className="signup-text">DON'T HAVE AN ACCOUNT?</p>
        <button className="signup">SIGN UP NOW!</button>
      </form>
    </div>
  );
}
