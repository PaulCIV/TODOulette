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

    $set_to = $_POST['active_game'];

    $stmt = $conn->prepare("UPDATE users SET active_game = ? WHERE id = ?");
    if (!$stmt) throw new Exception($conn->error);
    $stmt->bind_param("ii", $set_to, $user_id);
    $stmt->execute();
    $result = $stmt->get_result();

    $items = ["cards" => false, "dice" => false, "active" => 0];
    while ($row = $result->fetch_assoc()) {
        if ($row["item_id"] == 5)      $items["cards"] = true;
        else if ($row["item_id"] == 6) $items["dice"]  = true;
    }

    $stmt = $conn->prepare("SELECT active_game FROM users WHERE id = ?");
    $stmt->bind_param("i", $user_id);
    $stmt->execute();
    $result = $stmt->get_result();
    if ($row = $result->fetch_assoc()) {
        $items["active"] = $row["active_game"];
    }

    json_out(["success" => true, "items" => $items]);

} catch (Exception $e) {
    json_out(["success" => false, "error" => $e->getMessage()], 500);
}