import { z } from "zod";
import { releaseRepository } from "./releases.repository";
import type {
  CreateReleaseInput,
  ReleaseRecord,
  ReleaseWithStatus,
  ToggleReleaseStepInput,
  UpdateReleaseInput,
} from "./releases.type";
import { calculateStatus } from "../../constants/calculate-status";
import { isValidUUID } from "../../constants/is-valid-uuid";
import { RELEASE_STEPS } from "../../constants/release-step";

export type ReleaseErrorCode = "BAD_USER_INPUT" | "NOT_FOUND";

export class ReleaseServiceError extends Error {
  public readonly code: ReleaseErrorCode;

  constructor(message: string, code: ReleaseErrorCode) {
    super(message);
    this.name = "ReleaseServiceError";
    this.code = code;
  }
}

const VALID_STEP_IDS = new Set<string>(RELEASE_STEPS.map((step) => step.id));

const createReleaseSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Release name is required")
    .max(255, "Release name must be at most 255 characters"),
  releaseDate: z
    .string()
    .trim()
    .min(1, "Release date is required")
    .refine((value) => !Number.isNaN(Date.parse(value)), {
      message: "Release date must be a valid date string",
    }),
  additionalInfo: z.string().nullable().optional(),
});

// Add calculated status to a database release record.
function addStatus(release: ReleaseRecord): ReleaseWithStatus {
  const uniqueCompletedSteps = Array.from(
    new Set(release.completed_steps.filter((id) => VALID_STEP_IDS.has(id))),
  );

  return {
    ...release,
    completed_steps: uniqueCompletedSteps,
    status: calculateStatus(uniqueCompletedSteps),
  };
}

function assertValidUUID(id: string): void {
  if (!isValidUUID(id)) {
    throw new ReleaseServiceError("Invalid release ID", "BAD_USER_INPUT");
  }
}

export const releaseService = {
  // Fetch all releases with their calculated status.
  async getReleases(): Promise<ReleaseWithStatus[]> {
    const releases = await releaseRepository.findAll();

    return releases.map(addStatus);
  },

  // Fetch one release by ID.
  async getReleaseById(id: string): Promise<ReleaseWithStatus | null> {
    assertValidUUID(id);

    const release = await releaseRepository.findById(id);

    if (!release) {
      return null;
    }

    return addStatus(release);
  },

  // Validate input and create a new release.
  async createRelease(input: CreateReleaseInput): Promise<ReleaseWithStatus> {
    const parsed = createReleaseSchema.safeParse(input);

    if (!parsed.success) {
      const message =
        parsed.error.issues[0]?.message ?? "Invalid release input";
      throw new ReleaseServiceError(message, "BAD_USER_INPUT");
    }

    const release = await releaseRepository.create({
      name: parsed.data.name,
      releaseDate: new Date(parsed.data.releaseDate),
      additionalInfo: parsed.data.additionalInfo ?? null,
    });

    return addStatus(release);
  },

  // Update optional additional information for an existing release.
  async updateRelease(input: UpdateReleaseInput): Promise<ReleaseWithStatus> {
    assertValidUUID(input.id);

    const release = await releaseRepository.updateAdditionalInfo(
      input.id,
      input.additionalInfo ?? null,
    );

    if (!release) {
      throw new ReleaseServiceError("Release not found", "NOT_FOUND");
    }

    return addStatus(release);
  },

  // Toggle a predefined checklist step on or off for a release.
  async toggleReleaseStep(
    input: ToggleReleaseStepInput,
  ): Promise<ReleaseWithStatus> {
    assertValidUUID(input.releaseId);

    if (!VALID_STEP_IDS.has(input.stepId)) {
      throw new ReleaseServiceError(
        `Invalid checklist step ID: ${input.stepId}`,
        "BAD_USER_INPUT",
      );
    }

    const release = await releaseRepository.toggleStep(
      input.releaseId,
      input.stepId,
    );

    if (!release) {
      throw new ReleaseServiceError("Release not found", "NOT_FOUND");
    }

    return addStatus(release);
  },

  // Delete a release by ID.
  async deleteRelease(id: string): Promise<boolean> {
    assertValidUUID(id);

    const deleted = await releaseRepository.delete(id);

    if (!deleted) {
      throw new ReleaseServiceError("Release not found", "NOT_FOUND");
    }

    return true;
  },
};
