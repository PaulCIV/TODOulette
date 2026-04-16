import { useEffect, useState } from "react";
import defaultAvatar from "../assets/defaultavatar.png";
import "../styles/blackjack.css";

export default function BlackjackPage() {
  const HOME_URL = "/CSE442/2026-Spring/cse-442k/frontend/sprint2/home/";
  const PROFILE_URL = "/CSE442/2026-Spring/cse-442k/frontend/sprint2/profile/";
  const SHOP_URL = "/CSE442/2026-Spring/cse-442k/frontend/sprint2/shop/";
  const GAMES_URL = "/CSE442/2026-Spring/cse-442k/frontend/Sprint3/games/index.html";
  const BACKEND_BASE = "/CSE442/2026-Spring/cse-442k/backend";

  const [username, setUsername] = useState("User");
  const [coins, setCoins] = useState(0);
  const [avatarPath, setAvatarPath] = useState(defaultAvatar);
  const [menuOpen, setMenuOpen] = useState(false);

  const [bet, setBet] = useState("");
  const [msg, setMsg] = useState("");

  const [gameId, setGameId] = useState(null);
  const [playerCards, setPlayerCards] = useState([]);
  const [dealerCards, setDealerCards] = useState([]);
  const [playerTotal, setPlayerTotal] = useState(0);
  const [dealerVisibleTotal, setDealerVisibleTotal] = useState(0);
  const [dealerTotal, setDealerTotal] = useState(0);
  const [status, setStatus] = useState("idle");
  const [outcome, setOutcome] = useState("");
  const [payout, setPayout] = useState(0);
  const [resultText, setResultText] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    function handleResize() {
      if (window.innerWidth > 820) setMenuOpen(false);
    }
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  useEffect(() => {
    loadUsernameFromStorage();
    loadUserInfo();
    loadBalance();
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
      if (parsed?.username) setUsername(parsed.username);
    } catch {}
  }

  async function loadUserInfo() {
    try {
      const res = await fetch(`${BACKEND_BASE}/get_user_info.php`, {
        method: "GET",
        credentials: "include",
      });
      const data = await res.json().catch(() => ({}));
      const root = data?.data || data;

      if (root?.username) setUsername(String(root.username));
      if (typeof root?.coins === "number") setCoins(root.coins);

      const pfp = root?.pfp_path || root?.user?.pfp_path;
      if (pfp && String(pfp).trim() !== "") {
        setAvatarPath(`/CSE442/2026-Spring/cse-442k/pfp_uploads/${String(pfp).trim()}`);
      }
    } catch {}
  }

  async function loadBalance() {
    try {
      const res = await fetch(`${BACKEND_BASE}/balance.php`, {
        method: "GET",
        credentials: "include",
      });
      const data = await res.json().catch(() => ({}));
      if (typeof data?.coins === "number") setCoins(data.coins);
    } catch {}
  }

  async function apiPost(path, fields) {
    const form = new FormData();
    Object.entries(fields).forEach(([k, v]) => form.append(k, v));

    const res = await fetch(`${BACKEND_BASE}/${path}`, {
      method: "POST",
      credentials: "include",
      body: form,
    });

    const text = await res.text();
    let data = {};
    try {
      data = JSON.parse(text);
    } catch {
      throw new Error(text || `Request failed (${res.status})`);
    }

    if (!res.ok) {
      throw new Error(data.error || data.message || `Request failed (${res.status})`);
    }

    return data;
  }

  function resetGame() {
    setGameId(null);
    setPlayerCards([]);
    setDealerCards([]);
    setPlayerTotal(0);
    setDealerVisibleTotal(0);
    setDealerTotal(0);
    setStatus("idle");
    setOutcome("");
    setPayout(0);
    setResultText("");
    setMsg("");
  }

  function normalize(raw) {
    const d = raw?.data || raw;
    return {
      success: raw?.success ?? d?.success ?? true,
      gameId: d?.game_id ?? d?.gameId ?? null,
      playerCards: Array.isArray(d?.player_cards)
        ? d.player_cards
        : Array.isArray(d?.playerCards)
          ? d.playerCards
          : [],
      dealerCards: Array.isArray(d?.dealer_cards)
        ? d.dealer_cards
        : Array.isArray(d?.dealerCards)
          ? d.dealerCards
          : [],
      playerTotal: Number(d?.player_total ?? d?.playerTotal ?? 0),
      dealerVisibleTotal: Number(d?.dealer_visible_total ?? d?.dealerVisibleTotal ?? 0),
      dealerTotal: Number(d?.dealer_total ?? d?.dealerTotal ?? 0),
      outcome: String(d?.outcome ?? ""),
      payout: Number(d?.payout ?? 0),
      newBalance: d?.new_balance ?? d?.newBalance,
      status: String(d?.status ?? "in_progress"),
      error: raw?.error || d?.error || "",
    };
  }

  async function handleStart() {
    if (loading) return;
    setMsg("");

    if (!bet || Number(bet) <= 0) {
      setMsg("Please enter a valid bet");
      return;
    }

    try {
      setLoading(true);
      resetGame();

      const data = normalize(
        await apiPost("blackjack_start.php", {
          bet: String(Number(bet)),
        })
      );

      if (!data.success) throw new Error(data.error || "Failed to start game");

      setGameId(data.gameId);
      setPlayerCards(data.playerCards);
      setDealerCards(data.dealerCards);
      setPlayerTotal(data.playerTotal);
      setDealerVisibleTotal(data.dealerVisibleTotal);
      setStatus(data.status);

      if (typeof data.newBalance === "number") setCoins(data.newBalance);
    } catch (error) {
      setMsg(error.message || "Failed to start game");
    } finally {
      setLoading(false);
    }
  }

  async function handleHit() {
    if (loading || !gameId || status === "finished") return;

    try {
      setLoading(true);
      setMsg("");

      const data = normalize(
        await apiPost("blackjack_hit.php", {
          game_id: String(gameId),
        })
      );

      if (data.playerCards.length) setPlayerCards(data.playerCards);
      if (data.dealerCards.length) setDealerCards(data.dealerCards);
      setPlayerTotal(data.playerTotal);

      if (data.status === "finished" || data.outcome) {
        setStatus("finished");
        setOutcome(data.outcome);
        setPayout(data.payout);
        setDealerTotal(data.dealerTotal);

        if (data.outcome === "lose") setResultText("Bust. You lose this round.");
        else if (data.outcome === "win") setResultText(`You win. Payout: ${data.payout}`);
        else if (data.outcome === "push") setResultText(`Push. Payout: ${data.payout}`);
      } else {
        setStatus(data.status);
      }

      if (typeof data.newBalance === "number") setCoins(data.newBalance);
    } catch (error) {
      setMsg(error.message || "Failed to hit");
    } finally {
      setLoading(false);
    }
  }

  async function handleStand() {
    if (loading || !gameId || status === "finished") return;

    try {
      setLoading(true);
      setMsg("");

      const data = normalize(
        await apiPost("blackjack_stand.php", {
          game_id: String(gameId),
        })
      );

      if (data.playerCards.length) setPlayerCards(data.playerCards);
      if (data.dealerCards.length) setDealerCards(data.dealerCards);
      setPlayerTotal(data.playerTotal);
      setDealerTotal(data.dealerTotal);
      setOutcome(data.outcome);
      setPayout(data.payout);
      setStatus("finished");

      if (data.outcome === "win") setResultText(`You win. Payout: ${data.payout}`);
      else if (data.outcome === "push") setResultText(`Push. Your bet is returned: ${data.payout}`);
      else setResultText("You lose this round.");

      if (typeof data.newBalance === "number") setCoins(data.newBalance);
    } catch (error) {
      setMsg(error.message || "Failed to stand");
    } finally {
      setLoading(false);
    }
  }

  const started = status !== "idle";
  const finished = status === "finished";

  return (
    <>
      <div className="navbar">
        <div className="profile">
          <div
            className="avatar"
            style={{ backgroundImage: `url(${avatarPath || defaultAvatar})` }}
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
            <button onClick={() => { setMenuOpen(false); go(HOME_URL); }}>HOME</button>
            <button onClick={() => { setMenuOpen(false); go(PROFILE_URL); }}>PROFILE</button>
            <button onClick={() => { setMenuOpen(false); go(SHOP_URL); }}>SHOP</button>
            <button onClick={() => { setMenuOpen(false); goToHub(); }}>GAMBLING</button>
          </div>
        </div>
      </div>

      <div className="divider"></div>

      <div className="page-shell">
        <div className="page-header-row">
          <div>
            <h1 className="page-title">BLACKJACK</h1>
            <div className="page-subtitle">
              Beat the dealer, hold your nerve, and keep your hand alive.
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
            <div className="status-pill">Player Total: {playerTotal}</div>
            <div className="status-pill">
              Dealer Total: {finished ? dealerTotal : dealerVisibleTotal}
            </div>
          </div>

          <div className="blackjack-layout">
            <div className="game-input-row">
              <input
                className="game-input"
                type="number"
                min="1"
                step="1"
                placeholder="Enter bet"
                value={bet}
                onChange={(e) => setBet(e.target.value)}
                disabled={loading || started}
              />

              <button
                className="primary-btn"
                onClick={handleStart}
                disabled={loading || started}
              >
                START GAME
              </button>

              <button
                className="ghost-btn"
                onClick={resetGame}
                disabled={loading}
              >
                RESET
              </button>
            </div>

            <div className="blackjack-board">
              <div className="table-ring"></div>

              <div className="blackjack-zone">
                <div className="blackjack-zone-title">Dealer</div>
                <div className="cards-row">
                  {dealerCards.length > 0 ? (
                    dealerCards.map((card, index) => renderCard(card, index))
                  ) : (
                    <div className="empty-table-slot">Dealer cards will appear here</div>
                  )}
                </div>
                <div className="blackjack-total">
                  Total: {finished ? dealerTotal : dealerVisibleTotal}
                </div>
              </div>

              <div className="table-divider-line"></div>

              <div className="blackjack-zone">
                <div className="blackjack-zone-title">Player</div>
                <div className="cards-row">
                  {playerCards.length > 0 ? (
                    playerCards.map((card, index) => renderCard(card, index))
                  ) : (
                    <div className="empty-table-slot">Your hand will appear here</div>
                  )}
                </div>
                <div className="blackjack-total">Total: {playerTotal}</div>
              </div>

              <div className="blackjack-actions">
                <button
                  className="primary-btn blackjack-action-btn"
                  onClick={handleHit}
                  disabled={loading || !started || finished}
                >
                  HIT
                </button>

                <button
                  className="secondary-btn blackjack-action-btn"
                  onClick={handleStand}
                  disabled={loading || !started || finished}
                >
                  STAND
                </button>
              </div>
            </div>

            {(resultText || outcome) && (
              <div
                className={`blackjack-result-card ${
                  outcome === "win"
                    ? "win"
                    : outcome === "lose"
                      ? "lose"
                      : outcome === "push"
                        ? "push"
                        : ""
                }`}
              >
                <div className="blackjack-result-title">
                  {outcome === "win"
                    ? "You Win"
                    : outcome === "lose"
                      ? "You Lose"
                      : outcome === "push"
                        ? "Push"
                        : "Round Complete"}
                </div>

                <div className="blackjack-result-text">{resultText}</div>

                {finished && (
                  <div className="blackjack-result-meta">
                    <span>Player: {playerTotal}</span>
                    <span>Dealer: {dealerTotal}</span>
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

function renderCard(card, index) {
  const rank = String(card?.rank ?? "?");
  const suit = String(card?.suit ?? "");
  const hidden = rank.toLowerCase() === "hidden" || suit === "";
  const symbol = getSuitSymbol(suit);
  const isRed = suit === "Hearts" || suit === "Diamonds";

  if (hidden) {
    return (
      <div className="playing-card hidden" key={`hidden-${index}`}>
        <div className="card-center">?</div>
      </div>
    );
  }

  return (
    <div className="playing-card" key={`${rank}-${suit}-${index}`}>
      <div className={`card-corner top ${isRed ? "card-red" : "card-black"}`}>
        <div className="card-rank">{rank}</div>
        <div className="card-suit">{symbol}</div>
      </div>

      <div className={`card-center ${isRed ? "card-red" : "card-black"}`}>
        {symbol}
      </div>

      <div className={`card-corner bottom ${isRed ? "card-red" : "card-black"}`}>
        <div className="card-rank">{rank}</div>
        <div className="card-suit">{symbol}</div>
      </div>
    </div>
  );
}

function getSuitSymbol(suit) {
  switch (suit) {
    case "Hearts": return "♥";
    case "Diamonds": return "♦";
    case "Clubs": return "♣";
    case "Spades": return "♠";
    default: return "?";
  }
}