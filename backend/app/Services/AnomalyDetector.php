<?php

namespace App\Services;

use App\Models\Comment;
use App\Models\Consultation;

/**
 * Compares today with the previous 14 days of each open consultation and raises alerts.
 */
class AnomalyDetector
{
    private const MIN_COMMENTS = 10;

    public function __construct(private readonly AnalyticsService $analytics, private readonly AlertService $alerts) {}

    public function run(): int
    {
        return Consultation::query()->published()->get()->sum(fn (Consultation $c) => $this->check($c));
    }

    private function check(Consultation $consultation): int
    {
        $filters = ['consultation_id' => $consultation->id];
        $days = $this->analytics->trend($filters, 'day', 15);
        $today = array_pop($days);
        $history = array_column($days, 'total');
        $mean = array_sum($history) / count($history);
        $deviation = sqrt(array_sum(array_map(fn (int $n) => ($n - $mean) ** 2, $history)) / count($history));
        $found = [];

        if ($today['total'] >= self::MIN_COMMENTS && $today['total'] > $mean + 3 * max($deviation, 1)) {
            $found[] = ['volume_spike', 'warning', 'Sudden rise in comments', sprintf('%d comments today; the daily average was %.1f.', $today['total'], $mean)];
        }

        foreach (['negative' => 'serious', 'positive' => 'warning'] as $mood => $severity) {
            $before = array_sum(array_column($days, $mood)) / max(1, array_sum($history));
            $now = $today[$mood] / max(1, $today['total']);

            if ($today['total'] >= self::MIN_COMMENTS && array_sum($history) >= self::MIN_COMMENTS && $now - $before >= 0.25) {
                $found[] = ["{$mood}_spike", $severity, "Sudden shift to {$mood} comments", sprintf('%d%% %s today; %d%% over the previous 14 days.', $now * 100, $mood, $before * 100)];
            }
        }

        foreach ($this->analytics->topics($filters) as $topic) {
            if ($topic['emerging'] && array_sum($history) >= self::MIN_COMMENTS) {
                $found[] = ["emerging_topic_{$topic['id']}", 'warning', "Emerging topic: {$topic['name']}", "{$topic['recent']} comments in 7 days, {$topic['previous']} in the 7 days before."];
            }
        }

        $busiest = Comment::query()->where('consultation_id', $consultation->id)->where('submitted_at', '>=', now()->startOfDay())
            ->groupBy('user_id')->selectRaw('COUNT(*) AS n')->orderByDesc('n')->toBase()->value('n');
        if ($busiest >= self::MIN_COMMENTS) {
            $found[] = ['unusual_activity', 'serious', 'Unusual submission pattern', "One account submitted {$busiest} comments today."];
        }

        return count(array_filter($found, fn (array $f) => $this->alerts->raise([
            'consultation_id' => $consultation->id,
            'type' => str_starts_with($f[0], 'emerging_topic') ? 'emerging_topic' : $f[0],
            'severity' => $f[1],
            'title' => $f[2],
            'detail' => "{$consultation->title}: {$f[3]}",
            'fingerprint' => "{$f[0]}:{$consultation->id}:".now()->toDateString(),
        ])));
    }
}
