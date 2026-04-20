<?php
header("Content-Type: application/json");
include(__DIR__ . "/cors.php");
include(__DIR__ . "/connection.php");
include(__DIR__ . "/auth.php");
ini_set('display_errors', 1);
ini_set('display_startup_errors', 1);
error_reporting(E_ALL);

function json_out($arr, $code = 200) {
    http_response_code($code);
    echo json_encode($arr);
    exit;
}

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    json_out(["success" => false, "error" => "Invalid request type"], 405);
}

$user_id = require_auth($conn);

/* check tutor status */
$stmt = $conn->prepare("SELECT tutor FROM users WHERE id = ? LIMIT 1");
if (!$stmt) {
    json_out(["success" => false, "error" => $conn->error], 500);
}

$stmt->bind_param("i", $user_id);
$stmt->execute();
$row = $stmt->get_result()->fetch_assoc();

if (!$row) {
    json_out(["success" => false, "error" => "User not found"], 404);
}

/* already a tutor */
if ((int)$row["tutor"] === 1) {
    json_out([
        "success" => false,
        "message" => "already a tutor"
    ], 400);
}

$subject = $_POST["subject"] ?? null;
$bio = $_POST["bio"] ?? null;

if (!$subject || !$bio) {
    json_out(["success" => false, "error" => "missing fields"], 400);
}

/* start transaction-like safety (manual since mysqli) */
$conn->begin_transaction();

try {

    /* 1. update user */
    $stmt = $conn->prepare("UPDATE users SET tutor = 1 WHERE id = ?");
    if (!$stmt) throw new Exception($conn->error);

    $stmt->bind_param("i", $user_id);
    if (!$stmt->execute()) throw new Exception($stmt->error);

    /* 2. insert profile */
    $stmt = $conn->prepare("
        INSERT INTO tutor_profiles (user_id, subject, bio, rating)
        VALUES (?, ?, ?, 0)
    ");

    if (!$stmt) throw new Exception($conn->error);

    $stmt->bind_param("iss", $user_id, $subject, $bio);

    if (!$stmt->execute()) throw new Exception($stmt->error);

    $conn->commit();

    json_out([
        "success" => true,
        "message" => "Tutor signup successful"
    ]);

} catch (Exception $e) {
    $conn->rollback();

    json_out([
        "success" => false,
        "error" => "Server error",
        "details" => $e->getMessage()
    ], 500);
}