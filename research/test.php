<?php

$db_server = "localhost";
$db_user = "root";
$db_pass = "";
$db_name = "testdb";
$conn = "";

try {
	$conn = mysqli_connect($db_server, $db_user, $db_pass, $db_name);
}

catch (mysqli_sql_exception $ex) {
	echo "Not connected<br>";
}

if ($conn) {
	echo "Connected!!<br>";
}


echo"<h1 style=\"color:red\">Hello world</h1>";

$name = "test1";
$pass = "hunter2";

$sql = "INSERT INTO users (username, password) VALUES ('{$name}', '{$pass}')";
mysqli_query($conn, $sql);

mysqli_close($conn);
?>

