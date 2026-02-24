import { useNavigate } from "react-router-dom";
import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { FormScoreBadge } from "@/components/ui/FormScoreBadge";
import {
  Video,
  ChevronRight,
  CheckCircle2,
  AlertTriangle,
  Archive,
  Zap,
  Target,
  Trash2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { getRecordings, removeRecording, computeStats } from "@/lib/recordings";
import { useState } from "react";

// ─── Relative date label ──────────────────────────────────────────────────────

function relativeDate(iso: string): string {
  const diff = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
  if (diff === 0) return "Today";
  if (diff === 1) return "Yesterday";
  if (diff < 7)  return `${diff} days ago`;
  return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

// ─── Score label ─────────────────────────────────────────────────────────────

function scoreLabel(score: number): string {
  if (score >= 90) return "Excellent form";
  if (score >= 75) return "Good form";
  if (score >= 60) return "Needs improvement";
  return "Significant issues";
}

// ─── Page ─────────────────────────────────────────────────────────────────────

const Analyze = () => {
  const navigate = useNavigate();

  const [recordings, setRecordings] = useState(() => getRecordings());
  const stats    = computeStats(recordings);
  const isEmpty  = recordings.length === 0;

  const [expanded,   setExpanded]   = useState<Set<string>>(new Set());
  const [confirmDel, setConfirmDel] = useState<string | null>(null);

  function handleDelete(id: string) {
    removeRecording(id);
    setRecordings((prev) => prev.filter((r) => r.id !== id));
    setConfirmDel(null);
    setExpanded((prev) => { const next = new Set(prev); next.delete(id); return next; });
  }

  return (
    <AppLayout hideProgress>
      <div className="px-4 py-6 space-y-6 animate-slide-up">

        {/* ── Header ──────────────────────────────────────────────────────── */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Form History</h1>
            <p className="text-muted-foreground text-sm">
              {isEmpty
                ? "Your AI analyses will appear here"
                : `${recordings.length} saved recording${recordings.length !== 1 ? "s" : ""}`}
            </p>
          </div>
          <div className="h-11 w-11 rounded-xl bg-primary/10 flex items-center justify-center">
            <Archive className="h-5 w-5 text-primary" />
          </div>
        </div>

        {/* ── Empty state ─────────────────────────────────────────────────── */}
        {isEmpty && (
          <div className="flex flex-col items-center justify-center py-16 text-center gap-5">
            <div className="h-20 w-20 rounded-2xl bg-primary/10 flex items-center justify-center">
              <Video className="h-10 w-10 text-primary" />
            </div>
            <div className="space-y-2">
              <p className="font-semibold text-foreground text-lg">No recordings saved yet</p>
              <p className="text-sm text-muted-foreground max-w-xs leading-relaxed">
                Record a set, review your AI feedback, then tap "Save to Archive" — it'll appear here with your full analysis.
              </p>
            </div>
            <Button className="gap-2 gradient-primary" onClick={() => navigate("/record")}>
              <Video className="h-4 w-4" />
              Record Your First Set
            </Button>
          </div>
        )}

        {/* ── Summary card (shown when recordings exist) ───────────────────── */}
        {!isEmpty && (
          <div className="p-5 rounded-2xl bg-card border border-border">
            <div className="grid grid-cols-3 gap-4 text-center">
              <div>
                <p className="text-2xl font-bold text-foreground">{recordings.length}</p>
                <p className="text-xs text-muted-foreground mt-0.5">Recordings</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{stats.averageScore}</p>
                <p className="text-xs text-muted-foreground mt-0.5">Avg Score</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{stats.topExercises.length}</p>
                <p className="text-xs text-muted-foreground mt-0.5">Exercises</p>
              </div>
            </div>
          </div>
        )}

        {/* ── Recording list ──────────────────────────────────────────────── */}
        {!isEmpty && (
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Zap className="h-4 w-4 text-primary" />
              <h2 className="font-semibold text-foreground">Saved Analyses</h2>
            </div>

            <div className="space-y-3">
              {recordings.map((rec) => {
                const isExpanded  = expanded.has(rec.id);
                const hasAnalysis = (rec.highlights?.length ?? 0) > 0 || (rec.tips?.length ?? 0) > 0;
                return (
                  <div
                    key={rec.id}
                    className="rounded-xl bg-card border border-border overflow-hidden"
                  >
                    {/* ── Top row ── */}
                    <div className="p-4 space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold text-foreground truncate">{rec.exercise}</p>
                          <p className="text-xs text-muted-foreground mt-0.5">
                            {relativeDate(rec.date)} · {rec.duration}
                          </p>
                        </div>
                        <FormScoreBadge score={rec.score} size="sm" />
                        <button
                          onClick={() => setConfirmDel(confirmDel === rec.id ? null : rec.id)}
                          className="p-1 -mr-1 text-muted-foreground/50 active:text-destructive transition-colors"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      {/* Inline delete confirm */}
                      {confirmDel === rec.id && (
                        <div className="flex items-center justify-between gap-2 py-1.5 px-3 rounded-lg bg-destructive/10 border border-destructive/20">
                          <span className="text-xs text-destructive font-medium">Remove this recording?</span>
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => setConfirmDel(null)}
                              className="text-xs text-muted-foreground font-medium px-2 py-1"
                            >
                              Cancel
                            </button>
                            <button
                              onClick={() => handleDelete(rec.id)}
                              className="text-xs text-destructive font-semibold px-2 py-1 rounded-md bg-destructive/15 active:bg-destructive/25"
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Overall label */}
                      <div className="flex items-center gap-2 text-sm">
                        {rec.score >= 75
                          ? <CheckCircle2 className="h-4 w-4 text-success shrink-0" />
                          : <AlertTriangle className="h-4 w-4 text-warning shrink-0" />
                        }
                        <span className="text-muted-foreground">{scoreLabel(rec.score)}</span>
                      </div>

                      {/* Expand / re-record row */}
                      <div className="flex items-center justify-between pt-1">
                        <button
                          onClick={() => navigate("/record", { state: { exercise: rec.exercise } })}
                          className="flex items-center gap-1.5 text-xs text-primary font-medium"
                        >
                          <Video className="h-3.5 w-3.5" />
                          Record again
                          <ChevronRight className="h-3 w-3" />
                        </button>
                        {hasAnalysis && (
                          <button
                            onClick={() =>
                              setExpanded((prev) => {
                                const next = new Set(prev);
                                if (isExpanded) { next.delete(rec.id); } else { next.add(rec.id); }
                                return next;
                              })
                            }
                            className="flex items-center gap-1 text-xs text-muted-foreground"
                          >
                            {isExpanded ? "Hide" : "View"} feedback
                            <ChevronRight className={cn("h-3 w-3 transition-transform", isExpanded && "rotate-90")} />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* ── Expanded analysis ── */}
                    {isExpanded && hasAnalysis && (
                      <div className="border-t border-border px-4 py-4 space-y-4 bg-secondary/30">

                        {/* Highlights */}
                        {rec.highlights && rec.highlights.length > 0 && (
                          <div className="space-y-2">
                            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                              Key Highlights
                            </p>
                            {rec.highlights.map((h, i) => (
                              <div
                                key={i}
                                className={cn(
                                  "flex items-start gap-2.5 p-2.5 rounded-lg text-sm",
                                  h.type === "success" ? "bg-success/10" : "bg-warning/10"
                                )}
                              >
                                {h.type === "success"
                                  ? <CheckCircle2 className="h-4 w-4 text-success shrink-0 mt-0.5" />
                                  : <AlertTriangle className="h-4 w-4 text-warning shrink-0 mt-0.5" />
                                }
                                <span className={cn("text-sm leading-snug", h.type === "success" ? "text-success" : "text-warning")}>
                                  {h.text}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Tips */}
                        {rec.tips && rec.tips.length > 0 && (
                          <div className="space-y-2">
                            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                              Improvement Tips
                            </p>
                            {rec.tips.map((tip, i) => (
                              <div key={i} className="p-3 rounded-lg bg-card border border-border space-y-1">
                                <div className="flex items-center gap-2">
                                  <Target className={cn(
                                    "h-3.5 w-3.5 shrink-0",
                                    tip.priority === "high"   ? "text-destructive" :
                                    tip.priority === "medium" ? "text-warning"     : "text-success"
                                  )} />
                                  <span className="text-sm font-medium text-foreground">{tip.title}</span>
                                  <span className={cn(
                                    "ml-auto text-[10px] font-medium px-1.5 py-0.5 rounded-full",
                                    tip.priority === "high"   ? "bg-destructive/10 text-destructive" :
                                    tip.priority === "medium" ? "bg-warning/10 text-warning"         : "bg-success/10 text-success"
                                  )}>
                                    {tip.priority}
                                  </span>
                                </div>
                                <p className="text-xs text-muted-foreground leading-relaxed pl-5">
                                  {tip.description}
                                </p>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ── Record CTA (always shown at bottom) ─────────────────────────── */}
        {!isEmpty && (
          <Button
            variant="outline"
            className="w-full gap-2"
            onClick={() => navigate("/record")}
          >
            <Video className="h-4 w-4" />
            Record a New Set
            <ChevronRight className="h-4 w-4 ml-auto" />
          </Button>
        )}

      </div>
    </AppLayout>
  );
};

export default Analyze;
