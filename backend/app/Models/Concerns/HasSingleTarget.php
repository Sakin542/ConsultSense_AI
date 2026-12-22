<?php

namespace App\Models\Concerns;

use LogicException;

/**
 * For records that must point at exactly one piece of content (moderations,
 * reports). The database enforces the same rule with a CHECK constraint;
 * this fails earlier with a clearer message.
 */
trait HasSingleTarget
{
    /**
     * @return list<string>
     */
    abstract public static function targetColumns(): array;

    protected static function bootHasSingleTarget(): void
    {
        static::saving(function (self $model) {
            $set = array_filter(static::targetColumns(), fn (string $column) => $model->getAttribute($column) !== null);

            if (count($set) !== 1) {
                throw new LogicException(sprintf(
                    '%s must reference exactly one of [%s].',
                    class_basename($model),
                    implode(', ', static::targetColumns()),
                ));
            }
        });
    }
}
