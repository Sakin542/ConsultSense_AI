<?php

namespace App\Models;

use App\Enums\UserRole;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Role extends Model
{
    /**
     * @var list<string>
     */
    protected $fillable = ['name', 'label', 'description'];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'name' => UserRole::class,
        ];
    }

    /**
     * @return HasMany<User, $this>
     */
    public function users(): HasMany
    {
        return $this->hasMany(User::class);
    }

    public static function findByRole(UserRole $role): self
    {
        return static::query()->where('name', $role)->firstOrFail();
    }
}
