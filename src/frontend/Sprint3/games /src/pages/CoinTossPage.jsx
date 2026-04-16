import { useEffect, useState } from "react";
import defaultAvatar from "../assets/defaultavatar.png";
import "../styles/cointoss.css";

export default function CoinTossPage() {
  const HOME_URL = "/CSE442/2026-Spring/cse-442k/frontend/sprint2/home/";
  const PROFILE_URL = "/CSE442/2026-Spring/cse-442k/frontend/sprint2/profile/";
  const SHOP_URL = "/CSE442/2026-Spring/cse-442k/frontend/sprint2/shop/";
  const GAMES_URL = "/CSE442/2026-Spring/cse-442k/frontend/Sprint3/games/";
  const BACKEND_BASE = "/CSE442/2026-Spring/cse-442k/backend";

  const [username, setUsername] = useState("User");
  const [coins, setCoins] = useState(0);
  const [avatarPath, setAvatarPath] = useState(defaultAvatar);
  const [menuOpen, setMenuOpen] = useState(false);

  const [bet, setBet] = useState("");
  const [selectedChoice, setSelectedChoice] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [msg, setMsg] = useState("");

  const [result, setResult] = useState("");
  const [userChoice, setUserChoice] = useState("");
  const [outcome, setOutcome] = useState("");
  const [payout, setPayout] = useState(0);
  const [hasPlayed, setHasPlayed] = useState(false);

  useEffect(() => {
    function handleResize() {
      if (window.innerWidth > 820) {
        setMenuOpen(false);
      }
    }

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  function go(url) {
    window.location.href = url;
  }

  function goToHub() {
    window.location.href = GAMES_URL;
  }

  function loadUsernameFromStorage() {
    try {
      const stored = localStorage.getItem("user");
      if (!stored) return;

      const parsed = JSON.parse(stored);
      if (parsed?.username) {
        setUsername(parsed.username);
      }
    } catch {
      // ignore
    }
  }

  async function loadUserInfo() {
    try {
      const response = await fetch(`${BACKEND_BASE}/get_user_info.php`, {
        method: "GET",
        credentials: "include",
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok || !data?.success) return;

      const resolvedUsername =
        data.username || data?.data?.username || data?.data?.user?.username;
      const resolvedCoins =
        data.coins ?? data?.data?.coins ?? data?.data?.balance ?? null;
      const resolvedPfp =
        data.pfp_path || data?.data?.pfp_path || data?.data?.user?.pfp_path;

      if (resolvedUsername) {
        setUsername(String(resolvedUsername));
      }

      if (typeof resolvedCoins === "number") {
        setCoins(resolvedCoins);
      }

      if (resolvedPfp && String(resolvedPfp).trim() !== "") {
        setAvatarPath(
          `/CSE442/2026-Spring/cse-442k/pfp_uploads/${String(resolvedPfp).trim()}`
        );
      }
    } catch (error) {
      console.error("Failed to load user info:", error);
    }
  }

  async function loadBalance() {
    try {
      const response = await fetch(`${BACKEND_BASE}/balance.php`, {
        method: "GET",
        credentials: "include",
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) return;

      if (typeof data?.coins === "number") {
        setCoins(data.coins);
      }
    } catch (error) {
      console.error("Failed to load balance:", error);
    }
  }

  async function apiPost(path, fields) {
    const form = new FormData();
    Object.entries(fields || {}).forEach(([key, value]) => {
      form.append(key, value);
    });

    const response = await fetch(`${BACKEND_BASE}/${path}`, {
      method: "POST",
      credentials: "include",
      body: form,
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(data.error || data.message || `Request failed (${response.status})`);
    }

    return data;
  }

  useEffect(() => {
    loadUsernameFromStorage();

    (async () => {
      try {
        await Promise.all([loadUserInfo(), loadBalance()]);
      } catch {
        setMsg("Failed to load page");
      }
    })();
  }, []);

  function validateBet() {
    const trimmed = String(bet).trim();

    if (trimmed === "") {
      setMsg("Please enter a bet");
      return false;
    }

    const numericBet = Number(trimmed);

    if (!Number.isFinite(numericBet) || numericBet <= 0 || !Number.isInteger(numericBet)) {
      setMsg("Please enter a valid whole number bet");
      return false;
    }

    if (numericBet > coins) {
      setMsg("Insufficient coins");
      return false;
    }

    return true;
  }

  async function handlePlay() {
    if (isLoading) return;
    setMsg("");

    if (!selectedChoice) {
      setMsg("Please choose Heads or Tails");
      return;
    }

    if (!validateBet()) return;

    try {
      setIsLoading(true);

      const data = await apiPost("coin_toss_play.php", {
        bet: String(Number(bet)),
        guess: selectedChoice,
      });

      const resolvedResult = data.result ?? "";
      const resolvedUserChoice = data.user_choice ?? selectedChoice;
      const resolvedOutcome = data.outcome ?? "";
      const resolvedPayout = Number(data.payout ?? 0);

      setResult(String(resolvedResult));
      setUserChoice(String(resolvedUserChoice));
      setOutcome(String(resolvedOutcome));
      setPayout(resolvedPayout);
      setHasPlayed(true);

      if (typeof data.new_balance === "number") {
        setCoins(data.new_balance);
      } else {
        await loadBalance();
      }
    } catch (error) {
      setMsg(error.message || "Failed to play coin toss");
    } finally {
      setIsLoading(false);
    }
  }

  function resetRound() {
    setBet("");
    setSelectedChoice("");
    setResult("");
    setUserChoice("");
    setOutcome("");
    setPayout(0);
    setHasPlayed(false);
    setMsg("");
  }

  function getResultText() {
    if (!hasPlayed) return "Pick a side and flip for a fast result.";
    if (outcome === "win") {
      return `You called ${userChoice} and the coin landed on ${result}. You win ${payout} coins.`;
    }
    if (outcome === "lose") {
      return `You called ${userChoice} but the coin landed on ${result}. You lost the bet.`;
    }
    return "Round complete.";
  }

  return (
    <>
      <div className="navbar">
        <div className="profile">
          <div
            className="avatar"
            style={{
              backgroundImage: `url(${avatarPath || defaultAvatar})`,
            }}
          ></div>

          <div className="userblock">
            <div className="username">{username}</div>
            <div className="coins">
              <span className="coin-dot"></span>
              {coins}
            </div>
          </div>
        </div>

        <div className="logo">
          <span className="part1">Todo</span>
          <span className="part2">ulette</span>
        </div>

        <div className="mobile-menu">
          <button
            className="hamburger"
            aria-label="Open menu"
            onClick={() => setMenuOpen((v) => !v)}
          >
            ☰
          </button>

          <div className={`dropdown ${menuOpen ? "open" : ""}`}>
            <button
              onClick={() => {
                setMenuOpen(false);
                go(HOME_URL);
              }}
            >
              HOME
            </button>

            <button
              onClick={() => {
                setMenuOpen(false);
                go(PROFILE_URL);
              }}
            >
              PROFILE
            </button>

            <button
              onClick={() => {
                setMenuOpen(false);
                go(SHOP_URL);
              }}
            >
              SHOP
            </button>

            <button
              onClick={() => {
                setMenuOpen(false);
                goToHub();
              }}
            >
              GAMBLING
            </button>
          </div>
        </div>
      </div>

      <div className="divider"></div>

      <div className="page-shell">
        <div className="page-header-row">
          <div>
            <h1 className="page-title">COIN TOSS</h1>
            <div className="page-subtitle">
              Quick risk. Clean odds. Pick a side and live with it.
            </div>
          </div>
        </div>

        <div className="panel">
          <div className="back-link-row">
            <button className="back-link-btn" onClick={goToHub}>
              ← Back to Gambling
            </button>
          </div>

          <div className="status-bar">
            <div className="status-pill">Coins: {coins}</div>
            <div className="status-pill">
              Selected Side: {selectedChoice || "None"}
            </div>
            <div className="status-pill">
              Last Outcome: {hasPlayed ? outcome || "Complete" : "Waiting"}
            </div>
          </div>

          <div className="coin-toss-wrap">
            <div className="game-input-row">
              <input
                className="game-input"
                type="number"
                min="1"
                step="1"
                placeholder="Enter bet"
                value={bet}
                onChange={(e) => setBet(e.target.value)}
                disabled={isLoading}
                aria-label="Bet amount"
              />

              <button
                className="primary-btn"
                onClick={handlePlay}
                disabled={isLoading}
              >
                {isLoading ? "FLIPPING..." : "PLAY"}
              </button>

              <button
                className="ghost-btn"
                onClick={resetRound}
                disabled={isLoading}
              >
                RESET
              </button>
            </div>

            <div className="choice-row">
              <button
                className={`choice-btn ${selectedChoice === "Heads" ? "active" : ""}`}
                onClick={() => setSelectedChoice("Heads")}
                disabled={isLoading}
              >
                HEADS
              </button>

              <button
                className={`choice-btn ${selectedChoice === "Tails" ? "active" : ""}`}
                onClick={() => setSelectedChoice("Tails")}
                disabled={isLoading}
              >
                TAILS
              </button>
            </div>

            <div className="coin-toss-stage">
              <div className="coin-preview">
                <div className={`coin-face ${hasPlayed ? "revealed" : ""}`}>
                  <div className="coin-rim"></div>
                  <div className="coin-inner">
                    <div className="coin-mark">
                      {hasPlayed ? result || "?" : selectedChoice || "?"}
                    </div>
                  </div>
                </div>
              </div>

              <div className="coin-stage-label">
                {hasPlayed
                  ? `Coin landed on ${result || "?"}`
                  : "Waiting for the flip"}
              </div>
            </div>

            {(hasPlayed || resultTextVisible(msg)) && (
              <div
                className={`coin-result-card ${
                  outcome === "win"
                    ? "win"
                    : outcome === "lose"
                      ? "lose"
                      : ""
                }`}
              >
                <div className="coin-result-title">
                  {hasPlayed
                    ? outcome === "win"
                      ? "You Won"
                      : "You Lost"
                    : "Round Status"}
                </div>
                <div className="coin-result-text">{getResultText()}</div>
              </div>
            )}

            {msg && <div className="alert-box">{msg}</div>}
          </div>
        </div>
      </div>
    </>
  );
}

function resultTextVisible(msg) {
  return Boolean(msg);
}