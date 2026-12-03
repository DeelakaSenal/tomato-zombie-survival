<?php

declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');

if (session_status() === PHP_SESSION_NONE) {
	session_set_cookie_params([
		'httponly' => true,
		'secure' => !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off',
		'samesite' => 'Lax'
	]);

	session_start();
}

function sendJson(array $data, int $statusCode = 200): void
{
	http_response_code($statusCode);
	echo json_encode($data);
	exit;
}

function getJsonInput(): array
{
	$input = file_get_contents('php://input');
	$data = json_decode($input, true);

	if (!is_array($data)) {
		sendJson([
			'success' => false,
			'message' => 'Invalid JSON request.'
		], 400);
	}

	return $data;
}

function requireMethod(string $method): void
{
	if ($_SERVER['REQUEST_METHOD'] !== $method) {
		header('Allow: ' . $method);
		sendJson([
			'success' => false,
			'message' => 'Method not allowed.'
		], 405);
	}
}

function requireLogin(): int
{
	if (empty($_SESSION['player_id'])) {
		sendJson([
			'success' => false,
			'message' => 'Please log in to continue.'
		], 401);
	}

	return (int) $_SESSION['player_id'];
}

function getPlayerResponse(array $player): array
{
	return [
		'id' => (int) $player['id'],
		'name' => $player['name'],
		'email' => $player['email']
	];
}

function normalizeEmail(mixed $email): string
{
	return is_string($email) ? strtolower(trim($email)) : '';
}

function validateRegistrationData(array $data): array
{
	$name = is_string($data['name'] ?? null) ? trim($data['name']) : '';
	$email = normalizeEmail($data['email'] ?? null);
	$password = is_string($data['password'] ?? null) ? $data['password'] : '';

	if ($name === '' || $email === '' || $password === '') {
		return ['error' => 'All fields are required.'];
	}

	if (strlen($name) > 100) {
		return ['error' => 'Name must be 100 characters or fewer.'];
	}

	if (!filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($email) > 150) {
		return ['error' => 'Please enter a valid email address.'];
	}

	if (strlen($password) < 8) {
		return ['error' => 'Password must contain at least 8 characters.'];
	}

	return [
		'name' => $name,
		'email' => $email,
		'password' => $password
	];
}

function isValidVerificationToken(mixed $token): bool
{
	return is_string($token) && preg_match('/^[a-f0-9]{64}$/', $token) === 1;
}

function validateScoreData(array $data): ?array
{
	$score = filter_var($data['score'] ?? null, FILTER_VALIDATE_INT);
	$wave = filter_var($data['wave'] ?? null, FILTER_VALIDATE_INT);
	$duration = filter_var($data['duration_seconds'] ?? 0, FILTER_VALIDATE_INT);

	if (
		$score === false ||
		$wave === false ||
		$duration === false ||
		$score < 0 ||
		$wave < 1 ||
		$duration < 0
	) {
		return null;
	}

	return [
		'score' => $score,
		'wave' => $wave,
		'duration_seconds' => $duration
	];
}

function getLeaderboardPlayerResponse(array $player): array
{
	return [
		'player_id' => (int) $player['player_id'],
		'name' => $player['name'],
		'best_score' => (int) $player['best_score'],
		'highest_wave' => (int) $player['highest_wave']
	];
}
