<?php

require_once __DIR__ . '/../../helpers.php';
require_once __DIR__ . '/../../config/database.php';

requireMethod('POST');

$data = getJsonInput();

$name = trim($data['name'] ?? '');
$email = strtolower(trim($data['email'] ?? ''));
$password = $data['password'] ?? '';

if ($name === '' || $email === '' || $password === '') {
	sendJson([
		'success' => false,
		'message' => 'All fields are required.'
	], 422);
}

if (strlen($name) > 100) {
	sendJson([
		'success' => false,
		'message' => 'Name must be 100 characters or fewer.'
	], 422);
}

if (!filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($email) > 150) {
	sendJson([
		'success' => false,
		'message' => 'Please enter a valid email address.'
	], 422);
}

if (strlen($password) < 8) {
	sendJson([
		'success' => false,
		'message' => 'Password must contain at least 8 characters.'
	], 422);
}

try {
	$check = $pdo->prepare(
		'SELECT id, email_verified FROM players WHERE email = :email LIMIT 1'
	);
	$check->execute(['email' => $email]);
	$existingPlayer = $check->fetch();

	if ($existingPlayer && (int) $existingPlayer['email_verified'] === 1) {
		sendJson([
			'success' => false,
			'message' => 'An account with this email already exists.'
		], 409);
	}

	$verificationToken = bin2hex(random_bytes(32));
	$verificationTokenHash = hash('sha256', $verificationToken);
	$verificationExpiresAt = gmdate('Y-m-d H:i:s', time() + 86400);

	if ($existingPlayer) {
		$statement = $pdo->prepare(
			'UPDATE players
			 SET name = :name,
			     password_hash = :password_hash,
			     verification_token_hash = :token_hash,
			     verification_expires_at = :expires_at
			 WHERE id = :id'
		);
		$statement->execute([
			'name' => $name,
			'password_hash' => password_hash($password, PASSWORD_DEFAULT),
			'token_hash' => $verificationTokenHash,
			'expires_at' => $verificationExpiresAt,
			'id' => $existingPlayer['id']
		]);
	} else {
		$statement = $pdo->prepare(
			'INSERT INTO players
			 (name, email, password_hash, email_verified, verification_token_hash, verification_expires_at)
			 VALUES (:name, :email, :password_hash, 0, :token_hash, :expires_at)'
		);
		$statement->execute([
			'name' => $name,
			'email' => $email,
			'password_hash' => password_hash($password, PASSWORD_DEFAULT),
			'token_hash' => $verificationTokenHash,
			'expires_at' => $verificationExpiresAt
		]);
	}

	sendJson([
		'success' => true,
		'message' => 'Check your email for a verification link.',
		'verificationToken' => $verificationToken
	], 201);
} catch (PDOException $exception) {
	error_log($exception->getMessage());
	sendJson([
		'success' => false,
		'message' => 'Unable to create your account.'
	], 500);
}
