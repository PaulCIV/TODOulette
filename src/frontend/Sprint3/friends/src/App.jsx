import React, { useState } from "react";
import Friends from "./Friends";

export default function App() {
  const [user, setUser] = useState(null);

  return (
    <Friends />
  )
}
