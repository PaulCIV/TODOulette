<?php
include(__DIR__ . "/cors.php");
include(__DIR__ . "/connection.php");
include(__DIR__ . "/auth.php");

$user_id = require_auth($conn);

// Validate input
if (!isset($_POST["id"]) || empty($_POST["id"])) {
    http_response_code(400);
    echo json_encode([
        "success" => false,
        "error" => "id required"
    ]);
    exit;
}

$friend_id = intval($_POST["id"]);

// Prevent removing yourself
if ($user_id === $friend_id) {
    http_response_code(400);
    echo json_encode([
        "success" => false,
        "error" => "Cannot remove yourself"
    ]);
    exit;
}

try {
    // Check if friendship exists
    $stmt = $conn->prepare("
        SELECT 1 FROM friends 
        WHERE (user_id = ? AND friend_id = ?) 
           OR (user_id = ? AND friend_id = ?)
    ");
    $stmt->bind_param("iiii", $user_id, $friend_id, $friend_id, $user_id);
    $stmt->execute();
    $stmt->store_result();

    if ($stmt->num_rows === 0) {
        http_response_code(404);
        echo json_encode([
            "success" => false,
            "error" => "Friendship does not exist"
        ]);
        exit;
    }

    // Delete friendship in both directions
    $stmt = $conn->prepare("
        DELETE FROM friends 
        WHERE (user_id = ? AND friend_id = ?)
           OR (user_id = ? AND friend_id = ?)
    ");
    $stmt->bind_param("iiii", $user_id, $friend_id, $friend_id, $user_id);
    $stmt->execute();

    echo json_encode([
        "success" => true,
        "message" => "Friend removed",
        "friend_id" => $friend_id
    ]);

} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        "success" => false,
        "error" => "Server error",
        "details" => $e->getMessage()
    ]);
}