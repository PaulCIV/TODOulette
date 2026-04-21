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

// Support both JSON body (from fetch with application/json)
// and form-encoded body (from application/x-www-form-urlencoded)
$contentType = $_SERVER["CONTENT_TYPE"] ?? "";
if (str_contains($contentType, "application/json")) {
  $body  = json_decode(file_get_contents("php://input"), true);
  $email = trim($body["email"] ?? "");
} else {
  $email = trim($_POST["email"] ?? "");
}

if ($email === "") {
  json_out(["success" => false, "error" => "Please enter your email address."], 400);
}

// Look up the user by email
$stmt = $conn->prepare("SELECT id FROM users WHERE email = ?");
$stmt->bind_param("s", $email);
$stmt->execute();
$result = $stmt->get_result();
$user   = $result->fetch_assoc();
$stmt->close();

  if ($user) {
    error_log("User found, sending email to: $email");
    // ... rest of your code
  } else {
    error_log("No user found for email: $email");
  }

if ($user) {
  $user_id    = $user["id"];
  $token      = bin2hex(random_bytes(32)); // 64-char secure random token
  $expires_at = date("Y-m-d H:i:s", strtotime("+1 hour"));

  $insert = $conn->prepare(
    "INSERT INTO password_resets (user_id, token, expires_at, used) VALUES (?, ?, ?, 0)"
  );
  $insert->bind_param("iss", $user_id, $token, $expires_at);
  $insert->execute();
  $insert->close();

  // Build the reset link
  $reset_link = "https://aptitude.cse.buffalo.edu/CSE442/2026-Spring/cse-442k/frontend/reset_password.html?token=" . urlencode($token);

  $subject = "Password Reset Request";
  $message = "Hi,\n\n"
    . "We received a request to reset your Todoulette password.\n\n"
    . "Click the link below to reset it (expires in 1 hour):\n"
    . $reset_link . "\n\n"
    . "If you did not request this, you can safely ignore this email.\n\n"
    . "The Todoulette Team";
  $headers = "From: no-reply@aptitude.cse.buffalo.edu\r\n"
    . "Reply-To: no-reply@aptitude.cse.buffalo.edu\r\n"
    . "X-Mailer: PHP/" . phpversion();

  mail($email, $subject, $message, $headers);
}

// Always return the same response (prevents user enumeration)
json_out([
  "success" => true,
  "message" => "If an account with that email exists, a reset link has been sent."
]);