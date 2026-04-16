<?php
header("Content-Type: application/json");
ini_set('display_errors', 1);
ini_set('display_startup_errors', 1);
error_reporting(E_ALL);

include(__DIR__ . "/cors.php");
include(__DIR__ . "/connection.php");
include(__DIR__ . "/auth.php");

function json_out($arr, $code = 200) {
    http_response_code($code);
    echo json_encode($arr);
    exit;
}

$user_id = require_auth($conn);


// --- GHOST SESSION CLEANUP (Updated) ---
// We check for 'active' sessions that missed pings (30s)
$active_timeout = date("Y-m-d H:i:s", time() - 30);
$pending_timeout = date("Y-m-d H:i:s", time() - 30);

$cleanup_stmt = $conn->prepare("
    UPDATE sessions 
    SET status = 'finished' 
    WHERE (status = 'active' AND last_heartbeat < ?)
       OR (status = 'pending' AND last_heartbeat < ?)
    AND (user1_id = ? OR user2_id = ?)
");
$cleanup_stmt->bind_param("ssii", $active_timeout, $pending_timeout, $user_id, $user_id);
$cleanup_stmt->execute();


if ($_SERVER["REQUEST_METHOD"] == "GET") {
    // 1. Fetch Pending Friend Requests
    $stmt = $conn->prepare("SELECT fr.request_id, u.username 
        FROM friend_requests fr
        JOIN users u ON fr.sender_id = u.id
        WHERE fr.to_user_id = ? AND status = 0
    ");
    $stmt->bind_param("i", $user_id); // Changed to "i" for integer
    $stmt->execute();
    $result = $stmt->get_result();
    $requests = [];
    while ($row = $result->fetch_assoc()) {
        $requests[] = [
            "request_id" => $row["request_id"],
            "username" => $row["username"],
        ];
    }

    // 2. Fetch Friends and their Active Session ID
    // We use a LEFT JOIN on sessions to see if a game exists between you and the friend
    $stmt = $conn->prepare("
        SELECT 
            u.id AS friend_id, 
            u.username, 
            u.coins,
            s.id AS active_session_id
        FROM friends f
        JOIN users u ON (
            CASE 
                WHEN f.user_id = ? THEN f.friend_id = u.id 
                ELSE f.user_id = u.id 
            END
        )
        LEFT JOIN sessions s ON (
            ((s.user1_id = ? AND s.user2_id = u.id) OR (s.user1_id = u.id AND s.user2_id = ?))
            AND (s.status = 'pending' OR s.status = 'active')
        )
        WHERE f.user_id = ? OR f.friend_id = ?
        ORDER BY u.coins DESC
    ");

    // Bind parameters: 5 integers total
    // 1: Join logic, 2&3: Session check (You & Friend), 4&5: Friend list filter
    $stmt->bind_param("iiiii", $user_id, $user_id, $user_id, $user_id, $user_id);
    $stmt->execute();
    $result = $stmt->get_result();

    $friends = [];
    while ($row = $result->fetch_assoc()) {
        $friends[] = [
            "id" => $row["friend_id"],
            "username"  => $row["username"],
            "coins"     => (int)$row["coins"],
            // If active_session_id is null in DB, return -1 as the frontend expects
            "active_session" => $row["active_session_id"] ? (int)$row["active_session_id"] : -1
        ];
    }

    json_out(["requests" => $requests, "friends" => $friends]);
}

json_out(["error" => "Method not allowed"], 405);
