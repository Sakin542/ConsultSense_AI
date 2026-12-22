<?php

namespace App\Console\Commands;

use App\Enums\UserRole;
use App\Models\Role;
use App\Models\User;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rules\Password;

use function Laravel\Prompts\password;
use function Laravel\Prompts\text;

/**
 * Creates (or promotes) an administrator. Admins can never be created
 * through the public API, so this is the bootstrap path.
 */
class CreateAdminUser extends Command
{
    protected $signature = 'app:create-admin
                            {email? : Email address of the administrator}
                            {--name= : Full name (prompted if omitted)}
                            {--password= : Password (prompted if omitted; avoid in shared shells)}';

    protected $description = 'Create a verified administrator account, or promote an existing user to admin';

    public function handle(): int
    {
        $email = mb_strtolower(trim((string) ($this->argument('email') ?? text('Email address', required: true))));
        $existing = User::query()->where('email', $email)->first();
        $adminRole = Role::findByRole(UserRole::Admin);

        if ($existing) {
            $existing->role()->associate($adminRole);
            $existing->email_verified_at ??= now();
            $existing->save();
            $this->components->info("Promoted {$email} to administrator.");

            return self::SUCCESS;
        }

        $data = [
            'name' => $this->option('name') ?? text('Full name', required: true),
            'email' => $email,
            'password' => $this->option('password') ?? password('Password', required: true, hint: 'Min 8 chars with upper & lower case letters, a number and a symbol.'),
        ];

        $validator = Validator::make($data, [
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255'],
            'password' => ['required', Password::defaults()],
        ]);

        if ($validator->fails()) {
            foreach ($validator->errors()->all() as $error) {
                $this->components->error($error);
            }

            return self::FAILURE;
        }

        $user = new User($data);
        $user->role()->associate($adminRole);
        $user->email_verified_at = now();
        $user->save();

        $this->components->info("Administrator {$email} created.");

        return self::SUCCESS;
    }
}
