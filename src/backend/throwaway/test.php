<?php
include(__DIR__ . "/cors.php");
include(__DIR__ . "/connection.php");
include(__DIR__ . "/auth.php");

function json_out($arr, $code = 200) {
    http_response_code($code);
    echo json_encode($arr);
    exit;
}

if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    json_out(["error" => "Invalid request method"], 405);
}

$user_id = require_auth($conn);

$inviteData = [
    'inviter_name' => 'User1',
    'session_id' => 442
];

triggerPusher('user-channel-2', 'incoming-invite', $inviteData);

json_out([
    "success" => true,
    "coins" => (int)$user["coins"]
]);
