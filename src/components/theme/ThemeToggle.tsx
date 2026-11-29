"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";

interface ThemeToggleProps {
  className?: string;
  compact?: boolean;
}

function subscribeToMountedState() {
  return () => {};
}

function getClientMountedState() {
  return true;
}

function getServerMountedState() {
  return false;
}

export function ThemeToggle({
  className = "",
  compact = false,
}: ThemeToggleProps) {
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(
    subscribeToMountedState,
    getClientMountedState,
    getServerMountedState
  );
  const isDark = resolvedTheme === "dark";
  const targetTheme = isDark ? "light" : "dark";
  const label = mounted
    ? `Switch to ${targetTheme} mode`
    : "Toggle light and dark mode";
  const Icon = mounted && !isDark ? Moon : Sun;

  return (
    <button
      type="button"
      className={`theme-toggle${compact ? " theme-toggle--compact" : ""}${className ? ` ${className}` : ""}`}
      aria-label={label}
      title={label}
      onClick={() => setTheme(targetTheme)}
    >
      <Icon aria-hidden="true" className="theme-toggle-icon" />
      <span className="theme-toggle-label">
        {mounted ? `${targetTheme === "light" ? "Light" : "Dark"} mode` : "Theme"}
      </span>
    </button>
  );
}
