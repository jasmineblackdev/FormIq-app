// ── Types ─────────────────────────────────────────────────────────────────────

export interface FormAnalysis {
  overallScore: number;
  highlights: Array<{ type: "success" | "warning"; text: string }>;
  tips: Array<{ title: string; description: string; priority: "high" | "medium" | "low" }>;
}

// ── Frame extraction ──────────────────────────────────────────────────────────

/**
 * Extracts `count` evenly-spaced frames from a video blob URL.
 * Returns an array of raw base64 JPEG strings (no data URI prefix).
 */
export function extractFrames(videoUrl: string, count = 6): Promise<string[]> {
  return new Promise((resolve, reject) => {
    const video = document.createElement("video");
    video.src = videoUrl;
    video.muted = true;
    video.playsInline = true;
    video.crossOrigin = "anonymous";
    video.style.display = "none";
    document.body.appendChild(video);

    const cleanup = () => document.body.removeChild(video);

    video.addEventListener("error", () => {
      cleanup();
      reject(new Error("Failed to load video for frame extraction"));
    });

    video.addEventListener("loadedmetadata", async () => {
      const duration = video.duration;
      if (!duration || !isFinite(duration)) {
        cleanup();
        reject(new Error("Video duration unavailable"));
        return;
      }

      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        cleanup();
        reject(new Error("Canvas context unavailable"));
        return;
      }

      const frames: string[] = [];

      for (let i = 1; i <= count; i++) {
        const timestamp = duration * (i / (count + 1));

        // Seek to the target timestamp and wait for it
        await new Promise<void>((seekResolve) => {
          const onSeeked = () => {
            video.removeEventListener("seeked", onSeeked);
            seekResolve();
          };
          video.addEventListener("seeked", onSeeked);
          video.currentTime = timestamp;
        });

        // Draw frame to canvas at max 640px wide
        const scale = Math.min(1, 640 / video.videoWidth);
        canvas.width = Math.round(video.videoWidth * scale);
        canvas.height = Math.round(video.videoHeight * scale);
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

        // Export as JPEG base64, strip the data URI prefix
        const dataUrl = canvas.toDataURL("image/jpeg", 0.75);
        frames.push(dataUrl.replace(/^data:image\/jpeg;base64,/, ""));
      }

      cleanup();
      resolve(frames);
    });
  });
}

// ── API call ──────────────────────────────────────────────────────────────────

/**
 * Extracts frames from the recorded video and sends them to the
 * Supabase Edge Function for Claude vision analysis.
 */
export async function analyzeForm(
  videoUrl: string,
  exerciseName: string,
): Promise<FormAnalysis> {
  const frames = await extractFrames(videoUrl);

  const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
  const anonKey     = import.meta.env.VITE_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !anonKey) {
    throw new Error("Supabase environment variables not configured");
  }

  const res = await fetch(`${supabaseUrl}/functions/v1/analyze-form`, {
    method:  "POST",
    headers: {
      "Content-Type":  "application/json",
      "Authorization": `Bearer ${anonKey}`,
    },
    body: JSON.stringify({ frames, exerciseName }),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`analyze-form function returned ${res.status}: ${text}`);
  }

  return res.json() as Promise<FormAnalysis>;
}

// ── Fallback ──────────────────────────────────────────────────────────────────

/**
 * Returns exercise-flavored mock analysis when real AI is unavailable.
 * Preserves the previous demo experience as a graceful degradation.
 */
export function getFallbackAnalysis(exerciseName: string, _duration: string): FormAnalysis {
  const name = exerciseName || "Bench Press";

  return {
    overallScore: 85,
    highlights: [
      { type: "success", text: `Solid ${name} setup and bar positioning` },
      { type: "success", text: "Good controlled tempo on the eccentric phase" },
      { type: "warning", text: "Minor form breakdown detected in later reps" },
      { type: "warning", text: "Check joint alignment at the bottom position" },
    ],
    tips: [
      {
        title:       "Maintain Tension Throughout",
        description: `Keep your muscles under tension throughout the entire ${name} movement. Avoid relaxing at the top or bottom of the rep.`,
        priority:    "high",
      },
      {
        title:       "Control the Eccentric",
        description: "Take 2–3 seconds on the lowering phase. This builds more muscle and reduces injury risk compared to dropping the weight.",
        priority:    "medium",
      },
      {
        title:       "Consistent Breathing",
        description: "Exhale on the effort (concentric), inhale on the lowering (eccentric). Consistent breathing stabilises your core.",
        priority:    "low",
      },
    ],
  };
}
