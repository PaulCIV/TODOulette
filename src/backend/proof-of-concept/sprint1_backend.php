<?php
loadEnv(__DIR__ . "/../.env");

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    http_response_code(405);
    echo json_encode(["error" => "Only POST method allowed"]);
    exit;
}

$conn = new mysqli(
    $_ENV['DB_HOST'],
    $_ENV['DB_USER'],
    $_ENV['DB_PASS'],
    $_ENV['DB_NAME']
);


$data = json_decode(file_get_contents("php://input"), true);
$username = $data["username"];
//$password = $_POST["password"];
//$hash = password_hash($password, PASSWORD_DEFAULT);

if (empty($username)) {
    http_response_code(400);
    echo json_encode(["error" => "Cannot retreive user info without username"]);
    exit;
}

$stmt = $conn->prepare("SELECT id, username, coins, completed_task_count FROM userdata WHERE username = ?");
$stmt->bind_param("s", $username);
$stmt->execute();

$result = $stmt->get_result();

if ($result->num_rows === 0) {
    http_response_code(401);
    echo json_encode(["error" => "User does not exist"]);
    exit;
}

$userdata = $result->fetch_assoc();

echo json_encode([
    "success" => true,
    "userdata" => $userdata
]);

$stmt->close();
$conn->close();
>
