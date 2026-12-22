<?php

namespace Database\Seeders;

use App\Enums\RecordStatus;
use App\Models\ConsultationCategory;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

/**
 * Reference categories. Safe to run repeatedly (matched by slug).
 */
class ConsultationCategorySeeder extends Seeder
{
    /** @var array<string, string> name => description */
    public const CATEGORIES = [
        'Environment' => 'Air and water quality, rivers, green spaces and conservation.',
        'Education' => 'Schools, school meals, skills training and libraries.',
        'Healthcare' => 'Clinics, public health campaigns and digital health services.',
        'Transportation' => 'Public transport, fares, roads, cycling and waterway safety.',
        'Urban Development' => 'Housing, land records, zoning and city infrastructure.',
        'Public Safety' => 'Disaster preparedness, cyclone shelters and emergency services.',
        'Waste Management' => 'Collection, recycling and cleaning of public spaces.',
    ];

    public function run(): void
    {
        foreach (self::CATEGORIES as $name => $description) {
            ConsultationCategory::query()->updateOrCreate(
                ['slug' => Str::slug($name)],
                ['name' => $name, 'description' => $description, 'status' => RecordStatus::Active],
            );
        }
    }
}
