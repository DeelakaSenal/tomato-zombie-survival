<?php

declare(strict_types=1);

$defaultDatabase = __DIR__ . '/../../database/zombie_survival.sqlite';
$legacyDatabase = __DIR__ . '/../../database/tomato_zombie_survival.sqlite';
$database = getenv('DB_PATH') ?: (
	!is_file($defaultDatabase) && is_file($legacyDatabase)
		? $legacyDatabase
		: $defaultDatabase
);

try {
	$pdo = new PDO(
		'sqlite:' . $database,
		null,
		null,
		[
			PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
			PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC
		]
	);

	$pdo->exec('PRAGMA foreign_keys = ON');
	$schema = file_get_contents(__DIR__ . '/../../database/schema.sql');

	if ($schema === false) {
		throw new PDOException('Unable to read the SQLite schema.');
	}

	$pdo->exec($schema);
	$playerColumns = $pdo->query('PRAGMA table_info(players)')->fetchAll(PDO::FETCH_COLUMN, 1);

	if (!in_array('email_verified', $playerColumns, true)) {
		$pdo->exec('ALTER TABLE players ADD COLUMN email_verified INTEGER NOT NULL DEFAULT 1');
	}

	if (!in_array('verification_token_hash', $playerColumns, true)) {
		$pdo->exec('ALTER TABLE players ADD COLUMN verification_token_hash TEXT');
	}

	if (!in_array('verification_expires_at', $playerColumns, true)) {
		$pdo->exec('ALTER TABLE players ADD COLUMN verification_expires_at TEXT');
	}
} catch (PDOException $exception) {
	error_log($exception->getMessage());

	http_response_code(500);
	header('Content-Type: application/json; charset=utf-8');

	echo json_encode([
		'success' => false,
		'message' => 'Database connection failed.'
	]);

	exit;
}
