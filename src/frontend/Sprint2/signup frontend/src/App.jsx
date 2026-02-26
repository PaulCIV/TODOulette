import React, { useState } from "react";
import Signup from "./Signup";

export default function App() {
  const [user, setUser] = useState(null);

  return (
    <Signup />
  )
}