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

$username = $_POST["username"] ?? "";
$password = $_POST["password"] ?? "";

if ($username === "") json_out(["error" => "Username field empty"], 400);
if ($password === "") json_out(["error" => "Password cannot be empty"], 400);

$conn->query("DELETE FROM auth_tokens WHERE expires_at IS NOT NULL AND expires_at < NOW()");

$stmt = $conn->prepare("SELECT id, username, password_hash, coins, completed_task_count FROM users WHERE username = ? LIMIT 1");
if (!$stmt) json_out(["error" => "Prepare failed", "details" => $conn->error], 500);

$stmt->bind_param("s", $username);
$stmt->execute();
$res = $stmt->get_result();
if ($res->num_rows === 0) json_out(["error" => "Invalid username or password"], 401);

$user = $res->fetch_assoc();

if (!password_verify($password, $user["password_hash"])) {
  json_out(["error" => "Invalid username or password"], 401);
}

// 1 token per user
$stmtDel = $conn->prepare("DELETE FROM auth_tokens WHERE user_id = ?");
$stmtDel->bind_param("i", $user["id"]);
$stmtDel->execute();

// new token
$token = bin2hex(random_bytes(32));
$token_hash = password_hash($token, PASSWORD_DEFAULT);

$stmt2 = $conn->prepare("
  INSERT INTO auth_tokens (user_id, token_hash, expires_at)
  VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 7 DAY))
    INSERT INTO auth_tokens (user_id, token_hash, expires_at)
    VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 600 SECOND))
");
$stmt2->bind_param("is", $user["id"], $token_hash);
$stmt2->execute();

// cookie
setcookie("auth_token", $token, [
  "expires" => time() + (7 * 24 * 60 * 60),
  "path" => "/",
  "httponly" => true,
  "samesite" => "Lax",
  "secure" => false, // set true on HTTPS
]);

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
