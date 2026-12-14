import { useCallback, useEffect, useState } from "react";

export type ThemePreference = "light" | "dark" | "system";

const STORAGE_KEY = "todo-list-with-date:theme";
const DARK_MODE_QUERY = "(prefers-color-scheme: dark)";

/** The order the toggle steps through, declared once instead of as branches. */
const NEXT_PREFERENCE: Record<ThemePreference, ThemePreference> = {
  system: "light",
  light: "dark",
  dark: "system",
};

function isThemePreference(value: unknown): value is ThemePreference {
  return value === "light" || value === "dark" || value === "system";
}

function readStoredPreference(): ThemePreference {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    return isThemePreference(stored) ? stored : "system";
  } catch {
    return "system";
  }
}

/** Turns a preference into the concrete theme to paint: `system` asks the OS. */
function resolveTheme(preference: ThemePreference): "light" | "dark" {
  if (preference !== "system") return preference;
  return window.matchMedia(DARK_MODE_QUERY).matches ? "dark" : "light";
}

/**
 * Theme state lives outside Redux on purpose: it is a presentation concern with
 * its own storage key and OS-level input, not part of the task domain.
 */
export function useTheme() {
  const [preference, setPreference] = useState<ThemePreference>(readStoredPreference);

  useEffect(() => {
    const applyTheme = () => {
      const resolved = resolveTheme(preference);
      document.documentElement.dataset.theme = resolved;
      // Keep the browser UI colour (mobile address bar) in step with the theme.
      document
        .querySelector('meta[name="theme-color"]')
        ?.setAttribute("content", resolved === "dark" ? "#0a0c10" : "#f6f7f9");
    };
    applyTheme();

    try {
      window.localStorage.setItem(STORAGE_KEY, preference);
    } catch {
      // Non-fatal: the theme still applies for this session.
    }

    // Follow the OS for as long as the user has not made an explicit choice.
    if (preference !== "system") return;
    const darkModeQuery = window.matchMedia(DARK_MODE_QUERY);
    darkModeQuery.addEventListener("change", applyTheme);
    return () => darkModeQuery.removeEventListener("change", applyTheme);
  }, [preference]);

  const cycleTheme = useCallback(() => {
    setPreference((current) => NEXT_PREFERENCE[current]);
  }, []);

  return { preference, cycleTheme };
}
