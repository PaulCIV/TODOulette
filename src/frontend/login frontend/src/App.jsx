import React, { useState } from "react";


export default function Login({onSubmit}) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();

    //for now anything other than user1 and password1 is invalid
  if (username != "user1") {
    setError("User " + username + " does not exist.");
    }
  else if (password != "password1"){
    setError("Incorrect password. Try again.");
    }
  else if ((username == "user1" && password == "password1")){
    setError("");
    alert("Login Successful!");
    } 
  };

  return (
    <div className="page">
      <h1>
        <span className="todo">Todo</span>
        <span className="ulette">ulette</span>
</h1>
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
        <button type="button" className="signup">SIGN UP NOW!</button>
      </form>
    </div>
  );
}