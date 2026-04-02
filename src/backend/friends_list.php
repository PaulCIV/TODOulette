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

$user_id = require_auth($conn);

if ($_SERVER["REQUEST_METHOD"] == "GET") {
    $stmt = $conn->prepare(" SELECT fr.request_id, u.username 
        FROM friend_requests fr
        JOIN users u ON fr.sender_id = u.id
        WHERE fr.to_user_id = ? AND status = 0
    ");
    $stmt->bind_param("s", $user_id);
    $stmt->execute();
    $result = $stmt->get_result();
    $requests = [];
    while ($row = $result->fetch_assoc()) {
        $requests[] = [
            "request_id" => $row["request_id"],
            "username" => $row["username"],
        ];
    }

    $stmt = $conn->prepare("
    SELECT 
        u.id AS friend_id, 
        u.username, 
        u.coins 
    FROM friends f
    JOIN users u ON (
        CASE 
            WHEN f.user_id = ? THEN f.friend_id = u.id 
            ELSE f.user_id = u.id 
        END
    )
    WHERE f.user_id = ? OR f.friend_id = ?
    ORDER BY u.coins DESC
    ");

    // 2. Bind the user_id three times (once for the JOIN logic, twice for the WHERE clause)
    $stmt->bind_param("sss", $user_id, $user_id, $user_id);
    $stmt->execute();
    $result = $stmt->get_result();

    $requests2 = [];
    while ($row = $result->fetch_assoc()) {
        $requests2[] = [
            "id" => $row["friend_id"],
            "username"  => $row["username"],
            "coins"     => (int)$row["coins"] // Cast to int for cleaner JSON
         ];
}

    json_out(["requests"=>$requests, "friends" => $requests2]);


}
json_out(["error" => "Method not allowed"], 405);
