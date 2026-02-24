import { AppLayout } from "@/components/layout/AppLayout";
import { ProgressRing } from "@/components/ui/ProgressRing";
import { FormScoreBadge } from "@/components/ui/FormScoreBadge";
import { TrendingUp, Calendar, Video, Dumbbell, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useNavigate } from "react-router-dom";
import { getRecordings, computeStats } from "@/lib/recordings";
import { useMemo } from "react";

const Progress = () => {
  const navigate = useNavigate();

  const recordings = useMemo(() => getRecordings(), []);
  const stats      = useMemo(() => computeStats(recordings), [recordings]);
  const isEmpty    = stats.totalRecordings === 0;

  return (
    <AppLayout hideProgress>
      <div className="px-4 py-6 space-y-6">

        {/* ── Header ──────────────────────────────────────────────────────── */}
        <div>
          <h1 className="text-2xl font-bold text-foreground">Your Progress</h1>
          <p className="text-muted-foreground text-sm">
            {isEmpty
              ? "Record your first set to start tracking"
              : `Based on ${stats.totalRecordings} recording${stats.totalRecordings !== 1 ? "s" : ""}`}
          </p>
        </div>

        {/* ── Empty state ─────────────────────────────────────────────────── */}
        {isEmpty && (
          <div className="flex flex-col items-center justify-center py-16 text-center gap-5">
            <div className="h-20 w-20 rounded-2xl bg-primary/10 flex items-center justify-center">
              <Video className="h-10 w-10 text-primary" />
            </div>
            <div className="space-y-1">
              <p className="font-semibold text-foreground text-lg">No recordings yet</p>
              <p className="text-sm text-muted-foreground max-w-xs">
                Record yourself doing an exercise — AI will analyze your form and your scores will appear here.
              </p>
            </div>
            <Button
              className="gap-2 gradient-primary"
              onClick={() => navigate("/record")}
            >
              <Video className="h-4 w-4" />
              Record Your First Set
            </Button>
          </div>
        )}

        {/* ── Stats (only shown when recordings exist) ─────────────────────── */}
        {!isEmpty && (
          <>
            {/* Main stat card */}
            <div className="p-6 rounded-2xl bg-card border border-border">
              <div className="flex items-center justify-between">
                <ProgressRing progress={stats.averageScore} size={100} strokeWidth={8}>
                  <div className="text-center">
                    <span className="text-2xl font-bold text-foreground">{stats.averageScore}</span>
                    <span className="text-xs text-muted-foreground block">Avg Score</span>
                  </div>
                </ProgressRing>

                <div className="flex-1 ml-6 grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-2xl font-bold text-foreground">{stats.totalRecordings}</p>
                    <p className="text-xs text-muted-foreground">Recordings</p>
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-foreground">{stats.topExercises.length}</p>
                    <p className="text-xs text-muted-foreground">Exercises</p>
                  </div>
                </div>
              </div>
            </div>

            {/* This week */}
            <div className="space-y-3">
              <h3 className="font-semibold text-foreground flex items-center gap-2">
                <Calendar className="h-4 w-4 text-primary" />
                This Week
              </h3>
              <div className="flex justify-between gap-2">
                {stats.thisWeek.map((day, i) => {
                  const isToday = i === new Date().getDay();
                  return (
                    <div key={day.day} className="flex-1 text-center">
                      <p className={cn(
                        "text-xs mb-2",
                        isToday ? "text-primary font-semibold" : "text-muted-foreground"
                      )}>
                        {day.day}
                      </p>
                      <div className={cn(
                        "h-12 rounded-lg flex items-center justify-center text-xs font-bold",
                        day.score !== null
                          ? "bg-primary text-primary-foreground"
                          : isToday
                            ? "bg-primary/15 border border-primary/30 text-primary/60"
                            : "bg-muted/50 text-muted-foreground"
                      )}>
                        {day.score !== null ? day.score : isToday ? "·" : "–"}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Top exercises */}
            <div className="space-y-3">
              <h3 className="font-semibold text-foreground flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-primary" />
                Best Form Scores
              </h3>
              <div className="space-y-2">
                {stats.topExercises.map((ex, i) => (
                  <div
                    key={ex.name}
                    className="flex items-center gap-3 p-3 rounded-xl bg-card border border-border"
                  >
                    <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                      <span className="text-xs font-bold text-primary">{i + 1}</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-foreground truncate">{ex.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {ex.count} recording{ex.count !== 1 ? "s" : ""}
                      </p>
                    </div>
                    <FormScoreBadge score={ex.bestScore} size="sm" />
                  </div>
                ))}
              </div>
            </div>

            {/* Recent recordings */}
            <div className="space-y-3">
              <h3 className="font-semibold text-foreground flex items-center gap-2">
                <Dumbbell className="h-4 w-4 text-primary" />
                Recent Recordings
              </h3>
              <div className="space-y-2">
                {stats.recentRecordings.map((r) => {
                  const d = new Date(r.date);
                  const now = new Date();
                  const diffDays = Math.floor((now.getTime() - d.getTime()) / 86400000);
                  const label = diffDays === 0 ? "Today"
                    : diffDays === 1 ? "Yesterday"
                    : `${diffDays} days ago`;

                  return (
                    <div
                      key={r.id}
                      className="flex items-center gap-3 p-3 rounded-xl bg-card border border-border"
                    >
                      <FormScoreBadge score={r.score} size="sm" />
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-foreground truncate">{r.exercise}</p>
                        <p className="text-xs text-muted-foreground">{label} · {r.duration}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* CTA */}
            <Button
              variant="outline"
              className="w-full gap-2"
              onClick={() => navigate("/record")}
            >
              <Video className="h-4 w-4" />
              Record Another Set
              <ChevronRight className="h-4 w-4 ml-auto" />
            </Button>
          </>
        )}

      </div>
    </AppLayout>
  );
};

export default Progress;
