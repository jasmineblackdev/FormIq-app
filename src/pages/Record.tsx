import { Input } from "@/components/ui/input";
import {
  Video,
  RotateCcw,
  Pause,
  Play,
  Square,
  Search,
  X,
  FlipHorizontal,
  Camera,
} from "lucide-react";
import { useState, useEffect, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { cn } from "@/lib/utils";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { useQuery } from "@tanstack/react-query";
import { getAllExercises, toLibraryExercise } from "@/lib/exercisedb";

// Quick-pick chips shown before the "More" button
const QUICK_EXERCISES = [
  "Squat",
  "Deadlift",
  "Bench Press",
  "Overhead Press",
];

/** Pick the best supported video MIME type for MediaRecorder */
function getBestMimeType(): string {
  const candidates = [
    "video/mp4;codecs=avc1",
    "video/mp4",
    "video/webm;codecs=vp9",
    "video/webm;codecs=vp8",
    "video/webm",
  ];
  return candidates.find((t) => {
    try { return MediaRecorder.isTypeSupported(t); } catch { return false; }
  }) ?? "";
}

const MAX_RECORDING_SECONDS = 120;

const Record = () => {
  const navigate = useNavigate();
  const location = useLocation();

  // Refs
  const videoRef          = useRef<HTMLVideoElement>(null);
  const streamRef         = useRef<MediaStream | null>(null);
  const mediaRecorderRef  = useRef<MediaRecorder | null>(null);
  const chunksRef         = useRef<Blob[]>([]);
  const timerRef          = useRef<NodeJS.Timeout | null>(null);
  const recordingTimeRef  = useRef(0);

  // Pre-selected exercise from navigation state (e.g. tapping home page quick-pick)
  const preselected = (location.state?.exercise as string | undefined) ?? null;

  // State
  const [isRecording,        setIsRecording]        = useState(false);
  const [isPaused,           setIsPaused]           = useState(false);
  const [selectedExercise,   setSelectedExercise]   = useState<string | null>(preselected);
  const [recordingTime,      setRecordingTime]       = useState(0);
  const [showExerciseSearch, setShowExerciseSearch]  = useState(false);
  const [searchQuery,        setSearchQuery]         = useState("");
  const [facingMode,         setFacingMode]          = useState<"user" | "environment">("environment");
  const [cameraError,        setCameraError]         = useState<string | null>(null);

  // Full exercise library from ExerciseDB (same data as Exercises page)
  const { data: rawExercises = [] } = useQuery({
    queryKey: ["exercisedb", "all"],
    queryFn:  getAllExercises,
    staleTime: 24 * 60 * 60 * 1000,
    retry: 2,
  });

  const allLibraryExercises = rawExercises.map(toLibraryExercise);

  const filteredExercises = allLibraryExercises.filter((ex) =>
    ex.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    ex.primaryMuscle.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // ── Camera ──────────────────────────────────────────────────────────────────

  async function startCamera(mode: "user" | "environment") {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: mode, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: true,
      });
      streamRef.current = stream;
      if (videoRef.current) videoRef.current.srcObject = stream;
      setCameraError(null);
    } catch {
      setCameraError("Camera access denied. Go to Settings → FormIQ → Camera and allow access.");
    }
  }

  useEffect(() => {
    startCamera("environment");
    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
      if (mediaRecorderRef.current?.state !== "inactive") {
        mediaRecorderRef.current?.stop();
      }
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Timer ───────────────────────────────────────────────────────────────────

  useEffect(() => {
    if (isRecording && !isPaused) {
      timerRef.current = setInterval(() => {
        recordingTimeRef.current += 1;
        setRecordingTime(recordingTimeRef.current);
        if (recordingTimeRef.current >= MAX_RECORDING_SECONDS) {
          handleStopRecording();
        }
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [isRecording, isPaused]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Helpers ─────────────────────────────────────────────────────────────────

  function formatTime(s: number) {
    const m = Math.floor(s / 60);
    return `${String(m).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
  }

  async function handleFlipCamera() {
    if (isRecording) return;
    const next = facingMode === "user" ? "environment" : "user";
    setFacingMode(next);
    await startCamera(next);
  }

  function handleStartRecording() {
    if (isRecording || !selectedExercise || !streamRef.current) return;

    chunksRef.current = [];
    recordingTimeRef.current = 0;
    setRecordingTime(0);

    const mimeType = getBestMimeType();
    const mr = new MediaRecorder(
      streamRef.current,
      mimeType ? { mimeType } : undefined
    );

    mr.ondataavailable = (e) => {
      if (e.data.size > 0) chunksRef.current.push(e.data);
    };

    mr.onstop = () => {
      const blob     = new Blob(chunksRef.current, { type: mimeType || "video/mp4" });
      const videoUrl = URL.createObjectURL(blob);
      navigate("/form-feedback", {
        state: {
          exercise:      selectedExercise,
          videoUrl,
          duration:      formatTime(recordingTimeRef.current),
          recordingTime: recordingTimeRef.current,
        },
      });
    };

    mr.start(1000);
    mediaRecorderRef.current = mr;
    setIsRecording(true);
    setIsPaused(false);
  }

  function handlePauseRecording() {
    const mr = mediaRecorderRef.current;
    if (!mr || mr.state === "inactive") return;
    if (isPaused) { mr.resume(); } else { mr.pause(); }
    setIsPaused((p) => !p);
  }

  function handleStopRecording() {
    const mr = mediaRecorderRef.current;
    if (!mr || mr.state === "inactive") return;
    mr.stop();
    setIsRecording(false);
    setIsPaused(false);
  }

  function handleClose() {
    if (isRecording) handleStopRecording();
    streamRef.current?.getTracks().forEach((t) => t.stop());
    navigate(-1);
  }

  function handleSelectExercise(name: string) {
    setSelectedExercise(name);
    setShowExerciseSearch(false);
    setSearchQuery("");
  }

  // ── Render ──────────────────────────────────────────────────────────────────

  return (
    <div className="fixed inset-0 bg-black flex flex-col overflow-hidden">

      {/* ── Camera viewfinder ─────────────────────────────────────────────── */}
      <div className="relative flex-1 overflow-hidden">
        <video
          ref={videoRef}
          autoPlay
          muted
          playsInline
          className="absolute inset-0 w-full h-full object-cover"
          style={{ transform: facingMode === "user" ? "scaleX(-1)" : "none" }}
        />

        <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-transparent to-black/70 pointer-events-none" />

        {/* Rule-of-thirds grid */}
        <div className="absolute inset-0 opacity-10 pointer-events-none">
          <div className="w-full h-full grid grid-cols-3 grid-rows-3">
            {Array.from({ length: 9 }).map((_, i) => (
              <div key={i} className="border border-white/60" />
            ))}
          </div>
        </div>

        {cameraError && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-black/85 px-8">
            <Camera className="h-14 w-14 text-white/30" />
            <p className="text-white/70 text-sm text-center leading-relaxed">{cameraError}</p>
          </div>
        )}

        {/* ── Top bar ───────────────────────────────────────────────────── */}
        <div
          className="absolute top-0 left-0 right-0 flex items-center justify-between px-4"
          style={{ paddingTop: `max(env(safe-area-inset-top), 1rem)`, paddingBottom: "1rem" }}
        >
          <button
            onClick={handleClose}
            className="h-10 w-10 rounded-full bg-black/50 backdrop-blur-sm flex items-center justify-center active:scale-90 transition-transform"
          >
            <X className="h-5 w-5 text-white" />
          </button>

          <div className={cn(
            "px-3 py-1.5 rounded-full backdrop-blur-sm flex items-center gap-2 transition-colors",
            isRecording ? "bg-destructive/80" : "bg-black/50"
          )}>
            <div className={cn(
              "h-2 w-2 rounded-full",
              isRecording && !isPaused ? "bg-white animate-pulse" : "bg-primary"
            )} />
            <span className="text-white text-xs font-bold tracking-widest">
              {isRecording ? (isPaused ? "PAUSED" : "REC") : "AI READY"}
            </span>
          </div>

          <button
            onClick={handleFlipCamera}
            disabled={isRecording}
            className="h-10 w-10 rounded-full bg-black/50 backdrop-blur-sm flex items-center justify-center disabled:opacity-30 active:scale-90 transition-transform"
          >
            <RotateCcw className="h-5 w-5 text-white" />
          </button>
        </div>

        {/* ── Center overlay ────────────────────────────────────────────── */}
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 pointer-events-none">
          {isRecording ? (
            <div className="flex items-center gap-2 bg-black/55 backdrop-blur-sm px-5 py-2.5 rounded-full">
              <div className={cn(
                "h-3 w-3 rounded-full",
                isPaused ? "bg-warning" : "bg-destructive animate-pulse"
              )} />
              <span className="font-mono text-2xl text-white font-bold tracking-widest">
                {formatTime(recordingTime)}
              </span>
            </div>
          ) : selectedExercise ? (
            <div className="bg-black/55 backdrop-blur-sm px-5 py-2.5 rounded-full">
              <span className="text-white text-sm font-semibold">{selectedExercise}</span>
            </div>
          ) : (
            <p className="text-white/40 text-sm">Select an exercise below</p>
          )}
        </div>

        {isRecording && (
          <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-white/10">
            <div
              className="h-full bg-destructive transition-all duration-1000"
              style={{ width: `${(recordingTime / MAX_RECORDING_SECONDS) * 100}%` }}
            />
          </div>
        )}
      </div>

      {/* ── Bottom controls ───────────────────────────────────────────────── */}
      <div
        className="bg-black/95 border-t border-white/10 px-4 pt-3 space-y-3"
        style={{ paddingBottom: `max(env(safe-area-inset-bottom), 0.75rem)` }}
      >
        {/* Exercise chips — hidden while recording */}
        {!isRecording && (
          <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
            {QUICK_EXERCISES.map((name) => (
              <button
                key={name}
                onClick={() => handleSelectExercise(name)}
                className={cn(
                  "px-3.5 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-all",
                  selectedExercise === name
                    ? "bg-primary text-primary-foreground"
                    : "bg-white/10 text-white/80 active:bg-white/20"
                )}
              >
                {name}
              </button>
            ))}
            <button
              onClick={() => setShowExerciseSearch(true)}
              className="px-3.5 py-2 rounded-full text-sm font-medium whitespace-nowrap bg-white/10 text-white/80 flex items-center gap-1.5 active:bg-white/20 shrink-0"
            >
              <Search className="h-3.5 w-3.5" />
              More
            </button>
          </div>
        )}

        {/* Control row */}
        <div className="flex items-center justify-center gap-10">
          <button
            onClick={handlePauseRecording}
            disabled={!isRecording}
            className={cn(
              "h-12 w-12 rounded-full flex items-center justify-center transition-all active:scale-90",
              isRecording ? "bg-white/20" : "bg-white/5"
            )}
          >
            {isPaused
              ? <Play  className={cn("h-5 w-5", isRecording ? "text-white ml-0.5" : "text-white/20")} />
              : <Pause className={cn("h-5 w-5", isRecording ? "text-white"        : "text-white/20")} />
            }
          </button>

          <button
            onClick={isRecording ? handleStopRecording : handleStartRecording}
            disabled={!selectedExercise && !isRecording}
            className={cn(
              "h-20 w-20 rounded-full flex items-center justify-center transition-all active:scale-95",
              !selectedExercise && !isRecording
                ? "bg-white/15 cursor-not-allowed"
                : isRecording
                  ? "bg-destructive shadow-lg shadow-destructive/40"
                  : "bg-primary shadow-lg shadow-primary/40"
            )}
          >
            {isRecording
              ? <Square className="h-8 w-8 text-white fill-white" />
              : <Video  className={cn("h-8 w-8", selectedExercise ? "text-white" : "text-white/40")} />
            }
          </button>

          <button
            onClick={handleFlipCamera}
            disabled={isRecording}
            className={cn(
              "h-12 w-12 rounded-full flex items-center justify-center transition-all active:scale-90",
              !isRecording ? "bg-white/20" : "bg-white/5"
            )}
          >
            <FlipHorizontal className={cn("h-5 w-5", !isRecording ? "text-white" : "text-white/20")} />
          </button>
        </div>

        <p className="text-center text-xs text-white/35">
          {!selectedExercise && !isRecording
            ? "Select an exercise above to start recording"
            : isRecording
              ? isPaused
                ? "Tap play to resume or stop to analyze"
                : "Tap stop when done — AI will analyze your form"
              : "Position your full body in frame for best results"
          }
        </p>
      </div>

      {/* ── Exercise search sheet ─────────────────────────────────────────── */}
      <Sheet open={showExerciseSearch} onOpenChange={setShowExerciseSearch}>
        <SheetContent side="bottom" className="h-[70vh] rounded-t-3xl">
          <SheetHeader className="pb-4">
            <SheetTitle>
              Select Exercise
              {allLibraryExercises.length > 0 && (
                <span className="ml-2 text-sm font-normal text-muted-foreground">
                  ({allLibraryExercises.length.toLocaleString()} available)
                </span>
              )}
            </SheetTitle>
          </SheetHeader>
          <div className="space-y-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
              <Input
                placeholder="Search by name or muscle…"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                inputMode="search"
              />
            </div>
            <div className="space-y-1 max-h-[50vh] overflow-y-auto">
              {filteredExercises.map((ex) => (
                <button
                  key={ex.id}
                  onClick={() => handleSelectExercise(ex.name)}
                  className={cn(
                    "w-full flex items-center justify-between px-4 py-3 rounded-xl transition-colors text-left",
                    selectedExercise === ex.name
                      ? "bg-primary/10 border border-primary"
                      : "hover:bg-accent active:bg-accent"
                  )}
                >
                  <div>
                    <p className="font-medium text-foreground">{ex.name}</p>
                    <p className="text-xs text-muted-foreground">{ex.primaryMuscle} · {ex.equipment}</p>
                  </div>
                </button>
              ))}
              {filteredExercises.length === 0 && searchQuery && (
                <p className="text-sm text-muted-foreground text-center py-8">
                  No exercises found for "{searchQuery}"
                </p>
              )}
            </div>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
};

export default Record;
