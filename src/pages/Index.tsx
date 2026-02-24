import { Navigate, useNavigate } from "react-router-dom";
import { AppLayout } from "@/components/layout/AppLayout";
import {
  Video,
  ChevronRight,
  Zap,
  Dumbbell,
  Scan,
  BarChart3,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// ─── Popular exercises shown as quick-launch cards ────────────────────────────

const popularExercises = [
  { name: "Squat",            muscle: "Quads · Glutes" },
  { name: "Deadlift",         muscle: "Back · Hamstrings" },
  { name: "Bench Press",      muscle: "Chest · Triceps" },
  { name: "Overhead Press",   muscle: "Shoulders · Triceps" },
  { name: "Pull-Up",          muscle: "Lats · Biceps" },
  { name: "Barbell Row",      muscle: "Back · Biceps" },
  { name: "Romanian Deadlift",muscle: "Hamstrings · Glutes" },
  { name: "Lunges",           muscle: "Quads · Glutes" },
];

// ─── How it works steps ───────────────────────────────────────────────────────

const steps = [
  { icon: Dumbbell, label: "Pick an exercise" },
  { icon: Video,    label: "Record your set" },
  { icon: Scan,     label: "AI analyzes frames" },
  { icon: BarChart3,label: "Get form feedback" },
];

// ─── Page ─────────────────────────────────────────────────────────────────────

const Index = () => {
  const navigate = useNavigate();

  // Synchronous onboarding guard — no flash, no race condition
  if (!localStorage.getItem("formiq_onboarded")) {
    return <Navigate to="/onboarding" replace />;
  }

  const greeting = () => {
    const h = new Date().getHours();
    if (h < 12) return "Good morning";
    if (h < 17) return "Good afternoon";
    return "Good evening";
  };

  const handleRecordExercise = (name: string) => {
    navigate("/record", { state: { exercise: name } });
  };

  return (
    <AppLayout hideProgress>
      <div className="px-4 pt-5 pb-8 space-y-7 animate-slide-up">

        {/* ── Greeting ──────────────────────────────────────────────────── */}
        <div>
          <p className="text-muted-foreground text-sm">{greeting()}</p>
          <h1 className="text-2xl font-bold text-foreground mt-0.5">
            Ready to record?
          </h1>
        </div>

        {/* ── Hero CTA ──────────────────────────────────────────────────── */}
        <button
          onClick={() => navigate("/record")}
          className="w-full p-5 rounded-2xl gradient-primary shadow-glow text-left relative overflow-hidden active:scale-[0.98] transition-transform"
        >
          <div className="absolute -right-6 -top-6 h-32 w-32 rounded-full bg-white/10 blur-2xl pointer-events-none" />
          <div className="relative z-10 flex items-center gap-4">
            <div className="h-14 w-14 rounded-2xl bg-white/20 flex items-center justify-center shrink-0">
              <Video className="h-7 w-7 text-white" />
            </div>
            <div className="flex-1">
              <p className="text-white font-bold text-lg leading-tight">Record Your Form</p>
              <p className="text-white/70 text-sm mt-0.5">
                AI analyzes your technique in seconds
              </p>
            </div>
            <ChevronRight className="h-5 w-5 text-white/60 shrink-0" />
          </div>
        </button>

        {/* ── How it works ──────────────────────────────────────────────── */}
        <div className="flex items-center justify-between gap-1">
          {steps.map((step, i) => (
            <div key={step.label} className="flex items-center gap-1">
              <div className="flex flex-col items-center gap-1.5 text-center">
                <div className="h-9 w-9 rounded-xl bg-primary/10 flex items-center justify-center">
                  <step.icon className="h-4 w-4 text-primary" />
                </div>
                <p className="text-[10px] text-muted-foreground leading-tight max-w-[56px]">
                  {step.label}
                </p>
              </div>
              {i < steps.length - 1 && (
                <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/30 shrink-0 mb-4" />
              )}
            </div>
          ))}
        </div>

        {/* ── Quick pick ────────────────────────────────────────────────── */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-foreground flex items-center gap-2">
              <Zap className="h-4 w-4 text-primary" />
              Quick Pick
            </h2>
            <button
              onClick={() => navigate("/exercises", { state: { recordMode: true } })}
              className="text-xs text-primary font-medium flex items-center gap-0.5"
            >
              Browse all
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {popularExercises.map((ex) => (
              <button
                key={ex.name}
                onClick={() => handleRecordExercise(ex.name)}
                className={cn(
                  "flex items-center gap-3 p-3.5 rounded-xl bg-card border border-border text-left",
                  "active:scale-[0.97] transition-transform"
                )}
              >
                <div className="h-9 w-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                  <Dumbbell className="h-4 w-4 text-primary" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-foreground truncate">{ex.name}</p>
                  <p className="text-[11px] text-muted-foreground truncate">{ex.muscle}</p>
                </div>
              </button>
            ))}
          </div>

          <Button
            variant="outline"
            className="w-full gap-2 rounded-xl"
            onClick={() => navigate("/exercises", { state: { recordMode: true } })}
          >
            Browse 1,300+ Exercises
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>

      </div>
    </AppLayout>
  );
};

export default Index;
