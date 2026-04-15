<?php
include(__DIR__ . "/cors.php");
include(__DIR__ . "/connection.php");
include(__DIR__ . "/auth.php");
$user_id = require_auth($conn);

// Only allow POST requests for image upload
if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    http_response_code(405);
    echo json_encode([
        "success" => false,
        "error"   => "Method not allowed. Use POST."
    ]);
    exit;
}

// Validate that a file was uploaded
if (!isset($_FILES["vent_image"]) || $_FILES["vent_image"]["error"] !== UPLOAD_ERR_OK) {
    http_response_code(400);
    echo json_encode([
        "success" => false,
        "error"   => "No image uploaded or upload error."
    ]);
    exit;
}

$file     = $_FILES["vent_image"];
$mimeType = mime_content_type($file["tmp_name"]);

// Only allow PNG and JPEG, matching the frontend accept attribute
$allowedTypes = ["image/png", "image/jpeg"];
if (!in_array($mimeType, $allowedTypes)) {
    http_response_code(400);
    echo json_encode([
        "success" => false,
        "error"   => "Invalid file type. Only PNG and JPEG are allowed."
    ]);
    exit;
}

// Max file size: 5 MB
$maxSize = 5 * 1024 * 1024;
if ($file["size"] > $maxSize) {
    http_response_code(400);
    echo json_encode([
        "success" => false,
        "error"   => "File too large. Maximum size is 5MB."
    ]);
    exit;
}

// Build upload directory and a unique filename
// __DIR__ is /backend/, so we go one level up to reach /vent_images/
$uploadDir = dirname(__DIR__) . "/vent_images/";
if (!is_dir($uploadDir)) {
    mkdir($uploadDir, 0755, true);
}

$ext      = ($mimeType === "image/png") ? "png" : "jpg";
$filename = "vent_" . $user_id . "_" . time() . "_" . bin2hex(random_bytes(4)) . "." . $ext;
$destPath = $uploadDir . $filename;

if (!move_uploaded_file($file["tmp_name"], $destPath)) {
    http_response_code(500);
    echo json_encode([
        "success" => false,
        "error"   => "Failed to save the uploaded image."
    ]);
    exit;
}

$relativeUrl = "/vent_images/" . $filename;

try {
    $stmt = $conn->prepare("
        INSERT INTO vent_images (user_id, image_url)
        VALUES (?, ?)
    ");
    $stmt->bind_param("is", $user_id, $relativeUrl);
    $stmt->execute();

    echo json_encode([
        "success" => true,
        "user_id" => $user_id,
        "url"     => $relativeUrl,
        "message" => "Vent image uploaded successfully."
    ]);
} catch (Exception $e) {
    // Clean up the saved file if the DB insert fails
    if (file_exists($destPath)) {
        unlink($destPath);
    }

    http_response_code(500);
    echo json_encode([
        "success" => false,
        "error"   => "Server error",
        "details" => $e->getMessage()
    ]);
}
?>