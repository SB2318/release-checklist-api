import { RELEASE_STEPS } from "./release-step";

export type ReleaseStatus = "planned" | "ongoing" | "done";

export function calculateStatus(
  completedSteps: readonly string[]
): ReleaseStatus {
  if (completedSteps.length === 0) {
    return "planned";
  }

  if (completedSteps.length === RELEASE_STEPS.length) {
    return "done";
  }

  return "ongoing";
}