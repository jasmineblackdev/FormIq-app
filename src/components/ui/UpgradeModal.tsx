import { cn } from "@/lib/utils";
import { FREE_LIMIT } from "@/lib/usage";
import {
  Zap,
  CheckCircle2,
  X,
  Infinity,
  TrendingUp,
  Archive,
} from "lucide-react";
import { Button } from "@/components/ui/button";

interface UpgradeModalProps {
  analysesUsed: number;
  onClose: () => void;
}

const perks = [
  { icon: Infinity,    text: "Unlimited AI form analyses" },
  { icon: TrendingUp,  text: "Full progress tracking history" },
  { icon: Archive,     text: "Unlimited archive storage" },
  { icon: CheckCircle2,text: "Exercise-specific coaching cues" },
];

export function UpgradeModal({ analysesUsed, onClose }: UpgradeModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Sheet */}
      <div className="relative w-full sm:max-w-md mx-auto bg-card rounded-t-3xl sm:rounded-2xl border border-border overflow-hidden">

        {/* Close */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-full bg-secondary text-muted-foreground"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Header */}
        <div className="px-6 pt-8 pb-4 text-center">
          <div className="h-16 w-16 rounded-2xl gradient-primary flex items-center justify-center mx-auto mb-4 shadow-glow">
            <Zap className="h-8 w-8 text-white" />
          </div>
          <h2 className="text-2xl font-bold text-foreground">Go Premium</h2>
          <p className="text-muted-foreground text-sm mt-1">
            You've used all {FREE_LIMIT} free analyses
          </p>

          {/* Usage bar */}
          <div className="mt-4 space-y-1.5">
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>Free analyses used</span>
              <span className="font-semibold text-foreground">{analysesUsed} / {FREE_LIMIT}</span>
            </div>
            <div className="h-2 rounded-full bg-secondary overflow-hidden">
              <div
                className="h-full bg-primary rounded-full"
                style={{ width: `${Math.min(100, (analysesUsed / FREE_LIMIT) * 100)}%` }}
              />
            </div>
          </div>
        </div>

        {/* Perks */}
        <div className="px-6 py-2 space-y-2.5">
          {perks.map(({ icon: Icon, text }) => (
            <div key={text} className="flex items-center gap-3">
              <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                <Icon className="h-4 w-4 text-primary" />
              </div>
              <span className="text-sm text-foreground">{text}</span>
            </div>
          ))}
        </div>

        {/* Pricing */}
        <div className="px-6 pt-4 pb-2 space-y-2.5">
          {/* Annual — highlighted */}
          <button className={cn(
            "w-full p-4 rounded-2xl border-2 border-primary bg-primary/10 text-left relative"
          )}>
            <span className="absolute -top-2.5 left-4 bg-primary text-primary-foreground text-[10px] font-bold px-2 py-0.5 rounded-full">
              BEST VALUE
            </span>
            <div className="flex items-center justify-between">
              <div>
                <p className="font-bold text-foreground">Annual</p>
                <p className="text-xs text-muted-foreground">$29.99 / year — save 50%</p>
              </div>
              <p className="text-lg font-bold text-primary">$2.50<span className="text-xs font-normal text-muted-foreground">/mo</span></p>
            </div>
          </button>

          {/* Monthly */}
          <button className="w-full p-4 rounded-2xl border border-border bg-card text-left">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-bold text-foreground">Monthly</p>
                <p className="text-xs text-muted-foreground">Billed monthly, cancel anytime</p>
              </div>
              <p className="text-lg font-bold text-foreground">$4.99<span className="text-xs font-normal text-muted-foreground">/mo</span></p>
            </div>
          </button>
        </div>

        {/* CTA */}
        <div className="px-6 pb-8 pt-3 space-y-2">
          <Button className="w-full gradient-primary h-12 text-base font-bold shadow-glow">
            Start Free Trial
          </Button>
          <button
            onClick={onClose}
            className="w-full text-xs text-muted-foreground py-2"
          >
            Maybe later
          </button>
          <p className="text-center text-[10px] text-muted-foreground/60 leading-relaxed">
            Subscriptions auto-renew unless cancelled. Manage in App Store Settings.
          </p>
        </div>
      </div>
    </div>
  );
}
