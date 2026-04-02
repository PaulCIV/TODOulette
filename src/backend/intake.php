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

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    json_out(["error" => "Invalid request type"], 405);
    exit;
}

$user_id = require_auth($conn);
$stmt = $conn->prepare("SELECT form_id FROM users WHERE id = ?");
$stmt->bind_param("i", $user_id);
$stmt->execute();
$result = $stmt->get_result();
if ($result->num_rows > 0) {
    $row = $result->fetch_assoc();
    if ((int)$row['form_id'] !== -1) {
        json_out(['error' => 'User has already submitted the form'], 400);
        exit;
    }
} else {
    json_out(['error' => 'User not found'], 404);
    exit;
}

const INTAKE_FIELDS = [
    'job'      => 5,
    'neuro'    => 5,
    'distract' => 5,
    'burn'     => 5,
    'tired'    => 5,
    'time'     => 5,
    'water'    => 5,
];

$received_keys = array_keys($_POST);
$expected_keys = array_keys(INTAKE_FIELDS);

//Check for missing fields
$missing = array_diff($expected_keys, $received_keys);
if (!empty($missing)) {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'error'   => 'Missing required form field(s): ' . implode(', ', $missing)
    ]);
    exit;
}

//Check for invalid/unexpected fields
$unexpected = array_diff($received_keys, $expected_keys);
if (!empty($unexpected)) {
    http_response_code(400);
    json_out(['error'   => 'Invalid form field(s): ' . implode(', ', $unexpected)], 400);
    exit;
}

//Validate each field: must be an integer string, and in range -1 or 0..max_index
$answers = [];
foreach (INTAKE_FIELDS as $key => $max_index) {
    $raw = $_POST[$key];

    // Must be a bare integer string: optional leading minus, then digits only
    // Rejects: "2.5", "3hf7", "  ", "&", ",,", "==", "3.0", SQL injections, etc.
    if (!preg_match('/^-?\d+$/', $raw)) {
        http_response_code(400);
        json_out(['error'   => "Invalid value for field '$key': must be an integer"], 400);      
        exit;
    }

    $val = (int)$raw;

    // Valid range: -1 (unanswered) or 0..$max_index
    if ($val !== -1 && ($val < 0 || $val > $max_index)) {
        http_response_code(400);
        json_out(['error'   => "Invalid value for field '$key': out of range (-1 to $max_index)"], 400);
        exit;
    }

    $answers[$key] = $val;
}


$stmt = $conn->prepare("INSERT INTO forms (job, neuro, distract, burn, tired, time, water) VALUES (?, ?, ?, ?, ?, ?, ?)");
$stmt->bind_param("iiiiiii",
    $answers['job'],
    $answers['neuro'],
    $answers['distract'],
    $answers['burn'],
    $answers['tired'],
    $answers['time'],
    $answers['water']
);
$stmt->execute();
$form_id = $conn->insert_id;

$upd = $conn->prepare("UPDATE users SET form_id = ? WHERE id = ?");
$upd->bind_param("ii", $form_id, $user_id);
$upd->execute();

json_out([
    'success' => true,
    'answers' => $answers,
    'form_id' => $form_id
]);