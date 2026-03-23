<?php
include(__DIR__ . "/cors.php");
include(__DIR__ . "/connection.php");
include(__DIR__ . "/auth.php");

$user_id = require_auth($conn);

// Validate input
if (!isset($_POST["friend_id"]) || empty($_POST["friend_id"])) {
    http_response_code(400);
    echo json_encode([
        "success" => false,
        "error" => "friend_id required"
    ]);
    exit;
}

$friend_id = intval($_POST["friend_id"]);

// Prevent adding yourself
if ($user_id === $friend_id) {
    http_response_code(400);
    echo json_encode([
        "success" => false,
        "error" => "Cannot add yourself"
    ]);
    exit;
}

try {

    // Check if friend exists
    $stmt = $conn->prepare("SELECT id FROM users WHERE id = ?");
    $stmt->bind_param("i", $friend_id);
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

    // Check if already friends
    $stmt = $conn->prepare("
        SELECT 1 FROM friends 
        WHERE user_id = ? AND friend_id = ?
    ");
    $stmt->bind_param("ii", $user_id, $friend_id);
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

    // Insert friendship
    $stmt = $conn->prepare("
        INSERT INTO friends (user_id, friend_id)
        VALUES (?, ?)
    ");
    $stmt->bind_param("ii", $user_id, $friend_id);
    $stmt->execute();

    echo json_encode([
        "success" => true,
        "message" => "Friend added",
        "friend_id" => $friend_id
    ]);

} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        "success" => false,
        "error" => "Server error"
    ]);
}