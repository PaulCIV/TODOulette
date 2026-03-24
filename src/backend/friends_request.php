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

if (!isset($_POST["username"])) {
    json_out(["error" => "Missing required fields"], 400);
}
$user_id = require_auth($conn);

#POST
if ($_SERVER["REQUEST_METHOD"] == "POST") {

    $request_id = trim($_POST["request_id"] ?? "");
    $type = trim($_POST["type"] ?? "");

    if ($type == "accept") {
        $stmt = $conn->prepare("UPDATE friend_requests SET status = 'accepted' WHERE request_id = ? AND status = 'pending'");
        $stmt->bind_param("s", $request_id);
        $stmt->execute();
        if ($stmt->affected_rows === 0) {
            json_out(["error" => "Request ID not found or already accepted"], 400);
        }

        $stmt = $conn->prepare("INSERT INTO friends (user1_id, user2_id) VALUES (?, ?)");
        $stmt->bind_param("ss", $user_id, $receiver_id);
        $stmt->execute();

        json_out((
            [
            "success" => true,
            "message" => "Friend request accepted successfully"
            ]
        ));
    } else if ($type == "reject") {
        $stmt = $conn->prepare("UPDATE friend_requests SET status = 'rejected' WHERE request_id = ? AND status = 'pending'");
        $stmt->bind_param("s", $request_id);
        $stmt->execute();
        if ($stmt->affected_rows === 0) {
            json_out(["error" => "Request ID not found or already processed"], 400);
        }

        json_out((
            [
            "success" => true,
            "message" => "Friend request rejected successfully"
            ]
        ));
    }
}
json_out(["error" => "Method not allowed"], 405);