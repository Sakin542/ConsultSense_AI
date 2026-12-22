<?php

use App\Enums\UserRole;
use App\Models\Comment;
use App\Models\Consultation;
use App\Models\ConsultationCategory;
use App\Models\Keyword;
use App\Models\Topic;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Support\Facades\Hash;

it('seeds reference data and demo content', function () {
    $this->seed(DatabaseSeeder::class);

    expect(ConsultationCategory::query()->pluck('name')->all())->toContain('Environment', 'Education', 'Healthcare', 'Transportation', 'Urban Development', 'Public Safety', 'Waste Management')
        ->and(Consultation::query()->count())->toBe(6)
        ->and(Comment::query()->has('aiAnalyses')->has('sentimentResults')->count())->toBe(Comment::query()->count())
        ->and(Topic::query()->count())->toBeGreaterThan(0)
        ->and(Keyword::query()->count())->toBeGreaterThan(0);
});

it('can run repeatedly without duplicating anything', function () {
    $this->seed(DatabaseSeeder::class);
    $counts = fn () => [User::query()->count(), Consultation::query()->count(), Comment::query()->count(), Topic::query()->count(), Keyword::query()->count()];
    $first = $counts();

    $this->seed(DatabaseSeeder::class);

    expect($counts())->toBe($first);
});

it('reuses an existing administrator and never changes it', function () {
    $admin = User::factory()->admin()->create(['name' => 'Real Admin', 'password' => 'Original#Pass1']);
    $hash = $admin->password;

    $this->seed(DatabaseSeeder::class);

    expect(User::query()->whereRelation('role', 'name', UserRole::Admin)->pluck('id')->all())->toBe([$admin->id])
        ->and($admin->fresh()->name)->toBe('Real Admin')
        ->and($admin->fresh()->password)->toBe($hash)
        ->and(Hash::check('Original#Pass1', $admin->fresh()->password))->toBeTrue()
        ->and(Consultation::query()->distinct()->pluck('created_by')->all())->toBe([$admin->id]);
});

it('uses only fake example.com addresses for demo users', function () {
    $this->seed(DatabaseSeeder::class);

    expect(User::query()->pluck('email')->every(fn (string $email) => str_ends_with($email, '@example.com')))->toBeTrue();
});
