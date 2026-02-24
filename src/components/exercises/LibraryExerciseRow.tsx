import { cn } from "@/lib/utils";
import {
  Plus,
  CheckCircle2,
  Video,
  Dumbbell,
  Activity,
  Target,
  Heart,
  Zap,
} from "lucide-react";
import { FormScoreBadge } from "@/components/ui/FormScoreBadge";

export interface LibraryExercise {
  id: string;
  name: string;
  category: string;
  equipment: string;
  difficulty: "Beginner" | "Intermediate" | "Advanced";
  primaryMuscle: string;
  sets: number;
  reps: string;
  lastFormScore?: number;
  image: string;
  instructions?: string[];
  secondaryMuscles?: string[];
}

interface LibraryExerciseRowProps {
  exercise: LibraryExercise;
  isAdded: boolean;
  onClick: () => void;
  onAdd: (e: React.MouseEvent) => void;
  recordMode?: boolean;
}

// ── Category → icon + color ───────────────────────────────────────────────────

const CATEGORY_ICON: Record<string, React.ElementType> = {
  Chest:     Dumbbell,
  Back:      Activity,
  Shoulders: Dumbbell,
  Legs:      Activity,
  Arms:      Dumbbell,
  Core:      Target,
  Cardio:    Heart,
  Other:     Zap,
};

const CATEGORY_STYLE: Record<string, { bg: string; text: string }> = {
  Chest:     { bg: "bg-blue-500/15",    text: "text-blue-500" },
  Back:      { bg: "bg-purple-500/15",  text: "text-purple-500" },
  Shoulders: { bg: "bg-orange-500/15",  text: "text-orange-500" },
  Legs:      { bg: "bg-green-500/15",   text: "text-green-500" },
  Arms:      { bg: "bg-red-500/15",     text: "text-red-500" },
  Core:      { bg: "bg-amber-500/15",   text: "text-amber-500" },
  Cardio:    { bg: "bg-rose-500/15",    text: "text-rose-500" },
  Other:     { bg: "bg-muted",          text: "text-muted-foreground" },
};

// ── Difficulty ────────────────────────────────────────────────────────────────

const DIFFICULTY_DOTS = { Beginner: 1, Intermediate: 2, Advanced: 3 };
const DIFFICULTY_COLOR = {
  Beginner:     "text-success",
  Intermediate: "text-warning",
  Advanced:     "text-destructive",
};
const DIFFICULTY_BG = {
  Beginner:     "bg-success",
  Intermediate: "bg-warning",
  Advanced:     "bg-destructive",
};

// ── Row ───────────────────────────────────────────────────────────────────────

export function LibraryExerciseRow({
  exercise,
  isAdded,
  onClick,
  onAdd,
  recordMode = false,
}: LibraryExerciseRowProps) {
  const dots    = DIFFICULTY_DOTS[exercise.difficulty];
  const Icon    = CATEGORY_ICON[exercise.category]  ?? Dumbbell;
  const style   = CATEGORY_STYLE[exercise.category] ?? CATEGORY_STYLE.Other;

  return (
    <button
      onClick={onClick}
      className={cn(
        "w-full flex items-center gap-3 px-4 py-3 text-left",
        "active:bg-accent/60 transition-colors",
        "border-b border-border/40 last:border-b-0"
      )}
    >
      {/* Category icon */}
      <div className={cn("h-12 w-12 rounded-xl flex items-center justify-center shrink-0", style.bg)}>
        <Icon className={cn("h-5 w-5", style.text)} />
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <p className="font-semibold text-foreground text-sm leading-tight truncate">
          {exercise.name}
        </p>
        <p className="text-xs text-muted-foreground mt-0.5 truncate">
          {exercise.primaryMuscle} · {exercise.equipment}
        </p>
        {/* Difficulty dots */}
        <div className="flex items-center gap-1 mt-1">
          {[1, 2, 3].map((d) => (
            <div
              key={d}
              className={cn(
                "h-1.5 w-1.5 rounded-full",
                d <= dots ? DIFFICULTY_BG[exercise.difficulty] : "bg-muted"
              )}
            />
          ))}
          <span className={cn("text-[10px] ml-1 font-medium", DIFFICULTY_COLOR[exercise.difficulty])}>
            {exercise.difficulty}
          </span>
        </div>
      </div>

      {/* Action */}
      <div className="shrink-0 flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
        {exercise.lastFormScore && (
          <FormScoreBadge score={exercise.lastFormScore} size="sm" />
        )}
        {recordMode ? (
          <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center">
            <Video className="h-4 w-4 text-primary" />
          </div>
        ) : (
          <button
            onClick={onAdd}
            className={cn(
              "h-8 w-8 rounded-full flex items-center justify-center transition-all active:scale-90",
              isAdded
                ? "bg-success/10 text-success"
                : "bg-primary/10 text-primary hover:bg-primary/20"
            )}
          >
            {isAdded ? <CheckCircle2 className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          </button>
        )}
      </div>
    </button>
  );
}

export function LibraryExerciseRowSkeleton() {
  return (
    <div className="flex items-center gap-3 px-4 py-3 border-b border-border/40 last:border-b-0">
      <div className="h-12 w-12 rounded-xl bg-muted animate-pulse shrink-0" />
      <div className="flex-1 space-y-2">
        <div className="h-3.5 bg-muted animate-pulse rounded-full w-2/3" />
        <div className="h-2.5 bg-muted animate-pulse rounded-full w-1/2" />
        <div className="h-2   bg-muted animate-pulse rounded-full w-1/3" />
      </div>
      <div className="h-8 w-8 rounded-full bg-muted animate-pulse shrink-0" />
    </div>
  );
}
