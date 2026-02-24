import { cn } from "@/lib/utils";
import { BottomNav } from "./BottomNav";
import { ProgramProgressBar } from "./ProgramProgressBar";

interface AppLayoutProps {
  children: React.ReactNode;
  hideNav?: boolean;
  hideProgress?: boolean;
  programInfo?: {
    programName?: string;
    currentWeek?: number;
    totalWeeks?: number;
    currentDay?: number;
    totalDays?: number;
    isRestDay?: boolean;
  };
  className?: string;
}

export function AppLayout({
  children,
  hideNav = false,
  hideProgress = false,
  programInfo,
  className,
}: AppLayoutProps) {
  return (
    /**
     * Fills the 100dvh slot from #root.
     * bg-background bleeds full-width on iPad (no white gaps).
     * flex-col keeps header / scroll area / bottom-nav stacked.
     */
    <div className="flex-1 flex flex-col overflow-hidden bg-background">
      {/* Status-bar spacer — full width so background extends under notch/Dynamic Island */}
      <div className="pt-safe shrink-0" />

      {/* Centered content column — phone-width on iPad */}
      <div className="app-content flex-1 flex flex-col overflow-hidden">

        {!hideProgress && (
          <div className="shrink-0">
            <ProgramProgressBar {...programInfo} />
          </div>
        )}

        <main className={cn(
          "flex-1 overflow-y-auto overflow-x-hidden",
          className
        )}>
          {children}
        </main>
      </div>

      {!hideNav && <BottomNav />}
    </div>
  );
}
