<?php

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

uses(RefreshDatabase::class);

it('connects to MySQL with full Unicode support', function () {
    $connection = DB::connection();

    expect($connection->getDriverName())->toBe('mysql')
        ->and($connection->getPdo())->toBeInstanceOf(PDO::class)
        ->and($connection->getConfig('charset'))->toBe('utf8mb4')
        ->and($connection->getConfig('collation'))->toBe('utf8mb4_unicode_ci');
});

it('runs the migrations', function () {
    expect(Schema::hasTable('migrations'))->toBeTrue()
        ->and(Schema::hasTable('users'))->toBeTrue()
        ->and(Schema::hasTable('personal_access_tokens'))->toBeTrue();
});

it('stores and reads back Bangla and emoji text intact', function () {
    $text = 'নাগরিক মতামত 👍';

    DB::table('cache')->insert(['key' => 'unicode-probe', 'value' => $text, 'expiration' => 0]);

    expect(DB::table('cache')->where('key', 'unicode-probe')->value('value'))->toBe($text);
});
