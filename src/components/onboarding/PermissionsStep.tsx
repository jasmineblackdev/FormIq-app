import { Camera } from "@capacitor/camera";
import { Camera as CameraIcon, Shield, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { cn } from "@/lib/utils";

interface PermissionsStepProps {
  onNext: () => void;
}

const PermissionsStep = ({ onNext }: PermissionsStepProps) => {
  const [granted, setGranted] = useState(false);

  const handleCTA = async () => {
    if (granted) {
      onNext();
      return;
    }
    try {
      // Native (Capacitor) — camera + microphone only
      const result = await Camera.requestPermissions({ permissions: ["camera", "microphone"] });
      if (result.camera === "granted" && result.microphone === "granted") {
        setGranted(true);
      }
    } catch {
      // Web browser fallback — triggers the real OS permission sheet
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        stream.getTracks().forEach((t) => t.stop());
        setGranted(true);
      } catch {
        // User denied — stay on this step so they can try again or skip
      }
    }
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col animate-slide-up">

      {/* Header */}
      <div className="mb-8 shrink-0">
        <h1 className="text-2xl font-extrabold text-foreground tracking-tight">One permission needed</h1>
        <p className="text-muted-foreground text-sm mt-1">
          FormIQ needs your camera and microphone to record and analyze your form
        </p>
      </div>

      {/* Camera & Microphone card */}
      <div className={cn(
        "flex items-center gap-4 p-5 rounded-2xl border transition-all duration-300",
        granted ? "bg-success/5 border-success/30" : "bg-card border-border"
      )}>
        <div className={cn(
          "h-14 w-14 rounded-2xl flex items-center justify-center shrink-0 transition-colors duration-300",
          granted ? "bg-success/20" : "bg-primary/10"
        )}>
          {granted
            ? <Check className="h-7 w-7 text-success" />
            : <CameraIcon className="h-7 w-7 text-primary" />
          }
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-bold text-foreground">Camera &amp; Microphone</p>
          <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
            Used to record your exercise sets so AI can analyze your form
          </p>
        </div>
      </div>

      {/* Spacer */}
      <div className="flex-1" />

      {/* Privacy note + CTA */}
      <div className="shrink-0 space-y-3">
        <div className="flex items-start gap-2.5 p-3 rounded-xl bg-card/60 border border-border/50">
          <Shield className="h-4 w-4 text-primary shrink-0 mt-0.5" />
          <span className="text-[11px] text-muted-foreground leading-relaxed">
            A few video frames are sent to our AI for form analysis and immediately discarded — your recordings are never stored on our servers.
          </span>
        </div>
        <Button
          className="w-full h-14 text-base font-bold rounded-2xl gradient-primary shadow-glow"
          onClick={handleCTA}
        >
          {granted ? "Get Started" : "Allow Camera to Continue"}
        </Button>
        <button
          onClick={onNext}
          className="w-full text-sm text-muted-foreground py-1"
        >
          I'll do this later
        </button>
      </div>
    </div>
  );
};

export default PermissionsStep;
