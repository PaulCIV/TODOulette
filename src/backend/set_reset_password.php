<?php
header("Content-Type: application/json");
include(__DIR__ . "/cors.php");
include(__DIR__ . "/connection.php");

function json_out($arr, $code = 200) {
  http_response_code($code);
  echo json_encode($arr);
  exit;
}

if ($_SERVER["REQUEST_METHOD"] !== "POST") json_out(["error" => "Invalid request type"], 405);

$email = $_POST["email"] ?? "";

if ($email === "") json_out(["error" => "Email field empty"], 400);

json_out([
  "success" => true,
  "user" => [
    "id" => (int)$user["id"],
    "username" => $user["username"],
    "coins" => (int)$user["coins"],
    "completed_task_count" => (int)$user["completed_task_count"]
  ],
  "token" => $token // optional, but nice for debugging
]);