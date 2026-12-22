<?php

namespace Database\Seeders;

use App\Enums\AnalysisStatus;
use App\Enums\AnalysisType;
use App\Enums\CommentStatus;
use App\Enums\ConsultationStatus;
use App\Enums\ConsultationVisibility;
use App\Enums\ContentSource;
use App\Enums\ModerationAction;
use App\Enums\ModerationSource;
use App\Enums\ModerationStatus;
use App\Enums\QuestionType;
use App\Enums\ReportReason;
use App\Enums\SuggestionSource;
use App\Enums\UserRole;
use App\Models\AIAnalysis;
use App\Models\AuditLog;
use App\Models\Comment;
use App\Models\Consultation;
use App\Models\ConsultationCategory;
use App\Models\Keyword;
use App\Models\Moderation;
use App\Models\Notification;
use App\Models\Report;
use App\Models\Role;
use App\Models\Suggestion;
use App\Models\Topic;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/**
 * Fake development content: consultations, questions, comments with AI
 * results, topics, keywords, suggestions, a moderation flag and a report.
 *
 * - Never runs in production (see DatabaseSeeder).
 * - Safe to run repeatedly: consultations are matched by slug and skipped
 *   if they already exist; users, topics and keywords are reused.
 * - Never creates or changes administrator accounts that already exist.
 * - Demo users get random passwords (use "Forgot password" to sign in as one).
 */
class DemoDataSeeder extends Seeder
{
    private const MODEL = 'consultsense-nlp';

    private const MODEL_VERSION = '0.1.0-demo';

    public function run(): void
    {
        DB::transaction(function () {
            $admin = $this->admin();
            $citizens = $this->citizens();

            foreach ($this->consultations() as $index => $data) {
                if (Consultation::withTrashed()->where('slug', $data['slug'])->exists()) {
                    continue;
                }

                $consultation = $this->createConsultation($data, $admin);

                foreach ($data['comments'] as $i => $comment) {
                    $this->createComment($consultation, $citizens[($index + $i) % count($citizens)], $comment);
                }

                $this->createSuggestions($consultation, $citizens[$index % count($citizens)]);
            }

            $this->createModerationExamples($citizens[0]);
            $this->createNotifications($citizens[0]);
        });
    }

    /**
     * Uses the first existing admin; creates a demo admin only if none exists.
     */
    private function admin(): User
    {
        $existing = User::query()->whereRelation('role', 'name', UserRole::Admin)->orderBy('id')->first();

        if ($existing) {
            return $existing;
        }

        $admin = new User(['name' => 'Demo Administrator', 'email' => 'demo-admin@example.com', 'password' => Str::password(32)]);
        $admin->role()->associate(Role::findByRole(UserRole::Admin));
        $admin->email_verified_at = now();
        $admin->save();

        return $admin;
    }

    /**
     * @return list<User>
     */
    private function citizens(): array
    {
        $people = [
            ['Ayesha Rahman', 'ayesha.rahman@example.com'],
            ['Tanvir Hasan', 'tanvir.hasan@example.com'],
            ['Nusrat Jahan', 'nusrat.jahan@example.com'],
            ['Rahim Uddin', 'rahim.uddin@example.com'],
            ['Farhana Kabir', 'farhana.kabir@example.com'],
        ];

        $role = Role::findByRole(UserRole::User);

        return array_map(function (array $person) use ($role) {
            $user = User::query()->where('email', $person[1])->first();

            if (! $user) {
                $user = new User(['name' => $person[0], 'email' => $person[1], 'password' => Str::password(32)]);
                $user->role()->associate($role);
                $user->email_verified_at = now();
                $user->save();
            }

            return $user;
        }, $people);
    }

    /**
     * @param  array<string, mixed>  $data
     */
    private function createConsultation(array $data, User $admin): Consultation
    {
        $consultation = new Consultation([
            'title' => $data['title'],
            'slug' => $data['slug'],
            'description' => $data['description'],
            'objectives' => $data['objectives'],
            'consultation_category_id' => ConsultationCategory::query()->where('slug', $data['category'])->value('id'),
            'start_date' => now()->subDays($data['started_days_ago']),
            'end_date' => now()->addDays($data['ends_in_days']),
            'status' => $data['status'],
            'visibility' => ConsultationVisibility::Public,
        ]);
        $consultation->creator()->associate($admin);
        $consultation->save();

        $consultation->questions()->createMany([
            [
                'question_text' => 'Overall, do you support this proposal?',
                'question_type' => QuestionType::SingleChoice,
                'options' => ['Strongly support', 'Support', 'Neutral', 'Oppose', 'Strongly oppose'],
                'is_required' => true,
                'display_order' => 1,
            ],
            [
                'question_text' => 'How would this proposal affect you or your community?',
                'question_type' => QuestionType::Textarea,
                'is_required' => false,
                'display_order' => 2,
            ],
            [
                'question_text' => 'How satisfied are you with the current situation? (1–5)',
                'question_type' => QuestionType::Rating,
                'options' => ['min' => 1, 'max' => 5],
                'is_required' => false,
                'display_order' => 3,
            ],
        ]);

        AuditLog::query()->create([
            'user_id' => $admin->id,
            'action' => 'consultation.published',
            'entity_type' => $consultation->getMorphClass(),
            'entity_id' => $consultation->id,
            'description' => "Published \"{$consultation->title}\" (demo data).",
            'new_values' => ['status' => $consultation->status->value],
        ]);

        return $consultation;
    }

    /**
     * Stores the comment plus a completed AI analysis with its results.
     *
     * @param  array{text: string, language: string, sentiment: string, confidence: float, emotions: array<string, float>, topics: list<string>, keywords: list<string>, anonymous?: bool}  $data
     */
    private function createComment(Consultation $consultation, User $author, array $data): Comment
    {
        $comment = new Comment([
            'content' => $data['text'],
            'language' => $data['language'],
            'is_anonymous' => $data['anonymous'] ?? false,
        ]);
        $comment->consultation()->associate($consultation);
        $comment->user()->associate($author);
        $comment->status = CommentStatus::Approved;
        $comment->submitted_at = now()->subHours(random_int(2, 240));
        $comment->save();

        $started = $comment->submitted_at->copy()->addMinute();
        $analysis = $comment->aiAnalyses()->create([
            'analysis_type' => AnalysisType::FullAnalysis,
            'status' => AnalysisStatus::Completed,
            'model_name' => self::MODEL,
            'model_version' => self::MODEL_VERSION,
            'language' => $data['language'],
            'input_hash' => AIAnalysis::hashInput($data['text'], AnalysisType::FullAnalysis, self::MODEL),
            'request_metadata' => ['queue' => 'ai', 'attempt' => 1],
            'result_metadata' => ['topics' => count($data['topics']), 'keywords' => count($data['keywords'])],
            'started_at' => $started,
            'completed_at' => $started->copy()->addMilliseconds(640),
            'processing_time_ms' => 640,
        ]);

        $comment->sentimentResults()->create([
            'ai_analysis_id' => $analysis->id,
            'sentiment_label' => $data['sentiment'],
            'confidence_score' => $data['confidence'],
            'model_name' => self::MODEL,
            'analyzed_at' => $analysis->completed_at,
        ]);

        foreach ($data['emotions'] as $emotion => $confidence) {
            $comment->emotionResults()->create([
                'ai_analysis_id' => $analysis->id,
                'emotion_label' => $emotion,
                'confidence_score' => $confidence,
                'model_name' => self::MODEL,
                'analyzed_at' => $analysis->completed_at,
            ]);
        }

        foreach ($data['topics'] as $name) {
            $topic = Topic::query()->firstOrCreate(['slug' => Str::slug($name)], ['name' => $name, 'source' => ContentSource::Ai]);
            $comment->topics()->syncWithoutDetaching([$topic->id => ['confidence_score' => 0.82, 'source' => ContentSource::Ai->value]]);
        }

        foreach ($data['keywords'] as $word) {
            $keyword = Keyword::query()->firstOrCreate(
                ['normalized_keyword' => Keyword::normalize($word), 'language' => $data['language']],
                ['keyword' => $word, 'source' => ContentSource::Ai],
            );
            $comment->keywords()->syncWithoutDetaching([$keyword->id => ['relevance_score' => 0.74, 'source' => ContentSource::Ai->value]]);
        }

        return $comment;
    }

    private function createSuggestions(Consultation $consultation, User $citizen): void
    {
        $citizenSuggestion = new Suggestion([
            'title' => 'Publish a progress dashboard',
            'content' => 'Share monthly progress updates so residents can see what changed after this consultation.',
            'source' => SuggestionSource::Citizen,
        ]);
        $citizenSuggestion->consultation()->associate($consultation);
        $citizenSuggestion->user()->associate($citizen);
        $citizenSuggestion->save();

        $aiSuggestion = new Suggestion([
            'title' => 'Phase the rollout by district',
            'content' => 'Several comments ask for a gradual, district-by-district rollout with early feedback from residents.',
            'source' => SuggestionSource::AiDetected,
            'confidence_score' => 0.81,
        ]);
        $aiSuggestion->consultation()->associate($consultation);
        $aiSuggestion->comment()->associate($consultation->comments()->first());
        $aiSuggestion->save();
    }

    private function createModerationExamples(User $reporter): void
    {
        $comment = Comment::query()->latest('id')->first();

        if (! $comment || $comment->moderations()->exists()) {
            return;
        }

        // AI flags wait for a human decision; they never act on their own.
        Moderation::query()->create([
            'comment_id' => $comment->id,
            'action' => ModerationAction::Flag,
            'reason' => 'Possible personal information in the text (demo flag).',
            'moderation_source' => ModerationSource::Ai,
            'status' => ModerationStatus::PendingReview,
        ]);

        $report = new Report([
            'comment_id' => $comment->id,
            'reason' => ReportReason::PersonalInformation,
            'description' => 'This comment seems to mention a neighbour by name (demo report).',
        ]);
        $report->user()->associate($reporter);
        $report->save();
    }

    private function createNotifications(User $citizen): void
    {
        if ($citizen->notifications()->exists()) {
            return;
        }

        foreach ([
            ['consultation.published', 'New consultation published', 'Buriganga River Restoration Plan is open for feedback.'],
            ['comment.analysed', 'Your feedback was analysed', 'Your comment on Public Transport Fare Revision 2026 has been processed.'],
        ] as [$type, $title, $message]) {
            Notification::query()->create([
                'id' => (string) Str::uuid(),
                'type' => $type,
                'notifiable_type' => $citizen->getMorphClass(),
                'notifiable_id' => $citizen->id,
                'data' => ['title' => $title, 'message' => $message],
            ]);
        }
    }

    /**
     * @return list<array<string, mixed>>
     */
    private function consultations(): array
    {
        return [
            [
                'title' => 'Public Transport Fare Revision 2026',
                'slug' => 'public-transport-fare-revision-2026',
                'category' => 'transportation',
                'status' => ConsultationStatus::Published,
                'started_days_ago' => 12,
                'ends_in_days' => 18,
                'description' => 'Proposed changes to bus and metro fares in Dhaka, including a distance-based fare and discounts for students and older citizens.',
                'objectives' => 'Understand affordability concerns and how fare changes affect daily commuting.',
                'comments' => [
                    ['text' => 'A distance-based fare is fairer, but please keep the student discount at 50%. Many students travel long distances every day.', 'language' => 'en', 'sentiment' => 'positive', 'confidence' => 0.78, 'emotions' => ['hope' => 0.71, 'concern' => 0.42], 'topics' => ['Fare Affordability', 'Student Discounts'], 'keywords' => ['fare', 'student discount', 'distance']],
                    ['text' => 'Fares went up last year too. Daily workers in Mirpur already spend a fifth of their income on transport.', 'language' => 'en', 'sentiment' => 'negative', 'confidence' => 0.88, 'emotions' => ['frustration' => 0.84, 'concern' => 0.66], 'topics' => ['Fare Affordability'], 'keywords' => ['fare', 'income', 'daily workers']],
                    ['text' => 'ভাড়া বাড়ানোর আগে বাসের মান উন্নত করা দরকার। অফিসের সময় বাসে দাঁড়ানোর জায়গাও থাকে না।', 'language' => 'bn', 'sentiment' => 'negative', 'confidence' => 0.81, 'emotions' => ['frustration' => 0.77], 'topics' => ['Service Quality'], 'keywords' => ['বাস', 'ভাড়া'], 'anonymous' => true],
                ],
            ],
            [
                'title' => 'Buriganga River Restoration Plan',
                'slug' => 'buriganga-river-restoration-plan',
                'category' => 'environment',
                'status' => ConsultationStatus::Published,
                'started_days_ago' => 5,
                'ends_in_days' => 40,
                'description' => 'A ten-year plan to reduce industrial discharge, restore the riverbanks and create public walkways along the Buriganga.',
                'objectives' => 'Prioritise restoration actions and hear from riverside communities.',
                'comments' => [
                    ['text' => 'Finally! Tanneries must be held accountable. I hope the walkways include trees and lighting for safety at night.', 'language' => 'en', 'sentiment' => 'positive', 'confidence' => 0.91, 'emotions' => ['hope' => 0.86, 'satisfaction' => 0.52], 'topics' => ['Industrial Pollution', 'Riverbank Walkways'], 'keywords' => ['tanneries', 'walkways', 'river']],
                    ['text' => 'Families living on the riverbank need a clear resettlement plan before any eviction starts.', 'language' => 'en', 'sentiment' => 'neutral', 'confidence' => 0.64, 'emotions' => ['concern' => 0.79], 'topics' => ['Resettlement'], 'keywords' => ['resettlement', 'riverbank', 'families']],
                ],
            ],
            [
                'title' => 'Community Health Clinics',
                'slug' => 'community-health-clinics',
                'category' => 'healthcare',
                'status' => ConsultationStatus::Published,
                'started_days_ago' => 20,
                'ends_in_days' => 10,
                'description' => 'Extended opening hours, free check-ups and more staff at neighbourhood community clinics.',
                'objectives' => 'Learn which services and opening hours residents need most.',
                'comments' => [
                    ['text' => 'Evening hours would help so much. I cannot take time off work to visit the clinic in the morning.', 'language' => 'en', 'sentiment' => 'positive', 'confidence' => 0.83, 'emotions' => ['hope' => 0.74], 'topics' => ['Opening Hours'], 'keywords' => ['evening hours', 'clinic', 'work']],
                    ['text' => 'The nearest clinic had no medicine in stock twice this month. More staff will not help without supplies.', 'language' => 'en', 'sentiment' => 'negative', 'confidence' => 0.86, 'emotions' => ['frustration' => 0.81, 'anger' => 0.38], 'topics' => ['Medicine Supply'], 'keywords' => ['medicine', 'stock', 'staff']],
                ],
            ],
            [
                'title' => 'Cyclone Shelter Network Expansion',
                'slug' => 'cyclone-shelter-network-expansion',
                'category' => 'public-safety',
                'status' => ConsultationStatus::Published,
                'started_days_ago' => 3,
                'ends_in_days' => 27,
                'description' => 'Building 120 new multi-purpose cyclone shelters in coastal unions, usable as schools outside the storm season.',
                'objectives' => 'Decide shelter locations and accessibility requirements with coastal communities.',
                'comments' => [
                    ['text' => 'Shelters need separate spaces for women and ramps for elderly and disabled people. Last time my grandmother could not get in.', 'language' => 'en', 'sentiment' => 'neutral', 'confidence' => 0.58, 'emotions' => ['concern' => 0.83, 'sadness' => 0.41], 'topics' => ['Accessibility', 'Women\'s Safety'], 'keywords' => ['ramps', 'women', 'elderly']],
                    ['text' => 'Using the shelters as schools is a great idea. Our children walk 4 km to the nearest school.', 'language' => 'en', 'sentiment' => 'positive', 'confidence' => 0.89, 'emotions' => ['satisfaction' => 0.72, 'hope' => 0.68], 'topics' => ['Dual-use Buildings'], 'keywords' => ['school', 'children', 'shelter']],
                ],
            ],
            [
                'title' => 'Primary School Infrastructure Upgrade',
                'slug' => 'primary-school-infrastructure-upgrade',
                'category' => 'education',
                'status' => ConsultationStatus::Published,
                'started_days_ago' => 8,
                'ends_in_days' => 22,
                'description' => 'Repairing classrooms, adding clean toilets and safe drinking water in 900 government primary schools.',
                'objectives' => 'Rank the most urgent repairs and hear from teachers and parents.',
                'comments' => [
                    ['text' => 'Separate clean toilets for girls should be the first priority. Many girls skip school because of this.', 'language' => 'en', 'sentiment' => 'neutral', 'confidence' => 0.61, 'emotions' => ['concern' => 0.8], 'topics' => ['Sanitation'], 'keywords' => ['toilets', 'girls', 'school']],
                ],
            ],
            [
                'title' => 'Waste Management & Recycling Plan',
                'slug' => 'waste-management-recycling-plan',
                'category' => 'waste-management',
                'status' => ConsultationStatus::Draft,
                'started_days_ago' => 0,
                'ends_in_days' => 45,
                'description' => 'Door-to-door waste collection, neighbourhood recycling points and support for informal waste pickers.',
                'objectives' => 'Draft: internal review before publication.',
                'comments' => [],
            ],
        ];
    }
}
