<?php

require_once __DIR__ . '/../../helpers.php';
require_once __DIR__ . '/../../config/database.php';

requireMethod('POST');

$data = getJsonInput();
$token = $data['token'] ?? '';

if (!is_string($token) || !preg_match('/^[a-f0-9]{64}$/', $token)) {
	sendJson([
		'success' => false,
		'message' => 'This verification link is invalid or has expired.'
	], 400);
}

try {
	$statement = $pdo->prepare(
		'UPDATE players
		 SET email_verified = 1,
		     verification_token_hash = NULL,
		     verification_expires_at = NULL
		 WHERE verification_token_hash = :token_hash
		   AND email_verified = 0
		   AND verification_expires_at > :now'
	);
	$statement->execute([
		'token_hash' => hash('sha256', $token),
		'now' => gmdate('Y-m-d H:i:s')
	]);

	if ($statement->rowCount() !== 1) {
		sendJson([
			'success' => false,
			'message' => 'This verification link is invalid or has expired.'
		], 400);
	}

	sendJson([
		'success' => true,
		'message' => 'Email verified. You can now log in.'
	]);
} catch (PDOException $exception) {
	error_log($exception->getMessage());
	sendJson([
		'success' => false,
		'message' => 'Unable to verify your email.'
	], 500);
}