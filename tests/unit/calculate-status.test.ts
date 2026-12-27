import { describe, expect, it } from "vitest";
import { calculateStatus } from "../../src/constants/calculate-status";
import { RELEASE_STEPS } from "../../src/constants/release-step";

const allStepIds = RELEASE_STEPS.map((step) => step.id);

describe("calculateStatus", () => {
  it("returns 'planned' when no steps are completed", () => {
    expect(calculateStatus([])).toBe("planned");
  });

  it("returns 'ongoing' when one step is completed", () => {
    expect(calculateStatus([allStepIds[0]!])).toBe("ongoing");
  });

  it("returns 'ongoing' when some but not all steps are completed", () => {
    expect(calculateStatus(allStepIds.slice(0, -1))).toBe("ongoing");
  });

  it("returns 'done' when all steps are completed", () => {
    expect(calculateStatus(allStepIds)).toBe("done");
  });

  it("returns 'done' regardless of the order of completed steps", () => {
    expect(calculateStatus([...allStepIds].reverse())).toBe("done");
  });
});
