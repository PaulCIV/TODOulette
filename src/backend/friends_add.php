<?php
include(__DIR__ . "/cors.php");
include(__DIR__ . "/connection.php");
include(__DIR__ . "/auth.php");

$user_id = require_auth($conn);

// 1. Validate input: Now expecting 'username'
if (!isset($_POST["username"]) || empty(trim($_POST["username"]))) {
    http_response_code(400);
    echo json_encode([
        "success" => false,
        "error" => "username required"
    ]);
    exit;
}

$friend_username = trim($_POST["username"]);

try {
    // 2. Fetch the friend's ID based on the username
    $stmt = $conn->prepare("SELECT id FROM users WHERE username = ?");
    $stmt->bind_param("s", $friend_username);
    $stmt->execute();
    $result = $stmt->get_result();

    if ($result->num_rows === 0) {
        http_response_code(404);
        echo json_encode([
            "success" => false,
            "error" => "User not found"
        ]);
        exit;
    }

    $friend_data = $result->fetch_assoc();
    $friend_id = intval($friend_data['id']);

    // 3. Prevent adding yourself
    if ($user_id === $friend_id) {
        http_response_code(400);
        echo json_encode([
            "success" => false,
            "error" => "Cannot add yourself"
        ]);
        exit;
    }

    // 4. Check if already friends
    $stmt = $conn->prepare("
        SELECT 1 FROM friends 
        WHERE (user_id = ? AND friend_id = ?)
           OR (user_id = ? AND friend_id = ?)
    ");
    $stmt->bind_param("iiii", $user_id, $friend_id, $friend_id, $user_id);
    $stmt->execute();
    $result = $stmt->get_result();

    if ($result->num_rows > 0) {
        http_response_code(409);
        echo json_encode([
            "success" => false,
            "error" => "Already friends"
        ]);
        exit;
    }

    // 5. Check if a pending request already exists
    $stmt = $conn->prepare("
        SELECT 1 FROM friend_requests
        WHERE status = 0 AND (
            (sender_id = ? AND to_user_id = ?)
            OR
            (sender_id = ? AND to_user_id = ?)
        )
    ");
    $stmt->bind_param("iiii", $user_id, $friend_id, $friend_id, $user_id);
    $stmt->execute();
    $result = $stmt->get_result();

    if ($result->num_rows > 0) {
        http_response_code(409);
        echo json_encode([
            "success" => false,
            "error" => "Friend request already pending"
        ]);
        exit;
    }

    // 6. Insert friend request
    $stmt = $conn->prepare("
        INSERT INTO friend_requests (sender_id, to_user_id, status)
        VALUES (?, ?, ?)
    ");

    $status = 0;
    $stmt->bind_param("iii", $user_id, $friend_id, $status);
    $stmt->execute();

    echo json_encode([
        "success" => true,
        "message" => "Friend request sent",
        "to_user_id" => $friend_id
    ]);

} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        "success" => false,
        "error" => "Server error"
    ]);
}
