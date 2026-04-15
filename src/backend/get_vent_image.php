<?php
// get_vent_image.php
// Returns the most recently uploaded vent image URL for the logged-in user.
// Response shape (success):  { "success": true,  "url": "/vent_images/vent_7_…jpg" }
// Response shape (no image): { "success": true,  "url": null }
// Response shape (error):    { "success": false, "error": "…" }

include(__DIR__ . "/cors.php");
include(__DIR__ . "/connection.php");
include(__DIR__ . "/auth.php");

$user_id = require_auth($conn);   // redirects / exits on failure

if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    http_response_code(405);
    echo json_encode(["success" => false, "error" => "Method not allowed. Use GET."]);
    exit;
}

try {
    $stmt = $conn->prepare("
        SELECT image_url
        FROM   vent_images
        WHERE  user_id = ?
        ORDER  BY id DESC
        LIMIT  1
    ");
    $stmt->bind_param("i", $user_id);
    $stmt->execute();
    $result = $stmt->get_result();
    $row    = $result->fetch_assoc();

    echo json_encode([
        "success" => true,
        "url"     => $row ? $row["image_url"] : null,
    ]);
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        "success" => false,
        "error"   => "Server error",
        "details" => $e->getMessage(),
    ]);
}
?>