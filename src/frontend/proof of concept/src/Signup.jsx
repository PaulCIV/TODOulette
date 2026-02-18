import React, { useState } from "react";
//import assets here

export default function Signup() {
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [email, setEmail] = useState("");

    const handleSubmit = (e) => {
        e.preventDefault();
    }

    return (
        <div className="page">
            <h1>Todoulette</h1>
            <div className="divider"></div>
            <h2>SIGN UP</h2>

            <form className="signup-box" onSubmit={handleSubmit}>
                <label>CREATE USERNAME</label>
                <input
                    type="text"
                    placeholder="..."
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    required
                />
                
                <label>ENTER EMAIL</label>
                <input 
                    type="email"
                    placeholder="..."
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                />

                <label>ENTER PASSWORD</label>
                <input 
                    type="password"
                    placeholder="..."
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                />

                <label>CONFIRM PASSWORD</label>
                <input 
                    type="password"
                    placeholder="..."
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                />

                <div className="actions">
                    <button className="submit">SIGN UP!</button>
                </div>

                <p className="login-text">Already have an account?</p>
                <button className="login">LOG IN!</button>
            </form>
        </div>
    );
}