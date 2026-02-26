<?php
ini_set('display_errors',0);
session_start();
include("cors.php");
include("connection.php");

function json_out($arr, $code = 200) {
    http_response_code($code);
    echo json_encode($arr);
    exit;
}

if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    json_out(["error" => "Invalid request method"], 405);
}


$user_id = require_auth($conn);

$stmt = $conn->prepare("SELECT coins FROM users WHERE id = ?");
$stmt->bind_param("i", $user_id);
$stmt->execute();
$result = $stmt->get_result();


if ($_SERVER["REQUEST_METHOD"] == "POST") {
	$username = $_POST["username"];
	$email = $_POST["email"];
	$password = $_POST["password"];

	if (empty($username)) {
		echo json_encode(["error" => "Username field empty"]);
		exit;
	}

	if (empty($email)) {
		echo json_encode(["error" => "Email field empty"]);
		exit;
	}

	if (empty($password)) {
		echo json_encode(["error" => "Password cannot be empty"]);
		exit;
	}

	//check if username is taken
	$stmt = $conn->prepare("SELECT 1 FROM users WHERE username = ? LIMIT 1");
	$stmt->bind_param("s", $username);
	$stmt->execute();
	$result = $stmt->get_result();
	
	if ($result->num_rows > 0) {
		echo json_encode(["error" => "Username is already taken"]);
		exit;
	}

	//check if password is taken
	$stmt = $conn->prepare("SELECT 1 FROM users WHERE email = ? LIMIT 1");
	$stmt->bind_param("s", $email);
	$stmt->execute();
	$result = $stmt->get_result();
	
	if ($result->num_rows > 0) {
		echo json_encode(["error" => "User with this email already exists"]);
		exit;
	}

	//check email validity
	if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
		echo json_encode(["error" => "Invalid email"]);
		exit;
	}

	$stmt = $conn->prepare("INSERT INTO users (username, password_hash, email, created_at) VALUES(?, ?, ?, NOW())");
	$stmt->bind_param("sss", $username, password_hash($password, PASSWORD_DEFAULT), $email);
	$stmt->execute();

	echo json_encode(["success" => "Success!"]);
	exit;
}

echo json_encode(["error" => "Invalid request type"]);
