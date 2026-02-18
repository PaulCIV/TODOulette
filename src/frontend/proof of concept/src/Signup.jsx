import React, { useState } from "react";
//import assets here

export default function Signup() {
    const [inputs, setInputs] = useState({
        username: "",
        email: "",
        password: "",
        confirmpass: ""
    });

    const handleChange = (e) => {
        const name = e.target.name;
        const value = e.target.value;
        setInputs(values => ({...values, [name]: value}))
    }
       const handleSubmit = (e) => {
        e.preventDefault();
        alert(inputs.username + " " + inputs.password + " " + inputs.confirmpass + " " + inputs.email)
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
                    name="username"
                    placeholder="..."
                    value={inputs.username}
                    onChange={handleChange}
                    required
                />
                
                <label>ENTER EMAIL</label>
                <input 

                    type="email"
                    name="email"
                    placeholder="..."
                    value={inputs.email}
                    onChange={handleChange}
                    required
                />

                <label>ENTER PASSWORD</label>
                <input 
                    type="password"
                    name="password"
                    placeholder="..."
                    value={inputs.password}
                    onChange={handleChange}
                    required
                />

                <label>CONFIRM PASSWORD</label>
                <input 
                    type="password"
                    name="confirmpass"
                    placeholder="..."
                    value={inputs.confirmpass}
                    onChange={handleChange}
                    required
                />

                <div className="actions">
                    <button className="submit">SIGN UP!</button>
                </div>

                <p className="login-text">Already have an account?</p>
                <button className="forgot">LOG IN!</button>
            </form>
        </div>
    );
}