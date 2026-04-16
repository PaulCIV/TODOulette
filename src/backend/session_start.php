<?php
ini_set('display_errors', 1);
error_reporting(E_ALL);
header('Content-Type: application/json');

include(__DIR__ . "/cors.php");
include(__DIR__ . "/connection.php");
include(__DIR__ . "/auth.php");
require_once 'pusher_helper.php'; // Contains your triggerPusher function

function json_out($arr, $code = 200) {
  http_response_code($code);
  echo json_encode($arr);
  exit;
}

$my_id = require_auth($conn);

if ($_SERVER["REQUEST_METHOD"] != "POST") {
  json_out(["error" => "Method not allowed"], 405);
}

if (!isset($_POST["friend_id"])) {
  json_out(["error" => "Missing required fields"], 400);
}

$user_id = intval($my_id);
$friend_id = intval($_POST['friend_id']);

// Prevent removing yourself
if ($user_id === $friend_id) {
    http_response_code(400);
    echo json_encode([
        "success" => false,
        "error" => "Cannot session with yourself"
    ]);
    exit;
}


// --- GHOST SESSION CLEANUP (Updated) ---
// We check for 'active' sessions that missed pings (30s)
// AND 'pending' sessions that were abandoned before join (60s)
$active_timeout = date("Y-m-d H:i:s", time() - 30);
$pending_timeout = date("Y-m-d H:i:s", time() - 30);

$cleanup_stmt = $conn->prepare("
    UPDATE sessions 
    SET status = 'finished' 
    WHERE (status = 'active' AND last_heartbeat < ?)
       OR (status = 'pending' AND last_heartbeat < ?)
    AND (user1_id = ? OR user2_id = ?)
");
$cleanup_stmt->bind_param("ssii", $active_timeout, $pending_timeout, $user_id, $user_id);
$cleanup_stmt->execute();




// Prevent duplicate sessions (Check if a pending or active session already exists for these two)
$stmt = $conn->prepare("
    SELECT id FROM sessions 
    WHERE ((user1_id = ? AND user2_id = ?) OR (user1_id = ? AND user2_id = ?))
    AND (status = 'pending' OR status = 'active')
");
$stmt->bind_param("iiii", $user_id, $friend_id, $friend_id, $user_id);
$stmt->execute();
$stmt->store_result();

if ($stmt->num_rows > 0) {
    $stmt->bind_result($existing_id);
    $stmt->fetch();
    json_out([
        "success" => false, 
        "error" => "A session is already in progress.",
        "session_id" => $existing_id
    ], 400);
}

// Prevent session with non friends
$stmt = $conn->prepare("
        SELECT 1 FROM friends 
        WHERE (user_id = ? AND friend_id = ?) 
           OR (user_id = ? AND friend_id = ?)
    ");
$stmt->bind_param("iiii", $user_id, $friend_id, $friend_id, $user_id);
$stmt->execute();
$stmt->store_result();
if ($stmt->num_rows === 0) {
  http_response_code(404);
  echo json_encode([
    "success" => false,
    "error" => "Not friends"
  ]);
  exit;
}

try {
  //$result = $conn->query("SELECT id FROM session_tasks ORDER BY RAND() LIMIT 9");
  $result = $conn->query("SELECT id FROM session_tasks ORDER BY RAND() LIMIT 3");
  $task_ids = [];
  while ($row = $result->fetch_assoc()) {
    $task_ids[] = $row['id'];
  }
  $task_pool_json = json_encode($task_ids);
  
  $stmt = $conn->prepare("INSERT INTO sessions (user1_id, user2_id, status, task_pool, user1_score, user2_score, current_task_id, winner_id) VALUES (?, ?, 'pending', ?, 0, 0, -1, -1)");
  $stmt->bind_param("iis", $my_id, $friend_id, $task_pool_json);
    
  if (!$stmt->execute()) {
    throw new Exception("Execute failed: " . $stmt->error);
  }  
    
    $sessionId = $conn->insert_id;

    echo json_encode([
        "success" => true, 
        "session_id" => $sessionId
    ]);

} catch (Exception $e) {
    echo json_encode([
        "success" => false, 
        "error" => $e->getMessage()
    ]);
}
