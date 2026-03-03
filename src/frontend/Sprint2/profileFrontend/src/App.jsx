import React, { useState } from "react";
import avatar from "./default-avatar.png";

function ChangeUsername() {
  const [newUsername, setNewUsername] = useState("");
  const [confirmUsername, setConfirmUsername] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (newUsername !== confirmUsername) {
    setError("Usernames do not match");
    return;
  }

  try{
    const formData = new FormData();
    formData.append("new_user", newUsername);
    formData.append("confirm_user", confirmUsername);

    const response = await fetch(
      "https://aptitude.cse.buffalo.edu/CSE442/2026-Spring/cse-442k/profile/change_user.php",
      {
        method: "POST",
        credentials: "include", 
        body: formData,
      }
    );

    const data = await response.json();

    if (!response.ok) {
      setError(data.error || "Error 1");
    } else {
      alert("Username updated successfully!");
      setNewUsername("");
      setConfirmUsername("");
    }

  } catch (err) {
    setError("Server error");
  }

  };

  return (
    
    <form className="username-box" onSubmit={handleSubmit}>

        {error && <p style={{ color: "red" }}>{error}</p>}

        <label>CHANGE USERNAME</label>
        <input
          type="text"
          placeholder="TYPE NEW USERNAME..."
          value={newUsername}
          onChange={(e) => setNewUsername(e.target.value)}
          required
        />
        <input
          type="text"
          placeholder="CONFIRM NEW USERNAME..."
          value={confirmUsername}
          onChange={(e) => setConfirmUsername(e.target.value)}
          required
        />

        <div className="actions">
          <button type="submit" className="submit">SUBMIT</button>
        </div>
      </form>
      
  )
  }
  
  function ChangePassword() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
  

  if (newPassword !== confirmPassword) {
    setError("Passwords do not match");
    return;
  }

  try {
    const formData = new FormData();
    formData.append("new_pass", newPassword);
    formData.append("confirm_pass", confirmPassword);

    const response = await fetch(
      "https://aptitude.cse.buffalo.edu/CSE442/2026-Spring/cse-442k/profile/change_pass.php",
      {
        method: "POST",
        credentials: "include",
        body: formData,
      }
    );

    const data = await response.json();

    if (!response.ok) {
      setError(data.error || "Error");
    } else {
      alert("Password updated successfully!");
      setNewPassword("");
      setConfirmPassword("");
    }
  } catch (err) {
    setError("Server error");
  }
}

  return(
    
    <form className="password-box" onSubmit={handleSubmit}>

        {error && <p style={{ color: "red" }}>{error}</p>}

        <label>CHANGE PASSWORD</label>
        <input
          type="password"
          placeholder="TYPE CURRENT PASSWORD..."
          value={currentPassword}
          onChange={(e) => setCurrentPassword(e.target.value)}
          required
        /> 
        <input
          type="password"
          placeholder="TYPE NEW PASSWORD..."
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          required
        /> 
        <input
          type="password"
          placeholder="CONFIRM NEW PASSWORD..."
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          required
        /> 

        <div className="actions">
          <button type="submit" className="submit">SUBMIT</button>
        </div>
      </form>
  )
  }


  export default function ProfileSettings() {

  const handleSubmit = async (e) => {
    e.preventDefault();

  };

  return (
    <div className="page">
      <h1>
        <span className="todo">Todo</span>
        <span className="ulette">ulette</span>
</h1>
      <div className="divider"></div>
      <h2>PROFILE SETTINGS</h2>
        <div className="box">
          <div className="avatar-section">
            <h3>CHANGE AVATAR</h3>
            
            
            <img
            //WILL HAVE TO EDIT THIS WITH AVATAR FUNCTIONALITY
                src={avatar}
                alt="Current Avatar"
                className="avatar-preview"
              />
            <button type="avatar-btn" className="avatar-btn">CHANGE AVATAR</button>
        </div>

          <div className="right-section">
            <ChangeUsername />
            <ChangePassword />
          </div>
      </div>
      </div>
  )
}