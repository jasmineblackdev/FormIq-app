import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";
import WelcomeStep from "@/components/onboarding/WelcomeStep";
import PermissionsStep from "@/components/onboarding/PermissionsStep";

/**
 * Simplified 2-step onboarding:
 *   0 → Welcome
 *   1 → Permissions (camera access)
 *
 * On completion → navigate to home.
 */
const Onboarding = () => {
  const navigate = useNavigate();
  const [step, setStep] = useState(0);

  function completeOnboarding() {
    localStorage.setItem("formiq_onboarded", "true");
    navigate("/", { replace: true });
  }

  return (
    <div
      className="fixed inset-0 bg-background flex flex-col overflow-hidden pt-safe pb-safe"
      style={{ touchAction: "none" }}
    >
      {/* Progress dots — only shown on step 1 */}
      {step === 1 && (
        <div className="shrink-0 flex items-center justify-center gap-2 pt-4">
          {[0, 1].map((i) => (
            <div
              key={i}
              className={cn(
                "h-1.5 rounded-full transition-all duration-500",
                i === step ? "w-8 bg-primary" : "w-4 bg-primary/40"
              )}
            />
          ))}
        </div>
      )}

      {/* Step content */}
      <div className="app-content flex-1 flex flex-col overflow-hidden px-6 min-h-0 py-2">
        {step === 0 && (
          <WelcomeStep onNext={() => setStep(1)} />
        )}
        {step === 1 && (
          <PermissionsStep onNext={completeOnboarding} />
        )}
      </div>
    </div>
  );
};

export default Onboarding;
