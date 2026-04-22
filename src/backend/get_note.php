<?php
include(__DIR__ . "/cors.php");
include(__DIR__ . "/connection.php");
include(__DIR__ . "/auth.php");
$user_id = require_auth($conn);

try {
    $stmt = $conn->prepare("SELECT text, minimized FROM notes WHERE user_id = ?");
    $stmt->bind_param("i", $user_id);
    $stmt->execute();
    $result = $stmt->get_result();

    if ($result->num_rows === 0) {
        echo json_encode([]);
        exit;
    }

    $note = $result->fetch_assoc();

    echo json_encode([
        "text"      => $note["text"],
        "minimized" => (bool)$note["minimized"]
    ]);
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        "success" => false,
        "error"   => "Server error",
        "details" => $e->getMessage()
    ]);
}