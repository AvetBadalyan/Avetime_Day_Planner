import type { ComponentType, SVGProps } from "react";
import { Button } from "../Button/Button";
import { MonitorIcon, MoonIcon, SunIcon } from "../icons";
import { useTheme } from "../../features/theme/useTheme";
import type { ThemePreference } from "../../features/theme/useTheme";

const NEXT_LABEL: Record<ThemePreference, string> = {
  system: "Switch to light theme",
  light: "Switch to dark theme",
  dark: "Use system theme",
};

const ICON_FOR_PREFERENCE: Record<ThemePreference, ComponentType<SVGProps<SVGSVGElement>>> = {
  system: MonitorIcon,
  light: SunIcon,
  dark: MoonIcon,
};

export function ThemeToggle() {
  const { preference, cycleTheme } = useTheme();
  const CurrentIcon = ICON_FOR_PREFERENCE[preference];

  return (
    <Button
      variant="ghost"
      iconOnly
      onClick={cycleTheme}
      aria-label={NEXT_LABEL[preference]}
      title={NEXT_LABEL[preference]}
    >
      <CurrentIcon />
    </Button>
  );
}
