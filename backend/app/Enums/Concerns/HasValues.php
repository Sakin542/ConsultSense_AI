<?php

namespace App\Enums\Concerns;

/**
 * Helpers for string-backed enums (validation rules, factories, seeders).
 */
trait HasValues
{
    /**
     * @return list<string>
     */
    public static function values(): array
    {
        return array_column(self::cases(), 'value');
    }
}
