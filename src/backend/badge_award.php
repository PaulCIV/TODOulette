<?php
include(__DIR__ . "/cors.php");
include(__DIR__ . "/connection.php");
include(__DIR__ . "/auth.php");
$user_id = require_auth($conn);

// Validate input
if (!isset($_POST["milestone_id"]) || empty($_POST["milestone_id"])) {
    http_response_code(400);
    echo json_encode([
        "success" => false,
        "error" => "milestone_id required"
    ]);
    exit;
}

$milestone_id = intval($_POST["milestone_id"]);

try {
    // Check milestone exists
    $stmt = $conn->prepare("SELECT id, name FROM milestones WHERE id = ?");
    $stmt->bind_param("i", $milestone_id);
    $stmt->execute();
    $result = $stmt->get_result();

    if ($result->num_rows === 0) {
        http_response_code(404);
        echo json_encode([
            "success" => false,
            "error" => "Milestone does not exist"
        ]);
        exit;
    }

    $milestone = $result->fetch_assoc();

    // Check badge not already earned
    $stmt = $conn->prepare("SELECT 1 FROM badges WHERE user_id = ? AND milestone_id = ?");
    $stmt->bind_param("ii", $user_id, $milestone_id);
    $stmt->execute();
    $stmt->store_result();

    if ($stmt->num_rows > 0) {
        http_response_code(409);
        echo json_encode([
            "success" => false,
            "error" => "Badge already earned for this milestone"
        ]);
        exit;
    }

    // Award badge
    $stmt = $conn->prepare("INSERT INTO badges (user_id, milestone_id) VALUES (?, ?)");
    $stmt->bind_param("ii", $user_id, $milestone_id);
    $stmt->execute();

    echo json_encode([
        "success" => true,
        "message" => "Badge awarded",
        "badge" => [
            "milestone_id" => $milestone_id,
            "milestone_name" => $milestone["name"]
        ]
    ]);
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        "success" => false,
        "error" => "Server error",
        "details" => $e->getMessage()
    ]);
}