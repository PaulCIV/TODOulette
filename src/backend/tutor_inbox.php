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
 
// Verify the logged-in user is actually a tutor
$stmtRole = $conn->prepare("SELECT tutor FROM users WHERE id = ? LIMIT 1");
if (!$stmtRole) {
    json_out(["error" => "Prepare failed", "details" => $conn->error], 500);
}
$stmtRole->bind_param("i", $user_id);
$stmtRole->execute();
$roleRow = $stmtRole->get_result()->fetch_assoc();
 
if (!$roleRow || (int)$roleRow["tutor"] !== 1) {
    json_out(["error" => "Unauthorized"], 403);
}
 
// Get all distinct students who have messaged this tutor,
// along with the most recent message in each conversation
$stmtInbox = $conn->prepare("
    SELECT
        u.id            AS student_id,
        u.username      AS student_name,
        u.pfp_path      AS student_pfp,
        latest.text     AS last_message,
        latest.created_at AS last_message_time
    FROM (
        SELECT
            user_id,
            text,
            created_at
        FROM messages
        WHERE tutor_id = ?
        AND created_at = (
            SELECT MAX(m2.created_at)
            FROM messages m2
            WHERE m2.tutor_id = messages.tutor_id
            AND m2.user_id = messages.user_id
        )
    ) AS latest
    INNER JOIN users u ON u.id = latest.user_id
    ORDER BY latest.created_at DESC
");
 
if (!$stmtInbox) {
    json_out(["error" => "Prepare failed", "details" => $conn->error], 500);
}
 
$stmtInbox->bind_param("i", $user_id);
$stmtInbox->execute();
$res = $stmtInbox->get_result();
 
$conversations = [];
while ($row = $res->fetch_assoc()) {
    $pfpPath = $row["student_pfp"]
        ? "/CSE442/2026-Spring/cse-442k/pfp_uploads/" . $row["student_pfp"]
        : null;
 
    $conversations[] = [
        "student_id"              => (int)$row["student_id"],
        "student_name"            => $row["student_name"],
        "student_profile_picture" => $pfpPath,
        "last_message"            => $row["last_message"],
        "last_message_time"       => $row["last_message_time"]
    ];
}
 
json_out([
    "success"       => true,
    "conversations" => $conversations
], 200);
?>