import { useEffect, useRef, useState } from "react";
import defaultAvatar from "../assets/defaultavatar.png";
import "../styles/double.css";

export default function DoubleOrNothingPage() {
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
  const [msg, setMsg] = useState("");
  const [resultText, setResultText] = useState("");
  const [sessionId, setSessionId] = useState(null);
  const [currentWinnings, setCurrentWinnings] = useState(0);
  const [canContinue, setCanContinue] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [lastOutcome, setLastOutcome] = useState("");
  const [gameStarted, setGameStarted] = useState(false);

  const requestLockRef = useRef(false);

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
    } catch {}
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

    const text = await response.text();
    let data = {};

    try {
      data = JSON.parse(text);
    } catch {
      throw new Error(text || `Request failed (${response.status})`);
    }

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

  function resetRoundState() {
    setSessionId(null);
    setCurrentWinnings(0);
    setCanContinue(false);
    setLastOutcome("");
    setGameStarted(false);
    setIsLoading(false);
    requestLockRef.current = false;
  }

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

  function normalizeData(raw) {
    const d = raw?.data || raw;

    return {
      success: raw?.success ?? d?.success ?? true,
      sessionId: d?.session_id ?? d?.game_id ?? d?.id ?? null,
      currentWinnings: Number(d?.current_winnings ?? d?.winnings ?? 0),
      finalWinnings: Number(d?.final_winnings ?? d?.current_winnings ?? d?.winnings ?? 0),
      outcome: String(d?.outcome ?? ""),
      status: String(d?.status ?? ""),
      newBalance: d?.new_balance ?? d?.newBalance,
      error: raw?.error || d?.error || "",
    };
  }

  async function handleStart() {
    if (isLoading || requestLockRef.current) return;
    setMsg("");

    if (!validateBet()) return;

    try {
      requestLockRef.current = true;
      setIsLoading(true);
      setResultText("");
      setLastOutcome("");

      const data = normalizeData(
        await apiPost("double_or_nothing_start.php", {
          bet: String(Number(bet)),
        })
      );

      if (!data.success) {
        throw new Error(data.error || "Failed to start game");
      }

      if (data.sessionId !== null) {
        setSessionId(data.sessionId);
      }

      setCurrentWinnings(data.currentWinnings);
      setGameStarted(true);
      setLastOutcome(data.outcome);

      if (typeof data.newBalance === "number") {
        setCoins(data.newBalance);
      } else {
        await loadBalance();
      }

      if (data.status === "can_continue") {
        setCanContinue(true);
        setResultText(
          data.outcome === "win"
            ? `You won the opening round. Current winnings: ${data.currentWinnings}`
            : `Round started. Current winnings: ${data.currentWinnings}`
        );
      } else {
        setCanContinue(false);
        if (data.outcome === "lose") {
          setResultText("You lost everything this round.");
        } else {
          setResultText("Round finished.");
        }
      }
    } catch (error) {
      setMsg(error.message || "Failed to start game");
    } finally {
      setIsLoading(false);
      requestLockRef.current = false;
    }
  }

  async function handleContinue() {
    if (isLoading || requestLockRef.current || !sessionId || !canContinue) return;

    try {
      requestLockRef.current = true;
      setIsLoading(true);
      setMsg("");

      const data = normalizeData(
        await apiPost("double_or_nothing_continue.php", {
          session_id: String(sessionId),
        })
      );

      setCurrentWinnings(data.currentWinnings);
      setLastOutcome(data.outcome);

      if (typeof data.newBalance === "number") {
        setCoins(data.newBalance);
      } else {
        await loadBalance();
      }

      if (data.outcome === "lose" || data.status === "finished") {
        setCanContinue(false);
        setResultText("You lost everything this round.");
      } else {
        setCanContinue(true);
        setResultText(`You doubled again. Current winnings: ${data.currentWinnings}`);
      }
    } catch (error) {
      setMsg(error.message || "Failed to continue");
    } finally {
      setIsLoading(false);
      requestLockRef.current = false;
    }
  }

  async function handleCashOut() {
    if (isLoading || requestLockRef.current || !sessionId || !gameStarted || !canContinue) return;

    try {
      requestLockRef.current = true;
      setIsLoading(true);
      setMsg("");

      const data = normalizeData(
        await apiPost("double_or_nothing_cashout.php", {
          session_id: String(sessionId),
        })
      );

      if (typeof data.newBalance === "number") {
        setCoins(data.newBalance);
      } else {
        await loadBalance();
      }

      setCurrentWinnings(data.finalWinnings);
      setCanContinue(false);
      setLastOutcome("cashout");
      setResultText(`You cashed out with ${data.finalWinnings} coins.`);
      setSessionId(null);
    } catch (error) {
      setMsg(error.message || "Failed to cash out");
    } finally {
      setIsLoading(false);
      requestLockRef.current = false;
    }
  }

  const stageLabel = !gameStarted
    ? "Waiting to start"
    : canContinue
      ? "Press your luck"
      : "Round complete";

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
            <h1 className="page-title">DOUBLE OR NOTHING</h1>
            <div className="page-subtitle">
              Win once and decide whether you trust greed more than fear.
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
            <div className="status-pill">Stage: {stageLabel}</div>
            <div className="status-pill">Current Winnings: {currentWinnings}</div>
          </div>

          <div className="double-wrap">
            <div className="game-input-row">
              <input
                className="game-input"
                type="number"
                min="1"
                step="1"
                placeholder="Enter bet"
                value={bet}
                onChange={(e) => setBet(e.target.value)}
                disabled={isLoading || gameStarted || requestLockRef.current}
                aria-label="Bet amount"
              />

              <button
                className="primary-btn"
                onClick={handleStart}
                disabled={isLoading || gameStarted || requestLockRef.current}
              >
                {isLoading && !gameStarted ? "STARTING..." : "START"}
              </button>

              {gameStarted && (
                <button
                  className="ghost-btn"
                  onClick={() => {
                    resetRoundState();
                    setBet("");
                    setResultText("");
                    setMsg("");
                  }}
                  disabled={isLoading || requestLockRef.current}
                >
                  RESET
                </button>
              )}
            </div>

            <div className="double-stage">
              <div className="double-stage-glow"></div>

              <div className="double-stage-title">Current Pot</div>

              <div className={`double-amount ${canContinue ? "live" : ""}`}>
                {currentWinnings}
              </div>

              <div className="double-subtext">
                {!gameStarted
                  ? "Place a bet to begin the round."
                  : canContinue
                    ? "Cash out now or press again for another risk."
                    : "This round is over."}
              </div>

              <div className="double-actions">
                <button
                  className="primary-btn double-action-btn"
                  onClick={handleContinue}
                  disabled={isLoading || !canContinue || requestLockRef.current}
                >
                  {isLoading && canContinue ? "DOUBLING..." : "DOUBLE AGAIN"}
                </button>

                <button
                  className="secondary-btn double-action-btn"
                  onClick={handleCashOut}
                  disabled={isLoading || !canContinue || requestLockRef.current}
                >
                  {isLoading && canContinue ? "WAIT..." : "CASH OUT"}
                </button>
              </div>

              <div className="double-track">
                <div className={`double-track-step ${gameStarted ? "filled" : ""}`}>
                  Start
                </div>
                <div className={`double-track-step ${currentWinnings >= 100 ? "filled" : ""}`}>
                  Win Once
                </div>
                <div className={`double-track-step ${currentWinnings >= 200 ? "filled" : ""}`}>
                  Press It
                </div>
                <div className={`double-track-step ${lastOutcome === "cashout" ? "cash" : ""}`}>
                  Cash Out
                </div>
              </div>
            </div>

            {(resultText || lastOutcome) && (
              <div className={`double-result-card ${
                lastOutcome === "lose"
                  ? "lose"
                  : lastOutcome === "cashout"
                    ? "cashout"
                    : "win"
              }`}>
                <div className="double-result-title">
                  {lastOutcome === "lose"
                    ? "Round Lost"
                    : lastOutcome === "cashout"
                      ? "Cash Out Complete"
                      : lastOutcome === "win"
                        ? "Round Won"
                        : "Round Update"}
                </div>

                <div className="double-result-text">{resultText}</div>
              </div>
            )}

            {msg && <div className="alert-box">{msg}</div>}
          </div>
        </div>
      </div>
    </>
  );
}