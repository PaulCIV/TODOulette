<?php
ini_set('display_errors', 1);
ini_set('display_startup_errors', 1);
error_reporting(E_ALL);
header("Content-Type: application/json");
include(__DIR__ . "/cors.php");
include(__DIR__ . "/connection.php");

function json_out($arr, $code = 200) {
  http_response_code($code);
  echo json_encode($arr);
  exit;
}

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
  json_out(["error" => "Invalid request type"], 405);
}

$token    = trim($_POST["token"]    ?? "");
$password = trim($_POST["password"] ?? "");
$confirm  = trim($_POST["confirm"]  ?? "");

if ($token === "") {
  json_out(["success" => false, "error" => "Missing reset token."], 400);
}

if ($password === "") {
  json_out(["success" => false, "error" => "Please enter a new password."], 400);
}

if (strlen($password) < 8) {
  json_out(["success" => false, "error" => "Password must be at least 8 characters."], 400);
}

if ($password !== $confirm) {
  json_out(["success" => false, "error" => "Passwords do not match."], 400);
}

// Look up the token — must be unused and not expired
$stmt = $conn->prepare(
  "SELECT pr.id, pr.user_id, pr.expires_at, pr.used
   FROM password_resets pr
   WHERE pr.token = ?
   LIMIT 1"
);
if (!$stmt) {
  error_log("prepare failed: " . $conn->error);
  json_out(["success" => false, "error" => "DB error: " . $conn->error], 500);
}
$stmt->bind_param("s", $token);
$stmt->execute();
$result = $stmt->get_result();
$reset  = $result->fetch_assoc();
$stmt->close();

if (!$reset) {
  json_out(["success" => false, "error" => "Invalid or expired reset link."], 400);
}

if ($reset["used"]) {
  json_out(["success" => false, "error" => "This reset link has already been used."], 400);
}

if (strtotime($reset["expires_at"]) < time()) {
  json_out(["success" => false, "error" => "This reset link has expired. Please request a new one."], 400);
}

// Hash the new password
$hashed = password_hash($password, PASSWORD_BCRYPT);

// Update the user's password
$update = $conn->prepare("UPDATE `users` SET `password_hash` = ? WHERE `id` = ?");
$update->bind_param("si", $hashed, $reset["user_id"]);
$update->execute();
$update->close();

// Mark the token as used
$mark = $conn->prepare("UPDATE password_resets SET used = 1 WHERE id = ?");
$mark->bind_param("i", $reset["id"]);
$mark->execute();
$mark->close();

json_out([
  "success" => true,
  "message" => "Your password has been reset. You can now log in."
]);
