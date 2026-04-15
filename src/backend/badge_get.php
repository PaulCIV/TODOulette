<?php
include(__DIR__ . "/cors.php");
include(__DIR__ . "/connection.php");
include(__DIR__ . "/auth.php");
$user_id = require_auth($conn);

// Defaults to the logged-in user if no user_id param is provided
$target_user_id = isset($_GET["user_id"]) ? intval($_GET["user_id"]) : $user_id;

if (!$target_user_id) {
    http_response_code(400);
    echo json_encode([
        "success" => false,
        "error" => "Invalid user_id"
    ]);
    exit;
}

try {
    $stmt = $conn->prepare("
        SELECT
            b.id            AS badge_id,
            b.milestone_id,
            b.earned_at,
            m.name          AS milestone_name,
            m.description   AS milestone_description
        FROM badges b
        JOIN milestones m ON b.milestone_id = m.id
        WHERE b.user_id = ?
        ORDER BY b.earned_at DESC
    ");
    $stmt->bind_param("i", $target_user_id);
    $stmt->execute();
    $result = $stmt->get_result();

    $badges = [];
    while ($row = $result->fetch_assoc()) {
        $badges[] = [
            "badge_id"              => $row["badge_id"],
            "milestone_id"          => $row["milestone_id"],
            "milestone_name"        => $row["milestone_name"],
            "milestone_description" => $row["milestone_description"],
            "earned_at"             => $row["earned_at"]
        ];
    }

    echo json_encode([
        "success" => true,
        "user_id" => $target_user_id,
        "badges"  => $badges
    ]);
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        "success" => false,
        "error" => "Server error",
        "details" => $e->getMessage()
    ]);
}