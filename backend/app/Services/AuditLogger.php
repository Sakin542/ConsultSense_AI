<?php

namespace App\Services;

use App\Models\AuditLog;
use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;

/**
 * Writes audit log entries for administrative and moderation actions.
 * Secret-looking keys are removed from old/new values before storing.
 */
class AuditLogger
{
    /** Keys that are never written to the audit log, at any depth. */
    private const SENSITIVE_KEYS = ['password', 'password_confirmation', 'current_password', 'remember_token', 'token', 'api_key', 'secret'];

    public function __construct(private readonly Request $request) {}

    /**
     * @param  array<string, mixed>|null  $oldValues
     * @param  array<string, mixed>|null  $newValues
     */
    public function log(
        string $action,
        ?Model $entity = null,
        ?User $user = null,
        ?string $description = null,
        ?array $oldValues = null,
        ?array $newValues = null,
    ): AuditLog {
        return AuditLog::query()->create([
            'user_id' => ($user ?? $this->request->user())?->getKey(),
            'action' => $action,
            'entity_type' => $entity?->getMorphClass(),
            'entity_id' => $entity?->getKey(),
            'description' => $description,
            'old_values' => $oldValues === null ? null : $this->redact($oldValues),
            'new_values' => $newValues === null ? null : $this->redact($newValues),
            'ip_address' => $this->request->ip(),
            'user_agent' => mb_substr((string) $this->request->userAgent(), 0, 512) ?: null,
        ]);
    }

    /**
     * @param  array<string, mixed>  $values
     * @return array<string, mixed>
     */
    private function redact(array $values): array
    {
        $clean = Arr::except($values, self::SENSITIVE_KEYS);

        return array_map(fn ($value) => is_array($value) ? $this->redact($value) : $value, $clean);
    }
}
