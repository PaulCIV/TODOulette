<?php
// cors.php

$origin = $_SERVER["HTTP_ORIGIN"] ?? "";

// Put your frontend origins here (React dev server etc.)
$allowed = [
  "http://localhost:3000",
  "http://127.0.0.1:3000",
  "http://localhost",
  "http://127.0.0.1",
];

if ($origin === "" || in_array($origin, $allowed, true)) {
  if ($origin !== "") {
    header("Access-Control-Allow-Origin: " . $origin);
  }
  header("Access-Control-Allow-Credentials: true");
}

header("Access-Control-Allow-Headers: Origin, X-Requested-With, Content-Type, Accept, Authorization");
header("Access-Control-Allow-Methods: POST, PUT, GET, OPTIONS");
header("Content-Type: application/json; charset=UTF-8");

if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
  http_response_code(204);
  exit;
}
