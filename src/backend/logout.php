<?php
header("Content-Type: application/json");
include(__DIR__ . "/cors.php");
include(__DIR__ . "/connection.php");
include(__DIR__ . "/auth.php");

function json_out($arr, $code = 200) {
  http_response_code($code);
  echo json_encode($arr);
  exit;
}

if ($_SERVER["REQUEST_METHOD"] !== "POST") json_out(["error" => "Invalid request type"], 405);

$user_id = require_auth($conn);

// 1. Set the expiration time to the past to delete the cookie
setcookie('auth_token', '', time() - 3600, '/');

// 2. Clear it from the current execution 
if (isset($_COOKIE['auth_token'])) {
    unset($_COOKIE['auth_token']);
}

json_out([
        "success" => true,
        "message" => "Logged out successfully",
    ]);