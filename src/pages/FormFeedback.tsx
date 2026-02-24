import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { FormScoreBadge } from "@/components/ui/FormScoreBadge";
import { ProgressRing } from "@/components/ui/ProgressRing";
import {
  Play,
  Pause,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  ChevronRight,
  Share2,
  Bookmark,
  X,
  Target,
  Zap,
  Save,
  Trash2,
  Archive,
} from "lucide-react";
import { useState, useEffect, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { cn } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import {
  type FormAnalysis,
  analyzeForm,
  getFallbackAnalysis,
} from "@/lib/analyzeForm";
import { saveRecording } from "@/lib/recordings";
import {
  hasReachedLimit,
  incrementAnalysesUsed,
  getAnalysesUsed,
  isPremium,
  FREE_LIMIT,
} from "@/lib/usage";
import { UpgradeModal } from "@/components/ui/UpgradeModal";

const FormFeedback = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const videoRef = useRef<HTMLVideoElement>(null);

  const [isAnalyzing,    setIsAnalyzing]    = useState(true);
  const [analysis,       setAnalysis]       = useState<FormAnalysis | null>(null);
  const [isPlaying,      setIsPlaying]      = useState(false);
  const [videoProgress,  setVideoProgress]  = useState(0);
  const [showSaveDialog, setShowSaveDialog] = useState(false);
  const [hasShownDialog, setHasShownDialog] = useState(false);
  const [showUpgrade,    setShowUpgrade]    = useState(false);
  const isPremiumUser = isPremium();

  // Data from navigation state
  const exerciseName = (location.state?.exercise as string) || "Bench Press";
  const duration     = (location.state?.duration as string) || "0:45";
  const videoUrl     = location.state?.videoUrl as string | undefined;

  // Run AI analysis (or fallback) then wait the minimum 2.8 s overlay
  useEffect(() => {
    // Free tier gate — show upgrade wall instead of analyzing
    if (videoUrl && hasReachedLimit()) {
      setIsAnalyzing(false);
      setShowUpgrade(true);
      return;
    }

    const start = Date.now();

    const finish = (result: FormAnalysis) => {
      const wait = Math.max(0, 2800 - (Date.now() - start));
      setTimeout(() => {
        setAnalysis(result);
        setIsAnalyzing(false);
      }, wait);
    };

    if (videoUrl) {
      incrementAnalysesUsed();
      analyzeForm(videoUrl, exerciseName)
        .then(finish)
        .catch((err) => {
          console.error("AI analysis error:", err);
          toast.error("AI analysis unavailable — showing demo feedback");
          finish(getFallbackAnalysis(exerciseName, duration));
        });
    } else {
      // Navigated directly / demo mode — skip the API call and gate
      finish(getFallbackAnalysis(exerciseName, duration));
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync play/pause with video element
  function togglePlayback() {
    const v = videoRef.current;
    if (!v) return;
    if (isPlaying) { v.pause(); } else { v.play().catch(() => {}); }
    setIsPlaying((p) => !p);
  }

  function handleReplay() {
    const v = videoRef.current;
    if (!v) return;
    v.currentTime = 0;
    v.play().catch(() => {});
    setIsPlaying(true);
  }

  function handleClose() {
    if (!hasShownDialog) {
      setShowSaveDialog(true);
      setHasShownDialog(true);
    } else {
      navigate(-1);
    }
  }

  function handleSaveToArchive() {
    if (analysis) {
      saveRecording({
        exercise:   exerciseName,
        score:      analysis.overallScore,
        date:       new Date().toISOString(),
        duration,
        highlights: analysis.highlights,
        tips:       analysis.tips,
      });
    }
    toast.success("Video saved to archive!", {
      description: `${exerciseName} — Score: ${analysis?.overallScore ?? "—"}`,
      action: { label: "View", onClick: () => navigate("/analyze", { state: { tab: "archive" } }) },
    });
    setShowSaveDialog(false);
    navigate("/analyze", { state: { tab: "archive" } });
  }

  function handleDiscardVideo() {
    toast.info("Video discarded");
    setShowSaveDialog(false);
    navigate("/");
  }

  async function handleShare() {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${exerciseName} Form Analysis`,
          text:  `I scored ${analysis?.overallScore ?? "—"}/100 on my ${exerciseName} form — powered by FormIQ: Form Analyzer`,
        });
      } catch {
        // User cancelled share sheet — no action needed
      }
    } else {
      toast.info("Sharing not supported on this device");
    }
  }

  function handleRecordAnother() {
    if (!hasShownDialog) {
      setShowSaveDialog(true);
      setHasShownDialog(true);
    } else {
      navigate("/record");
    }
  }

  function handleRecordAnotherAfterSave() {
    if (analysis) {
      saveRecording({
        exercise:   exerciseName,
        score:      analysis.overallScore,
        date:       new Date().toISOString(),
        duration,
        highlights: analysis.highlights,
        tips:       analysis.tips,
      });
    }
    toast.success("Video saved to archive!");
    setShowSaveDialog(false);
    navigate("/record");
  }

  // ── Render ──────────────────────────────────────────────────────────────────

  return (
    <AppLayout hideProgress>

      {/* ── Upgrade modal ─────────────────────────────────────────────────── */}
      {showUpgrade && (
        <UpgradeModal
          analysesUsed={getAnalysesUsed()}
          onClose={() => { setShowUpgrade(false); navigate(-1); }}
        />
      )}

      {/* ── AI Analyzing overlay ──────────────────────────────────────────── */}
      {isAnalyzing && (
        <div className="fixed inset-0 z-50 bg-background flex flex-col items-center justify-center gap-8 px-8">
          {/* Spinner */}
          <div className="relative h-28 w-28">
            <div className="absolute inset-0 rounded-full border-4 border-primary/15 animate-spin border-t-primary" />
            <div className="absolute inset-0 flex items-center justify-center">
              <Zap className="h-10 w-10 text-primary" />
            </div>
          </div>
          <div className="text-center space-y-2">
            <p className="text-xl font-bold text-foreground">Analyzing Your Form</p>
            <p className="text-sm text-muted-foreground">
              AI is reviewing your technique…
            </p>
          </div>
          {/* Animated dots */}
          <div className="flex gap-2">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-2 w-2 rounded-full bg-primary animate-bounce"
                style={{ animationDelay: `${i * 0.2}s` }}
              />
            ))}
          </div>
        </div>
      )}

      <div className={cn("min-h-screen bg-background transition-opacity duration-500", isAnalyzing ? "opacity-0" : "opacity-100")}>

        {/* ── Header ────────────────────────────────────────────────────── */}
        <div className="sticky top-0 z-10 bg-background/95 backdrop-blur border-b border-border px-4 py-3">
          <div className="flex items-center justify-between">
            <button onClick={handleClose} className="p-2 -ml-2">
              <X className="h-5 w-5 text-muted-foreground" />
            </button>
            <div className="text-center">
              <h1 className="font-semibold text-foreground">Form Analysis</h1>
              {!isPremiumUser && (
                <p className="text-[10px] text-muted-foreground/60">
                  {Math.max(0, FREE_LIMIT - getAnalysesUsed())} free {Math.max(0, FREE_LIMIT - getAnalysesUsed()) === 1 ? "analysis" : "analyses"} remaining
                </p>
              )}
            </div>
            <div className="flex items-center gap-1">
              <button onClick={handleSaveToArchive} className="p-2">
                <Bookmark className="h-5 w-5 text-muted-foreground" />
              </button>
              <button onClick={handleShare} className="p-2 -mr-2">
                <Share2 className="h-5 w-5 text-muted-foreground" />
              </button>
            </div>
          </div>
        </div>

        <div className="px-4 py-6 space-y-6">

          {/* ── Video Player ────────────────────────────────────────────── */}
          <div className="relative aspect-video bg-black rounded-2xl overflow-hidden">
            {videoUrl ? (
              <>
                <video
                  ref={videoRef}
                  src={videoUrl}
                  playsInline
                  className="w-full h-full object-cover"
                  onPlay={() => setIsPlaying(true)}
                  onPause={() => setIsPlaying(false)}
                  onEnded={() => setIsPlaying(false)}
                  onTimeUpdate={() => {
                    const v = videoRef.current;
                    if (v && v.duration) {
                      setVideoProgress((v.currentTime / v.duration) * 100);
                    }
                  }}
                />

                {/* Video controls */}
                <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/80 to-transparent">
                  <div className="flex items-center gap-3">
                    <button
                      onClick={togglePlayback}
                      className="h-10 w-10 rounded-full bg-white/20 flex items-center justify-center"
                    >
                      {isPlaying
                        ? <Pause className="h-5 w-5 text-white" />
                        : <Play  className="h-5 w-5 text-white ml-0.5" />
                      }
                    </button>
                    <div className="flex-1 h-1 bg-white/20 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-primary rounded-full transition-none"
                        style={{ width: `${videoProgress}%` }}
                      />
                    </div>
                    <button
                      onClick={handleReplay}
                      className="h-10 w-10 rounded-full bg-white/20 flex items-center justify-center"
                    >
                      <RotateCcw className="h-5 w-5 text-white" />
                    </button>
                  </div>
                </div>
              </>
            ) : (
              /* No video: show placeholder */
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="text-center space-y-2">
                  <div className="h-16 w-16 rounded-full bg-white/10 flex items-center justify-center mx-auto">
                    <Play className="h-8 w-8 text-white ml-1" />
                  </div>
                  <p className="text-white/50 text-sm">{duration}</p>
                </div>
              </div>
            )}
          </div>

          {analysis && (
            <>
              {/* ── Score Summary ────────────────────────────────────────────── */}
              <div className="p-5 rounded-2xl bg-card border border-border">
                <div className="flex items-center gap-5">
                  <ProgressRing progress={analysis.overallScore} size={90} strokeWidth={7}>
                    <div className="text-center">
                      <span className="text-xl font-bold text-foreground">{analysis.overallScore}</span>
                    </div>
                  </ProgressRing>
                  <div className="flex-1 space-y-2">
                    <div>
                      <h2 className="text-lg font-bold text-foreground">{exerciseName}</h2>
                      <p className="text-sm text-muted-foreground">{duration}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* ── Key Highlights ───────────────────────────────────────────── */}
              <div className="space-y-3">
                <h3 className="font-semibold text-foreground">Key Highlights</h3>
                <div className="space-y-2">
                  {analysis.highlights.map((h, i) => (
                    <div
                      key={i}
                      className={cn(
                        "flex items-start gap-3 p-3 rounded-xl",
                        h.type === "success" ? "bg-success/10" : "bg-warning/10"
                      )}
                    >
                      {h.type === "success"
                        ? <CheckCircle2 className="h-5 w-5 text-success shrink-0 mt-0.5" />
                        : <AlertTriangle className="h-5 w-5 text-warning shrink-0 mt-0.5" />
                      }
                      <span className={cn("text-sm", h.type === "success" ? "text-success" : "text-warning")}>
                        {h.text}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* ── How to Improve ───────────────────────────────────────────── */}
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Zap className="h-5 w-5 text-primary" />
                  <h3 className="font-semibold text-foreground">How to Improve</h3>
                </div>
                <div className="space-y-3">
                  {analysis.tips.map((tip, i) => (
                    <div key={i} className="p-4 rounded-xl bg-card border border-border space-y-2">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-2">
                          <Target className={cn(
                            "h-4 w-4",
                            tip.priority === "high"   ? "text-destructive" :
                            tip.priority === "medium" ? "text-warning"     : "text-success"
                          )} />
                          <h4 className="font-medium text-foreground">{tip.title}</h4>
                        </div>
                        <span className={cn(
                          "text-[10px] font-medium px-2 py-0.5 rounded-full",
                          tip.priority === "high"   ? "bg-destructive/10 text-destructive" :
                          tip.priority === "medium" ? "bg-warning/10 text-warning"         : "bg-success/10 text-success"
                        )}>
                          {tip.priority}
                        </span>
                      </div>
                      <p className="text-sm text-muted-foreground">{tip.description}</p>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* ── Action Buttons ───────────────────────────────────────────── */}
          <div className="space-y-3 pt-2">
            <Button className="w-full gap-2 gradient-primary" onClick={handleSaveToArchive}>
              <Archive className="h-4 w-4" />
              Save to Archive
            </Button>
            <Button variant="outline" className="w-full gap-2" onClick={handleRecordAnother}>
              <RotateCcw className="h-4 w-4" />
              Record Another Set
            </Button>
            <Button variant="ghost" className="w-full gap-2" onClick={() => navigate("/")}>
              Back to Home
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* ── Save Video Dialog ─────────────────────────────────────────────── */}
      <Dialog open={showSaveDialog} onOpenChange={setShowSaveDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Save className="h-5 w-5 text-primary" />
              Save Recording?
            </DialogTitle>
            <DialogDescription>
              Save this recording to your archive for future reference?
            </DialogDescription>
          </DialogHeader>

          <div className="p-4 rounded-xl bg-secondary/50 flex items-center gap-4">
            <div className="h-16 w-20 rounded-lg bg-black/80 flex items-center justify-center overflow-hidden">
              {videoUrl
                ? <video src={videoUrl} className="w-full h-full object-cover" muted playsInline />
                : <Play className="h-6 w-6 text-white/60" />
              }
            </div>
            <div className="flex-1">
              <p className="font-semibold text-foreground">{exerciseName}</p>
              <p className="text-sm text-muted-foreground">{duration}</p>
            </div>
            {analysis && <FormScoreBadge score={analysis.overallScore} size="sm" />}
          </div>

          <div className="flex flex-col gap-2 pt-2">
            <Button className="w-full gap-2 gradient-primary" onClick={handleSaveToArchive}>
              <Archive className="h-4 w-4" />
              Save to Archive
            </Button>
            <Button variant="outline" className="w-full gap-2" onClick={handleRecordAnotherAfterSave}>
              <Save className="h-4 w-4" />
              Save &amp; Record Another
            </Button>
            <Button
              variant="ghost"
              className="w-full gap-2 text-destructive hover:text-destructive"
              onClick={handleDiscardVideo}
            >
              <Trash2 className="h-4 w-4" />
              Discard Video
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
};

export default FormFeedback;
