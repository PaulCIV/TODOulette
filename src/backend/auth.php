<?php
function get_bearer_token() {
    $headers = getallheaders();
    $auth = $headers["Authorization"] ?? $headers["authorization"] ?? "";

    if (preg_match('/Bearer\s(\S+)/', $auth, $matches)) {
        return $matches[1];
    }

    return null;
}

function require_auth($conn) {

    $token = get_bearer_token();

    if (!$token) {
        http_response_code(401);
        echo json_encode(["error" => "Missing token"]);
        exit;
    }

    // delete expired tokens
    $conn->query("DELETE FROM auth_tokens WHERE expires_at IS NOT NULL AND expires_at < NOW()");

    // only check non-expired tokens
    $stmt = $conn->prepare("
        SELECT user_id, token_hash
        FROM auth_tokens
        WHERE expires_at IS NULL OR expires_at >= NOW()
    ");

    $stmt->execute();
    $result = $stmt->get_result();

    while ($row = $result->fetch_assoc()) {
        if (password_verify($token, $row["token_hash"])) {
            return (int)$row["user_id"];
        }
    }

    http_response_code(401);
    echo json_encode(["error" => "Invalid or expired token"]);
    exit;
}
