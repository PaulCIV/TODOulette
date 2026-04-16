import { useEffect, useState } from "react";
import defaultAvatar from "../assets/defaultavatar.png";
import "../styles/gambling.css";

export default function GamblingPage() {
  const HOME_URL = "/CSE442/2026-Spring/cse-442k/frontend/sprint2/home/";
  const PROFILE_URL = "/CSE442/2026-Spring/cse-442k/frontend/sprint2/profile/";
  const SHOP_URL = "/CSE442/2026-Spring/cse-442k/frontend/sprint2/shop/";
  const GAMES_URL = "/CSE442/2026-Spring/cse-442k/frontend/Sprint3/games/";
  const BACKEND_BASE = "/CSE442/2026-Spring/cse-442k/backend";

  const [username, setUsername] = useState("User");
  const [coins, setCoins] = useState(0);
  const [avatarPath, setAvatarPath] = useState(defaultAvatar);
  const [menuOpen, setMenuOpen] = useState(false);
  const [msg, setMsg] = useState("");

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

  function goToBlackjack() {
    window.location.href = `${GAMES_URL}?page=blackjack`;
  }

  function goToCoinToss() {
    window.location.href = `${GAMES_URL}?page=cointoss`;
  }

  function goToDoubleOrNothing() {
    window.location.href = `${GAMES_URL}?page=double`;
  }

  function goToRideTheBus() {
    window.location.href = `${GAMES_URL}?page=bus`;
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

  useEffect(() => {
    loadUsernameFromStorage();

    (async () => {
      try {
        setMsg("");
        await Promise.all([loadUserInfo(), loadBalance()]);
      } catch {
        setMsg("Failed to load gambling page");
      }
    })();
  }, []);

  const games = [
    {
      key: "blackjack",
      title: "Blackjack",
      badge: "♠",
      risk: "Medium Risk",
      description:
        "Play against the dealer, hit for more cards, or stand and trust your hand. Strong payouts, clean strategy, classic casino feel.",
      meta: ["Cards", "Hit / Stand", "2x on win"],
      onPlay: goToBlackjack,
    },
    {
      key: "cointoss",
      title: "Coin Toss",
      badge: "🪙",
      risk: "Fast Risk",
      description:
        "Pick Heads or Tails and flip for a quick result. It is the fastest way to double your coins or lose the bet instantly.",
      meta: ["Heads / Tails", "Quick game", "2x on win"],
      onPlay: goToCoinToss,
    },
    {
      key: "double",
      title: "Double or Nothing",
      badge: "✦",
      risk: "High Risk",
      description:
        "Win once, then decide whether to cash out or risk it all again. One of the cleanest high-pressure coin games in the whole lineup.",
      meta: ["Cash Out", "Keep Doubling", "High tension"],
      onPlay: goToDoubleOrNothing,
    },
    {
      key: "bus",
      title: "Ride the Bus",
      badge: "🚌",
      risk: "Progressive Risk",
      description:
        "Survive multiple card guesses in a row to climb the payout ladder. Each correct pick pushes the multiplier higher.",
      meta: ["4 rounds", "Card guesses", "Big payout path"],
      onPlay: goToRideTheBus,
    },
  ];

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
          </div>
        </div>
      </div>

      <div className="divider"></div>

      <div className="page-shell">
        <div className="page-header-row">
          <div>
            <h1 className="page-title">GAMBLING</h1>
            <div className="page-subtitle">
              Choose a game, place a bet, and turn your coins into pressure.
            </div>
          </div>
        </div>

        <div className="panel">
          <div className="status-bar">
            <div className="status-pill">Available Games: {games.length}</div>
            <div className="status-pill">Current Coins: {coins}</div>
          </div>

          <div className="games-grid">
            {games.map((game) => (
              <div className="game-card" key={game.key}>
                <div>
                  <div className="game-card-top">
                    <div>
                      <div className="game-name">{game.title}</div>
                      <div className="game-risk">{game.risk}</div>
                    </div>

                    <div className="game-badge" aria-hidden="true">
                      {game.badge}
                    </div>
                  </div>

                  <div className="game-description">{game.description}</div>

                  <div className="game-meta">
                    {game.meta.map((item) => (
                      <div className="game-meta-pill" key={item}>
                        {item}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="game-card-actions">
                  <button
                    className="primary-btn play-game-btn"
                    onClick={game.onPlay}
                  >
                    PLAY
                  </button>
                </div>
              </div>
            ))}
          </div>

          {msg && <div className="alert-box">{msg}</div>}
        </div>
      </div>
    </>
  );
}