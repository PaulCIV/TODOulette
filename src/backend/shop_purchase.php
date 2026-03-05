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

$item_id = $_POST["item_id"] ?? null;

if ($item_id === null) {
    json_out(["error" => "item_id required"], 400);
}

if (!filter_var($item_id, FILTER_VALIDATE_INT)) {
    json_out(["error" => "item_id must be integer"], 400);
}

$item_id = (int)$item_id;

$conn->begin_transaction();

try {

    $stmt = $conn->prepare("SELECT coins FROM users WHERE id = ? FOR UPDATE");
    if (!$stmt) throw new Exception($conn->error);

    $stmt->bind_param("i", $user_id);
    $stmt->execute();
    $result = $stmt->get_result();

    if ($result->num_rows === 0) {
        throw new Exception("User not found");
    }

    $user = $result->fetch_assoc();
    $current_coins = (int)$user["coins"];

    /* Get item */
    $stmt = $conn->prepare("
        SELECT id, name, coin_cost 
        FROM shop_items 
        WHERE id = ?
        FOR UPDATE
    ");
    if (!$stmt) throw new Exception($conn->error);

    $stmt->bind_param("i", $item_id);
    $stmt->execute();
    $result = $stmt->get_result();

    if ($result->num_rows === 0) {
        throw new Exception("Item not found");
    }

    $item = $result->fetch_assoc();
    $cost = (int)$item["coin_cost"];

    /* Check duplicate ownership */
    $stmt = $conn->prepare("
        SELECT 1 
        FROM user_items 
        WHERE user_id = ? AND item_id = ?
        LIMIT 1
    ");
    if (!$stmt) throw new Exception($conn->error);

    $stmt->bind_param("ii", $user_id, $item_id);
    $stmt->execute();
    $result = $stmt->get_result();

    if ($result->num_rows > 0) {
        throw new Exception("Item already owned");
    }

    /* Check sufficient coins */
    if ($current_coins < $cost) {
        throw new Exception("Not enough coins");
    }

    $new_balance = $current_coins - $cost;

    /* Deduct coins */
    $stmt = $conn->prepare("UPDATE users SET coins = ? WHERE id = ?");
    if (!$stmt) throw new Exception($conn->error);

    $stmt->bind_param("ii", $new_balance, $user_id);
    $stmt->execute();

    /* Insert ownership */
    $stmt = $conn->prepare("
        INSERT INTO user_items (user_id, item_id)
        VALUES (?, ?)
    ");
    if (!$stmt) throw new Exception($conn->error);

    $stmt->bind_param("ii", $user_id, $item_id);
    $stmt->execute();

    /* Insert ledger entry */
    $stmt = $conn->prepare("
        INSERT INTO coin_transactions
        (user_id, type, amount, reference_id, balance_after)
        VALUES (?, 'purchase', ?, ?, ?)
    ");
    if (!$stmt) throw new Exception($conn->error);

    $negative_cost = -$cost;
    $stmt->bind_param("iiii", $user_id, $negative_cost, $item_id, $new_balance);
    $stmt->execute();

    /* Commit */
    $conn->commit();

} catch (Exception $e) {
    $conn->rollback();

    $message = $e->getMessage();

    // Map known messages to proper status codes
    if ($message === "Item not found") {
        json_out(["error" => $message], 404);
    }

    if ($message === "Not enough coins" || $message === "Item already owned") {
        json_out(["error" => $message], 400);
    }

    json_out(["error" => "Purchase failed", "details" => $message], 500);
}

json_out([
    "success" => true,
    "purchased" => [
        "id" => $item_id,
        "name" => $item["name"],
        "cost" => $cost
    ],
    "new_balance" => $new_balance
]);
