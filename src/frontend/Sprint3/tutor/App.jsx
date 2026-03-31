import React, { useState, useEffect, useRef } from "react";
import avatar from "/default_avatar.png";
 
const TUTORS_PER_PAGE = 5;
const MAX_MESSAGE_WORDS = 200;
 
// Tutor List 
function TutorList({ tutors, onSelectTutor }) {
  const [page, setPage] = useState(1);
  const totalPages = Math.ceil(tutors.length / TUTORS_PER_PAGE);
  const paginated = tutors.slice((page - 1) * TUTORS_PER_PAGE, page * TUTORS_PER_PAGE);
 
  useEffect(() => { setPage(1); }, [tutors]);
 
  if (tutors.length === 0) {
    return (
      <div className="no-tutors">
        <p>No tutors found</p>
      </div>
    );
  }
 
  return (
    <div className="tutor-list-wrapper">
      <div className="tutor-list">
        {paginated.map((tutor) => {
          const displayName = tutor.name || "Unknown";
          return (
            <div className="tutor-card" key={tutor.id}>
              <div className="tutor-info">
                <span className="tutor-name">{displayName}</span>
                <span className="tutor-subject">{tutor.subject}</span>
                <span className="tutor-rating">★ {tutor.rating}</span>
              </div>
              <button className="profile-btn" onClick={() => onSelectTutor(tutor)}>
                Profile
              </button>
            </div>
          );
        })}
      </div>
 
      {totalPages > 1 && (
        <div className="pagination">
          <button
            className="page-btn"
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
          >
            ← Prev
          </button>
          <span className="page-indicator">Page {page} / {totalPages}</span>
          <button
            className="page-btn"
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page === totalPages}
          >
            Next →
          </button>
        </div>
      )}
    </div>
  );
}
 
// Tutor Profile Modal
function TutorProfile({ tutor, onChat, onClose }) {
  const displayName = tutor.name || "Unknown";
  const avatarUrl = tutor.profile_picture ||
    (tutor.pfp_path ? `/CSE442/2026-Spring/cse-442k/pfp_uploads/${tutor.pfp_path}` : null);
 
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose}>✕</button>
        <div className="modal-avatar">
          {avatarUrl
            ? <img src={avatarUrl} alt={displayName} className="modal-avatar-img" />
            : <div className="avatar-circle">{displayName.charAt(0).toUpperCase()}</div>
          }
        </div>
        <h3 className="modal-name">{displayName}</h3>
        <p className="modal-subject">Subject: {tutor.subject}</p>
        <p className="modal-rating">★ {tutor.rating}</p>
        <button className="submit" onClick={() => onChat(tutor)}>Chat</button>
      </div>
    </div>
  );
}
 
// Chat View
function TutorChat({ tutor, currentUser, onBack }) {
  const tutorName = tutor.name || "Tutor";
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef(null);
 
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };
 
  const fetchMessages = async () => {
    try {
      const response = await fetch(
        `/CSE442/2026-Spring/cse-442k/backend/tutor_chat_get.php?tutor_id=${tutor.id}`,
        { credentials: "include" }
      );
      const data = await response.json();
      if (response.ok && data.success) {
        setMessages(data.messages || []);
      } else {
        setError(data.error || data.message || "Could not load chat");
      }
    } catch (err) {
      setError("Failed to connect to server");
    } finally {
      setLoading(false);
    }
  };
 
  useEffect(() => { fetchMessages(); }, [tutor.id]);
  useEffect(() => { scrollToBottom(); }, [messages]);
 
  const countWords = (text) => text.trim().split(/\s+/).filter(Boolean).length;
 
  const handleSend = async () => {
    const trimmed = input.trim();
    if (!trimmed) return;
 
    if (countWords(trimmed) > MAX_MESSAGE_WORDS) {
      setError("Message is too long");
      return;
    }
 
    setError("");
    setSending(true);
 
    try {
      const formData = new FormData();
      formData.append("tutor_id", tutor.id);
      formData.append("message", trimmed);
 
      const response = await fetch(
        "/CSE442/2026-Spring/cse-442k/backend/tutor_chat_send.php",
        { method: "POST", credentials: "include", body: formData }
      );
      const data = await response.json();
 
      if (response.ok && data.success && data.message) {
        setMessages((prev) => [...prev, data.message]);
        setInput("");
      } else {
        setError(data.error || data.message || "Failed to send message");
      }
    } catch (err) {
      setError("Failed to connect to server");
    } finally {
      setSending(false);
    }
  };
 
  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };
 
  return (
    <div className="chat-page">
      <div className="chat-header">
        <button className="back-btn" onClick={onBack}>← Back</button>
        <span className="chat-tutor-name">{tutorName}</span>
      </div>
 
      <div className="chat-messages">
        {loading && <p className="chat-status">Loading...</p>}
        {!loading && messages.length === 0 && (
          <p className="chat-status">No messages yet — start the conversation!</p>
        )}
        {messages.map((msg) => {
          const isMe = msg.sender === currentUser;
          return (
            <div key={msg.id} className={`message-bubble ${isMe ? "mine" : "theirs"}`}>
              <span className="message-sender">{isMe ? "You" : tutorName}</span>
              <span className="message-text">{msg.text}</span>
            </div>
          );
        })}
        <div ref={messagesEndRef} />
      </div>
 
      {error && <p className="chat-error">{error}</p>}
 
      <div className="chat-input-row">
        <input
          className="chat-input"
          type="text"
          placeholder="Type your message..."
          value={input}
          onChange={(e) => { setInput(e.target.value); setError(""); }}
          onKeyDown={handleKeyDown}
          disabled={sending}
        />
        <button
          className="submit send-btn"
          onClick={handleSend}
          disabled={sending || !input.trim()}
        >
          {sending ? "..." : "Send"}
        </button>
      </div>
    </div>
  );
}
 
// Main Tutor Page 
export default function TutorPage() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [user, setUser] = useState(null);
  const [coins, setCoins] = useState(0);
 
  const [searchQuery, setSearchQuery] = useState("");
  const [allTutors, setAllTutors] = useState([]);
  const [displayedTutors, setDisplayedTutors] = useState([]);
  const [loading, setLoading] = useState(true);
 
  const [selectedTutor, setSelectedTutor] = useState(null);
  const [chatTutor, setChatTutor] = useState(null);
 
  useEffect(() => {
    const fetchUser = async () => {
      try {
        const res = await fetch("/CSE442/2026-Spring/cse-442k/backend/get_user_info.php");
        const data = await res.json();
        if (!res.ok || !data.success) {
          window.location.href = "/CSE442/2026-Spring/cse-442k/frontend/sprint2/login/";
          return;
        }
        setUser({
          username: data.data.username,
          profile_picture: "/CSE442/2026-Spring/cse-442k/pfp_uploads/" + data.data.pfp_path,
        });
      } catch (err) {
        console.error("Failed to fetch user");
      }
    };
 
    const fetchCoins = async () => {
      try {
        const res = await fetch("/CSE442/2026-Spring/cse-442k/backend/balance.php");
        const data = await res.json();
        if (data.success) setCoins(data.coins);
      } catch (err) {
        console.error("Failed to fetch coins");
      }
    };
 
    fetchUser();
    fetchCoins();
    fetchAllTutors();
  }, []);
 
  const fetchAllTutors = async () => {
    setLoading(true);
    try {
      const res = await fetch(
        "/CSE442/2026-Spring/cse-442k/backend/tutor_search.php",
        { credentials: "include" }
      );
      const data = await res.json();
      if (data.success) {
        setAllTutors(data.tutors || []);
        setDisplayedTutors(data.tutors || []);
      }
    } catch (err) {
      console.error("Failed to fetch tutors");
    } finally {
      setLoading(false);
    }
  };
 
  const handleSearch = async () => {
    if (!searchQuery.trim()) {
      setDisplayedTutors(allTutors);
      return;
    }
    setLoading(true);
    try {
      const params = new URLSearchParams({ query: searchQuery });
      const res = await fetch(
        `/CSE442/2026-Spring/cse-442k/backend/tutor_search.php?${params}`,
        { credentials: "include" }
      );
      const data = await res.json();
      if (data.success) setDisplayedTutors(data.tutors || []);
    } catch (err) {
      console.error("Search failed");
    } finally {
      setLoading(false);
    }
  };
 
  const handleSearchChange = (e) => {
    const val = e.target.value;
    setSearchQuery(val);
    if (val.trim() === "") setDisplayedTutors(allTutors);
  };
 
  const handleKeyDown = (e) => {
    if (e.key === "Enter") handleSearch();
  };
 
  if (chatTutor) {
    return (
      <div className="page">
        <TutorChat
          tutor={chatTutor}
          currentUser={user?.username}
          onBack={() => setChatTutor(null)}
        />
      </div>
    );
  }
 
  return (
    <div className="page">
 
      {/* ── Navbar ── */}
      <div className="navbar">
        <div className="profile">
          <div className="avatar">
            <img src={user?.profile_picture || avatar} alt="avatar" />
          </div>
          <div className="userblock">
            <div className="username">{user?.username}</div>
            <div className="coins">
              {coins}<span className="coin-dot"></span>
            </div>
          </div>
        </div>
        <div className="logo">
          <span className="part1">Todo</span>
          <span className="part2">ulette</span>
        </div>
        <div className="nav-buttons">
          <button onClick={() => window.location.href = "/CSE442/2026-Spring/cse-442k/frontend/sprint2/home/"}>HOME</button>
          <button onClick={() => window.location.href = "/CSE442/2026-Spring/cse-442k/frontend/sprint2/profile/"}>PROFILE</button>
          <button onClick={() => window.location.href = "/CSE442/2026-Spring/cse-442k/frontend/sprint2/shop/"}>SHOP</button>
        </div>
        <div className="mobile-menu">
          <button className="hamburger" onClick={() => setMenuOpen(!menuOpen)}>☰</button>
          <div className={`dropdown ${menuOpen ? "open" : ""}`}>
            <button onClick={() => window.location.href = "/CSE442/2026-Spring/cse-442k/frontend/sprint2/home/"}>HOME</button>
            <button onClick={() => window.location.href = "/CSE442/2026-Spring/cse-442k/frontend/sprint2/profile/"}>PROFILE</button>
            <button onClick={() => window.location.href = "/CSE442/2026-Spring/cse-442k/frontend/sprint2/shop/"}>SHOP</button>
          </div>
        </div>
      </div>
 
      <div className="divider"></div>
 
      <div className="tutor-header-row">
        <h2>Find a Tutor</h2>
      </div>
 
      {/* ── Search Bar ── */}
      <div className="search-row">
        <input
          className="search-input"
          type="text"
          placeholder="Search by subject..."
          value={searchQuery}
          onChange={handleSearchChange}
          onKeyDown={handleKeyDown}
        />
        <button className="submit search-btn" onClick={handleSearch}>Search</button>
      </div>
 
      {/* ── Results ── */}
      <div className="tutor-section">
        {loading ? (
          <p className="loading-text">Loading tutors...</p>
        ) : (
          <TutorList tutors={displayedTutors} onSelectTutor={setSelectedTutor} />
        )}
      </div>
 
      {/* ── Profile Modal ── */}
      {selectedTutor && (
        <TutorProfile
          tutor={selectedTutor}
          onChat={(tutor) => { setSelectedTutor(null); setChatTutor(tutor); }}
          onClose={() => setSelectedTutor(null)}
        />
      )}
    </div>
  );
}