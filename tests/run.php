<?php

declare(strict_types=1);

require_once __DIR__ . '/../backend/helpers.php';

$assertSame = static function (mixed $expected, mixed $actual): void {
	if ($actual !== $expected) {
		throw new RuntimeException('Expected ' . json_encode($expected) . ', got ' . json_encode($actual));
	}
};

$tests = [
	'getPlayerResponse returns only public player fields' => static function () use ($assertSame): void {
		$player = getPlayerResponse([
			'id' => '42',
			'name' => 'Tomato',
			'email' => 'tomato@example.com',
			'password_hash' => 'should-not-be-returned'
		]);

		$expected = [
			'id' => 42,
			'name' => 'Tomato',
			'email' => 'tomato@example.com'
		];

		$assertSame($expected, $player);
	},
	'normalizeEmail trims and lowercases an email' => static function () use ($assertSame): void {
		$assertSame('player@example.com', normalizeEmail('  Player@Example.com  '));
	},
	'normalizeEmail rejects non-string values' => static function () use ($assertSame): void {
		$assertSame('', normalizeEmail(['player@example.com']));
	},
	'validateRegistrationData normalizes valid input' => static function () use ($assertSame): void {
		$assertSame(
			['name' => 'Tomato', 'email' => 'tomato@example.com', 'password' => 'tomato-pass'],
			validateRegistrationData([
				'name' => ' Tomato ',
				'email' => ' TOMATO@example.com ',
				'password' => 'tomato-pass'
			])
		);
	},
	'validateRegistrationData accepts maximum name length and minimum password length' => static function () use ($assertSame): void {
		$assertSame(
			[
				'name' => str_repeat('T', 100),
				'email' => 'tomato@example.com',
				'password' => '12345678'
			],
			validateRegistrationData([
				'name' => str_repeat('T', 100),
				'email' => 'tomato@example.com',
				'password' => '12345678'
			])
		);
	},
	'validateRegistrationData rejects missing and non-string values' => static function () use ($assertSame): void {
		$assertSame(['error' => 'All fields are required.'], validateRegistrationData([]));
		$assertSame(
			['error' => 'All fields are required.'],
			validateRegistrationData(['name' => [], 'email' => 'tomato@example.com', 'password' => '12345678'])
		);
	},
	'validateRegistrationData rejects names longer than 100 characters' => static function () use ($assertSame): void {
		$assertSame(
			['error' => 'Name must be 100 characters or fewer.'],
			validateRegistrationData([
				'name' => str_repeat('T', 101),
				'email' => 'tomato@example.com',
				'password' => '12345678'
			])
		);
	},
	'validateRegistrationData rejects invalid email addresses' => static function () use ($assertSame): void {
		$assertSame(
			['error' => 'Please enter a valid email address.'],
			validateRegistrationData([
				'name' => 'Tomato',
				'email' => 'not-an-email',
				'password' => '12345678'
			])
		);
	},
	'validateRegistrationData rejects passwords shorter than eight characters' => static function () use ($assertSame): void {
		$assertSame(
			['error' => 'Password must contain at least 8 characters.'],
			validateRegistrationData([
				'name' => 'Tomato',
				'email' => 'tomato@example.com',
				'password' => '1234567'
			])
		);
	},
	'isValidVerificationToken accepts 64 lowercase hexadecimal characters' => static function () use ($assertSame): void {
		$assertSame(true, isValidVerificationToken(str_repeat('a1', 32)));
	},
	'isValidVerificationToken rejects malformed tokens' => static function () use ($assertSame): void {
		$assertSame(false, isValidVerificationToken(str_repeat('a', 63)));
		$assertSame(false, isValidVerificationToken(str_repeat('a', 65)));
		$assertSame(false, isValidVerificationToken(str_repeat('A', 64)));
		$assertSame(false, isValidVerificationToken(str_repeat('g', 64)));
		$assertSame(false, isValidVerificationToken(123));
	},
	'validateScoreData accepts valid integer fields and defaults duration' => static function () use ($assertSame): void {
		$assertSame(
			['score' => 0, 'wave' => 1, 'duration_seconds' => 0],
			validateScoreData(['score' => '0', 'wave' => '1'])
		);
	},
	'validateScoreData accepts non-negative duration' => static function () use ($assertSame): void {
		$assertSame(
			['score' => 125, 'wave' => 3, 'duration_seconds' => 90],
			validateScoreData(['score' => '125', 'wave' => '3', 'duration_seconds' => '90'])
		);
	},
	'validateScoreData rejects missing score' => static function () use ($assertSame): void {
		$assertSame(null, validateScoreData(['wave' => 1]));
	},
	'validateScoreData rejects non-integer score' => static function () use ($assertSame): void {
		$assertSame(null, validateScoreData(['score' => '1.5', 'wave' => 1]));
	},
	'validateScoreData rejects negative score' => static function () use ($assertSame): void {
		$assertSame(null, validateScoreData(['score' => -1, 'wave' => 1]));
	},
	'validateScoreData rejects wave below one' => static function () use ($assertSame): void {
		$assertSame(null, validateScoreData(['score' => 1, 'wave' => 0]));
	},
	'validateScoreData rejects negative duration' => static function () use ($assertSame): void {
		$assertSame(null, validateScoreData(['score' => 1, 'wave' => 1, 'duration_seconds' => -1]));
	},
	'getLeaderboardPlayerResponse normalizes numeric fields' => static function () use ($assertSame): void {
		$assertSame(
			[
				'player_id' => 8,
				'name' => 'Tomato',
				'best_score' => 250,
				'highest_wave' => 6
			],
			getLeaderboardPlayerResponse([
				'player_id' => '8',
				'name' => 'Tomato',
				'best_score' => '250',
				'highest_wave' => '6',
				'email' => 'tomato@example.com'
			])
		);
	}
];

$failures = 0;

foreach ($tests as $name => $test) {
	try {
		$test();
		echo "PASS: {$name}" . PHP_EOL;
	} catch (Throwable $exception) {
		$failures++;
		echo "FAIL: {$name}: {$exception->getMessage()}" . PHP_EOL;
	}
}

echo count($tests) . ' test(s), ' . $failures . ' failure(s).' . PHP_EOL;

exit($failures === 0 ? 0 : 1);