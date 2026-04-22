import React, { useState, useEffect, useCallback, useRef } from "react";
import wheel from "./assets/roulette wheel.png";
import "./Dashboard.css";
import Pusher from 'pusher-js';

export default function SessionPage() {
  const urlParams = new URLSearchParams(window.location.search);
  const sessionId = urlParams.get('id');
  const pusherRef = useRef(null);
  const pusherSubscribed = useRef(false);

  const lastSeenRef = useRef(Date.now());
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
  const [winner, setWinner] = useState(null);
  const [betPool, setBetPool] = useState(0);

  const [opponentId, setOpponentId] = useState(null);
  const [isDisconnectWin, setIsDisconnectWin] = useState(false);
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
          setBetPool(sessionData.bet_pool);
            //dont linger if sessions already dead
            if (sessionData.session.status === 'finished') {
                    console.log("Session already ended. Redirecting...");
                    window.location.href = "/CSE442/2026-Spring/cse-442k/frontend/sprint2/home"; // or use navigate("/home")
                    return;
                }

          const opId = userData.data.id === sessionData.session.user1_id 
              ? sessionData.session.user2_id 
              : sessionData.session.user1_id;
          setOpponentId(opId);

          if (sessionData.session.status === 'active') {
              lastSeenRef.current = Date.now(); 
             setSessionStatus("active");
             // If game is already active, trigger first spin if needed
            if (sessionData.session.current_task_id) {
              const idx = sessionData.tasks.findIndex(t => t.id === sessionData.session.current_task_id);
              setSelectedIndex(idx);
              setIsLocked(false); // Or check time remaining
            }
          }
        }
      } catch (e) { console.error("Load error", e); }
    };
    fetchSession();
  }, [sessionId]);

  useEffect(() => {
  console.log("Pusher Library Object:", Pusher);

  console.log("user id: ", userId);
  console.log("session id: ", sessionId);
  console.log("subscribed to socket: ", pusherSubscribed.current);
  if (!userId || !sessionId || pusherSubscribed.current) return;

  //debug stuff
  Pusher.logToConsole=true;
  // Initialize Pusher only once
  if (!pusherRef.current) {
    pusherRef.current = new Pusher('c592b4996a488dcbe02a', { 
      cluster: 'us2',
      forceTLS: true 
    });
  }

  const channel = pusherRef.current.subscribe(`session-${sessionId}`);

  pusherSubscribed.current = true;
  console.log(`Subscribed to: session-${sessionId}`);

  channel.bind('player-joined', (data) => {
    console.log("Player joined with pool:", data.bet_pool);
    
    // UPDATE: Sync the pot for Player 1 immediately
    if (data.bet_pool) {
        setBetPool(data.bet_pool);
    }
    console.log("Pusher Event Caught: player-joined", data);
    // RESET the heartbeat clock the moment someone joins
    lastSeenRef.current = Date.now(); 
    
    setSessionStatus("active");

    setTimeout(() => {
        fetch("/CSE442/2026-Spring/cse-442k/backend/session_spin.php", {
            method: "POST", 
            body: new URLSearchParams({ session_id: sessionId })
        });
    }, 5000); // 5 sec delay before first spin to not screw with other player loading
  });

  channel.bind('new-task', (data) => {
      setSpinning(true);
      setSelectedIndex(null);
      
      setTimeout(() => {
        setSpinning(false);
        // Using the functional updater for setTasks or searching tasks list logic here
        // If tasks are static for the session, this findIndex works:
        setTasks(prevTasks => {
            const idx = prevTasks.findIndex(t => t.id === data.task_id);
            setSelectedIndex(idx);
            return prevTasks;
        });
        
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
      

      console.log("Task im checking: ", tasks, "Task to delete: ", data.task_id, "Tasks after: ", tasks.filter(t => t.id !== data.task_id));
      // 2. REMOVE the task from the local list
      setTasks(prevTasks => prevTasks.filter(t => t.id !== String(data.task_id)));
  
      // 3. Reset the wheel/selection for the next round
      setSelectedIndex(null);
      setIsLocked(true);

      // Trigger next spin only on one of them to avoid double spins
      if (data.player_id === userId) {
        fetch("/CSE442/2026-Spring/cse-442k/backend/session_spin.php", {
          method: "POST", 
          body: new URLSearchParams({ session_id: sessionId })
        });
      }
    });

    channel.bind('game-over', (data) => {
      setWinner(data.winner_id === userId ? "You" : "Opponent");
      setSessionStatus("finished");
    });

    channel.bind('heartbeat', (data) => {
        if (data.user_id !== userId) {
            lastSeenRef.current = Date.now(); // Update timestamp when opponent pings
        }
    });

    channel.bind('opponent-quit', (data) => {
        console.log("Opponent Quit Event Data:", data);

        // data.winner_id is the person the BACKEND decided should win
        // data.disconnected_id is the person the BACKEND decided dropped
        
        if (data.winner_id === userId) {
            setWinner("You");
        } else {
            setWinner("Opponent");
        }

        // Set this so the overlay shows the "Opponent Disconnected" alert 
        // ONLY to the person who stayed in the game.
        if (data.disconnected_id !== userId) {
            setIsDisconnectWin(true);
        } else {
            // If I am the one who disconnected, I shouldn't see the "Opponent Disconnected" alert
            setIsDisconnectWin(false); 
        }

        setSessionStatus("finished");
    });


    // C. Add this inside your existing Pusher useEffect channel binding section:
    channel.bind('incoming-msg', (data) => {
      // data contains: username, message, user_id, timestamp
      setMessages(prev => [...prev, data]);
    });

    //const handleQuit = () => {
    //  navigator.sendBeacon("/CSE442/2026-Spring/cse-442k/backend/handle_disconnect.php", new URLSearchParams({ session_id: sessionId }));
    //};
    //window.addEventListener("beforeunload", handleQuit);

  return () => {
    console.log("Cleaning up Pusher...");
    //window.removeEventListener("beforeunload", handleQuit);
    channel.unbind_all();
    pusherRef.current.unsubscribe(`session-${sessionId}`);
    pusherSubscribed.current = false;
  };
}, [userId, sessionId]); // DON'T put sessionStatus here, or it will unsubscribe the moment it works

  useEffect(() => {
    if (sessionStatus !== "finished") return;
    setTimeout(() => {
          window.location.href = "/CSE442/2026-Spring/cse-442k/frontend/sprint2/home";
          return;
    }, 5000); // 5 sec delay before first spin to not screw with other player loading
  }, [sessionStatus]);

const [shakeIndex, setShakeIndex] = useState(null);

const completeTask = async (index) => {
  // If user clicks a locked task OR the wrong task
  if (isLocked || selectedIndex !== index) {
    setShakeIndex(index);
    setTimeout(() => setShakeIndex(null), 500); // Reset after animation
    return;
  }
  
  // If valid, proceed with backend call
  await fetch("/CSE442/2026-Spring/cse-442k/backend/session_complete_task.php", {
    method: "POST",
    body: new URLSearchParams({ session_id: sessionId })
  });
};

// ... existing imports
const chatEndRef = useRef(null);

// Inside SessionPage component:
const [messages, setMessages] = useState([]);
const [currentMsg, setCurrentMsg] = useState("");

// A. Initial Chat Fetch
useEffect(() => {
  const loadChat = async () => {
    const res = await fetch(`/CSE442/2026-Spring/cse-442k/backend/session_get_chat.php?session_id=${sessionId}`);
    const data = await res.json();
    if (data.success) setMessages(data.messages);
  };
  if (sessionId) loadChat();
}, [sessionId]);

// B. Auto-scroll to bottom when new messages arrive
useEffect(() => {
  chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
}, [messages]);


// D. Corrected sendChat to match your new backend filename
const sendChat = async (e) => {
  if (e) e.preventDefault();
  if (!currentMsg.trim()) return;

  await fetch("/CSE442/2026-Spring/cse-442k/backend/session_send_chat.php", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ 
      session_id: sessionId, 
      message: currentMsg 
    })
  });
  setCurrentMsg("");
};


//handle opponent disconnect
useEffect(() => {
if ((sessionStatus !== "active" && sessionStatus !== "waiting") || !sessionId) return;

const interval = setInterval(() => {
    // 1. Send my heartbeat
    fetch("/CSE442/2026-Spring/cse-442k/backend/session_ping.php", {
        method: "POST",
        body: new URLSearchParams({ session_id: sessionId })
    });

// 2. ONLY check for opponent timeout if the game has actually started
        if (sessionStatus === "active" && opponentId) {
            const secondsSinceLastSeen = (Date.now() - lastSeenRef.current) / 1000;
            
            // We only care if they "disappear" after the game is active
            if (secondsSinceLastSeen > 20) {
                console.log("Opponent timed out during active play.");
                fetch("/CSE442/2026-Spring/cse-442k/backend/handle_disconnect.php", {
                    method: "POST",
                    body: new URLSearchParams({ 
                        session_id: sessionId, 
                        disconnected_id: opponentId 
                    })
                });
                clearInterval(interval);
            }
        }
    }, 3000);

return () => clearInterval(interval);
}, [sessionStatus, userId, sessionId, opponentId]);


  if (!user) return null;

  return (
    <div className="landing session-page">
      {sessionStatus === "waiting" && (
        <div className="overlay"><h1>Waiting for friend to join...</h1></div>
      )}
      
      {sessionStatus === "finished" && (
        <div className="overlay">
          <div className="modal-box">
          <h1>Game Over!</h1>
          {isDisconnectWin && (
            <p style={{ color: '#000000', fontWeight: 'bold', fontSize: '1.2rem' }}>
              Opponent Disconnected!
            </p>
          )}
          <p style={{color: '#28a745', fontWeight: 'bold', fontSize: '1.3rem'}}>
            Pot Awarded: {betPool} Coins
          </p>
          <p style={{color: '#000000', fontSize: '1.5rem', marginBottom: '10px'}}>
            {winner} {winner === "You" ? "Win" : "Wins"}!
          </p>
          <p style={{color: '#000000', fontStyle: 'italic'}}>
            You will now be redirected to the homepage...
          </p>
          </div>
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

      <div className="dashboard">
  {/* Wrap both the pot and the wheel in one vertical container */}
        <div className="wheel-section"> 
          <div className="pot-display">
            <span className="pot-label">TOTAL POT:</span>
            <span className="pot-value">💰 {betPool}</span>
          </div>
          
          <div className="roulette">
            <img src={wheel} alt="Wheel" className={`wheel-image ${spinning ? "spinning" : ""}`} />
          </div>
        </div>

          <div className="tasks">
            {tasks.map((task, index) => (
              <button
                key={task.id}
                className={`task 
                  ${selectedIndex === index ? "selected" : ""} 
                  ${isLocked ? "locked" : ""} 
                  ${shakeIndex === index ? "task-shake" : ""}`
                }
                onClick={() => completeTask(index)}
    // Note: We removed the 'disabled' attribute so the click event actually fires 
    // to trigger the shake animation, even when locked.
              >
              {task.title}
            </button>
          ))}
          </div>
          <div className="chat-container">
          <div className="chat-messages">
            {messages.map((msg, idx) => (
              <div key={idx} className={`message-wrapper ${msg.user_id == userId ? "me" : "them"}`}>
                <span className="msg-user">{msg.username}</span>
                <div className="message-bubble">
                  {msg.message}
                  <span className="msg-time">{msg.time}</span>
                </div>
              </div>
            ))}
            <div ref={chatEndRef} />
          </div>
          
          <form className="chat-input" onSubmit={sendChat}>
            <input 
              type="text" 
              placeholder="Type a message..." 
              value={currentMsg}
              onChange={(e) => setCurrentMsg(e.target.value)}
              maxLength={200} // Limits the characters the user can type
              onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
            />
            <button type="submit">Send</button>
          </form>
          </div>
      </div>
    </div>
  );
}
