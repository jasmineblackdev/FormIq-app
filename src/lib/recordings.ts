/**
 * Recording history — persisted in localStorage.
 * Written by FormFeedback when a user saves to archive.
 * Read by Progress page and Analyze page to show real stats + feedback.
 */

export interface RecordingHighlight {
  type: "success" | "warning";
  text: string;
}

export interface RecordingTip {
  title:       string;
  description: string;
  priority:    "high" | "medium" | "low";
}

export interface Recording {
  id:         string;
  exercise:   string;
  score:      number;
  date:       string;              // ISO string
  duration:   string;              // e.g. "00:45"
  highlights?: RecordingHighlight[];
  tips?:       RecordingTip[];
}

const KEY      = "formiq_recordings";
const MAX_ROWS = 500;

export function getRecordings(): Recording[] {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Recording[]) : [];
  } catch {
    return [];
  }
}

export function saveRecording(r: Omit<Recording, "id">): Recording {
  const rec: Recording = { ...r, id: `${Date.now()}-${Math.random().toString(36).slice(2)}` };
  const all = getRecordings();
  all.unshift(rec);
  try { localStorage.setItem(KEY, JSON.stringify(all.slice(0, MAX_ROWS))); } catch { /* storage full */ }
  return rec;
}

export function removeRecording(id: string): void {
  const filtered = getRecordings().filter((r) => r.id !== id);
  try { localStorage.setItem(KEY, JSON.stringify(filtered)); } catch { /* storage full */ }
}

// ── Derived stats ─────────────────────────────────────────────────────────────

export interface ProgressStats {
  totalRecordings: number;
  averageScore:    number;
  thisWeek:        Array<{ day: string; score: number | null }>;
  topExercises:    Array<{ name: string; bestScore: number; count: number }>;
  recentRecordings: Recording[];
}

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function computeStats(recordings: Recording[]): ProgressStats {
  const totalRecordings = recordings.length;
  const averageScore    = totalRecordings
    ? Math.round(recordings.reduce((s, r) => s + r.score, 0) / totalRecordings)
    : 0;

  // Build this-week grid (Sun–Sat)
  const now    = new Date();
  const sunday = new Date(now);
  sunday.setDate(now.getDate() - now.getDay());
  sunday.setHours(0, 0, 0, 0);

  const thisWeek = DAYS.map((day, i) => {
    const dayStart = new Date(sunday);
    dayStart.setDate(sunday.getDate() + i);
    const dayEnd = new Date(dayStart);
    dayEnd.setHours(23, 59, 59, 999);

    const dayRecs = recordings.filter((r) => {
      const d = new Date(r.date);
      return d >= dayStart && d <= dayEnd;
    });

    const score = dayRecs.length
      ? Math.round(dayRecs.reduce((s, r) => s + r.score, 0) / dayRecs.length)
      : null;

    return { day, score };
  });

  // Top exercises by best score
  const byExercise: Record<string, { scores: number[] }> = {};
  for (const r of recordings) {
    if (!byExercise[r.exercise]) byExercise[r.exercise] = { scores: [] };
    byExercise[r.exercise].scores.push(r.score);
  }
  const topExercises = Object.entries(byExercise)
    .map(([name, { scores }]) => ({
      name,
      bestScore: Math.max(...scores),
      count:     scores.length,
    }))
    .sort((a, b) => b.bestScore - a.bestScore)
    .slice(0, 5);

  return {
    totalRecordings,
    averageScore,
    thisWeek,
    topExercises,
    recentRecordings: recordings.slice(0, 10),
  };
}
