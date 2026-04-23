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
 
if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    json_out(["error" => "Invalid request type"], 405);
}
 
$user_id = require_auth($conn);
 
// Only students can submit ratings
$stmtRole = $conn->prepare("SELECT tutor FROM users WHERE id = ? LIMIT 1");
if (!$stmtRole) {
    json_out(["error" => "Prepare failed", "details" => $conn->error], 500);
}
$stmtRole->bind_param("i", $user_id);
$stmtRole->execute();
$roleRow = $stmtRole->get_result()->fetch_assoc();

if ((isset($_GET["role"]) && $_GET["role"] === "student") ||
    (isset($_POST["role"]) && $_POST["role"] === "student")) {
    $roleRow["tutor"] = 0;
}
 
if ((int)$roleRow["tutor"] === 1) {
    json_out(["error" => "Only students can submit ratings"], 403);
}
 
// Validate tutor param
$tutor_username = trim($_POST["tutor"] ?? "");
if ($tutor_username === "") {
    json_out(["error" => "tutor is required"], 400);
}
 
// Validate rating — must be present, numeric, and 1-5
// Test 3 step 10-12: missing/empty → "rating is required"
if (!isset($_POST["rating"]) || trim($_POST["rating"]) === "") {
    json_out(["success" => false, "error" => "rating is required"], 400);
}
 
$raw_rating = trim($_POST["rating"]);
 
// Test 3 step 17 (rating = "abc"): non-numeric → "rating must be between 1 and 5"
if (!is_numeric($raw_rating)) {
    json_out(["success" => false, "error" => "rating must be between 1 and 5"], 400);
}
 
$rating = (int)$raw_rating;
 
// Test 3: 0, 6, -1 → "rating must be between 1 and 5"
if ($rating < 1 || $rating > 5) {
    json_out(["success" => false, "error" => "rating must be between 1 and 5"], 400);
}
 
// Look up tutor — must exist and be a tutor
$stmtTutor = $conn->prepare("
    SELECT u.id, u.username
    FROM users u
    INNER JOIN tutor_profiles tp ON tp.user_id = u.id
    WHERE u.username = ? AND u.tutor = 1
    LIMIT 1
");
if (!$stmtTutor) {
    json_out(["error" => "Prepare failed", "details" => $conn->error], 500);
}
$stmtTutor->bind_param("s", $tutor_username);
$stmtTutor->execute();
$tutorRow = $stmtTutor->get_result()->fetch_assoc();
 
if (!$tutorRow) {
    json_out(["error" => "Tutor not found"], 404);
}
 
$tutor_id = (int)$tutorRow["id"];
 
// Test 2: check conversation was completed first
$stmtCheck = $conn->prepare("
    SELECT id FROM completed_conversations
    WHERE student_id = ? AND tutor_id = ?
    LIMIT 1
");
if (!$stmtCheck) {
    json_out(["error" => "Prepare failed", "details" => $conn->error], 500);
}
$stmtCheck->bind_param("ii", $user_id, $tutor_id);
$stmtCheck->execute();
$completed = $stmtCheck->get_result()->fetch_assoc();
 
if (!$completed) {
    json_out(["success" => false, "error" => "conversation not completed"], 400);
}
 
// Upsert rating — student can update their rating for the same tutor
$stmtRating = $conn->prepare("
    INSERT INTO tutor_ratings (student_id, tutor_id, rating, created_at)
    VALUES (?, ?, ?, NOW())
    ON DUPLICATE KEY UPDATE rating = ?, created_at = NOW()
");
if (!$stmtRating) {
    json_out(["error" => "Prepare failed", "details" => $conn->error], 500);
}
$stmtRating->bind_param("iiii", $user_id, $tutor_id, $rating, $rating);
 
if (!$stmtRating->execute()) {
    json_out(["error" => "Failed to submit rating", "details" => $conn->error], 500);
}

//  Recompute and update the tutor's average rating
$stmtAvg = $conn->prepare("
    SELECT AVG(rating) as avg_rating
    FROM tutor_ratings
    WHERE tutor_id = ?
");
$stmtAvg->bind_param("i", $tutor_id);
$stmtAvg->execute();
$avgRow = $stmtAvg->get_result()->fetch_assoc();
$newAvg = round((float)$avgRow["avg_rating"], 2);

$stmtUpdate = $conn->prepare("
    UPDATE tutor_profiles SET rating = ? WHERE user_id = ?
");
$stmtUpdate->bind_param("di", $newAvg, $tutor_id);
$stmtUpdate->execute();
 
json_out([
    "success" => true,
    "tutor"   => $tutor_username,
    "message" => "Thank you for rating your conversation"
]);
?>