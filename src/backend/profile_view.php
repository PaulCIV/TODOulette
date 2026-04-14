<?php
declare(strict_types=1);

header("Content-Type: application/json");

require_once __DIR__ . "/db.php";

/*
Expected behavior:
- GET only
- Requires valid auth_token cookie (set by login.php)
- Accepts user in GET query string OR urlencoded request body
- 200 for valid user
- 401 if not authenticated
- 404 if user does not exist
- 405 if request method is not GET

Response shape is made compatible with both:
1. backend checks that look for the fields
2. frontend code expecting { success, data: { ... } }
*/

function send_json(int $statusCode, array $payload): void {
    http_response_code($statusCode);
    echo json_encode($payload);
    exit;
}

function get_db_connection(): mysqli {
    global $conn, $mysqli, $db;

    if (isset($conn) && $conn instanceof mysqli) {
        return $conn;
    }
    if (isset($mysqli) && $mysqli instanceof mysqli) {
        return $mysqli;
    }
    if (isset($db) && $db instanceof mysqli) {
        return $db;
    }

    http_response_code(500);
    echo json_encode([
        "success" => false,
        "error" => "Database connection not found"
    ]);
    exit;
}

function table_exists(mysqli $conn, string $tableName): bool {
    $safeTable = $conn->real_escape_string($tableName);
    $result = $conn->query("SHOW TABLES LIKE '{$safeTable}'");
    return $result !== false && $result->num_rows > 0;
}

function get_columns(mysqli $conn, string $tableName): array {
    $columns = [];
    $result = $conn->query("SHOW COLUMNS FROM `{$tableName}`");
    if ($result === false) {
        return $columns;
    }

    while ($row = $result->fetch_assoc()) {
        $columns[] = $row["Field"];
    }

    return $columns;
}

function first_existing(array $candidates, array $existingColumns): ?string {
    foreach ($candidates as $candidate) {
        if (in_array($candidate, $existingColumns, true)) {
            return $candidate;
        }
    }
    return null;
}

function get_input_param(string $key): ?string {
    if (isset($_GET[$key])) {
        $value = trim((string)$_GET[$key]);
        return $value === "" ? null : $value;
    }

    $raw = file_get_contents("php://input");
    if ($raw !== false && $raw !== "") {
        $parsed = [];
        parse_str($raw, $parsed);
        if (isset($parsed[$key])) {
            $value = trim((string)$parsed[$key]);
            return $value === "" ? null : $value;
        }
    }

    return null;
}

function get_bearer_token(): ?string {
    $headers = [];

    if (function_exists("getallheaders")) {
        $headers = getallheaders();
    }

    foreach ($headers as $name => $value) {
        if (strtolower($name) === "authorization") {
            if (preg_match('/Bearer\s+(.+)/i', $value, $matches)) {
                return trim($matches[1]);
            }
        }
    }

    return null;
}

function authenticate(mysqli $conn): bool {
    $token = $_COOKIE["auth_token"] ?? get_bearer_token();

    if (!$token) {
        return false;
    }

    if (!table_exists($conn, "auth_tokens")) {
        return false;
    }

    $columns = get_columns($conn, "auth_tokens");

    $tokenCol = first_existing(["token", "auth_token"], $columns);
    $expiryCol = first_existing(["expires_at", "expires", "token_expires_at"], $columns);

    if ($tokenCol === null) {
        return false;
    }

    if ($expiryCol !== null) {
        $sql = "SELECT 1 FROM auth_tokens WHERE {$tokenCol} = ? AND {$expiryCol} > NOW() LIMIT 1";
    } else {
        $sql = "SELECT 1 FROM auth_tokens WHERE {$tokenCol} = ? LIMIT 1";
    }

    $stmt = $conn->prepare($sql);
    if (!$stmt) {
        return false;
    }

    $stmt->bind_param("s", $token);
    $stmt->execute();
    $result = $stmt->get_result();
    $authenticated = ($result && $result->num_rows > 0);
    $stmt->close();

    return $authenticated;
}

function get_user_record(mysqli $conn, string $username): ?array {
    if (!table_exists($conn, "users")) {
        return null;
    }

    $columns = get_columns($conn, "users");

    $idCol = first_existing(["id", "user_id"], $columns);
    $usernameCol = first_existing(["username"], $columns);
    $avatarCol = first_existing(["pfp_path", "avatar", "avatar_path"], $columns);
    $coinsCol = first_existing(["coins", "balance", "coin_balance"], $columns);

    if ($idCol === null || $usernameCol === null) {
        return null;
    }

    $selectParts = [
        "{$idCol} AS user_id",
        "{$usernameCol} AS username"
    ];

    if ($avatarCol !== null) {
        $selectParts[] = "{$avatarCol} AS avatar";
    } else {
        $selectParts[] = "'default.png' AS avatar";
    }

    if ($coinsCol !== null) {
        $selectParts[] = "{$coinsCol} AS coins";
    } else {
        $selectParts[] = "0 AS coins";
    }

    $sql = "SELECT " . implode(", ", $selectParts) . " FROM users WHERE {$usernameCol} = ? LIMIT 1";
    $stmt = $conn->prepare($sql);

    if (!$stmt) {
        return null;
    }

    $stmt->bind_param("s", $username);
    $stmt->execute();
    $result = $stmt->get_result();

    if (!$result || $result->num_rows === 0) {
        $stmt->close();
        return null;
    }

    $user = $result->fetch_assoc();
    $stmt->close();

    if (empty($user["avatar"])) {
        $user["avatar"] = "default.png";
    }

    $user["coins"] = (int)($user["coins"] ?? 0);

    return $user;
}

function get_completed_task_count(mysqli $conn, int $userId): int {
    if (!table_exists($conn, "tasks")) {
        return 0;
    }

    $columns = get_columns($conn, "tasks");

    $userCol = first_existing(["user_id", "owner_id", "created_by"], $columns);
    if ($userCol === null) {
        return 0;
    }

    $completedCol = first_existing(["completed", "is_completed"], $columns);
    $statusCol = first_existing(["status"], $columns);

    if ($completedCol !== null) {
        $sql = "SELECT COUNT(*) AS total FROM tasks WHERE {$userCol} = ? AND {$completedCol} = 1";
    } elseif ($statusCol !== null) {
        $sql = "SELECT COUNT(*) AS total FROM tasks WHERE {$userCol} = ? AND LOWER({$statusCol}) IN ('completed', 'done')";
    } else {
        return 0;
    }

    $stmt = $conn->prepare($sql);
    if (!$stmt) {
        return 0;
    }

    $stmt->bind_param("i", $userId);
    $stmt->execute();
    $result = $stmt->get_result();

    $count = 0;
    if ($result && $row = $result->fetch_assoc()) {
        $count = (int)$row["total"];
    }

    $stmt->close();
    return $count;
}

function get_user_items(mysqli $conn, int $userId): string {
    // Case 1: user_items table joined to shop_items/items table
    if (table_exists($conn, "user_items")) {
        $userItemsCols = get_columns($conn, "user_items");
        $userCol = first_existing(["user_id"], $userItemsCols);
        $itemIdCol = first_existing(["item_id"], $userItemsCols);

        if ($userCol !== null && $itemIdCol !== null) {
            if (table_exists($conn, "shop_items")) {
                $shopCols = get_columns($conn, "shop_items");
                $shopIdCol = first_existing(["id", "item_id"], $shopCols);
                $shopNameCol = first_existing(["name", "item_name", "title"], $shopCols);

                if ($shopIdCol !== null && $shopNameCol !== null) {
                    $sql = "
                        SELECT s.{$shopNameCol} AS item_name
                        FROM user_items ui
                        INNER JOIN shop_items s ON ui.{$itemIdCol} = s.{$shopIdCol}
                        WHERE ui.{$userCol} = ?
                    ";
                    $stmt = $conn->prepare($sql);
                    if ($stmt) {
                        $stmt->bind_param("i", $userId);
                        $stmt->execute();
                        $result = $stmt->get_result();

                        $items = [];
                        while ($result && $row = $result->fetch_assoc()) {
                            $items[] = $row["item_name"];
                        }
                        $stmt->close();

                        return empty($items) ? "none" : implode(", ", $items);
                    }
                }
            }

            if (table_exists($conn, "items")) {
                $itemsCols = get_columns($conn, "items");
                $itemsIdCol = first_existing(["id", "item_id"], $itemsCols);
                $itemsNameCol = first_existing(["name", "item_name", "title"], $itemsCols);

                if ($itemsIdCol !== null && $itemsNameCol !== null) {
                    $sql = "
                        SELECT i.{$itemsNameCol} AS item_name
                        FROM user_items ui
                        INNER JOIN items i ON ui.{$itemIdCol} = i.{$itemsIdCol}
                        WHERE ui.{$userCol} = ?
                    ";
                    $stmt = $conn->prepare($sql);
                    if ($stmt) {
                        $stmt->bind_param("i", $userId);
                        $stmt->execute();
                        $result = $stmt->get_result();

                        $items = [];
                        while ($result && $row = $result->fetch_assoc()) {
                            $items[] = $row["item_name"];
                        }
                        $stmt->close();

                        return empty($items) ? "none" : implode(", ", $items);
                    }
                }
            }
        }
    }

    // Case 2: purchases table directly storing item names or linking item ids
    if (table_exists($conn, "purchases")) {
        $purchaseCols = get_columns($conn, "purchases");
        $userCol = first_existing(["user_id"], $purchaseCols);
        $itemNameCol = first_existing(["item_name", "name", "title"], $purchaseCols);

        if ($userCol !== null && $itemNameCol !== null) {
            $sql = "SELECT {$itemNameCol} AS item_name FROM purchases WHERE {$userCol} = ?";
            $stmt = $conn->prepare($sql);
            if ($stmt) {
                $stmt->bind_param("i", $userId);
                $stmt->execute();
                $result = $stmt->get_result();

                $items = [];
                while ($result && $row = $result->fetch_assoc()) {
                    $items[] = $row["item_name"];
                }
                $stmt->close();

                return empty($items) ? "none" : implode(", ", $items);
            }
        }

        $itemIdCol = first_existing(["item_id"], $purchaseCols);
        if ($userCol !== null && $itemIdCol !== null && table_exists($conn, "shop_items")) {
            $shopCols = get_columns($conn, "shop_items");
            $shopIdCol = first_existing(["id", "item_id"], $shopCols);
            $shopNameCol = first_existing(["name", "item_name", "title"], $shopCols);

            if ($shopIdCol !== null && $shopNameCol !== null) {
                $sql = "
                    SELECT s.{$shopNameCol} AS item_name
                    FROM purchases p
                    INNER JOIN shop_items s ON p.{$itemIdCol} = s.{$shopIdCol}
                    WHERE p.{$userCol} = ?
                ";
                $stmt = $conn->prepare($sql);
                if ($stmt) {
                    $stmt->bind_param("i", $userId);
                    $stmt->execute();
                    $result = $stmt->get_result();

                    $items = [];
                    while ($result && $row = $result->fetch_assoc()) {
                        $items[] = $row["item_name"];
                    }
                    $stmt->close();

                    return empty($items) ? "none" : implode(", ", $items);
                }
            }
        }
    }

    return "none";
}

function get_user_badges(mysqli $conn, int $userId): array {
    if (!table_exists($conn, "badges") || !table_exists($conn, "milestones")) {
        return [];
    }

    $badgeCols = get_columns($conn, "badges");
    $milestoneCols = get_columns($conn, "milestones");

    $badgeUserCol = first_existing(["user_id"], $badgeCols);
    $badgeMilestoneCol = first_existing(["milestone_id"], $badgeCols);
    $earnedAtCol = first_existing(["earned_at"], $badgeCols);

    $milestoneIdCol = first_existing(["id"], $milestoneCols);
    $milestoneNameCol = first_existing(["name"], $milestoneCols);
    $milestoneDescriptionCol = first_existing(["description"], $milestoneCols);

    if (
        $badgeUserCol === null ||
        $badgeMilestoneCol === null ||
        $milestoneIdCol === null ||
        $milestoneNameCol === null
    ) {
        return [];
    }

    $selectEarnedAt = $earnedAtCol !== null
        ? "b.{$earnedAtCol} AS earned_at"
        : "NULL AS earned_at";

    $selectDescription = $milestoneDescriptionCol !== null
        ? "m.{$milestoneDescriptionCol} AS description"
        : "'' AS description";

    $orderBy = $earnedAtCol !== null
        ? "ORDER BY b.{$earnedAtCol} DESC, m.{$milestoneIdCol} ASC"
        : "ORDER BY m.{$milestoneIdCol} ASC";

    $sql = "
        SELECT
            m.{$milestoneIdCol} AS id,
            m.{$milestoneNameCol} AS name,
            {$selectDescription},
            {$selectEarnedAt}
        FROM badges b
        INNER JOIN milestones m
            ON b.{$badgeMilestoneCol} = m.{$milestoneIdCol}
        WHERE b.{$badgeUserCol} = ?
        {$orderBy}
    ";

    $stmt = $conn->prepare($sql);
    if (!$stmt) {
        return [];
    }

    $stmt->bind_param("i", $userId);
    $stmt->execute();
    $result = $stmt->get_result();

    $badges = [];
    while ($result && $row = $result->fetch_assoc()) {
        $badges[] = [
            "id" => (int)($row["id"] ?? 0),
            "name" => $row["name"] ?? "",
            "description" => $row["description"] ?? "",
            "earned_at" => $row["earned_at"] ?? null
        ];
    }

    $stmt->close();
    return $badges;
}

/* ---------- Method check ---------- */
if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    send_json(405, [
        "success" => false,
        "error" => "Method not allowed"
    ]);
}

$conn = get_db_connection();

/* ---------- Auth check ---------- */
if (!authenticate($conn)) {
    send_json(401, [
        "success" => false,
        "error" => "Unauthorized"
    ]);
}

/* ---------- Input ---------- */
$requestedUsername = get_input_param("user");

if ($requestedUsername === null) {
    send_json(400, [
        "success" => false,
        "error" => "Missing user parameter"
    ]);
}

/* ---------- Fetch target user ---------- */
$user = get_user_record($conn, $requestedUsername);

if ($user === null) {
    send_json(404, [
        "success" => false,
        "error" => "User not found"
    ]);
}

/* ---------- Build response ---------- */
$completedTaskCount = get_completed_task_count($conn, (int)$user["user_id"]);
$items = get_user_items($conn, (int)$user["user_id"]);
$badges = get_user_badges($conn, (int)$user["user_id"]);

$badgeNames = [];
foreach ($badges as $badge) {
    if (!empty($badge["name"])) {
        $badgeNames[] = $badge["name"];
    }
}

$responseData = [
    "username" => $user["username"],
    "avatar" => $user["avatar"],
    "Completed task count" => $completedTaskCount,
    "Coins" => (int)$user["coins"],
    "Items" => $items,
    "Badges" => empty($badgeNames) ? "none" : $badgeNames,
    "badges" => $badges
];

send_json(200, [
    "success" => true,

    // top-level fields for looser backend checks
    "username" => $responseData["username"],
    "avatar" => $responseData["avatar"],
    "Completed task count" => $responseData["Completed task count"],
    "Coins" => $responseData["Coins"],
    "Items" => $responseData["Items"],
    "Badges" => $responseData["Badges"],
    "badges" => $responseData["badges"],

    // nested data object for frontend compatibility
    "data" => $responseData
]);
