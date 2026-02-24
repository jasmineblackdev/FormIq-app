import { cn } from "@/lib/utils";
import { Home, Video, TrendingUp } from "lucide-react";
import { NavLink, useLocation } from "react-router-dom";

const navItems = [
  { icon: Home,       label: "Home",     path: "/" },
  { icon: Video,      label: "Record",   path: "/record",  highlight: true },
  { icon: TrendingUp, label: "Progress", path: "/analyze" },
];

export function BottomNav() {
  const location = useLocation();

  return (
    <nav className="shrink-0 bg-background/80 backdrop-blur-xl border-t border-border">
      <div className="app-content flex items-center justify-around h-12 px-2">
        {navItems.map(({ icon: Icon, label, path, highlight }) => {
          const isActive = location.pathname === path;

          return (
            <NavLink
              key={path}
              to={path}
              className={cn(
                "flex flex-col items-center justify-center flex-1 h-full gap-0.5",
                "transition-colors duration-200",
                isActive ? "text-primary" : "text-muted-foreground"
              )}
            >
              {highlight ? (
                <div className={cn(
                  "h-10 w-10 -mt-4 rounded-full flex items-center justify-center transition-all shadow-lg",
                  isActive
                    ? "bg-primary text-primary-foreground shadow-glow"
                    : "bg-primary text-primary-foreground"
                )}>
                  <Icon className="h-5 w-5" />
                </div>
              ) : (
                <Icon className={cn(
                  "h-5 w-5 transition-transform duration-200",
                  isActive && "scale-110"
                )} />
              )}
              <span className={cn(
                "text-[10px] font-medium",
                highlight && "-mt-1",
                isActive && "font-semibold"
              )}>
                {label}
              </span>
            </NavLink>
          );
        })}
      </div>
      {/* Safe area spacer — background extends under home indicator, no content here */}
      <div className="pb-safe" />
    </nav>
  );
}
