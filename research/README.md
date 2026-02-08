## XAMPP
XAMPP allows you to have a local server on your own computer to test backend stuff
You can download the version thats the same as aptitude/cattle from here:
https://sourceforge.net/projects/xampp/files/XAMPP%20Windows/7.4.33/xampp-windows-x64-7.4.33-0-VC15-installer.exe/download

XAMPP has PHP, MySQL, phpMyAdmin included

After installing launch the XAMPP control panel
Start the Apache and MySQL servers
## htdocs
For what you've made to be visible in the browser you need to put the website files in the htdocs folder thats installed w/ XAMPP
For example, you can make a folder called 'test' right under htdocs and make a basic 'index.html' in that. Now when you go to 'localhost/test' you can see the contents of it.

To be able to use PHP you need to set up the github repo inside the htdocs folder. Also once you've done that consider adding the php directory your PATH environment variable to be able to run `php x.php` from the command line if you so please.

# PHP syntax
```php
//optional html

<?php
//php code

?>
```
- `echo` is like print but it prints to the 'html' sent to browser
- variables start with a `$`
- Can use echo like fstrings in python
```php
$name = "test1";
echo "Hello {$name}";
```

Standard stuff like math, conditionals, loops, switches etc all apply.

## Arrays
```php
$names = array("alice", "bob", "pubert"); //array syntax

foreach ($names as $name) { //iterate array using foreach
	echo "{$name} <br>";
}
//array_push() and array_pop() are self explanatory

$login_info = array("alice"=>"p1", "bob"=>"p2", "pubert"=>"p3"); //associative array aka hashmap syntax
```
## Superglobal Variables
```php
$_POST //info received from a POST request
$_GET //info received from a GET request
$_COOKIE //Array of variables passed from browser cookies
$_SESSION //Array of variables in session

$_SERVER //Pretty much everything

if(isset($_POST["login"])){ //isset 
	$username = $_POST["username"];
}
```
## Cookies
```php
setcookie("favorite_food", "pizza", time()+86400, "/");
//cookies are key-value pairs, with an expiration time and filepath
//use forwards slash alone for base path
```
## Sessions
If you start a session you can use things in the session superglobal variable across multiple pages to keep variables

# SQL
Go to `localhost/phpmyadmin` in the browser after starting Apache and SQL in XAMPP
You can configure the database from here

Make a new database by going to 'Databases' and clicking 'Create'
For example, to use my example test.php make one called `testdb`
Add a table to that database using 'Create new table'
That lets you pick number of columns and types of columns, make a table named `users` with an int column `id`, a varchar(string) column `username` and a char\[length256] column `password`
```php
$db_server = "localhost";
$db_user = "root";
$db_pass = "";
$db_name = "testdb";
$conn = ""; //info to connect to database

try {
	$conn = mysqli_connect($db_server, $db_user, $db_pass, $db_name);
}

catch (mysqli_sql_exception $ex) { //need try catch, otherwise ugly error
	echo "Not connected<br>";
}

if ($conn) {
	echo "Connected!!<br>";
}
```

Adding a username and password to db for example
```php
$sql = "INSERT INTO users (username, password) VALUES ('{$name}', '{$pass}')";
mysqli_query($conn, $sql);
```
Make sure to `mysqli_close` at the end
