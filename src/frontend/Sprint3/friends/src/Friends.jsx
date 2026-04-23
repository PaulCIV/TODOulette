import React, { useState, useEffect } from "react";
//import assets here

export default function Friends() {
    const [user, setUser] = useState(null);
    const [searchQuery, setSearchQuery] = useState("");
    const [friendRequests, setFriendRequests] = useState([]);
    const [friendsList, setFriendsList] = useState([]);
    const [statusMessage, setStatusMessage] = useState("");
    const [isError, setIsError] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [profileData, setProfileData] = useState(null);

  const [menuOpen, setMenuOpen] = useState(false);
  const [coins, setCoins] = useState(0);
  const [avatarPath, setAvatarPath] = useState("");

    const [betSession, setBetSession] = useState(null); // { type: 'invite'|'join', id: string, username: string }
    const [betAmount, setBetAmount] = useState("");

  useEffect(() => {
    const fetchAllData = async () => {
      try {

        const [userRes, coinsRes] = await Promise.all([
          fetch("/CSE442/2026-Spring/cse-442k/backend/get_user_info.php"),
          fetch("/CSE442/2026-Spring/cse-442k/backend/balance.php"),
        ]);

        const userData = await userRes.json();
        const coinData = await coinsRes.json();

        if (!userData.success) {
          window.location.href =
            "/CSE442/2026-Spring/cse-442k/frontend/sprint2/login";
          return;
        }

        setUser(userData.data.username);
        setAvatarPath(
          "/CSE442/2026-Spring/cse-442k/pfp_uploads/" + userData.data.pfp_path
        );

        if (coinData.success) {
          setCoins(coinData.coins);
        }

      } catch (error) {
        console.error("Dashboard load error:", error);
      }
    };

    fetchAllData();
  }, []);

const submitBet = () => {
    const amount = parseInt(betAmount);
    if (isNaN(amount) || amount < 0) {
        alert("Please enter a valid number.");
        return;
    }
    if (amount > coins) {
        alert("You don't have enough coins!");
        return;
    }

    if (betSession.type === 'invite') {
        handleInvite(betSession.id, amount);
    } else {
        handleJoin(betSession.id, amount);
    }
    setBetSession(null); // Close modal
    setBetAmount("");
};

const handleInvite = async (friendId, bet) => {
        if (isLoading) return;
        setIsLoading(true);
        try {
            const response = await fetch("/CSE442/2026-Spring/cse-442k/backend/session_start_bet.php", {
                method: "POST",
                headers: { "Content-Type": "application/x-www-form-urlencoded" },
                body: new URLSearchParams({ friend_id: friendId, bet: bet})
            });
            const data = await response.json();

            if (data.success) {
                // Redirect to the session page we just created
                window.location.href = `/CSE442/2026-Spring/cse-442k/frontend/session/?id=${data.session_id}`;
            } else {
                setIsError(true);
                setStatusMessage(data.error || "Failed to create session");
            }
        } catch (err) {
            console.error("Invite error:", err);
        } finally {
            setIsLoading(false);
        }
    };

    const handleJoin = async (sessionId, bet) => {
    if (isLoading) return;
    setIsLoading(true);

    try {
        // 1. Tell the backend we are officially joining
        const response = await fetch("/CSE442/2026-Spring/cse-442k/backend/session_join_bet.php", {
            method: "POST",
            headers: { "Content-Type": "application/x-www-form-urlencoded" },
            body: new URLSearchParams({ session_id: sessionId, bet: bet })
        });

        const data = await response.json();

        if (data.success) {
            // 2. Only redirect once the backend confirms status is 'active'
            // and the Pusher 'player-joined' event has been fired to User 1
            window.location.href = `/CSE442/2026-Spring/cse-442k/frontend/session/?id=${sessionId}`;
        } else {
            setIsError(true);
            setStatusMessage(data.error || "Could not join session.");
        }
    } catch (err) {
        console.error("Join error:", err);
        setIsError(true);
        setStatusMessage("Network error while joining.");
    } finally {
        setIsLoading(false);
    }
};

    const handleViewProfile = async () => {
        if (isLoading) return;

        if (!searchQuery.trim()) {
            setProfileData(null);
            setIsError(true);
            setStatusMessage("Please enter a username");
            return;
        }

        setIsLoading(true);

        try {
            const response = await fetch(
                `/CSE442/2026-Spring/cse-442k/backend/profile_view.php?user=${encodeURIComponent(searchQuery.trim())}`,
                {
                    method: "GET",
                    credentials: "include"
                }
            );

            const data = await response.json();

            if (data.success === "true" || data.success === true) {
                setProfileData(data.data);
                setIsError(false);
                setStatusMessage("");
            } else {
                setProfileData(null);
                setIsError(true);
                setStatusMessage(data.error || "User not found");
            }
        } catch (err) {
            console.error("Failed to view profile:", err);
            setProfileData(null);
            setIsError(true);
            setStatusMessage("Request failed");
        } finally {
            setIsLoading(false);
        }
    };

    const [userToDelete, setUserToDelete] = useState(null); // Tracks the friend for the popup
    useEffect(() => {
        document.title = "Friends";
    }, []);


    const handleRemoveFriend = async () => {
        if (!userToDelete) return;
        if (isLoading) return;
        setIsLoading(true);
        try {
            const response = await fetch("/CSE442/2026-Spring/cse-442k/backend/friends_remove.php", {
                method: "POST",
                body: new URLSearchParams({ id: userToDelete.id })
            });
            const data = await response.json();

            if (data.success) {
                // Update UI locally
                setFriendsList(prev => prev.filter(f => f.id !== userToDelete.id));
                setUserToDelete(null); // Close popup
            }
        } catch (err) {
            console.error("Failed to remove friend", err);
        }
        finally {
            setIsLoading(false);
        }
    };
    useEffect(() => {
        const fetchData = async () => {
            try {
            // Adjust this path to match your directory structure
                const response = await fetch(`/CSE442/2026-Spring/cse-442k/backend/friends_list.php`);
            
                if (!response.ok) {
                    throw new Error("Network response was not ok");
                }

                const data = await response.json();

                // Assuming your PHP returns an object like: 
                // { friends: [...], requests: [...] }
                if (data.friends) {
                    setFriendsList(data.friends);
                }
                if (data.requests) {
                    setFriendRequests(data.requests);
                }

        } catch (error) {
            console.error("Error fetching friends data:", error);
            // Optional: Set a backend error state to show the user
            // setErrors({ backend: "Could not load friends list." });
        }
    };

    fetchData();
    }, []);

    const handleSearch = async (e) => {
        e.preventDefault();
        if (!searchQuery.trim()) return;
        if (isLoading) return;
        setIsLoading(true);

        console.log("Searching for:", searchQuery);
        try {
            const response = await fetch("/CSE442/2026-Spring/cse-442k/backend/friends_add.php", {
                method: "POST",
                body: new URLSearchParams({ username: searchQuery })
            });
            const data = await response.json();

            if (data.success) {
                setIsError(false);
                setProfileData(null);
                // 5. Set message and clear
                setStatusMessage(`Friend request sent to ${searchQuery}!`);
                setSearchQuery("");
            }
            else {
                setProfileData(null);
                setIsError(true);
                setStatusMessage(data.error);
                setSearchQuery("");
            }
        } catch (error) {
            setProfileData(null);
            setIsError(true);
            setStatusMessage("sdgksdj");
            setSearchQuery("");
        }
        finally {
            setIsLoading(false);
        }
    };

    const handleAcceptRequest = async (requestId) => {
        if (isLoading) return;
        setIsLoading(true);
        try {
            const response = await fetch("/CSE442/2026-Spring/cse-442k/backend/friends_request.php", {
                method: "POST",
                body: new URLSearchParams({ request_id: requestId, type: "accept"})
            });
            const data = await response.json();

            if (data.success) {
                // 2. Find the user being moved
                const acceptedUser = friendRequests.find(req => req.request_id === requestId);

                // 3. Remove from requests
                setFriendRequests(prev => prev.filter(req => req.request_id !== requestId));

                // 4. Add to friends list (adding a default status)
                setFriendsList(prev => [...prev, { ...acceptedUser}]);
        const fetchData = async () => {
            try {
            // Adjust this path to match your directory structure
                const response = await fetch(`/CSE442/2026-Spring/cse-442k/backend/friends_list.php`);
            
                if (!response.ok) {
                    throw new Error("Network response was not ok");
                }

                const data = await response.json();

                // Assuming your PHP returns an object like: 
                // { friends: [...], requests: [...] }
                if (data.friends) {
                    setFriendsList(data.friends);
                }
                if (data.requests) {
                    setFriendRequests(data.requests);
                }

        } catch (error) {
            console.error("Error fetching friends data:", error);
            // Optional: Set a backend error state to show the user
            // setErrors({ backend: "Could not load friends list." });
        }
    };

    fetchData();
            }
        } catch (error) {
            console.error("Failed to accept friend:", error);
        }
        finally {
            setIsLoading(false);
        }
    };

    const handleRejectRequest = async (requestId) => {
        if (isLoading) return;
        setIsLoading(true);
        try {
            const response = await fetch("/CSE442/2026-Spring/cse-442k/backend/friends_request.php", {
                method: "POST",
                body: new URLSearchParams({ request_id: requestId, type: "reject"})
            });
            const data = await response.json();

            if (data.success) {
                // 2. Find the user being moved
                const acceptedUser = friendRequests.find(req => req.request_id === requestId);

                // 3. Remove from requests
                setFriendRequests(prev => prev.filter(req => req.request_id !== requestId));
            }
        } catch (error) {
            console.error("Failed to reject friend:", error);
        }
        finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="page">


      <header className="navbar">

        <div className="profile">
          <div
            className="avatar"
            style={{
              backgroundImage: avatarPath ? `url(${avatarPath})` : undefined,
              backgroundSize: "cover",
              backgroundPosition: "center"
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
          <span className="todo">Todo</span>
          <span className="ulette">ulette</span>
        </h1>


      </header>

            
            <div className="divider"></div>
            <h2>FRIENDS</h2>

            <div className="signup-box"> 
                <label>SEND FRIEND REQUEST TO USER</label>
                <form onSubmit={handleSearch} style={{ display: "flex", gap: "10px" }}>
                    <input
                        type="text"
                        placeholder="Enter username..."
                        maxLength={20}
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                    />
                    <button
                        type="submit"
                        className="submit" 
                        style={{ width: "auto", height:"48px", padding: "0 20px", opacity: isLoading ? 0.5 : 1, cursor: isLoading ? "not-allowed" : "pointer" }}
                        disabled={isLoading}
                    >
                        SEND REQUEST
                    </button>
                    <button
                        type="button"
                        className="submit"
                        onClick={handleViewProfile}
                        style={{ width: "auto", height:"48px", padding: "0 20px", opacity: isLoading ? 0.5 : 1, cursor: isLoading ? "not-allowed" : "pointer" }}
                        disabled={isLoading}
                    >
                        VIEW PROFILE
                    </button>
                </form>
                {statusMessage && (
                    <p style={{ 
                        color: isError ? "#ff4d4d" : "#4CAF50", 
                        fontSize: "14px", 
                        marginTop: "2px",
                        fontWeight: "bold" 
                    }}>
                        {statusMessage}
                    </p>
                )}

                {profileData && (
                    <div style={{ marginTop: "20px", textAlign: "center" }}>
                        <img
                            src={`/CSE442/2026-Spring/cse-442k/pfp_uploads/${profileData.avatar || "default.png"}`}
                            alt="avatar"
                            style={{ width: "80px", height: "80px", borderRadius: "50%", objectFit: "cover", marginBottom: "10px" }}
                        />
                        <p><strong>Username:</strong> {profileData.username}</p>
                        <p><strong>Completed task count:</strong> {profileData["Completed task count"]}</p>
                        <p><strong>Coins:</strong> {profileData.Coins}</p>
                        <p><strong>Items:</strong> {profileData.Items}</p>
                    </div>
                )}

            <section className="requests-section">
                {friendRequests.length > 0 && (<>
                <h3>PENDING REQUESTS</h3>
                <div className="scroll-container">
                    {friendRequests.length > 0 ? (
                        friendRequests.map((req) => (
                            <div key={req.request_id} className="list-item">
                                <span>{req.username}</span>
                                <span>
                                <button className="submit" onClick={() => handleAcceptRequest(req.request_id)}
                                disabled={isLoading} // Prevents clicking
                                style={{ opacity: isLoading ? 0.5 : 1, cursor: isLoading ? "not-allowed" : "pointer" }}
                                >ACCEPT</button>

                                <button className="submit2" onClick={() => handleRejectRequest(req.request_id)}
                                disabled={isLoading} // Prevents clicking
                                style={{ opacity: isLoading ? 0.5 : 1, cursor: isLoading ? "not-allowed" : "pointer" }}
                                >REJECT</button>
                                </span>
                            </div>

                        ))
                    ) : (
                        <p className="empty-msg">No new requests</p>
                    )}
                </div>
                </>
                )}
            </section>

            {/* FRIENDS LIST */}
            <section className="friends-section">
                <h3 style={{ fontSize: "27px" }} >YOUR FRIENDS</h3>
                <div className="scroll-container scrollable" style={{ maxHeight: "400px", overflowY: "auto" }}>
                    {friendsList.map((friend) => (
                        <div key={friend.id} className="list-item" style={{ padding: "20px" }}>
                            <span>{friend.username}</span>
                                <span>
                                {friend.active_session !== -1 ? (
                                    <button className="submit" 
                                        onClick={() => setBetSession({ type: 'join', id: friend.active_session, username: friend.username })} 
                                        style={{ backgroundColor: "#ff9800", height: "35px", padding: "0 15px" }}>
                                        JOIN
                                    </button>
                                ) : (
                                    <button className="submit" 
                                        onClick={() => setBetSession({ type: 'invite', id: friend.id, username: friend.username })} 
                                        style={{ height: "35px", padding: "0 15px" }}>
                                        INVITE
                                    </button>
                                )}
                            <button 
                            className="remove-x" 
                            disabled={isLoading} // Prevents clicking
                            style={{ opacity: isLoading ? 0.5 : 1, cursor: isLoading ? "not-allowed" : "pointer" }}
                            onClick={() => setUserToDelete(friend)}>
                            &times;
                        </button>
                                </span>
                        </div>
                    ))}
                </div>
            </section>

            {/* CONFIRMATION POPUP */}
            {userToDelete && (
                <div className="modal-overlay">
                    <div className="modal-box">
                        <p>Are you sure you want to remove `<strong>{userToDelete.username}</strong>` from your friends list?</p>
                        <div className="modal-actions">
                            <button className="confirm-btn" onClick={handleRemoveFriend}>REMOVE</button>
                            <button className="cancel-btn" onClick={() => setUserToDelete(null)}>CANCEL</button>
                        </div>
                    </div>
                </div>
            )}
            {betSession && (
                <div className="modal-overlay">
                    <div className="modal-box">
                        <h3>{betSession.type === 'invite' ? 'Start Session' : 'Join Session'}</h3>
                        <p>Enter your bet for the game against <strong>{betSession.username}</strong>:</p>
                        <input 
                            type="number" 
                            placeholder="Amount to bet..." 
                            value={betAmount}
                            onChange={(e) => setBetAmount(e.target.value)}
                            style={{ width: '100%', padding: '10px', marginBottom: '15px', borderRadius: '5px' }}
                        />
                        <div className="modal-actions">
                            <button className="confirm-btn" onClick={submitBet}>ENTER SESSION</button>
                            <button className="cancel-btn" onClick={() => { setBetSession(null); setBetAmount(""); }}>CANCEL</button>
                        </div>
                    </div>
                </div>
            )}
            </div>

        <button className="navbutton" onClick={() => window.location.href="/CSE442/2026-Spring/cse-442k/frontend/sprint2/home/"}>RETURN TO HOMEPAGE</button>
        </div>            
        
    );
}