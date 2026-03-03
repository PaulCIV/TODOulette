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
    json_out(["error" => "GET required"], 405);
}

$user_id = require_auth($conn);

$page = $_GET["page"] ?? null;

if ($page === null) {
    json_out(["error" => "page parameter required"], 400);
}

if (!filter_var($page, FILTER_VALIDATE_INT)) {
    json_out(["error" => "page must be integer"], 400);
}

$page = (int)$page;

if ($page <= 0) {
    json_out(["error" => "page must be positive"], 400);
}

$items_per_page = 8;
$offset = ($page - 1) * $items_per_page;

$countResult = $conn->query("SELECT COUNT(*) AS total FROM shop_items");

if (!$countResult) {
    json_out(["error" => "Database error", "details" => $conn->error], 500);
}

$total_row = $countResult->fetch_assoc();
$total_items = (int)$total_row["total"];

if ($total_items === 0) {
    json_out(["error" => "Shop is empty"], 404);
}

if ($offset >= $total_items) {
    json_out(["error" => "Page does not exist"], 404);
}

$stmt = $conn->prepare("
    SELECT id, name, coin_cost, image_url
    FROM shop_items
    ORDER BY coin_cost ASC
    LIMIT ? OFFSET ?
");

if (!$stmt) {
    json_out(["error" => "Prepare failed", "details" => $conn->error], 500);
}

$stmt->bind_param("ii", $items_per_page, $offset);
$stmt->execute();
$result = $stmt->get_result();

$items = [];

while ($row = $result->fetch_assoc()) {
    $items[] = [
        "id" => (int)$row["id"],
        "name" => $row["name"],
        "coin_cost" => (int)$row["coin_cost"],
        "image_url" => $row["image_url"]
    ];
}

json_out([
    "success" => true,
    "page" => $page,
    "items_per_page" => $items_per_page,
    "total_items" => $total_items,
    "total_pages" => ceil($total_items / $items_per_page),
    "items" => $items
]);
