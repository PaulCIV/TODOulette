<?php
header("Content-Type: application/json");
include(__DIR__ . "/cors.php");
include(__DIR__ . "/connection.php");
include(__DIR__ . "/auth.php");

function json_out($arr, $code = 200) {
    http_response_code($code);
    echo json_encode($arr);
    exit;
}

if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    json_out(["error" => "Invalid request type"], 405);
}

$user_id = require_auth($conn);

$query = trim($_GET["query"] ?? "");

if ($query === "") {
    $stmt = $conn->prepare("
        SELECT 
            u.id AS id,
            u.username AS name,
            tp.subject AS subject,
            tp.rating AS rating,
            tp.bio AS bio
        FROM tutor_profiles tp
        INNER JOIN users u ON tp.user_id = u.id
        ORDER BY tp.rating DESC, u.username ASC
    ");
} else {
    $stmt = $conn->prepare("
        SELECT 
            u.id AS id,
            u.username AS name,
            tp.subject AS subject,
            tp.rating AS rating,
            tp.bio AS bio
        FROM tutor_profiles tp
        INNER JOIN users u ON tp.user_id = u.id
        WHERE u.username LIKE ? OR tp.subject LIKE ?
        ORDER BY tp.rating DESC, u.username ASC
    ");
}

if (!$stmt) {
    json_out(["error" => "Prepare failed", "details" => $conn->error], 500);
}

if ($query !== "") {
    $like = "%" . $query . "%";
    $stmt->bind_param("ss", $like, $like);
}

$stmt->execute();
$res = $stmt->get_result();

$tutors = [];
while ($row = $res->fetch_assoc()) {
    $tutors[] = [
        "id" => (int)$row["id"],
        "name" => $row["name"],
        "subject" => $row["subject"],
        "rating" => (float)$row["rating"],
        "bio" => $row["bio"]
    ];
}

json_out([
    "success" => true,
    "message" => count($tutors) > 0 ? "Tutors found" : "No tutors found",
    "tutors" => $tutors
], 200);
?>
