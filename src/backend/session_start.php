<?php
// Force verbose output for debugging as requested
ini_set('display_errors', 1);
error_reporting(E_ALL);
header('Content-Type: application/json');

include(__DIR__ . "/cors.php");
include(__DIR__ . "/connection.php");
include(__DIR__ . "/auth.php");
require_once 'pusher_helper.php'; // Contains your triggerPusher function

$my_id = $_POST['my_id'];
$friend_id = $_POST['friend_id'];

try {
    // 1. Pick 10 random task IDs from the master list
    $stmt = $pdo->query("SELECT id FROM session_tasks ORDER BY RAND() LIMIT 10");
    $task_ids = $stmt->fetchAll(PDO::FETCH_COLUMN);
    $task_pool_json = json_encode($task_ids);

    // 2. Create the session record
    $sql = "INSERT INTO sessions (user1_id, user2_id, status, task_pool, user1_score, user2_score) 
            VALUES (?, ?, 'pending', ?, 0, 0)";
    $insert = $pdo->prepare($sql);
    $insert->execute([$my_id, $friend_id, $task_pool_json]);
    
    $sessionId = $pdo->lastInsertId();

    // 3. Trigger Pusher to let User 2 know an invite exists
    // We send this to User 2's specific channel
    $inviteData = [
        'inviter_id' => $my_id,
        'inviter_name' => $_POST['my_username'],
        'session_id' => $sessionId
    ];
    
    triggerPusher("user-channel-" . $friend_id, 'incoming-invite', $inviteData);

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
