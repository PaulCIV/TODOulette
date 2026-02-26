<?php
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

$username = $_POST["username"] ?? "";
$password = $_POST["password"] ?? "";

if ($username === "") json_out(["error" => "Username field empty"], 400);
if ($password === "") json_out(["error" => "Password cannot be empty"], 400);

// cleanup expired tokens
$conn->query("DELETE FROM auth_tokens WHERE expires_at IS NOT NULL AND expires_at < NOW()");

// Find user by username
$stmt = $conn->prepare("SELECT id, username, password_hash FROM users WHERE username = ? LIMIT 1");
if (!$stmt) {
    json_out(["error" => "Prepare failed", "details" => $conn->error], 500);
}

$stmt->bind_param("s", $username);
$stmt->execute();
$result = $stmt->get_result();

if ($result->num_rows === 0) {
    json_out(["error" => "Invalid username or password"], 401);
}

$user = $result->fetch_assoc();

// Verify password against stored hash
if (!password_verify($password, $user["password_hash"])) {
    json_out(["error" => "Invalid username or password"], 401);
}

// only allow one active token per user (prevents token table flooding)
$stmtDel = $conn->prepare("DELETE FROM auth_tokens WHERE user_id = ?");
if ($stmtDel) {
    $stmtDel->bind_param("i", $user["id"]);
    $stmtDel->execute();
}

// Generate token (plaintext returned to client, only hash stored in DB)
$token = bin2hex(random_bytes(32));
$token_hash = password_hash($token, PASSWORD_DEFAULT);

// Store token hash with 10-second expiration (for demo)
$stmt2 = $conn->prepare("
    INSERT INTO auth_tokens (user_id, token_hash, expires_at)
    VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 600 SECOND))
");
if (!$stmt2) {
    json_out(["error" => "Prepare failed", "details" => $conn->error], 500);
}

$stmt2->bind_param("is", $user["id"], $token_hash);
$stmt2->execute();

json_out([
    "success" => true,
    "user" => [
        "id" => (int)$user["id"],
        "username" => $user["username"]
    ],
    "token" => $token
]);
