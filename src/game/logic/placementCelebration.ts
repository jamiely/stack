import type { TrimResult } from "../types";

export type PlacementCelebrationKind = "perfect" | "recovery";

export interface PlacementCelebrationPresentation {
  kind: PlacementCelebrationKind;
  primary: string;
  secondary: string | null;
}

export function resolvePlacementCelebration(
  outcome: TrimResult["outcome"] | null,
  comboCurrent: number,
  recoveryTriggered: boolean,
): PlacementCelebrationPresentation | null {
  if (outcome !== "perfect") {
    return null;
  }

  const streak = Math.max(1, Math.floor(comboCurrent));
  if (recoveryTriggered) {
    return {
      kind: "recovery",
      primary: `${streak}× COMBO!`,
      secondary: "TOWER RECOVERED",
    };
  }

  return {
    kind: "perfect",
    primary: "PERFECT!",
    secondary: streak > 1 ? `${streak}× STREAK` : null,
  };
}
