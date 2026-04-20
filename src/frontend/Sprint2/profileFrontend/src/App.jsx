/* eslint-disable react-hooks/set-state-in-effect */
import React, { useState, useEffect } from "react";
import avatar from "/default_avatar.png";
import "./App.css";

// ── CHANGE USERNAME ───────────────────────────────────────────────────────────
function ChangeUsername({ onUsernameChange }) {
  const [newUsername, setNewUsername] = useState("");
  const [confirmUsername, setConfirmUsername] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(""); setSuccess("");

    if (newUsername !== confirmUsername) {
      setError("Usernames do not match");
      setTimeout(() => setError(""), 4000);
      return;
    }
    const usernameRegex = /[a-zA-Z]/;
    if (newUsername.length < 3 || !usernameRegex.test(newUsername) || newUsername.length > 100) {
      setError("Invalid username");
      setTimeout(() => setError(""), 4000);
      return;
    }
    try {
      const formData = new FormData();
      formData.append("new_user", newUsername);
      formData.append("confirm_user", confirmUsername);
      const response = await fetch("/CSE442/2026-Spring/cse-442k/profile/change_user.php", {
        method: "POST", credentials: "include", body: formData,
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || "Error");
      } else {
        setSuccess("Username updated!");
        if (onUsernameChange) onUsernameChange(newUsername);
        setTimeout(() => setSuccess(""), 4000);
        setNewUsername(""); setConfirmUsername("");
      }
    } catch {
      setError("Server error");
    }
  };

  return (
    <form className="profile-card" onSubmit={handleSubmit}>
      <div className="card-header">
        <span className="card-icon">✦</span>
        <h3 className="card-title">CHANGE USERNAME</h3>
      </div>
      {error && <p className="feedback-msg error">{error}</p>}
      {success && <p className="feedback-msg success">{success}</p>}
      <input className="profile-input" type="text" placeholder="New username…" value={newUsername}
        onChange={(e) => setNewUsername(e.target.value)} required />
      <input className="profile-input" type="text" placeholder="Confirm new username…" value={confirmUsername}
        onChange={(e) => setConfirmUsername(e.target.value)} required />
      <button type="submit" className="profile-submit-btn">SUBMIT</button>
    </form>
  );
}

// ── CHANGE PASSWORD ───────────────────────────────────────────────────────────
function ChangePassword() {
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(""); setSuccess("");
    if (newPassword !== confirmPassword) { setError("Passwords do not match"); return; }
    try {
      const formData = new FormData();
      formData.append("new_pass", newPassword);
      formData.append("confirm_pass", confirmPassword);
      formData.append("old_pass", oldPassword);
      const response = await fetch("/CSE442/2026-Spring/cse-442k/profile/change_pass.php", {
        method: "POST", credentials: "include", body: formData,
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || "Error");
      } else {
        setSuccess("Password updated!");
        setTimeout(() => setSuccess(""), 4000);
        setOldPassword(""); setNewPassword(""); setConfirmPassword("");
      }
    } catch {
      setError("Server error");
    }
  };

  return (
    <form className="profile-card" onSubmit={handleSubmit}>
      <div className="card-header">
        <span className="card-icon">⚿</span>
        <h3 className="card-title">CHANGE PASSWORD</h3>
      </div>
      {error && <p className="feedback-msg error">{error}</p>}
      {success && <p className="feedback-msg success">{success}</p>}
      <input className="profile-input" type="password" placeholder="Current password…" value={oldPassword}
        onChange={(e) => setOldPassword(e.target.value)} required />
      <input className="profile-input" type="password" placeholder="New password…" value={newPassword}
        onChange={(e) => setNewPassword(e.target.value)} required />
      <input className="profile-input" type="password" placeholder="Confirm new password…" value={confirmPassword}
        onChange={(e) => setConfirmPassword(e.target.value)} required />
      <button type="submit" className="profile-submit-btn">SUBMIT</button>
    </form>
  );
}

// ── CHANGE AVATAR ─────────────────────────────────────────────────────────────
function ChangeAvatar({ user, onAvatarChange }) {
  const [preview, setPreview] = useState(user?.profile_picture || avatar);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const fileInputRef = React.useRef(null);

  useEffect(() => {
    if (user?.profile_picture) setPreview(user.profile_picture);
  }, [user]);

  const handleLogout = async () => {
    try {
      await fetch("/CSE442/2026-Spring/cse-442k/profile/logout.php", {
        method: "POST", credentials: "include",
      });
      window.location.href = "/CSE442/2026-Spring/cse-442k/frontend/sprint2/landing/";
    } catch { console.error("Logout failed"); }
  };

  const handleFileChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setError(""); setSuccess("");
    try {
      const formData = new FormData();
      formData.append("profile_pic", file);
      const response = await fetch("/CSE442/2026-Spring/cse-442k/profile/change_pfp.php", {
        method: "POST", credentials: "include", body: formData,
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || "Upload failed");
      } else {
        setSuccess("Avatar updated!");
        const fullUrl = "/CSE442/2026-Spring/cse-442k" + data.url;
        setPreview(fullUrl);
        if (onAvatarChange) onAvatarChange(fullUrl);
        const stored = JSON.parse(localStorage.getItem("user")) || {};
        stored.profile_picture = fullUrl;
        localStorage.setItem("user", JSON.stringify(stored));
      }
    } catch { setError("Server error"); }
  };

  const handleDeleteAccount = async () => {
    setDeleteLoading(true);
    setDeleteError("");
    try {
      const response = await fetch(
        "https://aptitude.cse.buffalo.edu/CSE442/2026-Spring/cse-442k/backend/account_delete.php",
        { method: "POST", credentials: "include" }
      );
      if (response.ok) {
        window.location.href =
          "https://aptitude.cse.buffalo.edu/CSE442/2026-Spring/cse-442k/frontend/sprint2/landing";
      } else {
        const data = await response.json().catch(() => ({}));
        setDeleteError(data.error || "Failed to delete account. Please try again.");
        setDeleteLoading(false);
      }
    } catch {
      setDeleteError("Server error. Please try again.");
      setDeleteLoading(false);
    }
  };

  return (
    <>
      <div className="avatar-card">
        <div className="avatar-ring">
          <img src={preview} alt="Avatar" className="avatar-large" />
          <div className="avatar-ring-glow" />
        </div>
        {error && <p className="feedback-msg error">{error}</p>}
        {success && <p className="feedback-msg success">{success}</p>}
        <input type="file" accept="image/png, image/jpeg" onChange={handleFileChange}
          ref={fileInputRef} style={{ display: "none" }} />
        <button className="avatar-change-btn" onClick={() => fileInputRef.current.click()}>
          CHANGE AVATAR
        </button>
        <button className="logout-btn" onClick={handleLogout}>LOG OUT</button>
        <button className="delete-account-btn" onClick={() => setShowDeleteModal(true)}>
          DELETE ACCOUNT
        </button>
      </div>

      {/* ── DELETE CONFIRMATION MODAL ── */}
      {showDeleteModal && (
        <div className="modal-overlay" onClick={() => !deleteLoading && setShowDeleteModal(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-icon">⚠️</div>
            <h3 className="modal-title">DELETE ACCOUNT</h3>
            <p className="modal-body">
              Are you sure you want to delete your account? This action is irreversible.
            </p>
            {deleteError && <p className="feedback-msg error">{deleteError}</p>}
            <div className="modal-actions">
              <button
                className="modal-cancel-btn"
                onClick={() => setShowDeleteModal(false)}
                disabled={deleteLoading}
              >
                CANCEL
              </button>
              <button
                className="modal-delete-btn"
                onClick={handleDeleteAccount}
                disabled={deleteLoading}
              >
                {deleteLoading ? "DELETING…" : "DELETE"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

// ── ACTIVE GAME SELECTOR ──────────────────────────────────────────────────────
const GAMES = [
  { key: "roulette", label: "ROULETTE", emoji: "🎡", description: "Spin to pick your task" },
  { key: "dice",     label: "DICE",     emoji: "🎲", description: "Roll the dice on your fate" },
  { key: "cards",    label: "CARDS",    emoji: "🃏", description: "Draw your destiny" },
];

const GAME_KEY_TO_ID = {
  roulette: 0,
  cards: 5,
  dice: 6,
};

const ID_TO_GAME_KEY = {
  0: "roulette",
  5: "cards",
  6: "dice",
};

function ActiveGameSelector({ ownedGames, activeGame, onGameChange, loading }) {
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState("");

  const handleSelect = async (gameKey) => {
    if (!ownedGames.includes(gameKey) || activeGame === gameKey) return;
    setSaving(true);
    setSuccess("");
    try {
      const formData = new FormData();
      formData.append("game", gameKey);
      const response = await fetch("/CSE442/2026-Spring/cse-442k/backend/set_active_game.php", {
        method: "POST", credentials: "include", body: new URLSearchParams({ active_game: gameKey }),
      });
      const data = await response.json();
      if (response.ok && data.success) {
        onGameChange(gameKey);
        localStorage.setItem('activeGame', GAME_KEY_TO_ID[gameKey]);
        setSuccess(`${gameKey.charAt(0).toUpperCase() + gameKey.slice(1)} is now your active game!`);
        setTimeout(() => setSuccess(""), 3000);
      }
    } catch {
      console.error("Failed to set active game");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="game-selector-card">
      <div className="card-header">
        <span className="card-icon">🎮</span>
        <h3 className="card-title">ACTIVE GAME</h3>
      </div>
      <p className="game-selector-hint">Select which game randomizes your tasks. Locked games can be unlocked in the Shop.</p>
      {success && <p className="feedback-msg success">{success}</p>}
      <div className="game-options">
        {GAMES.map((game) => {
          const owned = ownedGames.includes(game.key);
          const active = activeGame === game.key;
          return (
            <button
              key={game.key}
              className={`game-option ${active ? "active" : ""} ${!owned ? "locked" : ""}`}
              onClick={() => handleSelect(game.key)}
              disabled={!owned || saving || loading}
              title={!owned ? "Purchase in the Shop to unlock" : game.description}
            >
              <span className="game-emoji">{game.emoji}</span>
              <span className="game-label">{game.label}</span>
              {active && <span className="game-active-badge">ACTIVE</span>}
              {!owned && (
                <span className="game-lock-overlay">
                  <span className="game-lock-icon">🔒</span>
                  <span className="game-lock-text">SHOP</span>
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ── MAIN PAGE ─────────────────────────────────────────────────────────────────
export default function ProfileSettings() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [coins, setCoins] = useState(0);
  const [avatarPath, setAvatarPath] = useState("");
  const [user, setUser] = useState(null);
  const [ownedGames, setOwnedGames] = useState(["roulette"]);
  const [activeGame, setActiveGame] = useState(() => {
    const cached = localStorage.getItem('activeGame');
    const id = cached ? parseInt(cached, 10) : 0;
    return ID_TO_GAME_KEY[id] || "roulette";
  });
  const [gamesLoading, setGamesLoading] = useState(true);


  useEffect(() => {
    const fetchUser = async () => {
      try {
        const [userRes, coinsRes, items] = await Promise.all([
          fetch("/CSE442/2026-Spring/cse-442k/backend/get_user_info.php"),
          fetch("/CSE442/2026-Spring/cse-442k/backend/balance.php"),
          fetch("/CSE442/2026-Spring/cse-442k/backend/fetch_items.php"),
        ]);
        const userData = await userRes.json();
        const coinData = await coinsRes.json();
        const itemsData = await items.json();
        if (!userData.success) {
          window.location.href = "/CSE442/2026-Spring/cse-442k/frontend/sprint2/login";
          return;
        }
        setUser(userData.data.username);
        setAvatarPath("/CSE442/2026-Spring/cse-442k/pfp_uploads/" + userData.data.pfp_path);
        if (coinData.success) setCoins(coinData.coins);
        if (itemsData.success) {
          setOwnedGames(["roulette"]);  // default game is always owned
          if (itemsData.items.cards) setOwnedGames((prev) => [...prev, "cards"]);
          if (itemsData.items.dice) setOwnedGames((prev) => [...prev, "dice"]);
          const activeId = String(itemsData.items.active ?? "0");
          if (activeId === "5") {
            setActiveGame("cards");
          } else if (activeId === "6") {
            setActiveGame("dice");
          } else {
            setActiveGame("roulette");
          }
        }
      } catch (_error) { // eslint-disable-line no-unused-vars
        console.error("Failed to fetch user info");
      } finally {
        setGamesLoading(false);
      }
    };
    fetchUser();
  }, []);

  return (
    <div className="profile-page">
      {/* ── NAVBAR ── */}
      <header className="navbar">
        <div className="profile">
          <div
            className="avatar"
            style={{
              backgroundImage: avatarPath ? `url(${avatarPath})` : undefined,
              backgroundSize: "cover",
              backgroundPosition: "center",
            }}
          ></div>
          <div className="userblock">
            <div className="username">{user}</div>
            <div className="coins">
              <span className="coindot"></span>
              {coins}
            </div>
          </div>
        </div>
        <h1 className="logo">
          <span className="part1">Todo</span>
          <span className="part2">ulette</span>
        </h1>
        <div className="mobile-menu">
          <button className="hamburger" onClick={() => setMenuOpen(!menuOpen)}>☰</button>
          <div className={"dropdown " + (menuOpen ? "open" : "")}>
            <button onClick={() => (window.location.href = "/CSE442/2026-Spring/cse-442k/frontend/sprint2/home/")}>HOME</button>
            <button onClick={() => (window.location.href = "/CSE442/2026-Spring/cse-442k/frontend/Sprint3/friends/")}>FRIENDS</button>
            <button onClick={() => (window.location.href = "/CSE442/2026-Spring/cse-442k/frontend/sprint2/profile/")}>PROFILE</button>
            <button onClick={() => (window.location.href = "/CSE442/2026-Spring/cse-442k/frontend/sprint2/shop/")}>SHOP</button>
            <button onClick={() => (window.location.href = "/CSE442/2026-Spring/cse-442k/frontend/vent/")}>VENT</button>
            <button onClick={() => (window.location.href = "/CSE442/2026-Spring/cse-442k/frontend/Sprint3/tutorStudentView/")}>TUTOR</button>
          </div>
        </div>
      </header>

      <div className="divider" />

      {/* ── PAGE HEADING ── */}
      <div className="tasks-header">
        <h2 className="tasks-title">PROFILE SETTINGS</h2>
      </div>

      {/* ── CONTENT ── */}
      <div className="profile-layout">
        {/* Left: Avatar */}
        <ChangeAvatar
          user={user}
          onAvatarChange={(url) => {
            setAvatarPath(url);  {/* ← avatarPath is already separate state, just update that */}
            const stored = JSON.parse(localStorage.getItem("user"));
            if (stored) { stored.profile_picture = url; localStorage.setItem("user", JSON.stringify(stored)); }
          }}
        />

        {/* Right: Settings stack */}
        <div className="profile-right">
        <ChangeUsername onUsernameChange={(newName) => {
          setUser(newName);  {/* ← just set the string directly */}
          const stored = JSON.parse(localStorage.getItem("user"));
          if (stored) { stored.username = newName; localStorage.setItem("user", JSON.stringify(stored)); }
        }} />
          <ChangePassword />
          <ActiveGameSelector
            ownedGames={ownedGames}
            activeGame={activeGame}
            onGameChange={setActiveGame}
            loading={gamesLoading}
          />
        </div>
      </div>
    </div>
  );
}