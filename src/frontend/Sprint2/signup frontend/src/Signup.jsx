import React, { useState } from "react";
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

       const handleSubmit = async (e) => {
        e.preventDefault();
        let newErrors = {};
        const containsWhitespace = str => /\s/.test(str);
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
        if (containsWhitespace(inputs.password)) {
            newErrors.password = "Passwords cannot contain whitespace";
        }
        if (containsWhitespace(inputs.email)) {
            newErrors.email = "Emails cannot contain whitespace";
        }
        if (!inputs.username.trim()) {
            newErrors.username = "Username is required";
        }
        if (inputs.username.trim().length < 3) {
            newErrors.username = "Usernames must be at least 3 characters long";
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
            const response = await fetch("/CSE442/2026-Spring/cse-442k/backend/signup.php", {
                method: "POST",
                headers: {
                    "Content-Type": "application/x-www-form-urlencoded"
                },
                body: new URLSearchParams({
                    username: inputs.username,
                    email: inputs.email,
                    password: inputs.password
                })  
            })
            //const data = await response;
            const data = await response.json();
            if (data.error) {
                setErrors({backend: data.error});
                return;
            }            
            alert("Signup successful! You will now be taken to login.");
            window.location.href = "/CSE442/2026-Spring/cse-442k/frontend/sprint2/login/";

           

        } else {
            console.log("Form has errors");
            //alert("Form has errors: " + JSON.stringify(newErrors))
        }
    }

    return (
        <div className="page">

            <header class="navbar">
                <h1>
                    <span className="todo">Todo</span>
                    <span className="ulette">ulette</span>
                </h1>
            </header>
            
            <div className="divider"></div>
            
            <h2>SIGN UP</h2>
            
            {errors.backend && <p className="error" style={{color: "red", fontSize: "16px"}}>{errors.backend}</p>}
            
            <form className="signup-box" onSubmit={handleSubmit}>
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
                    {errors.username && <p className="error" style={{color: "red", fontSize: "16px"}}>{errors.username}</p>}
                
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
                    {errors.email && <p className="error" style={{color: "red", fontSize: "16px"}}>{errors.email}</p>}
                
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
                    {errors.password && <p className="error" style={{color: "red", fontSize: "16px"}}>{errors.password}</p>}

                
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
                    {errors.confirmpass && <p className="error" style={{color: "red", fontSize: "16px"}}>{errors.confirmpass}</p>}

                
                <div className="actions">
                    <button type="submit" className="submit">SIGN UP</button>
                    <button className="login" onClick={() => window.location.href = "/CSE442/2026-Spring/cse-442k/frontend/sprint2/login/"}>
                        LOG IN</button> </div>
                               

            </form> 
            
        </div>
        
    );
}