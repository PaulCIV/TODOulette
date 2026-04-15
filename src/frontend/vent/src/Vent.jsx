import React, { useState, useRef, useCallback, useEffect } from "react";
import "./Dashboard.css";
import "./Vent.css";

const BASE = "/CSE442/2026-Spring/cse-442k/backend";

// ── TOMATO SPLAT SVG ──────────────────────────────────────────────────────────
const TomatoSplat = ({ size = 90, rotation = 0 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 90 90"
    style={{ transform: `rotate(${rotation}deg)`, overflow: "visible" }}
  >
    {/* Outer flung drops */}
    <ellipse cx="10" cy="30" rx="4" ry="7"  fill="#b91c1c" opacity="0.7"  transform="rotate(-35 10 30)" />
    <ellipse cx="78" cy="22" rx="3" ry="6"  fill="#b91c1c" opacity="0.65" transform="rotate(25 78 22)" />
    <ellipse cx="45" cy="6"  rx="6" ry="4"  fill="#b91c1c" opacity="0.65" />
    <ellipse cx="18" cy="70" rx="4" ry="8"  fill="#991b1b" opacity="0.6"  transform="rotate(-10 18 70)" />
    <ellipse cx="72" cy="68" rx="5" ry="4"  fill="#991b1b" opacity="0.6"  transform="rotate(20 72 68)" />
    <ellipse cx="82" cy="44" rx="3" ry="6"  fill="#b91c1c" opacity="0.6"  transform="rotate(12 82 44)" />
    <ellipse cx="6"  cy="52" rx="3" ry="5"  fill="#b91c1c" opacity="0.55" transform="rotate(-20 6 52)" />
    <ellipse cx="58" cy="80" rx="4" ry="7"  fill="#991b1b" opacity="0.55" transform="rotate(5 58 80)" />
    {/* Main blob body — irregular shape */}
    <path
      d="M45,16 C62,14 76,26 76,44 C76,60 63,72 45,72 C27,72 14,60 14,44 C14,28 28,18 45,16 Z"
      fill="#dc2626"
      opacity="0.93"
    />
    {/* Inner lighter highlight */}
    <ellipse cx="40" cy="36" rx="13" ry="9" fill="#ef4444" opacity="0.65" />
    {/* Seeds */}
    <ellipse cx="37" cy="46" rx="3"  ry="4.5" fill="#fde047" opacity="0.88" transform="rotate(-18 37 46)" />
    <ellipse cx="50" cy="43" rx="3"  ry="4.5" fill="#fde047" opacity="0.88" transform="rotate(12 50 43)" />
    <ellipse cx="44" cy="56" rx="3"  ry="4.5" fill="#fde047" opacity="0.82" transform="rotate(4 44 56)" />
    <ellipse cx="30" cy="53" rx="2.5" ry="4"  fill="#fde047" opacity="0.72" transform="rotate(-25 30 53)" />
    {/* Bottom drip */}
    <ellipse cx="45" cy="76" rx="5" ry="9"  fill="#b91c1c" opacity="0.55" />
    <ellipse cx="60" cy="73" rx="3" ry="6"  fill="#b91c1c" opacity="0.45" transform="rotate(18 60 73)" />
  </svg>
);

// ── COUNTER ───────────────────────────────────────────────────────────────────
let _id = 0;
const uid = () => _id++;

// ── MAIN COMPONENT ────────────────────────────────────────────────────────────
export default function VentPage() {
  // ── Navbar state
  const [menuOpen, setMenuOpen]     = useState(false);
  const [user, setUser]             = useState("");
  const [coins, setCoins]           = useState(0);
  const [avatarPath, setAvatarPath] = useState(null);

  // ── Vent state
  const [uploadedImage, setUploadedImage] = useState(null);   // URL shown on canvas
  const [imageLoading, setImageLoading]   = useState(true);   // true while fetching saved image on mount
  const [uploading, setUploading]         = useState(false);  // true while POSTing a new file
  const [uploadError, setUploadError]     = useState(null);   // non-null = error message string
  const [tomatoes, setTomatoes]           = useState([]);     // in-flight
  const [splats, setSplats]               = useState([]);     // landed
  const [ventText, setVentText]           = useState("");
  const [tomatoCount, setTomatoCount]     = useState(0);
  const [shakeActive, setShakeActive]     = useState(false);

  const canvasRef    = useRef(null);
  const fileInputRef = useRef(null);
  // Holds a temporary local object URL during upload so the UI feels instant.
  // Revoked as soon as the server URL comes back (or on unmount).
  const previewUrlRef = useRef(null);

  // ── Revoke any lingering preview URL on unmount
  useEffect(() => {
    return () => {
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    };
  }, []);

  // ── FETCH ALL USER DATA + MOST RECENT VENT IMAGE ON LOAD ─────────────────
  useEffect(() => {
    const fetchAllData = async () => {
      try {
        const [userRes, coinsRes, ventImageRes] = await Promise.all([
          fetch(`${BASE}/get_user_info.php`),
          fetch(`${BASE}/balance.php`),
          fetch(`${BASE}/get_vent_image.php`),
        ]);

        const userData      = await userRes.json();
        const coinData      = await coinsRes.json();
        const ventImageData = await ventImageRes.json();

        if (!userData.success) {
          window.location.href = "/CSE442/2026-Spring/cse-442k/frontend/sprint2/login";
          return;
        }

        setUser(userData.data.username);
        setAvatarPath("/CSE442/2026-Spring/cse-442k/pfp_uploads/" + userData.data.pfp_path);
        if (coinData.success) setCoins(coinData.coins);

        // Restore the most recently uploaded vent image, if one exists
        if (ventImageData.success && ventImageData.url) {
          setUploadedImage("/CSE442/2026-Spring/cse-442k/" + ventImageData.url);
        }
      } catch (error) {
        console.error("Dashboard load error:", error);
      } finally {
        setImageLoading(false);
      }
    };

    fetchAllData();
  }, []);

  // ── Image upload: show instant preview, then POST to vent.php ────────────
  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    e.target.value = "";   // reset input so the same file can be re-selected

    setUploadError(null);

    // 1. Instant local preview
    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    const preview = URL.createObjectURL(file);
    previewUrlRef.current = preview;
    setUploadedImage(preview);
    setUploading(true);

    // 2. POST to backend
    try {
      const formData = new FormData();
      formData.append("vent_image", file);

      const res  = await fetch(`${BASE}/upload_vent_image.php`, { method: "POST", body: formData });
      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error || "Upload failed");
      }

      // 3. Swap preview URL for the permanent server URL
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
      setUploadedImage(data.url);          // e.g. "/vent_images/vent_7_1234_abcd.jpg"
    } catch (err) {
      console.error("Vent image upload error:", err);
      setUploadError(err.message || "Upload failed. Please try again.");
      // Keep the local preview visible so the user can still throw tomatoes
      // (it just won't persist after a refresh until re-uploaded successfully)
    } finally {
      history.go(0);
      setUploading(false);
    }
  };

  // ── Throw tomato on canvas click ──────────────────────────────────────────
  const handleCanvasClick = useCallback((e) => {
    if (e.target.closest(".vent-placeholder-btn")) return;

    const rect   = canvasRef.current.getBoundingClientRect();
    const endX   = e.clientX - rect.left;
    const endY   = e.clientY - rect.top;
    const id     = uid();
    const startX = rect.width  / 2 + (Math.random() - 0.5) * 120;
    const startY = rect.height + 20;

    setTomatoes(prev => [...prev, { id, startX, startY, endX, endY }]);

    setTimeout(() => {
      setTomatoes(prev => prev.filter(t => t.id !== id));
      setSplats(prev => [
        ...prev,
        { id, x: endX, y: endY, rotation: Math.floor(Math.random() * 360) },
      ]);

      setTomatoCount(c => {
        const next = c + 1;
        if (next % 5 === 0) {
          setShakeActive(true);
          setTimeout(() => setShakeActive(false), 500);
        }
        return next;
      });
    }, 480);
  }, []);

  const clearSplats = () => {
    setSplats([]);
    setTomatoCount(0);
  };

  // ── Close menu when clicking outside ─────────────────────────────────────
  useEffect(() => {
    if (!menuOpen) return;
    const close = (e) => {
      if (!e.target.closest(".mobile-menu")) setMenuOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [menuOpen]);

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="landing vent-page">

      {/* ── NAVBAR ─────────────────────────────────────────────────── */}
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

      {/* ── PAGE HEADING ─────────────────────────────────────────────── */}
      <div className="vent-header">
        <h2 className="vent-title">Let It Out 🍅</h2>
        <p className="vent-subtitle">
          Upload a photo. Click anywhere to throw tomatoes. No one will know.
        </p>

        <div className="vent-top-actions">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg"
            style={{ display: "none" }}
            onChange={handleImageUpload}
          />
          <button
            className="vent-action-btn vent-upload-btn"
            onClick={() => fileInputRef.current.click()}
            disabled={uploading}
          >
            {uploading
              ? "⏳ Uploading…"
              : `📷 ${uploadedImage ? "Change Photo" : "Upload a Target"}`}
          </button>

          {splats.length > 0 && (
            <button className="vent-action-btn vent-clear-btn" onClick={clearSplats}>
              🧹 Clean Up ({splats.length})
            </button>
          )}
        </div>

        {/* Upload error banner */}
        {uploadError && (
          <p className="vent-upload-error" style={{ color: "#dc2626", margin: "6px 0 0" }}>
            ⚠️ {uploadError}
          </p>
        )}

        {/* "Uploading…" indicator beside count while in-flight */}
        <p className="vent-count">
          {tomatoCount} tomato{tomatoCount !== 1 ? "es" : ""} thrown
          {tomatoCount >= 10 ? " 🔥" : ""}
          {tomatoCount >= 25 ? " you good?" : ""}
          {uploading ? <em style={{ marginLeft: 8, opacity: 0.6, fontSize: "0.85em" }}>saving photo…</em> : null}
        </p>
      </div>

      {/* ── VENTING CANVAS ───────────────────────────────────────────── */}
      <div
        ref={canvasRef}
        className={"vent-canvas" + (shakeActive ? " vent-shake" : "")}
        onClick={handleCanvasClick}
      >
        {/* Loading state on initial page load */}
        {imageLoading && (
          <div className="vent-placeholder">
            <div className="vent-placeholder-icon">⏳</div>
            <p>Loading your target…</p>
          </div>
        )}

        {/* Placeholder when no image and not loading */}
        {!imageLoading && !uploadedImage && (
          <div className="vent-placeholder">
            <div className="vent-placeholder-icon">🍅</div>
            <p>Upload a photo above,<br />then click anywhere to throw!</p>
            <button
              className="vent-action-btn vent-upload-btn vent-placeholder-btn"
              onClick={(e) => { e.stopPropagation(); fileInputRef.current.click(); }}
            >
              📷 Upload a Target
            </button>
          </div>
        )}

        {/* Target image */}
        {!imageLoading && uploadedImage && (
          <img
            src={uploadedImage}
            alt="Vent target"
            className="vent-target-image"
            draggable={false}
          />
        )}

        {/* In-flight tomatoes */}
        {tomatoes.map(t => (
          <span
            key={t.id}
            className="tomato-flying"
            style={{
              left: t.startX,
              top:  t.startY,
              "--dx": `${t.endX - t.startX}px`,
              "--dy": `${t.endY - t.startY}px`,
            }}
          >
            🍅
          </span>
        ))}

        {/* Splats */}
        {splats.map(s => (
          <div
            key={s.id}
            className="tomato-splat"
            style={{ left: s.x, top: s.y }}
          >
            <TomatoSplat rotation={s.rotation} />
          </div>
        ))}
      </div>

      {/* ── VENT TEXTBOX ─────────────────────────────────────────────── */}
      <div className="vent-textbox-wrap">
        <div className="vent-textbox-header">
          <span className="vent-textbox-label">🤫 not saved. ever.</span>
          {ventText && (
            <button className="vent-clear-text-btn" onClick={() => setVentText("")}>
              clear
            </button>
          )}
        </div>
        <textarea
          className="vent-textbox"
          value={ventText}
          onChange={e => setVentText(e.target.value)}
          placeholder="Type anything you want to say..."
          rows={5}
        />
      </div>

    </div>
  );
}