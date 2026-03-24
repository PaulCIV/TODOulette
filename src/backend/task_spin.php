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

function safe_int($value, $default = null) {
    if ($value === null || $value === "") {
        return $default;
    }
    return (int)$value;
}

function extract_duration_minutes($task) {
    if (isset($task["duration_minutes"]) && $task["duration_minutes"] !== null && $task["duration_minutes"] !== "") {
        return max(1, (int)$task["duration_minutes"]);
    }

    if (
        isset($task["duration_value"]) &&
        $task["duration_value"] !== null &&
        $task["duration_value"] !== "" &&
        isset($task["duration_unit"]) &&
        $task["duration_unit"] !== null &&
        $task["duration_unit"] !== ""
    ) {
        $value = (int)$task["duration_value"];
        $unit = (int)$task["duration_unit"];
        if ($value < 1) {
            return null;
        }
        return ($unit === 1) ? ($value * 60) : $value;
    }

    if (isset($task["duration"]) && $task["duration"] !== null && $task["duration"] !== "") {
        $raw = $task["duration"];

        if (is_string($raw)) {
            $decoded = json_decode($raw, true);
            if (is_array($decoded) && isset($decoded[0]) && isset($decoded[1])) {
                $value = (int)$decoded[0];
                $unit = (int)$decoded[1];
                if ($value >= 1) {
                    return ($unit === 1) ? ($value * 60) : $value;
                }
            }

            if (preg_match('/^\[\s*(\d{1,3})\s*,\s*([01])\s*\]$/', trim($raw), $m)) {
                $value = (int)$m[1];
                $unit = (int)$m[2];
                return ($unit === 1) ? ($value * 60) : $value;
            }
        }
    }

    return null;
}

function compute_task_weight($task) {
    $weight = 1.0;

    $now = time();

    // Strongest factor: deadline urgency
    if (!empty($task["deadline"])) {
        $deadline_ts = strtotime($task["deadline"]);
        if ($deadline_ts !== false) {
            $seconds_left = $deadline_ts - $now;

            if ($seconds_left <= 0) {
                // Overdue: highest urgency
                $weight += 120.0;
            } else {
                $hours_left = $seconds_left / 3600.0;

                // Stronger boost for nearer deadlines
                if ($hours_left <= 6) {
                    $weight += 80.0;
                } elseif ($hours_left <= 12) {
                    $weight += 50.0;
                } elseif ($hours_left <= 24) {
                    $weight += 30.0;
                } elseif ($hours_left <= 72) {
                    $weight += 15.0;
                } elseif ($hours_left <= 168) {
                    $weight += 8.0;
                } else {
                    $weight += 3.0;
                }

                // Continuous urgency boost too
                $weight += 36.0 / max($hours_left, 1.0);
            }
        }
    }

    // ADHD-friendly: shorter tasks feel easier to start
    $duration_minutes = extract_duration_minutes($task);
    if ($duration_minutes !== null) {
        if ($duration_minutes <= 10) {
            $weight += 12.0;
        } elseif ($duration_minutes <= 20) {
            $weight += 10.0;
        } elseif ($duration_minutes <= 30) {
            $weight += 8.0;
        } elseif ($duration_minutes <= 60) {
            $weight += 5.0;
        } elseif ($duration_minutes <= 120) {
            $weight += 2.0;
        } else {
            $weight -= 2.0;
        }
    }

    // Slight boost for lower effort / lower energy requirement
    $effort_like = null;

    if (isset($task["effort"]) && $task["effort"] !== null && $task["effort"] !== "") {
        $effort_like = (int)$task["effort"];
    } elseif (isset($task["energy"]) && $task["energy"] !== null && $task["energy"] !== "") {
        $effort_like = (int)$task["energy"];
    } elseif (isset($task["priority"]) && $task["priority"] !== null && $task["priority"] !== "") {
        $effort_like = (int)$task["priority"];
    }

    if ($effort_like !== null) {
        if ($effort_like <= 1) {
            $weight += 6.0;
        } elseif ($effort_like === 2) {
            $weight += 4.0;
        } elseif ($effort_like === 3) {
            $weight += 2.0;
        } elseif ($effort_like >= 5) {
            $weight -= 1.0;
        }
    }

    // Small bonus for better reward
    if (isset($task["coin_reward"]) && $task["coin_reward"] !== null && $task["coin_reward"] !== "") {
        $coin_reward = (int)$task["coin_reward"];
        $weight += min(5.0, $coin_reward / 20.0);
    }

    if ($weight < 0.1) {
        $weight = 0.1;
    }

    return $weight;
}

if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    json_out(["success" => false, "error" => "Invalid request type"], 405);
}

$user_id = require_auth($conn);
$cols = get_task_columns($conn);

$select_fields = ["id", "title", "coin_reward"];

$optional_fields = [
    "deadline",
    "priority",
    "energy",
    "effort",
    "duration",
    "duration_value",
    "duration_unit",
    "duration_minutes"
];

foreach ($optional_fields as $field) {
    if (has_col($cols, $field)) {
        $select_fields[] = $field;
    }
}

$where_parts = ["user_id = ?"];
if (has_col($cols, "is_completed")) {
    $where_parts[] = "is_completed = 0";
} elseif (has_col($cols, "completed")) {
    $where_parts[] = "completed = 0";
}

$sql = "
    SELECT " . implode(", ", $select_fields) . "
    FROM tasks
    WHERE " . implode(" AND ", $where_parts);

$stmt = $conn->prepare($sql);
if (!$stmt) {
    json_out([
        "success" => false,
        "error" => "Failed to prepare query",
        "sql_error" => $conn->error
    ], 500);
}

$stmt->bind_param("i", $user_id);

if (!$stmt->execute()) {
    json_out([
        "success" => false,
        "error" => "Failed to fetch tasks",
        "sql_error" => $stmt->error
    ], 500);
}

$res = $stmt->get_result();
$tasks = [];

while ($row = $res->fetch_assoc()) {
    $tasks[] = $row;
}

if (count($tasks) === 0) {
    json_out([
        "success" => true,
        "task" => null,
        "message" => "No incomplete tasks to spin"
    ]);
}

$total_weight = 0.0;
$weighted_tasks = [];

foreach ($tasks as $task) {
    $weight = compute_task_weight($task);
    $task["_weight"] = $weight;
    $weighted_tasks[] = $task;
    $total_weight += $weight;
}

if ($total_weight <= 0) {
    $selected = $weighted_tasks[array_rand($weighted_tasks)];
} else {
    $rand_max = mt_getrandmax();
    $target = (mt_rand() / $rand_max) * $total_weight;

    $running = 0.0;
    $selected = null;

    foreach ($weighted_tasks as $task) {
        $running += $task["_weight"];
        if ($target <= $running) {
            $selected = $task;
            break;
        }
    }

    if ($selected === null) {
        $selected = $weighted_tasks[count($weighted_tasks) - 1];
    }
}

unset($selected["_weight"]);

$response_task = [
    "id" => (int)$selected["id"],
    "title" => $selected["title"],
    "coin_reward" => (int)$selected["coin_reward"]
];

if (isset($selected["deadline"])) {
    $response_task["deadline"] = $selected["deadline"];
}
if (isset($selected["priority"])) {
    $response_task["priority"] = safe_int($selected["priority"]);
}
if (isset($selected["energy"])) {
    $response_task["energy"] = safe_int($selected["energy"]);
}
if (isset($selected["effort"])) {
    $response_task["effort"] = safe_int($selected["effort"]);
}
if (isset($selected["duration"])) {
    $response_task["duration"] = $selected["duration"];
}
if (isset($selected["duration_value"])) {
    $response_task["duration_value"] = safe_int($selected["duration_value"]);
}
if (isset($selected["duration_unit"])) {
    $response_task["duration_unit"] = safe_int($selected["duration_unit"]);
}
if (isset($selected["duration_minutes"])) {
    $response_task["duration_minutes"] = safe_int($selected["duration_minutes"]);
}

json_out([
    "success" => true,
    "task" => $response_task
]);
