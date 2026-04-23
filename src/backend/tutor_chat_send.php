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
 
// Detect role from users table
$stmtRole = $conn->prepare("SELECT tutor FROM users WHERE id = ? LIMIT 1");
if (!$stmtRole) {
    json_out(["error" => "Prepare failed", "details" => $conn->error], 500);
}
$stmtRole->bind_param("i", $user_id);
$stmtRole->execute();
$roleRow = $stmtRole->get_result()->fetch_assoc();
$isTutor = (int)$roleRow["tutor"] === 1;

if ((isset($_GET["role"]) && $_GET["role"] === "student") ||
    (isset($_POST["role"]) && $_POST["role"] === "student")) {
    $isTutor = false;
}
 
// Tutors pass student_id, students pass tutor_id
$other_id_raw = $isTutor
    ? ($_POST["student_id"] ?? null)
    : ($_POST["tutor_id"] ?? null);
 
$paramName = $isTutor ? "student_id" : "tutor_id";
 
if ($other_id_raw === null || trim($other_id_raw) === "") {
    json_out(["error" => "$paramName required"], 400);
}
 
if (!ctype_digit(trim($other_id_raw))) {
    json_out(["error" => "Invalid $paramName"], 400);
}
 
$other_id = (int)trim($other_id_raw);
 
// Validate message
$message_raw = $_POST["message"] ?? null;
if ($message_raw === null || trim($message_raw) === "") {
    json_out(["error" => "message required"], 400);
}
 
$message = trim($message_raw);
 
if (mb_strlen($message) > 1000) {
    json_out(["error" => "message too long"], 400);
}
 
// Verify the other party exists and is valid
if ($isTutor) {
    // Tutor is sending — verify the student exists
    $stmtOther = $conn->prepare("
        SELECT id FROM users WHERE id = ? LIMIT 1
    ");
    $stmtOther->bind_param("i", $other_id);
    $stmtOther->execute();
    if ($stmtOther->get_result()->num_rows === 0) {
        json_out(["error" => "Student not found"], 404);
    }
} else {
    // Student is sending — verify the other party is actually a tutor
    $stmtOther = $conn->prepare("
        SELECT u.id
        FROM users u
        INNER JOIN tutor_profiles tp ON tp.user_id = u.id
        WHERE u.id = ? AND u.tutor = 1
        LIMIT 1
    ");
    $stmtOther->bind_param("i", $other_id);
    $stmtOther->execute();
    if ($stmtOther->get_result()->num_rows === 0) {
        json_out(["error" => "Tutor not found"], 404);
    }
}
 
// sender value depends on who is calling
$sender = $isTutor ? "tutor" : "user";
 
// Insert — user_id is always the student, tutor_id is always the tutor
$stmtInsert = $conn->prepare("
    INSERT INTO messages (user_id, tutor_id, text, sender)
    VALUES (?, ?, ?, ?)
");
 
if (!$stmtInsert) {
    json_out(["error" => "Prepare failed", "details" => $conn->error], 500);
}
 
if ($isTutor) {
    // I am the tutor — other_id is the student
    $stmtInsert->bind_param("iiss", $other_id, $user_id, $message, $sender);
} else {
    // I am the student — other_id is the tutor
    $stmtInsert->bind_param("iiss", $user_id, $other_id, $message, $sender);
}
 
if (!$stmtInsert->execute()) {
    json_out(["error" => "Failed to send message", "details" => $stmtInsert->error], 500);
}
 
$message_id = $stmtInsert->insert_id;
 
// Fetch and return the saved message
$stmtGet = $conn->prepare("
    SELECT id, user_id, tutor_id, text, sender, created_at
    FROM messages
    WHERE id = ?
    LIMIT 1
");
 
if (!$stmtGet) {
    json_out(["error" => "Prepare failed", "details" => $conn->error], 500);
}
 
$stmtGet->bind_param("i", $message_id);
$stmtGet->execute();
$saved = $stmtGet->get_result()->fetch_assoc();
 
json_out([
    "success" => true,
    "message" => [
        "id"         => (int)$saved["id"],
        "user_id"    => (int)$saved["user_id"],
        "tutor_id"   => (int)$saved["tutor_id"],
        "text"       => $saved["text"],
        "sender"     => $saved["sender"],
        "created_at" => $saved["created_at"]
    ]
], 200);
?>