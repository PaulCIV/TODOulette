import React, { useState, useEffect, useCallback, useRef } from "react";
import wheel from "./assets/roulette wheel.png";
import "./Dashboard.css";
import Pusher from 'pusher-js';

export default function SessionPage() {
  const urlParams = new URLSearchParams(window.location.search);
  const sessionId = urlParams.get('id');

  // Existing State
  const [tasks, setTasks] = useState([]);
  const [spinning, setSpinning] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(null);
  const [coins, setCoins] = useState(0);
  const [avatarPath, setAvatarPath] = useState("");
  const [user, setUser] = useState(null);
  const [userId, setUserId] = useState(null);

  // New Race State
  const [sessionStatus, setSessionStatus] = useState("waiting"); // waiting, active, finished
  const [isLocked, setIsLocked] = useState(true);
  const [scores, setScores] = useState({ me: 0, opponent: 0 });
  const [messages, setMessages] = useState([]);
  const [currentMsg, setCurrentMsg] = useState("");
  const [winner, setWinner] = useState(null);

  // 1. Initial Data Fetch & Verification
  useEffect(() => {
    const fetchSession = async () => {
      try {
        const [userRes, sessionRes] = await Promise.all([
          fetch("/CSE442/2026-Spring/cse-442k/backend/get_user_info.php"),
          fetch(`/CSE442/2026-Spring/cse-442k/backend/get_session_data.php?id=${sessionId}`)
        ]);

        const userData = await userRes.json();
        const sessionData = await sessionRes.json();

        if (!userData.success) {
          window.location.href = "/CSE442/2026-Spring/cse-442k/frontend/sprint2/login";
          return;
        }

        setUserId(userData.data.id);
        setUser(userData.data.username);
        setAvatarPath("/CSE442/2026-Spring/cse-442k/pfp_uploads/" + userData.data.pfp_path);

        if (sessionData.success) {
          setTasks(sessionData.tasks);
          if (sessionData.session.status === 'active') {
             setSessionStatus("active");
             // If game is already active, trigger first spin if needed
          }
        }
      } catch (e) { console.error("Load error", e); }
    };
    fetchSession();
  }, [sessionId]);

  // 2. Pusher Real-time Integration
  useEffect(() => {
    if (!userId || !sessionId) return;

    const pusher = new Pusher('c592b4996a488dcbe02a', { cluster: 'us2' });
    const channel = pusher.subscribe(`session-${sessionId}`);

    channel.bind('player-joined', () => {
      setSessionStatus("active");
      // Trigger the first spin via backend
      fetch("/CSE442/2026-Spring/cse-442k/backend/session_spin.php", {
        method: "POST", 
        body: new URLSearchParams({ session_id: sessionId })
      });
    });

    channel.bind('new-task', (data) => {
      setSpinning(true);
      setSelectedIndex(null);
      
      // Animation delay
      setTimeout(() => {
        setSpinning(false);
        const idx = tasks.findIndex(t => t.id === data.task_id);
        setSelectedIndex(idx);
        
        // Handle the 1-minute lock
        const now = Math.floor(Date.now() / 1000);
        const delay = (data.unlock_at - now) * 1000;
        setIsLocked(true);
        setTimeout(() => setIsLocked(false), Math.max(0, delay));
      }, 2000);
    });

    channel.bind('score-update', (data) => {
      setScores(prev => ({
        me: data.player_id === userId ? prev.me + 1 : prev.me,
        opponent: data.player_id !== userId ? prev.opponent + 1 : prev.opponent
      }));
      // Request next spin
      fetch("/CSE442/2026-Spring/cse-442k/backend/session_spin.php", {
        method: "POST", 
        body: new URLSearchParams({ session_id: sessionId })
      });
    });

    channel.bind('incoming-msg', (data) => {
      setMessages(prev => [...prev, data]);
    });

    channel.bind('opponent-quit', (data) => {
      setWinner(data.winner_id === userId ? "You" : "Opponent");
      setSessionStatus("finished");
    });

    // Handle Disconnects
    const handleQuit = () => {
      navigator.sendBeacon("/CSE442/2026-Spring/cse-442k/backend/handle_disconnect.php", new URLSearchParams({ session_id: sessionId }));
    };
    window.addEventListener("beforeunload", handleQuit);

    return () => {
      window.removeEventListener("beforeunload", handleQuit);
      pusher.unsubscribe(`session-${sessionId}`);
    };
  }, [userId, sessionId, tasks]);

  const completeTask = async (index) => {
    if (isLocked || selectedIndex !== index) return;
    
    await fetch("/CSE442/2026-Spring/cse-442k/backend/session_complete_task.php", {
      method: "POST",
      body: new URLSearchParams({ session_id: sessionId })
    });
  };

  const sendChat = () => {
    if (!currentMsg.trim()) return;
    fetch("/CSE442/2026-Spring/cse-442k/backend/send_chat.php", {
      method: "POST",
      body: new URLSearchParams({ session_id: sessionId, message: currentMsg, username: user })
    });
    setCurrentMsg("");
  };

  if (!user) return null;

  return (
    <div className="landing session-page">
      {sessionStatus === "waiting" && (
        <div className="overlay"><h1>Waiting for friend to join...</h1></div>
      )}
      
      {sessionStatus === "finished" && (
        <div className="overlay">
          <h1>Game Over! {winner} Wins!</h1>
          <button onClick={() => window.location.href="/CSE442/2026-Spring/cse-442k/frontend/sprint2/home/"}>Return Home</button>
        </div>
      )}

      <header className="navbar">
        <div className="profile">
          <div className="avatar" style={{ backgroundImage: `url(${avatarPath})` }}></div>
          <div className="userblock">
            <div className="username">{user}</div>
            <div className="score-display">Score: {scores.me} - {scores.opponent}</div>
          </div>
        </div>
        <h1 className="logo"><span className="part1">Todo</span><span className="part2">ulette</span></h1>
      </header>

      <div className="session-layout">
        <div className="game-container">
          <div className="roulette">
            <img src={wheel} alt="Wheel" className={`wheel-image ${spinning ? "spinning" : ""}`} />
          </div>

          <div className="tasks">
            {tasks.map((task, index) => (
              <button
                key={task.id}
                className={`task ${selectedIndex === index ? "selected" : ""} ${isLocked ? "locked" : ""}`}
                onClick={() => completeTask(index)}
                disabled={isLocked || selectedIndex !== index}
              >
                {task.title}
              </button>
            ))}
          </div>
        </div>

        <div className="chat-box">
          <h3>Live Chat</h3>
          <div className="messages">
            {messages.map((m, i) => (
              <div key={i}><b>{m.username}:</b> {m.message}</div>
            ))}
          </div>
          <div className="chat-input">
            <input value={currentMsg} onChange={(e) => setCurrentMsg(e.target.value)} placeholder="Type a message..." />
            <button onClick={sendChat}>Send</button>
          </div>
        </div>
      </div>
    </div>
  );
}
