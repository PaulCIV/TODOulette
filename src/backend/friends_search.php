<?php
include(__DIR__ . "/cors.php");
include(__DIR__ . "/connection.php");
include(__DIR__ . "/auth.php");

$user_id = require_auth($conn);

// Get query
$query = $_GET["query"] ?? "";

try {
    $search = "%" . trim($query) . "%";

    $stmt = $conn->prepare("
        SELECT id, username 
        FROM users 
        WHERE username LIKE ?
    ");
    $stmt->bind_param("s", $search);
    $stmt->execute();

    $result = $stmt->get_result();

    $users = [];
    while ($row = $result->fetch_assoc()) {
        $users[] = $row;
    }

    echo json_encode([
        "success" => true,
        "results" => $users
    ]);

} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        "success" => false,
        "error" => "Server error"
    ]);
}
