import { useEffect, useState } from "react";
import defaultAvatar from "../assets/defaultavatar.png";
import "../styles/bus.css";

export default function RideTheBusPage() {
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
  const [gameId, setGameId] = useState(null);
  const [round, setRound] = useState(0);
  const [prompt, setPrompt] = useState("");
  const [card, setCard] = useState(null);
  const [finalCard, setFinalCard] = useState(null);
  const [multiplier, setMultiplier] = useState(1);
  const [selectedChoice, setSelectedChoice] = useState("");
  const [status, setStatus] = useState("idle");
  const [outcome, setOutcome] = useState("");
  const [payout, setPayout] = useState(0);
  const [msg, setMsg] = useState("");
  const [resultText, setResultText] = useState("");
  const [isLoading, setIsLoading] = useState(false);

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
        setMsg("Failed to load Ride the Bus");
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

  function resetGame() {
    setGameId(null);
    setRound(0);
    setPrompt("");
    setCard(null);
    setFinalCard(null);
    setMultiplier(1);
    setSelectedChoice("");
    setStatus("idle");
    setOutcome("");
    setPayout(0);
    setResultText("");
    setMsg("");
  }

  function applyStartData(data) {
    setGameId(data.game_id ?? null);
    setRound(Number(data.round ?? 1));
    setPrompt(String(data.prompt ?? ""));
    setCard(data.card ?? null);
    setFinalCard(null);
    setMultiplier(Number(data.multiplier ?? 1));
    setSelectedChoice("");
    setStatus(String(data.status ?? "in_progress"));
    setOutcome("");
    setPayout(0);
    setResultText("");
  }

  function applyGuessData(data) {
    const resolvedStatus = String(data.status ?? status);
    const resolvedRound = Number(data.round ?? round);

    setStatus(resolvedStatus);
    setRound(resolvedRound);

    if (data.card) {
      setCard(data.card);
    }

    if (data.final_card) {
      setFinalCard(data.final_card);
    }

    if (typeof data.multiplier !== "undefined") {
      setMultiplier(Number(data.multiplier ?? 1));
    }

    if (typeof data.next_prompt !== "undefined") {
      setPrompt(String(data.next_prompt ?? ""));
    }

    if (typeof data.outcome !== "undefined") {
      setOutcome(String(data.outcome ?? ""));
    }

    if (typeof data.payout !== "undefined") {
      setPayout(Number(data.payout ?? 0));
    }

    if (resolvedStatus === "finished") {
      const correct = data.correct;
      const resolvedOutcome = String(data.outcome ?? "");

      if (resolvedOutcome === "win") {
        setResultText(`You cleared the full route. Payout: ${Number(data.payout ?? 0)}`);
      } else if (correct === false || resolvedOutcome === "lose") {
        setResultText("Wrong pick. The run ends here.");
      } else {
        setResultText("Round complete.");
      }
    } else if (data.correct === true) {
      setResultText("Correct guess. Move to the next stop.");
    } else if (data.correct === false) {
      setResultText("Wrong guess.");
    }
  }

  async function handleStartGame() {
    if (isLoading) return;
    setMsg("");

    if (!validateBet()) return;

    try {
      setIsLoading(true);
      resetGame();

      const data = await apiPost("ride_the_bus_start.php", {
        bet: String(Number(bet)),
      });

      applyStartData(data);

      if (typeof data.new_balance === "number") {
        setCoins(data.new_balance);
      } else {
        await loadBalance();
      }
    } catch (error) {
      setMsg(error.message || "Failed to start game");
    } finally {
      setIsLoading(false);
    }
  }

  async function handleGuess(choice) {
    if (isLoading || !gameId || status === "finished") return;
    setMsg("");

    const chosen = choice || selectedChoice;
    if (!chosen) {
      setMsg("Please select an option");
      return;
    }

    try {
      setIsLoading(true);
      setSelectedChoice(chosen);

      const data = await apiPost("ride_the_bus_guess.php", {
        game_id: String(gameId),
        guess: chosen,
      });

      applyGuessData(data);

      if (typeof data.new_balance === "number") {
        setCoins(data.new_balance);
      } else if (String(data.status ?? "") === "finished") {
        await loadBalance();
      }

      setSelectedChoice("");
    } catch (error) {
      setMsg(error.message || "Failed to submit guess");
    } finally {
      setIsLoading(false);
    }
  }

  function getChoicesForRound() {
    if (status === "finished") return [];

    if (round === 1) return ["Red", "Black"];
    if (round === 2) return ["Higher", "Lower"];
    if (round === 3) return ["Inside", "Outside"];
    if (round === 4) return ["Hearts", "Diamonds", "Clubs", "Spades"];
    return [];
  }

  const currentChoices = getChoicesForRound();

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
            <h1 className="page-title">RIDE THE BUS</h1>
            <div className="page-subtitle">
              Survive four card rounds in a row and climb the payout ladder.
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
            <div className="status-pill">Round: {round || "-"}</div>
            <div className="status-pill">Multiplier: {multiplier}x</div>
            <div className="status-pill">
              Status: {status === "idle" ? "Waiting to start" : status}
            </div>
          </div>

          <div className="bus-wrap">
            <div className="game-input-row">
              <input
                className="game-input"
                type="number"
                min="1"
                step="1"
                placeholder="Enter bet"
                value={bet}
                onChange={(e) => setBet(e.target.value)}
                disabled={isLoading || status === "in_progress"}
                aria-label="Bet amount"
              />

              <button
                className="primary-btn"
                onClick={handleStartGame}
                disabled={isLoading || status === "in_progress"}
              >
                {isLoading && status === "idle" ? "STARTING..." : "START GAME"}
              </button>

              <button
                className="ghost-btn"
                onClick={() => {
                  resetGame();
                  setBet("");
                }}
                disabled={isLoading}
              >
                RESET
              </button>
            </div>

            <div className="bus-stage">
              <div className="bus-progress">
                <div className={`bus-step ${round >= 1 ? (status !== "idle" ? "active" : "") : ""} ${round > 1 ? "done" : ""}`}>
                  Red / Black
                </div>
                <div className={`bus-step ${round === 2 ? "active" : ""} ${round > 2 ? "done" : ""}`}>
                  Higher / Lower
                </div>
                <div className={`bus-step ${round === 3 ? "active" : ""} ${round > 3 ? "done" : ""}`}>
                  Inside / Outside
                </div>
                <div className={`bus-step ${round === 4 ? "active" : ""} ${status === "finished" && outcome === "win" ? "done" : ""}`}>
                  Suit Guess
                </div>
              </div>

              <div className="bus-prompt">
                {prompt || "Start a run to begin"}
              </div>

              <div className="bus-card-center">
                {finalCard ? renderCard(finalCard) : card ? renderCard(card) : (
                  <div className="bus-empty-slot">The current card will appear here</div>
                )}
              </div>

              <div className="bus-actions">
                {currentChoices.map((choice) => (
                  <button
                    key={choice}
                    className={`choice-btn bus-choice-btn ${selectedChoice === choice ? "active" : ""}`}
                    onClick={() => handleGuess(choice)}
                    disabled={isLoading || status === "finished"}
                  >
                    {choice.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>

            {(resultText || outcome) && (
              <div
                className={`bus-result-card ${
                  outcome === "win"
                    ? "win"
                    : outcome === "lose"
                      ? "lose"
                      : ""
                }`}
              >
                <div className="bus-result-title">
                  {outcome === "win"
                    ? "Route Cleared"
                    : outcome === "lose"
                      ? "Route Failed"
                      : "Round Update"}
                </div>

                <div className="bus-result-text">{resultText}</div>

                {status === "finished" && (
                  <div className="bus-result-meta">
                    <span>Multiplier: {multiplier}x</span>
                    <span>Payout: {payout}</span>
                  </div>
                )}
              </div>
            )}

            {msg && <div className="alert-box">{msg}</div>}
          </div>
        </div>
      </div>
    </>
  );
}

function renderCard(card) {
  const rank = String(card?.rank ?? "?");
  const suit = String(card?.suit ?? "");
  const suitSymbol = getSuitSymbol(suit);
  const isRed = suit === "Hearts" || suit === "Diamonds";

  return (
    <div className="playing-card">
      <div className={`card-corner top ${isRed ? "card-red" : "card-black"}`}>
        <div className="card-rank">{rank}</div>
        <div className="card-suit">{suitSymbol}</div>
      </div>

      <div className={`card-center ${isRed ? "card-red" : "card-black"}`}>
        {suitSymbol}
      </div>

      <div className={`card-corner bottom ${isRed ? "card-red" : "card-black"}`}>
        <div className="card-rank">{rank}</div>
        <div className="card-suit">{suitSymbol}</div>
      </div>
    </div>
  );
}

function getSuitSymbol(suit) {
  switch (suit) {
    case "Hearts":
      return "♥";
    case "Diamonds":
      return "♦";
    case "Clubs":
      return "♣";
    case "Spades":
      return "♠";
    default:
      return "?";
  }
}