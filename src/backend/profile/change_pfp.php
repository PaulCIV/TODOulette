<?php
header("Content-Type: application/json");
include(__DIR__ . "/src/backend/cors.php");
include(__DIR__ . "/src/backend/connection.php");
include(__DIR__ . "/src/backend/auth.php");

function json_out($arr, $code = 200) {
  http_response_code($code);
  echo json_encode($arr);
  exit;
}

#VALIDATE REQUEST FIELDS
if ($_SERVER["REQUEST_METHOD"] !== "POST") json_out(["error" => "Invalid request type"], 405);
if (!isset($_FILES["profile_pic"]) || $_FILES["profile_pic"]["error"] !== UPLOAD_ERR_OK) {
    json_out(["error" => "No file uploaded or upload error occurred"], 400);
}

$user_id = require_auth($conn);

#VALIDATE FILE UPLOAD
if (!isset($_FILES["profile_pic"]) || $_FILES["profile_pic"]["error"] !== UPLOAD_ERR_OK) {
    json_out(["error" => "No file uploaded or upload error occurred"], 400);
}
$file = $_FILES["profile_pic"];

#VALIDATE SIZE
$max_size = 2 * 1024 * 1024; 
if ($file["size"] > $max_size) {
    json_out(["error" => "File too large. Maximum size is 2MB"], 400);
}

#MIME TYPE CHECK
$allowed_types = ["image/jpeg", "image/png"];
$finfo = new finfo(FILEINFO_MIME_TYPE);
$mime_type = $finfo->file($file["tmp_name"]);

if (!in_array($mime_type, $allowed_types)) {
    json_out(["error" => "Invalid file type. Only JPG, PNG, and WebP are allowed"], 400);
}

// GENERATE UNIQUE FILENAME
$extension = pathinfo($file["name"], PATHINFO_EXTENSION);
$new_filename = "profile_" . $user_id . "_" . time() . "." . $extension;
$upload_path = __DIR__ . "/uploads/" . $new_filename;

if (move_uploaded_file($file["tmp_name"], $upload_path)) {
    
    // Save the relative path or filename in the DB
    $stmt = $conn->prepare("UPDATE users SET profile_image = ? WHERE id = ?");
    $stmt->bind_param("si", $new_filename, $user_id);

    if ($stmt->execute()) {
        json_out([
            "success" => true,
            "message" => "Profile picture updated",
            "url" => "/uploads/" . $new_filename
        ]);
    } else {
        json_out(["error" => "Database update failed"], 500);
    }
} else {
    json_out(["error" => "Failed to save uploaded file"], 500);
}