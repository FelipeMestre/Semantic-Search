import type { FlowStep } from "./types";

const FLOW_STEPS: FlowStep[] = ["initial", "clarifying", "results"];

export function getFlowStepIndex(step: FlowStep) {
  return FLOW_STEPS.indexOf(step);
}

export function getFlowStepsThrough(step: FlowStep) {
  const stepIndex = getFlowStepIndex(step);

  return FLOW_STEPS.slice(0, stepIndex + 1);
}

export function canAccessFlowStep(unlockedSteps: FlowStep[], step: FlowStep) {
  return unlockedSteps.includes(step);
}

export function getAdjacentFlowStep(
  currentStep: FlowStep,
  direction: "previous" | "next",
  unlockedSteps: FlowStep[],
) {
  const currentIndex = getFlowStepIndex(currentStep);
  const delta = direction === "previous" ? -1 : 1;

  for (
    let index = currentIndex + delta;
    index >= 0 && index < FLOW_STEPS.length;
    index += delta
  ) {
    const candidate = FLOW_STEPS[index];

    if (candidate && unlockedSteps.includes(candidate)) {
      return candidate;
    }
  }

  return null;
}
