<?php
session_start();
include('cors.php');
include("connection.php");

$user_data = check_login($con);
echo "blah";

?>
