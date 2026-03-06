import React, { useState, useEffect } from "react";
import avatar from "/default_avatar.png";

function ChangeUsername({ onUsernameChange }) {
  const [newUsername, setNewUsername] = useState("");
  const [confirmUsername, setConfirmUsername] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (newUsername !== confirmUsername) {
    setError("Usernames do not match");
    setTimeout(() => setError(""), 4000);
    return;
  }
  const usernameRegex = /[a-zA-Z]/;
  
  if (newUsername.length < 3 || !usernameRegex.test(newUsername || newUsername.length > 100)) {
  setError("Invalid username");
  setTimeout(() => setError(""), 4000);
  return;
}

  try{
    const formData = new FormData();
    formData.append("new_user", newUsername);
    formData.append("confirm_user", confirmUsername);

    const response = await fetch(
      "/CSE442/2026-Spring/cse-442k/profile/change_user.php",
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
      setSuccess("Username updated successfully!");
      if (onUsernameChange) {
        onUsernameChange(newUsername);
      }
      setTimeout(() => setSuccess(""), 4000);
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
        {success && <p style={{ color: "green" }}>{success}</p>}

        <label>CHANGE USERNAME</label>
        <input
          type="text"
          placeholder="NEW USERNAME..."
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
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
  

  if (newPassword !== confirmPassword) {
    setError("Passwords do not match");
    return;
  }

  try {
    const formData = new FormData();
    formData.append("new_pass", newPassword);
    formData.append("confirm_pass", confirmPassword);
    formData.append("old_pass", oldPassword);

    const response = await fetch(
      "/CSE442/2026-Spring/cse-442k/profile/change_pass.php",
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
      setSuccess("Password updated successfully!");
      setTimeout(() => setSuccess(""), 4000);
      setOldPassword("")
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
        {success && <p style={{ color: "green" }}>{success}</p>}

        <label>CHANGE PASSWORD</label>
       <input
          type="password"
          placeholder="CURRENT PASSWORD..."
          value={oldPassword}
          onChange={(e) => setOldPassword(e.target.value)}
          required
        /> 
        <input
          type="password"
          placeholder="NEW PASSWORD..."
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

function ChangeAvatar( {user, onAvatarChange}) {
  const [preview, setPreview] = useState(user?.profile_picture || avatar);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const fileInputRef = React.useRef(null);

  useEffect(() => {
    if (user?.profile_picture) {
      setPreview(user.profile_picture || avatar);
    }
  }, [user]);

  const openFilePicker = () => {
    fileInputRef.current.click();
  };
   const handleLogout = async () => {
    try {
    await fetch(
      "/CSE442/2026-Spring/cse-442k/profile/logout.php",
      {
        method: "POST",
        credentials: "include"
      }
    );

    window.location.href = "/CSE442/2026-Spring/cse-442k/frontend/sprint2/landing/";
  } catch (err) {
    console.error("Logout failed");
  }
};

  const handleFileChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setError("");
    setSuccess("");

    // Show preview immediately
    //setPreview(URL.createObjectURL(file));

    try {
      const formData = new FormData();
      formData.append("profile_pic", file);

      const response = await fetch(
        "/CSE442/2026-Spring/cse-442k/profile/change_pfp.php",
        {
          method: "POST",
          credentials: "include",
          body: formData,
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || "Upload failed");
      } else {
        setSuccess("Profile picture updated!");
        const fullUrl = "/CSE442/2026-Spring/cse-442k" + data.url;
        setPreview(fullUrl); 
        if (onAvatarChange) {
          onAvatarChange(fullUrl);
        }
        const stored = JSON.parse(localStorage.getItem("user")) || {};
        stored.profile_picture = fullUrl;
        localStorage.setItem("user", JSON.stringify(stored));
      }
    } catch (err) {
      setError("Server error");
    }
  };

    return (
    <div className="avatar-section" > 
      <h3>CHANGE AVATAR</h3>

      {error && <p style={{ color: "red" }}>{error}</p>}
      {success && <p style={{ color: "green" }}>{success}</p>}
      
      <img
        src={preview}
        alt="Current Avatar"
        className="avatar-preview"
      />
      <input
        type="file"
        accept="image/png, image/jpeg"
        onChange={handleFileChange}
        ref={fileInputRef}
        style={{ display: "none" }}
      />

      <button type="submit" className="avatar-btn" onClick={openFilePicker}>CHANGE AVATAR</button>
      <button className="logout-btn" onClick={handleLogout}> LOG OUT </button>

        </div>
    )
  }


  export default function ProfileSettings() {

  const [menuOpen, setMenuOpen] = useState(false);
  const [user, setUser] = useState(null);
  const [coins, setCoins] = useState(0);



  useEffect(() => {
  const fetchUser = async () => {
    try {
      const response = await fetch(
       "/CSE442/2026-Spring/cse-442k/backend/get_user_info.php"
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        window.location.href =
          "/CSE442/2026-Spring/cse-442k/frontend/sprint2/login";
        return;
      }

      const userData = {
        username: data.data.username,
        profile_picture: "/CSE442/2026-Spring/cse-442k/pfp_uploads/" + data.data.pfp_path
      };

      setUser(userData);
      localStorage.setItem("user", JSON.stringify(userData));

    } catch (err) {
      console.error("Failed to fetch user info");
    }
  };
  const fetchCoins = async () => {
      try {
        const response = await fetch(
          "/CSE442/2026-Spring/cse-442k/backend/balance.php"
        );

        const data = await response.json();

        if (!data.success) {
          throw new Error("Failed to fetch balance");
        }

        setCoins(data.coins);

      } catch (error) {
        console.error("Error fetching coins:", error);
      }
    };

  fetchCoins();
  fetchUser();

  
}, []);

  const handleSubmit = async (e) => {
    e.preventDefault();

  };

  return (
    <div className="page">
      
    <div className="navbar">
    <div className="profile">
    <div className="avatar">
      <img 
      src={user?.profile_picture || avatar}
      alt="avatar"/>
      </div><div className="userblock">
      <div className="username">{user?.username}</div> 
        <div className="coins">{coins}<span className="coin-dot"></span>
        </div>
        </div>
        </div>
        <div className="logo"><span className="part1">Todo</span>
        <span className="part2">ulette</span></div>
        <div className="nav-buttons">
          <button onClick={() => window.location.href = "/CSE442/2026-Spring/cse-442k/frontend/sprint2/home/"}>HOME</button>
          <button >PROFILE</button>
          <button onClick={() => window.location.href = "/CSE442/2026-Spring/cse-442k/frontend/sprint2/shop/"}>SHOP</button>
          </div>
          <div className="mobile-menu">
          <button className="hamburger" onClick={() => setMenuOpen(!menuOpen)}>☰</button>
          <div className={`dropdown ${menuOpen ? "open" : ""}`}>
                  <button onClick={() => window.location.href = "/CSE442/2026-Spring/cse-442k/frontend/sprint2/home/"}>HOME</button>
                  <button>PROFILE</button>
                  <button onClick={() => window.location.href = "/CSE442/2026-Spring/cse-442k/frontend/sprint2/shop/"}>SHOP</button>
                </div>
          </div>
          </div>
    
      <div className="divider"></div>
      <div className="profileHeaderRow">
      <h2>PROFILE SETTINGS</h2>
      </div>
        <div className="box">

          <ChangeAvatar 
          user={user}
          onAvatarChange={(url) => 
          {setUser(prev => ({...prev, profile_picture: url,
          }))
          const stored = JSON.parse(localStorage.getItem("user"));
          if (stored) {
            stored.profile_picture = url;
            localStorage.setItem("user", JSON.stringify(stored));
    }
        
        }}
          />
          <div className="right-section">
            <ChangeUsername onUsernameChange={(newName) => {
            setUser((prev) => ({
              ...prev, username: newName, }));
              const stored = JSON.parse(localStorage.getItem("user"));
              if (stored) {
                stored.username = newName;
                localStorage.setItem("user", JSON.stringify(stored));
              }
              }}/>
            <ChangePassword />
          </div>
      </div>
      </div>
  )
}

