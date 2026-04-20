<?php
include(__DIR__ . "/cors.php");
include(__DIR__ . "/connection.php");
include(__DIR__ . "/auth.php");
$user_id = require_auth($conn);

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    http_response_code(405);
    echo json_encode(["success" => false, "error" => "Method not allowed. Use POST."]);
    exit;
}

try {
    // --- Single user_id column tables ---
    $single_col_tables = [
        "auth_tokens",
        "badges",
        "blackjack_games",
        "coin_toss_games",
        "coin_transactions",
        "double_or_nothing_games",
        "ride_the_bus_games",
        "session_messages",
        "tasks",
        "tutor_profiles",
        "user_items",
        "vent_images",
        "weekly_tasks"
    ];

    foreach ($single_col_tables as $table) {
        $stmt = $conn->prepare("DELETE FROM `$table` WHERE user_id = ?");
        $stmt->bind_param("i", $user_id);
        $stmt->execute();
    }

    // --- friends: check user_id OR friend_id ---
    $stmt = $conn->prepare("DELETE FROM friends WHERE user_id = ? OR friend_id = ?");
    $stmt->bind_param("ii", $user_id, $user_id);
    $stmt->execute();

    // --- friend_requests: check sender_id OR to_user_id ---
    $stmt = $conn->prepare("DELETE FROM friend_requests WHERE sender_id = ? OR to_user_id = ?");
    $stmt->bind_param("ii", $user_id, $user_id);
    $stmt->execute();

    // --- messages: check user_id OR tutor_id ---
    $stmt = $conn->prepare("DELETE FROM messages WHERE user_id = ? OR tutor_id = ?");
    $stmt->bind_param("ii", $user_id, $user_id);
    $stmt->execute();

    // --- sessions: check user1_id OR user2_id ---
    $stmt = $conn->prepare("DELETE FROM sessions WHERE user1_id = ? OR user2_id = ?");
    $stmt->bind_param("ii", $user_id, $user_id);
    $stmt->execute();

    // --- Delete user from users table last ---
    $stmt = $conn->prepare("DELETE FROM users WHERE id = ?");
    $stmt->bind_param("i", $user_id);
    $stmt->execute();

    if ($stmt->affected_rows === 0) {
        http_response_code(404);
        echo json_encode([
            "success" => false,
            "error" => "User not found"
        ]);
        exit;
    }

    echo json_encode([
        "success" => true,
        "message" => "User and all associated data deleted successfully"
    ]);
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        "success" => false,
        "error" => "Server error",
        "details" => $e->getMessage()
    ]);
}