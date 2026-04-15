<?php
include(__DIR__ . "/cors.php");
include(__DIR__ . "/connection.php");
include(__DIR__ . "/auth.php");

function json_out($arr, $code = 200) {
    http_response_code($code);
    echo json_encode($arr);
    exit;
}

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    json_out(["error" => "POST required"], 405);
}

$user_id = require_auth($conn);

try {

    // fetch their owned games
    $stmt = $conn->prepare("SELECT * FROM user_items WHERE user_id = ? AND item_id IN (5, 6)");
    if (!$stmt) throw new Exception($conn->error);
    $stmt->bind_param("i", $user_id);
    $stmt->execute();
    $result = $stmt->get_result();
    $items = ["cards" => false, "dice" => false, "active" => 0];
    while ($row = $result->fetch_assoc()) {
        if ($row["item_id"] == 5)      $items["cards"] = true;
        else if ($row["item_id"] == 6) $items["dice"]  = true;
    }


    if ($_POST['active_game'] == "cards") $set_to = 5;
    else if ($_POST['active_game'] == "dice") $set_to = 6;
    else $set_to = 0;

    // check if allowed to set to this game
    if ($set_to == 1 && !$items["cards"]) {
        json_out(["success" => false, "error" => "You don't have the cards game"], 400);
    } else if ($set_to == 2 && !$items["dice"]) {
        json_out(["success" => false, "error" => "You don't have the dice game"], 400);
    }

    //if allowed, update active game
    $stmt = $conn->prepare("UPDATE users SET active_game = ? WHERE id = ?");
    if (!$stmt) throw new Exception($conn->error);
    $stmt->bind_param("ii", $set_to, $user_id);
    $stmt->execute();
    $result = $stmt->get_result();

    json_out(["success" => true, "set-to" => $set_to]);

} catch (Exception $e) {
    json_out(["success" => false, "error" => $e->getMessage()], 500);
}