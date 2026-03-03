<?php
header("Content-Type: application/json");
include(__DIR__ . "/src/backend/cors.php");
include(__DIR__ . "/src/backend/connection.php");
include(__DIR__ . "/src/backend/auth.php");

function json_out($arr, $code = 200) {
  http_response_code($code);
  echo json_encode($arr);
  exit;
}
#VALIDATE REQUEST FIELDS
if ($_SERVER["REQUEST_METHOD"] !== "POST") json_out(["error" => "Invalid request type"], 405);
if (!isset($_POST["new_user"]) || !isset($_POST["confirm_user"])) {
    json_out(["error" => "Missing required fields"], 400);
}

$user_id = require_auth($conn);

$new_user = trim($_POST["new_user"] ?? "");
$confirm_user = trim($_POST["confirm_user"] ?? "");

if ($new_user === "") json_out(["error" => "new username required"], 400);
if ($confirm_user === "") json_out(["error" => "confirm username required"], 400);
if ($new_user !== $confirm_user) json_out(["error" => "usernames do not match"], 400);

$check_stmt = $conn->prepare("SELECT id FROM users WHERE username = ?");
$check_stmt->bind_param("s", $new_user);
$check_stmt->execute();
$check_stmt->store_result();

if ($check_stmt->num_rows > 0) {
    $check_stmt->close();
    json_out(["error" => "Username is already taken"], 409);
}
$check_stmt->close();

$stmt = $conn->prepare("
  UPDATE users SET username=? WHERE id=?
");
$stmt->bind_param("si", $new_user, $user_id);

if ($stmt->execute()) {
    json_out([
        "success" => true,
        "message" => "Username updated successfully",
        "new_username" => $new_user
    ]);
} else {
    json_out(["error" => "Database update failed"], 500);
}
