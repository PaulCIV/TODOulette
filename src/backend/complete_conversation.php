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
 
// Only students can complete conversations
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
    json_out(["error" => "Only students can complete conversations"], 403);
}
 
// Validate tutor param
$tutor_username = trim($_POST["tutor"] ?? "");
if ($tutor_username === "") {
    json_out(["error" => "tutor is required"], 400);
}
 
// Look up tutor — must exist and be a tutor
$stmtTutor = $conn->prepare("
    SELECT u.id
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
 
// Upsert into completed_conversations
// ON DUPLICATE KEY UPDATE lets students re-complete (resets timestamp)
$stmtComplete = $conn->prepare("
    INSERT INTO completed_conversations (student_id, tutor_id, completed_at)
    VALUES (?, ?, NOW())
    ON DUPLICATE KEY UPDATE completed_at = NOW()
");
if (!$stmtComplete) {
    json_out(["error" => "Prepare failed", "details" => $conn->error], 500);
}
$stmtComplete->bind_param("ii", $user_id, $tutor_id);
 
if (!$stmtComplete->execute()) {
    json_out(["error" => "Failed to complete conversation", "details" => $conn->error], 500);
}

$stmtDelete = $conn->prepare("
    DELETE FROM messages
    WHERE user_id = ? AND tutor_id = ?
");
if ($stmtDelete) {
    $stmtDelete->bind_param("ii", $user_id, $tutor_id);
    $stmtDelete->execute();
}
 
json_out(["success" => true]);
?>