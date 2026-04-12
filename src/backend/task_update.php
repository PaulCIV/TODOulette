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

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    json_out(["error" => "Invalid request type"], 405);
}

$user_id = require_auth($conn);
$task_id = (int)($_POST["task_id"] ?? 0);
$title   = trim($_POST["title"] ?? "");
$weekly  = !empty($_POST["weekly"]) && $_POST["weekly"] == "1";

if ($task_id <= 0) json_out(["error" => "task_id required"], 400);
if ($title === "")  json_out(["error" => "title required"], 400);

if ($weekly) {
    // ── WEEKLY TASK ──────────────────────────────────────────────────────────
    $stmt = $conn->prepare("
        UPDATE weekly_tasks
        SET task = ?
        WHERE id = ? AND user_id = ?
    ");
    if (!$stmt) json_out(["error" => "Prepare failed", "details" => $conn->error], 500);
    $stmt->bind_param("sii", $title, $task_id, $user_id);
    $stmt->execute();

    if ($stmt->affected_rows !== 1) {
        $check = $conn->prepare("SELECT id FROM weekly_tasks WHERE id = ? AND user_id = ? LIMIT 1");
        $check->bind_param("ii", $task_id, $user_id);
        $check->execute();
        $res = $check->get_result();
        if ($res->num_rows === 0) {
            json_out(["error" => "Task not found"], 404);
        }
        json_out(["success" => true, "message" => "No changes made", "task_id" => $task_id]);
    }

    json_out([
        "success"  => true,
        "task"     => ["id" => $task_id, "title" => $title],
    ]);

} else {
    // ── DAILY TASK ───────────────────────────────────────────────────────────
    $has_coin_reward = array_key_exists("coin_reward", $_POST);
    $coin_reward     = (int)($_POST["coin_reward"] ?? 0);

    if ($has_coin_reward) {
        if ($coin_reward < 0)    $coin_reward = 0;
        if ($coin_reward > 1000) $coin_reward = 1000;
        $stmt = $conn->prepare("
            UPDATE tasks
            SET title = ?, coin_reward = ?
            WHERE id = ? AND user_id = ?
        ");
        if (!$stmt) json_out(["error" => "Prepare failed", "details" => $conn->error], 500);
        $stmt->bind_param("siii", $title, $coin_reward, $task_id, $user_id);
        $stmt->execute();
    } else {
        $stmt = $conn->prepare("
            UPDATE tasks
            SET title = ?
            WHERE id = ? AND user_id = ?
        ");
        if (!$stmt) json_out(["error" => "Prepare failed", "details" => $conn->error], 500);
        $stmt->bind_param("sii", $title, $task_id, $user_id);
        $stmt->execute();
    }

    if ($stmt->affected_rows !== 1) {
        $check = $conn->prepare("SELECT id FROM tasks WHERE id = ? AND user_id = ? LIMIT 1");
        $check->bind_param("ii", $task_id, $user_id);
        $check->execute();
        $res = $check->get_result();
        if ($res->num_rows === 0) {
            json_out(["error" => "Task not found"], 404);
        }
        json_out(["success" => true, "message" => "No changes made", "task_id" => $task_id]);
    }

    // Return updated task
    $get = $conn->prepare("
        SELECT id, title, coin_reward, is_completed, completed_at, created_at
        FROM tasks
        WHERE id = ? AND user_id = ?
        LIMIT 1
    ");
    $get->bind_param("ii", $task_id, $user_id);
    $get->execute();
    $row = $get->get_result()->fetch_assoc();

    json_out([
        "success" => true,
        "task"    => [
            "id"           => (int)$row["id"],
            "title"        => $row["title"],
            "coin_reward"  => (int)$row["coin_reward"],
            "is_completed" => (int)$row["is_completed"],
            "completed_at" => $row["completed_at"],
            "created_at"   => $row["created_at"],
        ]
    ]);
}