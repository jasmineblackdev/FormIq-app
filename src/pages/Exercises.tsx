import { AppLayout } from "@/components/layout/AppLayout";
import { ExerciseDetailSheet } from "@/components/exercises/ExerciseDetailSheet";
import {
  LibraryExerciseRow,
  LibraryExerciseRowSkeleton,
  type LibraryExercise,
} from "@/components/exercises/LibraryExerciseRow";
import {
  getAllExercises,
  toLibraryExercise,
  FILTER_GROUPS,
} from "@/lib/exercisedb";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, SlidersHorizontal, X, CheckCircle2, WifiOff } from "lucide-react";
import { useState, useRef, useMemo } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

// ─── Helpers ──────────────────────────────────────────────────────────────────

function groupByCategory(exercises: LibraryExercise[]) {
  return exercises.reduce<Record<string, LibraryExercise[]>>((acc, ex) => {
    (acc[ex.category] ??= []).push(ex);
    return acc;
  }, {});
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function Exercises() {
  const navigate  = useNavigate();
  const location  = useLocation();
  const searchRef = useRef<HTMLInputElement>(null);

  // When navigated from home, tapping an exercise goes to /record instead of detail sheet.
  const recordMode = !!(location.state as { recordMode?: boolean } | null)?.recordMode;

  const [search,       setSearch]       = useState("");
  const [muscleFilter, setMuscleFilter] = useState("All");
  const [addedIds,     setAddedIds]     = useState<Set<string>>(new Set());
  const [selected,     setSelected]     = useState<LibraryExercise | null>(null);
  const [sheetOpen,    setSheetOpen]    = useState(false);

  // ── Fetch all exercises (cached 24h in localStorage) ──
  const { data: rawExercises = [], isLoading, isError } = useQuery({
    queryKey: ["exercisedb", "all"],
    queryFn:  getAllExercises,
    staleTime: 24 * 60 * 60 * 1000,
    retry: 2,
  });

  const allExercises = useMemo(
    () => rawExercises.map(toLibraryExercise),
    [rawExercises]
  );

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return allExercises.filter((ex) => {
      const matchSearch = !q || ex.name.toLowerCase().includes(q) || ex.primaryMuscle.toLowerCase().includes(q);
      const matchMuscle = muscleFilter === "All" || ex.category === muscleFilter;
      return matchSearch && matchMuscle;
    });
  }, [allExercises, search, muscleFilter]);

  // Group by muscle when showing "All" with no active search
  const grouped = useMemo(
    () => muscleFilter === "All" && !search ? groupByCategory(filtered) : null,
    [filtered, muscleFilter, search]
  );

  const handleAdd = (e: React.MouseEvent, exercise: LibraryExercise) => {
    e.stopPropagation();
    setAddedIds((prev) => {
      const next = new Set(prev);
      if (next.has(exercise.id)) {
        next.delete(exercise.id);
        toast(`${exercise.name} removed`);
      } else {
        next.add(exercise.id);
        toast.success(`${exercise.name} added`);
      }
      return next;
    });
  };

  const handleRowClick = (exercise: LibraryExercise) => {
    if (recordMode) {
      navigate("/record", { state: { exercise: exercise.name } });
      return;
    }
    setSelected(exercise);
    setSheetOpen(true);
  };

  // ── Render ────────────────────────────────────────────────────────────────────

  return (
    <AppLayout hideProgress>

      {/* ── Sticky header ─────────────────────────────────────────────────────── */}
      <div className="sticky top-0 z-20 bg-background/95 backdrop-blur-md border-b border-border">

        {/* Title + count */}
        <div className="flex items-center justify-between px-4 pt-4 pb-2">
          <div>
            <h1 className="text-xl font-bold text-foreground">
              {recordMode ? "Pick an Exercise" : "Exercise Library"}
            </h1>
            <p className="text-xs text-muted-foreground">
              {isLoading
                ? "Loading exercises…"
                : isError
                  ? "Showing offline library"
                  : recordMode
                    ? `${filtered.length.toLocaleString()} exercises — tap to record`
                    : `${filtered.length.toLocaleString()} exercise${filtered.length !== 1 ? "s" : ""}`}
            </p>
          </div>
          {!recordMode && addedIds.size > 0 && (
            <Button
              size="sm"
              onClick={() => navigate("/active-workout")}
              className="gap-1.5 h-9 rounded-xl"
            >
              <CheckCircle2 className="h-4 w-4" />
              {addedIds.size} Added
            </Button>
          )}
        </div>

        {/* Search bar */}
        <div className="relative px-4 pb-2">
          <Search className="absolute left-7 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
          <Input
            ref={searchRef}
            placeholder="Search by name or muscle…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 pr-9 bg-card border-border h-10 rounded-xl"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            inputMode="search"
          />
          {search && (
            <button
              onClick={() => { setSearch(""); searchRef.current?.focus(); }}
              className="absolute right-7 top-1/2 -translate-y-1/2"
            >
              <X className="h-4 w-4 text-muted-foreground" />
            </button>
          )}
        </div>

        {/* Muscle group chips */}
        <div className="flex gap-2 overflow-x-auto px-4 pb-3 scrollbar-hide">
          {FILTER_GROUPS.map((m) => (
            <button
              key={m}
              onClick={() => setMuscleFilter(m)}
              className={cn(
                "px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all",
                muscleFilter === m
                  ? "bg-primary text-primary-foreground"
                  : "bg-secondary text-secondary-foreground"
              )}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      {/* ── Loading skeleton ──────────────────────────────────────────────────── */}
      {isLoading && (
        <div className="bg-card rounded-2xl mx-4 mt-4 overflow-hidden border border-border">
          {Array.from({ length: 12 }).map((_, i) => (
            <LibraryExerciseRowSkeleton key={i} />
          ))}
        </div>
      )}

      {/* ── Error state ───────────────────────────────────────────────────────── */}
      {isError && !isLoading && allExercises.length === 0 && (
        <div className="flex flex-col items-center justify-center py-20 text-center px-8">
          <WifiOff className="h-10 w-10 text-muted-foreground/40 mb-4" />
          <p className="font-semibold text-foreground">Couldn't reach exercise database</p>
          <p className="text-sm text-muted-foreground mt-1">Check your connection and try again</p>
        </div>
      )}

      {/* ── Empty state ───────────────────────────────────────────────────────── */}
      {!isLoading && filtered.length === 0 && allExercises.length > 0 && (
        <div className="flex flex-col items-center justify-center py-20 text-center px-8">
          <SlidersHorizontal className="h-10 w-10 text-muted-foreground/40 mb-4" />
          <p className="font-semibold text-foreground">No exercises found</p>
          <p className="text-sm text-muted-foreground mt-1">Try a different name or muscle group</p>
        </div>
      )}

      {/* ── Grouped list — "All" tab, no active search ────────────────────────── */}
      {!isLoading && grouped && (
        <div className="py-4 space-y-4 pb-6">
          {Object.entries(grouped).map(([category, exercises]) => (
            <div key={category}>
              <div className="flex items-center gap-2 px-4 mb-1">
                <span className="text-xs font-bold text-muted-foreground uppercase tracking-widest">
                  {category}
                </span>
                <span className="text-xs text-muted-foreground/50">({exercises.length})</span>
              </div>
              <div className="bg-card border border-border rounded-2xl mx-4 overflow-hidden">
                {exercises.map((ex) => (
                  <LibraryExerciseRow
                    key={ex.id}
                    exercise={ex}
                    isAdded={addedIds.has(ex.id)}
                    onClick={() => handleRowClick(ex)}
                    onAdd={(e) => handleAdd(e, ex)}
                    recordMode={recordMode}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── Flat list — when searching or filtered by muscle ─────────────────── */}
      {!isLoading && !grouped && filtered.length > 0 && (
        <div className="bg-card border border-border rounded-2xl mx-4 mt-4 mb-6 overflow-hidden">
          {filtered.map((ex) => (
            <LibraryExerciseRow
              key={ex.id}
              exercise={ex}
              isAdded={addedIds.has(ex.id)}
              onClick={() => handleRowClick(ex)}
              onAdd={(e) => handleAdd(e, ex)}
              recordMode={recordMode}
            />
          ))}
        </div>
      )}

      {/* ── Detail sheet (non-record mode only) ──────────────────────────────── */}
      {!recordMode && (
        <ExerciseDetailSheet
          exercise={
            selected
              ? {
                  name:          selected.name,
                  sets:          selected.sets,
                  reps:          selected.reps,
                  targetMuscle:  selected.primaryMuscle,
                  lastFormScore: selected.lastFormScore,
                  gifUrl:        selected.image,
                }
              : null
          }
          open={sheetOpen}
          onOpenChange={setSheetOpen}
          onAddToWorkout={(ex) => {
            if (selected) setAddedIds((prev) => new Set([...prev, selected.id]));
            toast.success(`${ex.name} added`);
            setSheetOpen(false);
          }}
          onRecordForm={() => {
            setSheetOpen(false);
            navigate("/record", { state: { exercise: selected?.name } });
          }}
        />
      )}
    </AppLayout>
  );
}
