<?php
// auth.php

function get_bearer_token() {
  $headers = getallheaders();
  $auth = $headers["Authorization"] ?? $headers["authorization"] ?? "";
  if (preg_match('/Bearer\s(\S+)/', $auth, $m)) return $m[1];
  return null;
}

function get_cookie_token() {
  return $_COOKIE["auth_token"] ?? null;
}

function require_auth($conn) {
  $token = get_bearer_token();
  if (!$token) $token = get_cookie_token();

  if (!$token) {
    http_response_code(401);
    echo json_encode(["error" => "Missing token"]);
    exit;
  }

  // remove expired tokens
  $conn->query("DELETE FROM auth_tokens WHERE expires_at IS NOT NULL AND expires_at < NOW()");

  // scan valid tokens and verify hash
  $stmt = $conn->prepare("
    SELECT user_id, token_hash
    FROM auth_tokens
    WHERE expires_at IS NULL OR expires_at >= NOW()
  ");
  $stmt->execute();
  $res = $stmt->get_result();

  while ($row = $res->fetch_assoc()) {
    if (password_verify($token, $row["token_hash"])) {
      return (int)$row["user_id"];
    }
  }

  http_response_code(401);
  echo json_encode(["error" => "Invalid or expired token"]);
  exit;
}
