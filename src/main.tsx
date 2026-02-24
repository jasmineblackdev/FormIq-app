import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { StatusBar, Style } from "@capacitor/status-bar";
import { SplashScreen } from "@capacitor/splash-screen";

// Initialize Capacitor plugins
const initApp = async () => {
  try {
    await StatusBar.setStyle({ style: Style.Dark });
    await StatusBar.setBackgroundColor({ color: "#0B0D12" });
  } catch {
    // Not running in native context (web browser) — safe to ignore
  }
  try {
    await SplashScreen.hide();
  } catch {
    // Not running in native context — safe to ignore
  }
};

initApp();

createRoot(document.getElementById("root")!).render(<App />);
