import { useEffect, useMemo, useState } from "react";
import defaultAvatar from "./assets/defaultavatar.png";
import "./Profile.css";

function BadgeItem({ badge }) {
  return (
    <div className="badgeItem">
      <div
        className="badgeIcon"
        tabIndex={0}
        aria-label={`${badge.name}: ${badge.desc}`}
      >
        ★
      </div>

      <div className="badgeTooltip">
        <div className="badgeTooltipTitle">{badge.name}</div>
        <div className="badgeTooltipDesc">{badge.desc}</div>
      </div>
    </div>
  );
}

export default function ProfilePage() {
  const HOME_URL = "/CSE442/2026-Spring/cse-442k/frontend/sprint2/home/";
  const OLD_PROFILE_URL = "/CSE442/2026-Spring/cse-442k/frontend/sprint2/profile/";
  const PROFILE_URL = "/CSE442/2026-Spring/cse-442k/frontend/sprint3/profile/";
  const SHOP_URL = "/CSE442/2026-Spring/cse-442k/frontend/sprint2/shop/";
  const FRIENDS_URL = "/CSE442/2026-Spring/cse-442k/frontend/Sprint3/friends/";
  const VENT_URL = "/CSE442/2026-Spring/cse-442k/frontend/sprint2/vent/";
  const TUTOR_URL = "/CSE442/2026-Spring/cse-442k/frontend/Sprint3/tutorStudentView/";

  const BACKEND_BASE = "/CSE442/2026-Spring/cse-442k/backend";

  const [username, setUsername] = useState("User");
  const [coins, setCoins] = useState(0);
  const [avatarPath, setAvatarPath] = useState(defaultAvatar);
  const [badges, setBadges] = useState([]);
  const [menuOpen, setMenuOpen] = useState(false);
  const [loadingBadges, setLoadingBadges] = useState(true);

  function go(url) {
    window.location.href = url;
  }

  const avatarUrl = useMemo(() => {
    if (!avatarPath || avatarPath === defaultAvatar) return defaultAvatar;
    return avatarPath;
  }, [avatarPath]);

  async function loadUserInfo() {
    try {
      const response = await fetch(`${BACKEND_BASE}/get_user_info.php`, {
        method: "GET",
        credentials: "include",
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok || !data.success) {
        return;
      }

      const name = data?.data?.username;
      const pfpPath = data?.data?.pfp_path;

      if (name) {
        setUsername(name);
      }

      if (pfpPath && String(pfpPath).trim() !== "") {
        setAvatarPath(`/CSE442/2026-Spring/cse-442k/pfp_uploads/${pfpPath}`);
      }
    } catch (error) {
      console.error("Error fetching user info:", error);
    }
  }

  async function loadBalance() {
    try {
      const response = await fetch(`${BACKEND_BASE}/balance.php`, {
        method: "GET",
        credentials: "include",
      });

      const data = await response.json().catch(() => ({}));

      if (response.ok && typeof data.coins === "number") {
        setCoins(data.coins);
      }
    } catch (error) {
      console.error("Error fetching balance:", error);
    }
  }

  async function loadBadges() {
    setLoadingBadges(true);

    try {
      const response = await fetch(`${BACKEND_BASE}/get_badges.php`, {
        method: "GET",
        credentials: "include",
      });

      const data = await response.json().catch(() => ({}));

      if (response.ok && Array.isArray(data.badges)) {
        setBadges(data.badges);
      } else {
        setBadges([]);
      }
    } catch (error) {
      console.error("Error fetching badges:", error);
      setBadges([]);
    } finally {
      setLoadingBadges(false);
    }
  }

  useEffect(() => {
    function handleResize() {
      if (window.innerWidth > 820) {
        setMenuOpen(false);
      }
    }

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  useEffect(() => {
    (async () => {
      await Promise.all([loadUserInfo(), loadBalance(), loadBadges()]);
    })();
  }, []);

  return (
    <>
      <div className="navbar">
        <div className="profile">
          <div
            className="avatar"
            style={{
              backgroundImage: `url(${avatarUrl || defaultAvatar})`,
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
              go(FRIENDS_URL);
            }}
          >
            FRIENDS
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
              go(VENT_URL);
            }}
          >
            VENT
          </button>

          <button
            onClick={() => {
              setMenuOpen(false);
              go(TUTOR_URL);
            }}
          >
            TUTOR
          </button>
        </div>
      </div>

      <div className="divider"></div>

      <div className="profileContainer">
        <div className="profilePanel">
          <div className="profileHero">
            <div
              className="profileHeroAvatar"
              style={{
                backgroundImage: `url(${avatarUrl || defaultAvatar})`,
              }}
            ></div>

            <div className="profileHeroText">
              <div className="profileEyebrow">PROFILE</div>
              <h1 className="profileTitle">{username}</h1>
              <p className="profileSubtitle">
                Your account, achievements, and progress.
              </p>

              <div className="profilePageActions">
                <button
                  className="oldProfileButton"
                  onClick={() => go(OLD_PROFILE_URL)}
                >
                  PROFILE SETTINGS
                </button>
              </div>
            </div>
          </div>

          <div className="badgesBlock">
            <div className="badgesHeader">
              <h2 className="badgesTitle">BADGES</h2>
              <p className="badgesSubtitle">
                Hover over a badge to view its details.
              </p>
            </div>

            {loadingBadges ? (
              <div className="badgesEmpty">Loading badges...</div>
            ) : badges.length === 0 ? (
              <div className="badgesEmpty">
                No badges yet. Complete tasks to earn some.
              </div>
            ) : (
              <div className="badgesGrid">
                {badges.map((badge, index) => (
                  <BadgeItem key={badge.id ?? index} badge={badge} />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}