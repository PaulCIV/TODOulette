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

$tutor_id_raw = $_GET["tutor_id"] ?? null;

if ($tutor_id_raw === null || trim($tutor_id_raw) === "") {
    json_out(["error" => "tutor_id required"], 400);
}

if (!ctype_digit(trim($tutor_id_raw))) {
    json_out(["error" => "Invalid tutor_id"], 400);
}

$tutor_id = (int)trim($tutor_id_raw);

$stmtTutor = $conn->prepare("
    SELECT 
        u.id AS id,
        u.username AS name,
        tp.subject AS subject,
        tp.rating AS rating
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

$tutor = $resTutor->fetch_assoc();

$stmtMsgs = $conn->prepare("
    SELECT id, user_id, tutor_id, text, sender, created_at
    FROM messages
    WHERE user_id = ? AND tutor_id = ?
    ORDER BY created_at ASC, id ASC
");

if (!$stmtMsgs) {
    json_out(["error" => "Prepare failed", "details" => $conn->error], 500);
}

$stmtMsgs->bind_param("ii", $user_id, $tutor_id);
$stmtMsgs->execute();
$resMsgs = $stmtMsgs->get_result();

$messages = [];
while ($row = $resMsgs->fetch_assoc()) {
    $messages[] = [
        "id" => (int)$row["id"],
        "user_id" => (int)$row["user_id"],
        "tutor_id" => (int)$row["tutor_id"],
        "text" => $row["text"],
        "sender" => $row["sender"],
        "created_at" => $row["created_at"]
    ];
}

json_out([
    "success" => true,
    "tutor" => [
        "id" => (int)$tutor["id"],
        "name" => $tutor["name"],
        "subject" => $tutor["subject"],
        "rating" => (float)$tutor["rating"]
    ],
    "messages" => $messages
], 200);
?>
