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

$tutor_id_raw = $_POST["tutor_id"] ?? null;
$message_raw = $_POST["message"] ?? null;

if ($tutor_id_raw === null || trim($tutor_id_raw) === "") {
    json_out(["error" => "tutor_id required"], 400);
}

if (!ctype_digit(trim($tutor_id_raw))) {
    json_out(["error" => "Invalid tutor_id"], 400);
}

$tutor_id = (int)trim($tutor_id_raw);

if ($message_raw === null) {
    json_out(["error" => "message required"], 400);
}

$message = trim($message_raw);

if ($message === "") {
    json_out(["error" => "message required"], 400);
}

if (mb_strlen($message) > 1000) {
    json_out(["error" => "message too long"], 400);
}

$stmtTutor = $conn->prepare("
    SELECT u.id
    FROM users u
    INNER JOIN tutor_profiles tp ON tp.user_id = u.id
    WHERE u.id = ?
    LIMIT 1
");

if (!$stmtTutor) {
    json_out(["error" => "Prepare failed", "details" => $conn->error], 500);
}

$stmtTutor->bind_param("i", $tutor_id);
$stmtTutor->execute();
$resTutor = $stmtTutor->get_result();

if ($resTutor->num_rows === 0) {
    json_out(["error" => "Tutor not found"], 404);
}

$stmtInsert = $conn->prepare("
    INSERT INTO messages (user_id, tutor_id, text, sender)
    VALUES (?, ?, ?, 'user')
");

if (!$stmtInsert) {
    json_out(["error" => "Prepare failed", "details" => $conn->error], 500);
}

$stmtInsert->bind_param("iis", $user_id, $tutor_id, $message);

if (!$stmtInsert->execute()) {
    json_out(["error" => "Failed to send message", "details" => $stmtInsert->error], 500);
}

$message_id = $stmtInsert->insert_id;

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
$resGet = $stmtGet->get_result();
$saved = $resGet->fetch_assoc();

json_out([
    "success" => true,
    "message" => [
        "id" => (int)$saved["id"],
        "user_id" => (int)$saved["user_id"],
        "tutor_id" => (int)$saved["tutor_id"],
        "text" => $saved["text"],
        "sender" => $saved["sender"],
        "created_at" => $saved["created_at"]
    ]
], 200);
?>
