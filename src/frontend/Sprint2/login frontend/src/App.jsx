import React, { useState } from "react";

export default function Login({onSubmit}) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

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
        
    }catch (err) {
      setError("Error")
    }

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
          <button type = "button" className="forgot">FORGOT PASSWORD</button>
        </div>

        <p className="signup-text">DON'T HAVE AN ACCOUNT?</p>
        <button onClick={() => window.location.href = "/CSE442/2026-Spring/cse-442k/frontend/sprint2/signup/"} type="button" className="signup">SIGN UP NOW! </button>
      </form>
    </div>
  );
}