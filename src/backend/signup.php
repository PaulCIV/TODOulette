<?php
ini_set('display_errors',0);
session_start();
include("cors.php");
include("connection.php");

//$user_data = check_login($conn);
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

	$stmt = $conn->prepare("INSERT INTO users (username, password, email) VALUES(?, ?, ?)");
	$stmt->bind_param("sss", $username, password_hash($password, PASSWORD_DEFAULT), $email);
	$stmt->execute();
	$result = $stmt->get_result();

	echo json_encode(["success" => "Success!"]);
	exit;
}

echo json_encode(["error" => "Invalid request type"]);
