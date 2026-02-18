import React, { useState } from "react";
import Filter from "bad-words";
const filter = new Filter();
//import assets here

export default function Signup() {
    const [inputs, setInputs] = useState({
        username: "",
        email: "",
        password: "",
        confirmpass: ""
    });
    const [errors, setErrors] = useState({});

    const handleChange = (e) => {
        const name = e.target.name;
        const value = e.target.value;
        setInputs(values => ({...values, [name]: value}))
    }

       const handleSubmit = (e) => {
        e.preventDefault();
        let newErrors = {};
        const containsWhitespace = str => /\\s/.test(str);
        function entropy(str) {
            const specialCharRegex = /[!@#$%^&*(),.?":{}|<>]/;
            const numbersRegex = /[0-9]/;
            const lowercaseRegex = /[a-z]/;
            const uppercaseRegex = /[A-Z]/;
            return specialCharRegex.test(str) & numbersRegex.test(str) && lowercaseRegex.test(str) && uppercaseRegex.test(str);
        }
    /* USERNAME ERROR HANDLING*/
        if (containsWhitespace(inputs.username)) {
            newErrors.username = "Usernames cannot contain whitespace";
        }
        if (!inputs.username.trim()) {
            newErrors.username = "Username is required";
        }
        if (inputs.username.trim().length < 3) {
            newErrors.username = "Usernames must be at least 3 characters long";
        }

    /* NORMALIZING AND FILTERING USERNAME */
    function normalizeUsername(input) {
        return input.toLowerCase().normalize("NFKD").replace(/[@$!0-9]/g, c => ({
        "@": "a", "$": "s", "!": "i", "0": "o", "1": "l", "3": "e", "5": "s", "7": "t", "9": "g"
        }[c] || c))
        .replace(/(.)\1{2,}/g, "$1$1");
    }
    function isAllowed(username) {
        const normalized = normalizeUsername(username);
        return !filter.isProfane(normalized);
    }
    if (!isAllowed(inputs.username)) {
        newErrors.username = "Username contains inappropriate language";
    }


    /* PASSWORD ERROR HANDLING */
        if (containsWhitespace(inputs.password)) {
            newErrors.password = "Passwords cannot contain whitespace";
        }
        if (!inputs.password.trim()) {
            newErrors.password = "Password is required";
        }
        if (inputs.password.trim().length < 8) {
            newErrors.password = "Passwords must be at least 8 characters long";
        }
        if (!entropy(inputs.password)) {
            newErrors.password = "Passwords must contain at least one special character, number, lowercase letter, and uppercase letter";
        }
    /* CONFIRM PASSWORD ERROR HANDLING */
        if (inputs.password !== inputs.confirmpass) {
            newErrors.confirmpass = "Passwords do not match";
        }
    /* EMAIL ERROR HANDLING */
        if (!inputs.email.trim()) {
            newErrors.email = "Email is required";
        } else if (!/\S+@\S+\.\S+/.test(inputs.email)) {
            newErrors.email = "Email is invalid";
        }

        setErrors(newErrors);
        if (Object.keys(newErrors).length === 0) {
            console.log("Form submitted successfully");
            alert(inputs.username + " " + inputs.password + " " + inputs.confirmpass + " " + inputs.email)

        } else {
            console.log("Form has errors");
            alert("Form has errors: " + JSON.stringify(newErrors))
        }
    }

    return (
        <div className="page">
            <h1>Todoulette</h1>
            <div className="divider"></div>
            <h2>SIGN UP</h2>

            <form className="signup-box" onSubmit={handleSubmit}>
                <div className="form-group">
                    <label>CREATE USERNAME</label>
                    <input
                        type="text"
                        maxLength={20}
                        name="username"
                        placeholder="..."
                        value={inputs.username}
                        onChange={handleChange}
                        required
                    />
                    {errors.username && <p className="error">{errors.username}</p>}
                </div>
                
                <div className="form-group">
                    <label>ENTER EMAIL</label>
                    <input 

                        type="text"
                        maxLength={100}
                        name="email"
                        placeholder="..."
                        value={inputs.email}
                        onChange={handleChange}
                        required
                    />
                    {errors.email && <p className="error">{errors.email}</p>}
                </div>
                
                <div className="form-group">
                    <label>ENTER PASSWORD</label>
                    <input 
                        type="password"
                        maxLength={30}
                        name="password"
                        placeholder="..."
                        value={inputs.password}
                        onChange={handleChange}
                        required
                    />
                    {errors.password && <p className="error">{errors.password}</p>}

                </div>

                <div className="form-group">
                    <label>CONFIRM PASSWORD</label>
                    <input 
                        type="password"
                        maxLength={30}
                        name="confirmpass"
                        placeholder="..."
                        value={inputs.confirmpass}
                        onChange={handleChange}
                        required
                    />
                    {errors.confirmpass && <p className="error">{errors.confirmpass}</p>}

                </div>

                <div className="signupbottom">
                    <button className="submit">SIGN UP!</button>
                </div>

                <div className="signupbottom">
                    <p>Already have an account?</p>
                </div>

                <div className="signupbottom">
                    <button 
                    style={{
                        background: "#020472",
                        color: "white",
                        border: "none",
                        padding: "10px 20px",
                        borderRadius: "999px",
                        fontWeight: "bold"
                    }}>
                        LOG IN!
                    </button>
                </div>

            </form> 
        </div>
    );
}



