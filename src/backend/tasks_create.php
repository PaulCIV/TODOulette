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

function get_task_columns($conn) {
    $cols = [];
    $res = $conn->query("SHOW COLUMNS FROM tasks");
    if ($res) {
        while ($row = $res->fetch_assoc()) {
            $cols[$row["Field"]] = true;
        }
    }
    return $cols;
}

function has_col($cols, $name) {
    return isset($cols[$name]);
}

function parse_duration_input() {
    $value = null;
    $unit = null;

    if (!isset($_POST["duration"])) {
        if (isset($_POST["duration"][0]) || isset($_POST["duration"][1])) {
            $value = isset($_POST["duration"][0]) ? (int)$_POST["duration"][0] : null;
            $unit = isset($_POST["duration"][1]) ? (int)$_POST["duration"][1] : null;
        } else {
            $value = isset($_POST["duration[0]"]) ? (int)$_POST["duration[0]"] : null;
            $unit = isset($_POST["duration[1]"]) ? (int)$_POST["duration[1]"] : null;
        }

        return [$value, $unit];
    }

    $duration = $_POST["duration"];

    if (is_array($duration)) {
        $value = isset($duration[0]) ? (int)$duration[0] : null;
        $unit = isset($duration[1]) ? (int)$duration[1] : null;
        return [$value, $unit];
    }

    if (is_string($duration)) {
        $decoded = json_decode($duration, true);
        if (is_array($decoded)) {
            $value = isset($decoded[0]) ? (int)$decoded[0] : null;
            $unit = isset($decoded[1]) ? (int)$decoded[1] : null;
            return [$value, $unit];
        }

        $trimmed = trim($duration);
        if (preg_match('/^\[\s*(\d{1,3})\s*,\s*([01])\s*\]$/', $trimmed, $m)) {
            $value = (int)$m[1];
            $unit = (int)$m[2];
            return [$value, $unit];
        }
    }

    return [$value, $unit];
}

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    json_out(["success" => false, "error" => "Invalid request type"], 405);
}

$user_id = require_auth($conn);

$title = trim($_POST["title"] ?? "");
$coin_reward = isset($_POST["coin_reward"]) ? (int)$_POST["coin_reward"] : 5;
$deadline = trim($_POST["deadline"] ?? "");

$energy = $_POST["energy"] ?? null;
$effort = $_POST["effort"] ?? null;

if ($title === "") {
    json_out(["success" => false, "error" => "title required"], 400);
}

if ($coin_reward < 0) {
    $coin_reward = 0;
}
if ($coin_reward > 1000) {
    $coin_reward = 1000;
}

if ($deadline === "") {
    $deadline = null;
} else {
    $ts = strtotime($deadline);
    if ($ts === false) {
        json_out(["success" => false, "error" => "invalid deadline format"], 400);
    }
    $deadline = date("Y-m-d H:i:s", $ts);
}

$priority = 1;

$energy_value = null;
if ($energy !== null && $energy !== "") {
    $energy_value = (int)$energy;
    if ($energy_value < 1) {
        $energy_value = 1;
    }
    if ($energy_value > 5) {
        $energy_value = 5;
    }
}

$effort_value = null;
if ($effort !== null && $effort !== "") {
    $effort_value = (int)$effort;
    if ($effort_value < 1) {
        $effort_value = 1;
    }
    if ($effort_value > 5) {
        $effort_value = 5;
    }
}

list($duration_value, $duration_unit) = parse_duration_input();

if ($duration_value !== null) {
    if ($duration_value < 1) {
        $duration_value = 1;
    }
    if ($duration_value > 999) {
        $duration_value = 999;
    }
}

if ($duration_unit !== null) {
    $duration_unit = ((int)$duration_unit === 1) ? 1 : 0;
}

$duration_string = null;
if ($duration_value !== null && $duration_unit !== null) {
    $duration_string = "[" . $duration_value . "," . $duration_unit . "]";
}

$cols = get_task_columns($conn);

$insert_cols = [];
$placeholders = [];
$types = "";
$params = [];

$add_field = function($col, $type, $value) use (&$insert_cols, &$placeholders, &$types, &$params) {
    $insert_cols[] = $col;
    $placeholders[] = "?";
    $types .= $type;
    $params[] = $value;
};

$add_field("user_id", "i", $user_id);
$add_field("title", "s", $title);
$add_field("coin_reward", "i", $coin_reward);

if (has_col($cols, "deadline")) {
    $add_field("deadline", "s", $deadline);
}

if (has_col($cols, "priority")) {
    $add_field("priority", "i", $priority);
}

if (has_col($cols, "energy")) {
    $add_field("energy", "i", $energy_value);
}

if (has_col($cols, "effort")) {
    $add_field("effort", "i", $effort_value);
}

if (has_col($cols, "duration")) {
    $add_field("duration", "s", $duration_string);
}

if (has_col($cols, "is_completed")) {
    $add_field("is_completed", "i", 0);
}

if (has_col($cols, "created_at")) {
    $insert_cols[] = "created_at";
    $placeholders[] = "NOW()";
}

$sql = "INSERT INTO tasks (" . implode(", ", $insert_cols) . ") VALUES (" . implode(", ", $placeholders) . ")";
$stmt = $conn->prepare($sql);

if (!$stmt) {
    json_out([
        "success" => false,
        "error" => "Failed to prepare insert",
        "sql_error" => $conn->error
    ], 500);
}

if (!empty($params)) {
    $bind_args = [];
    $bind_args[] = $types;

    for ($i = 0; $i < count($params); $i++) {
        $bind_args[] = &$params[$i];
    }

    call_user_func_array([$stmt, "bind_param"], $bind_args);
}

if (!$stmt->execute()) {
    json_out([
        "success" => false,
        "error" => "Failed to create task",
        "sql_error" => $stmt->error
    ], 500);
}

json_out([
    "success" => true,
    "task_id" => (int)$conn->insert_id
]);
