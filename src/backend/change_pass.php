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

function is_strong_password($password) {
    if (strlen($password) < 10) return false;
    $hasUpper = preg_match('@[A-Z]@', $password);
    $hasLower = preg_match('@[a-z]@', $password);
    $hasNumber = preg_match('@[0-9]@', $password);
    $hasSpecial = preg_match('@[^\w]@', $password);
    return $hasUpper && $hasLower && $hasNumber && $hasSpecial;
}
#VALIDATE REQUEST FIELDS
if ($_SERVER["REQUEST_METHOD"] !== "POST") json_out(["error" => "Invalid request type"], 405);
if (!isset($_POST["new_pass"]) || !isset($_POST["confirm_pass"])) {
    json_out(["error" => "Missing required fields"], 400);
}
if (!isset($_POST["old_pass"])) {
    json_out(["error" => "Missing required fields"], 400);
}

$user_id = require_auth($conn);

$new_pass = trim($_POST["new_pass"] ?? "");
$confirm_pass = trim($_POST["confirm_pass"] ?? "");
$old_pass = trim($_POST["old_pass"] ?? "");

# FIELD VALIDATION
if ($new_pass === "") json_out(["error" => "new password required"], 400);
if ($confirm_pass === "") json_out(["error" => "confirm password required"], 400);
if ($old_pass === "") json_out(["error" => "old password required"], 400);
if ($new_pass !== $confirm_pass) json_out(["error" => "passwords do not match"], 400);

# PASSWORD STRENGTH CHECK
if (!is_strong_password($new_pass)) {
    json_out(["error" => "Password too weak"], 400);
}

#SUSSY CHANGE CHECK
if ($old_pass === $new_pass) {
    json_out(["error" => "New password cannot be the same as old password"], 400);
}

# VERIFY OLD PASSWORD
$stmt = $conn->prepare("SELECT password_hash FROM users WHERE id = ?");
$stmt->bind_param("i", $user_id);
$stmt->execute();
$res = $stmt->get_result();

if ($res->num_rows === 0) {
    json_out(["error" => "User not found"], 404);
}

  while ($row = $res->fetch_assoc()) {
    if (!password_verify($old_pass, $row["password_hash"])) {
        json_out(["error" => "Incorrect old password"], 400);
    }
  }


# HASH THE PASSWORD BEFORE STORING
$hashed_password = password_hash($new_pass, PASSWORD_DEFAULT);

$stmt = $conn->prepare("
  UPDATE users SET password_hash=? WHERE id=?
");
$stmt->bind_param("si", $hashed_password, $user_id);

if ($stmt->execute()) {
    json_out([
        "success" => true,
        "message" => "Password updated successfully",
    ]);
} else {
    json_out(["error" => "Database update failed"], 500);
}