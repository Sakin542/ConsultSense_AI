<?php

namespace App\Services;

use App\Enums\CommentStatus;
use App\Enums\SuggestionStatus;
use App\Models\AiAlert;
use App\Models\CitizenQuestion;
use App\Models\Comment;
use App\Models\Consultation;
use App\Models\Suggestion;
use Illuminate\Database\Query\Builder;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

/**
 * Aggregates over analysed comments. Rejected and hidden comments never count.
 *
 * Filters: consultation_id, from, to, language, topic, category_id, public (approved comments
 * on publicly visible consultations only).
 */
class AnalyticsService
{
    private const SENTIMENTS = ['positive', 'negative', 'neutral', 'mixed'];

    /**
     * @param  array<string, mixed>  $filters
     * @return array<string, mixed>
     */
    public function overview(array $filters = []): array
    {
        ksort($filters);

        return Cache::remember('analytics:'.md5(json_encode($filters)), 60, fn () => [
            'kpis' => $this->kpis($filters),
            'sentimentSplit' => $this->sentimentSplit($filters),
            'trend' => $this->trend($filters, 'day', 14),
            'emotions' => $this->counts($filters, 'i.emotion'),
            'opinions' => $this->shares($this->counts($filters, 'i.opinion')),
            'languages' => $this->counts($filters, 'i.language'),
            'topics' => $this->topics($filters),
            'keywords' => $this->keywords($filters),
            'concerns' => $this->concerns($filters),
        ]);
    }

    /**
     * @param  array<string, mixed>  $filters
     * @return array<string, int>
     */
    public function kpis(array $filters): array
    {
        $row = $this->base($filters)->selectRaw(
            'COUNT(*) AS comments, COUNT(DISTINCT c.user_id) AS participants, COUNT(DISTINCT c.consultation_id) AS active,
             COUNT(i.id) AS predictions, COUNT(i.reviewed_at) AS reviewed, COALESCE(SUM(i.needs_review AND i.reviewed_at IS NULL), 0) AS pending'
        )->first();
        $consultations = Consultation::query()
            ->when($filters['public'] ?? false, fn ($q) => $q->visibleTo(null))
            ->when($filters['consultation_id'] ?? null, fn ($q, $id) => $q->whereKey($id))
            ->when($filters['category_id'] ?? null, fn ($q, $id) => $q->where('consultation_category_id', $id))
            ->count();

        return [
            'consultations' => $consultations,
            'comments' => (int) $row->comments,
            'participants' => (int) $row->participants,
            'predictions' => (int) $row->predictions,
            'reviewed' => (int) $row->reviewed,
            'pendingReview' => (int) $row->pending,
        ];
    }

    /**
     * @param  array<string, mixed>  $filters
     * @return list<array{key: string, name: string, value: int, count: int}>
     */
    public function sentimentSplit(array $filters): array
    {
        $counts = $this->base($filters)->whereNotNull('i.id')->groupBy('i.sentiment')->selectRaw('i.sentiment, COUNT(*) AS n')->pluck('n', 'sentiment');
        $total = max(1, $counts->sum());

        return array_map(fn (string $s) => [
            'key' => $s,
            'name' => ucfirst($s),
            'value' => (int) round(100 * ($counts[$s] ?? 0) / $total),
            'count' => (int) ($counts[$s] ?? 0),
        ], self::SENTIMENTS);
    }

    /**
     * One row per period, including empty ones, so charts do not skip days.
     *
     * @param  array<string, mixed>  $filters
     * @return list<array<string, int|string>>
     */
    public function trend(array $filters, string $period = 'day', int $length = 14): array
    {
        $end = isset($filters['to']) ? Carbon::parse($filters['to']) : now();
        $start = match ($period) {
            'month' => $end->copy()->startOfMonth()->subMonthsNoOverflow($length - 1),
            'week' => $end->copy()->startOfWeek(Carbon::MONDAY)->subWeeks($length - 1),
            default => $end->copy()->startOfDay()->subDays($length - 1),
        };
        $bucket = match ($period) {
            'month' => "DATE_FORMAT(c.submitted_at, '%Y-%m-01')",
            'week' => 'DATE_SUB(DATE(c.submitted_at), INTERVAL WEEKDAY(c.submitted_at) DAY)',
            default => 'DATE(c.submitted_at)',
        };
        $rows = $this->base([...$filters, 'from' => $start->toDateString()])
            ->selectRaw("{$bucket} AS d, COALESCE(i.sentiment, 'pending') AS s, COUNT(*) AS n")
            ->groupBy('d', 's')->get()->groupBy(fn (object $r) => (string) $r->d);

        return collect(range(0, $length - 1))->map(function (int $step) use ($start, $period, $rows) {
            $date = match ($period) {
                'month' => $start->copy()->addMonthsNoOverflow($step),
                'week' => $start->copy()->addWeeks($step),
                default => $start->copy()->addDays($step),
            };
            $counts = ($rows[$date->toDateString()] ?? collect())->pluck('n', 's');

            return [
                'date' => $date->toDateString(),
                'day' => $date->format($period === 'month' ? 'M Y' : 'M j'),
                ...collect(self::SENTIMENTS)->mapWithKeys(fn (string $s) => [$s => (int) ($counts[$s] ?? 0)]),
                'total' => (int) $counts->sum(),
            ];
        })->all();
    }

    /**
     * @param  array<string, mixed>  $filters
     * @return list<array{name: string, key: string, value: int}>
     */
    public function counts(array $filters, string $column): array
    {
        return $this->base($filters)->whereNotNull($column)->groupBy($column)
            ->selectRaw("{$column} AS k, COUNT(*) AS n")->orderByDesc('n')->get()
            ->map(fn (object $r) => ['name' => ucfirst($r->k), 'key' => $r->k, 'value' => (int) $r->n])->all();
    }

    /**
     * Volume, sentiment and growth (last 7 days against the 7 before) per topic.
     *
     * @param  array<string, mixed>  $filters
     * @return list<array<string, mixed>>
     */
    public function topics(array $filters, int $limit = 12): array
    {
        return $this->base($filters)
            ->join('comment_topic AS ct', 'ct.comment_id', '=', 'c.id')->join('topics AS t', 't.id', '=', 'ct.topic_id')
            ->groupBy('t.id', 't.name')->orderByDesc('n')->limit($limit)
            ->selectRaw("t.id, t.name, COUNT(*) AS n, SUM(i.sentiment = 'positive') AS pos, SUM(i.sentiment = 'negative') AS neg,
                SUM(c.submitted_at >= ?) AS recent, SUM(c.submitted_at >= ? AND c.submitted_at < ?) AS previous",
                [now()->subDays(7), now()->subDays(14), now()->subDays(7)])
            ->get()->map(fn (object $r) => [
                'id' => $r->id,
                'name' => $r->name,
                'count' => (int) $r->n,
                'positive' => (int) round(100 * $r->pos / $r->n),
                'negative' => (int) round(100 * $r->neg / $r->n),
                'recent' => (int) $r->recent,
                'previous' => (int) $r->previous,
                'trend' => $r->recent > $r->previous * 1.2 ? 'up' : ($r->recent < $r->previous * 0.8 ? 'down' : 'flat'),
                'emerging' => $r->recent >= 5 && $r->previous < $r->recent / 3,
            ])->all();
    }

    /**
     * Pairs of topics that people raise together.
     *
     * @param  array<string, mixed>  $filters
     * @return list<array{a: string, b: string, count: int}>
     */
    public function topicPairs(array $filters): array
    {
        return $this->base($filters)
            ->join('comment_topic AS x', 'x.comment_id', '=', 'c.id')
            ->join('comment_topic AS y', fn ($j) => $j->on('y.comment_id', '=', 'c.id')->on('y.topic_id', '>', 'x.topic_id'))
            ->join('topics AS a', 'a.id', '=', 'x.topic_id')->join('topics AS b', 'b.id', '=', 'y.topic_id')
            ->groupBy('a.name', 'b.name')->orderByDesc('n')->limit(10)
            ->selectRaw('a.name AS a, b.name AS b, COUNT(*) AS n')->get()
            ->map(fn (object $r) => ['a' => $r->a, 'b' => $r->b, 'count' => (int) $r->n])->all();
    }

    /**
     * @param  array<string, mixed>  $filters
     * @return list<array{0: string, 1: int}>
     */
    public function keywords(array $filters, int $limit = 24): array
    {
        return $this->base($filters)
            ->join('comment_keyword AS ck', 'ck.comment_id', '=', 'c.id')->join('keywords AS k', 'k.id', '=', 'ck.keyword_id')
            ->groupBy('k.normalized_keyword')->orderByDesc('n')->orderBy('k.normalized_keyword')->limit($limit)
            ->selectRaw('k.normalized_keyword AS word, COUNT(*) AS n')->get()
            ->map(fn (object $r) => [$r->word, (int) $r->n])->all();
    }

    /**
     * @param  array<string, mixed>  $filters
     * @return list<array{text: string, count: int}>
     */
    public function concerns(array $filters): array
    {
        return $this->base($filters)
            ->crossJoin(DB::raw("JSON_TABLE(i.details, '$.concerns[*]' COLUMNS (type VARCHAR(40) PATH '$.type')) AS j"))
            ->groupBy('j.type')->orderByDesc('n')->limit(8)
            ->selectRaw('j.type, COUNT(DISTINCT c.id) AS n')->get()
            ->map(fn (object $r) => ['text' => ucfirst(str_replace('_', ' ', $r->type)), 'count' => (int) $r->n])->all();
    }

    /**
     * @param  array<string, mixed>  $filters
     * @return list<array<string, mixed>>
     */
    public function aspects(array $filters): array
    {
        return $this->base($filters)
            ->crossJoin(DB::raw("JSON_TABLE(i.details, '$.aspects[*]' COLUMNS (aspect VARCHAR(60) PATH '$.aspect', mood VARCHAR(20) PATH '$.sentiment')) AS j"))
            ->groupBy('j.aspect')->orderByDesc('n')->limit(12)
            ->selectRaw("j.aspect, COUNT(*) AS n, SUM(j.mood = 'positive') AS pos, SUM(j.mood = 'negative') AS neg")->get()
            ->map(fn (object $r) => ['name' => $r->aspect, 'count' => (int) $r->n, 'positive' => (int) $r->pos, 'negative' => (int) $r->neg])->all();
    }

    /**
     * @param  array<string, mixed>  $filters
     * @return list<array<string, mixed>>
     */
    public function entities(array $filters): array
    {
        return $this->base($filters)
            ->crossJoin(DB::raw("JSON_TABLE(i.details, '$.entities[*]' COLUMNS (name VARCHAR(120) PATH '$.text', type VARCHAR(40) PATH '$.type')) AS j"))
            ->whereNotNull('j.name')
            ->groupBy('j.name', 'j.type')->orderByDesc('n')->limit(15)
            ->selectRaw("j.name, j.type, COUNT(DISTINCT c.id) AS n, SUM(i.sentiment = 'positive') AS pos, SUM(i.sentiment = 'negative') AS neg")->get()
            ->map(fn (object $r) => ['name' => $r->name, 'type' => $r->type, 'count' => (int) $r->n, 'positive' => (int) $r->pos, 'negative' => (int) $r->neg])->all();
    }

    /**
     * Stakeholder, district or division groups. Groups with too few people are merged into
     * one "suppressed" number, so nobody can be singled out.
     *
     * @param  array<string, mixed>  $filters
     * @return array{groups: list<array<string, mixed>>, suppressed: int, minimum: int}
     */
    public function groups(array $filters, string $by): array
    {
        $rows = $this->base($filters)->join('users AS u', 'u.id', '=', 'c.user_id')
            ->when($by === 'stakeholder', fn (Builder $q) => $q->selectRaw('u.stakeholder_type AS k'), fn (Builder $q) => $q->selectRaw('u.district AS k'))
            ->addSelect(['c.user_id', 'i.sentiment'])->get()->whereNotNull('k');

        if ($by === 'division') {
            $division = collect(config('consultsense.divisions'))->flatMap(fn (array $districts, string $name) => array_fill_keys($districts, $name));
            $rows = $rows->each(fn (object $r) => $r->k = $division[$r->k] ?? 'Other');
        }

        $minimum = max(2, config('consultsense.min_group'));
        [$shown, $hidden] = $rows->groupBy('k')->partition(fn (Collection $g) => $g->unique('user_id')->count() >= $minimum);

        return [
            'groups' => $shown->map(fn (Collection $g, string $name) => [
                'name' => ucfirst($name),
                'participants' => $g->unique('user_id')->count(),
                'comments' => $g->count(),
                ...collect(self::SENTIMENTS)->mapWithKeys(fn (string $s) => [$s => (int) round(100 * $g->where('sentiment', $s)->count() / $g->count())]),
            ])->sortByDesc('comments')->values()->all(),
            // With a single hidden group, its size would give it away.
            'suppressed' => $hidden->count() > 1 ? $hidden->sum(fn (Collection $g) => $g->count()) : 0,
            'minimum' => $minimum,
        ];
    }

    /**
     * @param  array<string, mixed>  $filters
     * @return array<string, mixed>
     */
    public function engagement(array $filters): array
    {
        $people = $this->base($filters)->groupBy('c.user_id')->selectRaw('COUNT(*) AS n, COUNT(DISTINCT c.consultation_id) AS consultations')->get();
        $registered = DB::table('users')->join('roles', 'roles.id', '=', 'users.role_id')->where('roles.name', 'user')->count();

        return [
            'participants' => $people->count(),
            'commentsPerParticipant' => $people->count() ? round($people->avg('n'), 1) : 0,
            'returning' => $people->where('consultations', '>', 1)->count(),
            'registered' => $registered,
            'participationRate' => $registered ? round(100 * $people->count() / $registered, 1) : 0,
            'weekly' => $this->trend($filters, 'week', 12),
        ];
    }

    /**
     * @param  list<int>  $ids
     * @return list<array<string, mixed>>
     */
    public function compare(array $ids): array
    {
        return Consultation::query()->whereKey($ids)->get()->map(function (Consultation $c) {
            $filters = ['consultation_id' => $c->id];

            return [
                'id' => $c->id,
                'title' => $c->title,
                'status' => $c->status->value,
                'kpis' => $this->kpis($filters),
                'sentiment' => $this->sentimentSplit($filters),
                'topics' => $this->topics($filters, 5),
                'commentsPerDay' => $this->perDay($c),
            ];
        })->all();
    }

    /**
     * Comment, participant and sentiment figures for a page of consultations, in one query.
     *
     * @param  array<int, int>  $ids
     * @return Collection<int, object>
     */
    public function statsFor(array $ids): Collection
    {
        $topics = $this->base(['approved' => true])->whereIn('c.consultation_id', $ids)
            ->join('comment_topic as ct', 'ct.comment_id', '=', 'c.id')->join('topics as t', 't.id', '=', 'ct.topic_id')
            ->groupBy('c.consultation_id', 't.name')->orderByRaw('COUNT(*) DESC')->orderBy('t.name')
            ->get(['c.consultation_id', 't.name'])->groupBy('consultation_id');

        return $this->base(['approved' => true])->whereIn('c.consultation_id', $ids)->groupBy('c.consultation_id')
            ->selectRaw("c.consultation_id, COUNT(*) AS comments, COUNT(DISTINCT c.user_id) AS participants, COUNT(i.id) AS analysed,
                SUM(i.sentiment = 'positive') AS positive, SUM(i.sentiment = 'negative') AS negative, SUM(i.sentiment = 'neutral') AS neutral,
                SUM(i.sentiment = 'mixed') AS mixed, GROUP_CONCAT(DISTINCT i.language) AS languages")
            ->get()
            ->each(fn (object $row) => $row->topics = ($topics[$row->consultation_id] ?? collect())->take(3)->pluck('name')->all())
            ->keyBy('consultation_id');
    }

    /**
     * Everything the administrator's analytics page shows.
     *
     * @param  array<string, mixed>  $filters
     * @return array<string, mixed>
     */
    public function admin(array $filters): array
    {
        return [
            ...$this->overview($filters),
            'anomalies' => AiAlert::query()->with('consultation:id,title')
                ->when($filters['consultation_id'] ?? null, fn ($q, $id) => $q->where('consultation_id', $id))
                ->latest()->limit(6)->get()
                ->map(fn (AiAlert $a) => ['id' => $a->id, 'day' => $a->created_at->format('M j'), 'title' => $a->title, 'detail' => $a->detail, 'severity' => $a->severity])->all(),
            'suggestions' => Suggestion::query()->where('status', '!=', SuggestionStatus::Rejected)
                ->when($filters['consultation_id'] ?? null, fn ($q, $id) => $q->where('consultation_id', $id))
                ->groupBy('content')->selectRaw('content, COUNT(*) AS n')->orderByDesc('n')->limit(6)->get()
                ->map(fn (Suggestion $s) => ['text' => $s->content, 'count' => (int) $s->n])->all(),
            'questions' => CitizenQuestion::query()
                ->when($filters['consultation_id'] ?? null, fn ($q, $id) => $q->where('consultation_id', $id))
                ->groupBy('content')->selectRaw("content, COUNT(*) AS n, MAX(status = 'answered') AS answered")->orderByDesc('n')->limit(6)->get()
                ->map(fn (CitizenQuestion $q) => ['text' => $q->content, 'count' => (int) $q->n, 'answered' => (bool) $q->answered])->all(),
        ];
    }

    private function perDay(Consultation $consultation): float
    {
        $start = $consultation->start_date ?? $consultation->created_at;
        $end = $consultation->end_date?->isPast() ? $consultation->end_date : now();
        $total = Comment::query()->where('consultation_id', $consultation->id)->approved()->count();

        return round($total / max(1, $start->diffInDays($end)), 1);
    }

    /**
     * @param  list<array{name: string, key: string, value: int}>  $rows
     * @return list<array<string, mixed>>
     */
    private function shares(array $rows): array
    {
        $total = max(1, array_sum(array_column($rows, 'value')));

        return array_map(fn (array $r) => [...$r, 'count' => $r['value'], 'value' => (int) round(100 * $r['value'] / $total)], $rows);
    }

    /**
     * @param  array<string, mixed>  $filters
     */
    private function base(array $filters): Builder
    {
        $public = $filters['public'] ?? false;

        return DB::table('comments AS c')->leftJoin('comment_insights AS i', 'i.comment_id', '=', 'c.id')
            ->whereNull('c.deleted_at')
            ->when(
                $public || ($filters['approved'] ?? false),
                fn (Builder $q) => $q->where('c.status', CommentStatus::Approved->value),
                fn (Builder $q) => $q->whereIn('c.status', [CommentStatus::Approved->value, CommentStatus::Pending->value]),
            )
            ->when($public, fn (Builder $q) => $q->whereIn('c.consultation_id', Consultation::query()->visibleTo(null)->select('id')))
            ->when($filters['consultation_id'] ?? null, fn (Builder $q, $id) => $q->where('c.consultation_id', $id))
            ->when($filters['category_id'] ?? null, fn (Builder $q, $id) => $q->whereIn('c.consultation_id', Consultation::query()->where('consultation_category_id', $id)->select('id')))
            ->when($filters['language'] ?? null, fn (Builder $q, $v) => $q->where('i.language', $v))
            ->when($filters['topic'] ?? null, fn (Builder $q, $id) => $q->whereExists(
                fn (Builder $s) => $s->from('comment_topic AS f')->whereColumn('f.comment_id', 'c.id')->where('f.topic_id', $id)
            ))
            ->when($filters['from'] ?? null, fn (Builder $q, $v) => $q->where('c.submitted_at', '>=', Carbon::parse($v)->startOfDay()))
            ->when($filters['to'] ?? null, fn (Builder $q, $v) => $q->where('c.submitted_at', '<=', Carbon::parse($v)->endOfDay()));
    }
}
