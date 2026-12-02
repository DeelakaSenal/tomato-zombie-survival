<?php

declare(strict_types=1);

require_once __DIR__ . '/../backend/helpers.php';

$tests = [
	'getPlayerResponse returns only public player fields' => static function (): void {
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

		if ($player !== $expected) {
			throw new RuntimeException('Expected ' . json_encode($expected) . ', got ' . json_encode($player));
		}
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