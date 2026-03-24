import React, { useState, useEffect } from "react";
//import assets here

export default function Friends() {
    const [searchQuery, setSearchQuery] = useState("");
    const [friendRequests, setFriendRequests] = useState([]);
    const [friendsList, setFriendsList] = useState([]);
    const [statusMessage, setStatusMessage] = useState("");

    // Placeholder for fetching data on load
    useEffect(() => {
        // fetchFriends();
        // fetchRequests();
        setFriendRequests([{ id: 1, username: "idk" }, { id: 2, username: "idksdfsf" }]);
        setFriendsList([{ id: 3, username: "paul123" }, { id: 4, username: "Test1" }, { id: 4, username: "Test1" }, { id: 4, username: "Test1" }, { id: 4, username: "Test1" }, { id: 4, username: "Test1" }, { id: 4, username: "Test1" }, { id: 4, username: "Test1" }, { id: 4, username: "Test1" }, { id: 4, username: "Test1" }, { id: 4, username: "Test1" }, { id: 4, username: "Test1" }, { id: 4, username: "Test1" }, { id: 4, username: "Test1" }, { id: 4, username: "Test1" }, { id: 4, username: "Test1" }]);
    }, []);

    const handleSearch = async (e) => {
        e.preventDefault();
        if (!searchQuery.trim()) return;

        console.log("Searching for:", searchQuery);
        // Placeholder for API Call: POST /search-and-request
        // const response = await fetch("/api/friend-request", { ... });
        
        setStatusMessage(`Friend request sent to ${searchQuery}!`);
        setSearchQuery("");
    };

    const handleAcceptRequest = async (requestId) => {
        console.log("Accepted request:", requestId);
        // Logic to move from friendRequests to friendsList after backend success
    };

    return (
        <div className="page">

            <header class="navbar">
                <h1>
                    <span className="todo">Todo</span>
                    <span className="ulette">ulette</span>
                </h1>
            </header>
            
            <div className="divider"></div>
            
            <h2>FRIENDS</h2>

            <div className="signup-box"> 
                <label>SEARCH FOR FRIENDS</label>
                <form onSubmit={handleSearch} style={{ display: "flex", gap: "10px" }}>
                    <input
                        type="text"
                        placeholder="Enter username..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        required
                    />
                    <button type="submit" className="submit" style={{ width: "auto", height:"48px", padding: "0 20px" }}>
                        ADD
                    </button>
                </form>
                {statusMessage && <p style={{ color: "green", fontSize: "14px" }}>{statusMessage}</p>}

            <section className="requests-section">
                <h3>PENDING REQUESTS</h3>
                <div className="scroll-container">
                    {friendRequests.length > 0 ? (
                        friendRequests.map((req) => (
                            <div key={req.id} className="list-item">
                                <span>{req.username}</span>
                                <span>
                                <button className="submit" onClick={() => handleAcceptRequest(req.id)}>ACCEPT</button>
                                <button className="submit2" /*todo:reject*/>REJECT</button>
                                </span>
                            </div>

                        ))
                    ) : (
                        <p className="empty-msg">No new requests</p>
                    )}
                </div>
            </section>

            {/* FRIENDS LIST */}
            <section className="friends-section">
                <h3 style={{ fontSize: "27px" }} >YOUR FRIENDS</h3>
                <div className="scroll-container scrollable" style={{ maxHeight: "400px", overflowY: "auto" }}>
                    {friendsList.map((friend) => (
                        <div key={friend.id} className="list-item" style={{ padding: "20px" }}>
                            <span>{friend.username}</span>
                        </div>
                    ))}
                </div>
            </section>

            </div>
        </div>            
        
    );
}
