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
 
if ($_SERVER["REQUEST_METHOD"] !== "GET") {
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

if (isset($_GET["role"]) && $_GET["role"] === "student") {
    $isTutor = false;
}
 
// Tutors pass student_id, students pass tutor_id
$other_id_raw = $isTutor
    ? ($_GET["student_id"] ?? null)
    : ($_GET["tutor_id"] ?? null);
 
$paramName = $isTutor ? "student_id" : "tutor_id";
 
if ($other_id_raw === null || trim($other_id_raw) === "") {
    json_out(["error" => "$paramName required"], 400);
}
 
if (!ctype_digit(trim($other_id_raw))) {
    json_out(["error" => "Invalid $paramName"], 400);
}
 
$other_id = (int)trim($other_id_raw);
 
// Verify the other party exists and is valid
if ($isTutor) {
    // Tutor is reading — verify the student exists
    $stmtOther = $conn->prepare("
        SELECT id, username FROM users WHERE id = ? LIMIT 1
    ");
    $stmtOther->bind_param("i", $other_id);
    $stmtOther->execute();
    $otherRow = $stmtOther->get_result()->fetch_assoc();
    if (!$otherRow) {
        json_out(["error" => "Student not found"], 404);
    }
    $otherName = $otherRow["username"];
} else {
    // Student is reading — verify the other party is actually a tutor
    $stmtOther = $conn->prepare("
        SELECT u.id, u.username, tp.subject, tp.rating
        FROM users u
        INNER JOIN tutor_profiles tp ON tp.user_id = u.id
        WHERE u.id = ? AND u.tutor = 1
        LIMIT 1
    ");
    $stmtOther->bind_param("i", $other_id);
    $stmtOther->execute();
    $otherRow = $stmtOther->get_result()->fetch_assoc();
    if (!$otherRow) {
        json_out(["error" => "Tutor not found"], 404);
    }
    $otherName = $otherRow["username"];
}
 
// Fetch messages — user_id is always the student, tutor_id is always the tutor
$stmtMsgs = $conn->prepare("
    SELECT id, user_id, tutor_id, text, sender, created_at
    FROM messages
    WHERE user_id = ? AND tutor_id = ?
    ORDER BY created_at ASC, id ASC
");
 
if (!$stmtMsgs) {
    json_out(["error" => "Prepare failed", "details" => $conn->error], 500);
}
 
if ($isTutor) {
    // I am the tutor — other_id is the student
    $stmtMsgs->bind_param("ii", $other_id, $user_id);
} else {
    // I am the student — other_id is the tutor
    $stmtMsgs->bind_param("ii", $user_id, $other_id);
}
 
$stmtMsgs->execute();
$resMsgs = $stmtMsgs->get_result();
 
$messages = [];
while ($row = $resMsgs->fetch_assoc()) {
    $messages[] = [
        "id"         => (int)$row["id"],
        "user_id"    => (int)$row["user_id"],
        "tutor_id"   => (int)$row["tutor_id"],
        "text"       => $row["text"],
        "sender"     => $row["sender"],
        "created_at" => $row["created_at"]
    ];
}
 
json_out([
    "success"  => true,
    "messages" => $messages
], 200);
?>