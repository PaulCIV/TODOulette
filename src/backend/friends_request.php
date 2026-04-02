<?php
header("Content-Type: application/json");
ini_set('display_errors', 1);
ini_set('display_startup_errors', 1);
error_reporting(E_ALL);
include(__DIR__ . "/cors.php");
include(__DIR__ . "/connection.php");
include(__DIR__ . "/auth.php");

function json_out($arr, $code = 200) {
  http_response_code($code);
  echo json_encode($arr);
  exit;
}
#pending = 0; accepted = 1; rejected = 2

$user_id = require_auth($conn);

#POST
if ($_SERVER["REQUEST_METHOD"] == "POST") {
    if (!isset($_POST["type"]) || !isset($_POST["request_id"])) {
        json_out(["error" => "Missing required fields"], 400);
    }

    $request_id = trim($_POST["request_id"] ?? "");
    $type = trim($_POST["type"] ?? "");

    if ($type == "accept") {
        $stmt = $conn->prepare("SELECT sender_id, to_user_id FROM friend_requests WHERE request_id = ? AND to_user_id = ?");
        $stmt->bind_param("ss", $request_id, $user_id);
        $stmt->execute();
        $row = $stmt->get_result()->fetch_assoc();

        if (!$row) {
            json_out(["error" => "Request not found or you are not authorized to accept this"], 403);
        }
        $receiver_id = ($row["sender_id"] == $user_id) ? $row["to_user_id"] : $row["sender_id"];
        $stmt = $conn->prepare("UPDATE friend_requests SET status = '1' WHERE request_id = ? AND status = '0'");
        $stmt->bind_param("s", $request_id);
        $stmt->execute();
        if ($stmt->affected_rows === 0) {
            json_out(["error" => "Request ID not found or already accepted"], 400);
        }

        $stmt = $conn->prepare("INSERT INTO friends (user_id, friend_id) VALUES (?, ?)");
        $stmt->bind_param("ss", $user_id, $receiver_id);
        $stmt->execute();

        json_out((
            [
            "success" => true,
            "message" => "Friend request accepted successfully"
            ]
        ));
    } else if ($type == "reject") {
        $stmt = $conn->prepare("UPDATE friend_requests SET status = '2' WHERE request_id = ? AND status = '0'");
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

else if ($_SERVER["REQUEST_METHOD"] == "GET") {
    $stmt = $conn->prepare("SELECT * from friend_requests WHERE to_user_id = ? AND status = '0'");
    $stmt->bind_param("s", $user_id);
    $stmt->execute();
    $result = $stmt->get_result();
    $requests = [];
    while ($row = $result->fetch_assoc()) {
        $requests[] = [
            "request_id" => $row["request_id"],
            "sender_id" => $row["sender_id"],
        ];
    }
    json_out(["requests" => $requests]);


}
else {
    json_out(["error" => "Method not allowed"], 405);
}
