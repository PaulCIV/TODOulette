<?php
include(__DIR__ . "/cors.php");
include(__DIR__ . "/connection.php");
include(__DIR__ . "/auth.php");
$user_id = require_auth($conn);

$text = isset($_POST["text"]) ? $_POST["text"] : null;
$minimized = isset($_POST["minimized"]) ? $_POST["minimized"] : null;

// Convert minimized to boolean integer (default false)
$minimized_val = 0;
if ($minimized !== null) {
    $minimized_val = (strtolower(trim($minimized)) === "true" || $minimized === "1") ? 1 : 0;
}

try {
    // Ensure a row exists for this user
    $stmt = $conn->prepare("INSERT IGNORE INTO notes (user_id, text, minimized) VALUES (?, '', 0)");
    $stmt->bind_param("i", $user_id);
    $stmt->execute();

    // Update only the fields that were provided
    if ($text !== null && $minimized !== null) {
        $stmt = $conn->prepare("UPDATE notes SET text = ?, minimized = ? WHERE user_id = ?");
        $stmt->bind_param("sii", $text, $minimized_val, $user_id);
    } elseif ($text !== null) {
        $stmt = $conn->prepare("UPDATE notes SET text = ? WHERE user_id = ?");
        $stmt->bind_param("si", $text, $user_id);
    } else {
        $stmt = $conn->prepare("UPDATE notes SET minimized = ? WHERE user_id = ?");
        $stmt->bind_param("ii", $minimized_val, $user_id);
    }

    $stmt->execute();

    echo json_encode(["success" => true]);
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        "success" => false,
        "error" => "Server error",
        "details" => $e->getMessage()
    ]);
}