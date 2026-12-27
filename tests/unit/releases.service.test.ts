import { beforeEach, describe, expect, it, vi } from "vitest";
import { RELEASE_STEPS } from "../../src/constants/release-step";
import { releaseRepository } from "../../src/modules/releases/releases.repository";
import {
  releaseService,
  ReleaseServiceError,
} from "../../src/modules/releases/releases.service";
import type { ReleaseRecord } from "../../src/modules/releases/releases.type";

vi.mock("../../src/modules/releases/releases.repository", () => ({
  releaseRepository: {
    findAll: vi.fn(),
    findById: vi.fn(),
    create: vi.fn(),
    updateAdditionalInfo: vi.fn(),
    toggleStep: vi.fn(),
    delete: vi.fn(),
  },
}));

const mockedRepository = vi.mocked(releaseRepository);
const allStepIds = RELEASE_STEPS.map((step) => step.id);
const validId = "550e8400-e29b-41d4-a716-446655440000";

function makeRecord(overrides: Partial<ReleaseRecord> = {}): ReleaseRecord {
  const now = new Date("2026-12-27T08:00:00.000Z");

  return {
    id: validId,
    name: "v1.0.0",
    release_date: new Date("2026-12-30T10:00:00.000Z"),
    additional_info: null,
    completed_steps: [],
    created_at: now,
    updated_at: now,
    ...overrides,
  };
}

describe("releaseService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("getReleases", () => {
    it("fetches all releases with dynamically calculated status", async () => {
      mockedRepository.findAll.mockResolvedValue([
        makeRecord({ completed_steps: [] }),
        makeRecord({
          id: "550e8400-e29b-41d4-a716-446655440001",
          completed_steps: [allStepIds[0]!],
        }),
        makeRecord({
          id: "550e8400-e29b-41d4-a716-446655440002",
          completed_steps: [...allStepIds],
        }),
      ]);

      const releases = await releaseService.getReleases();

      expect(releases).toHaveLength(3);
      expect(releases.map((r) => r.status)).toEqual([
        "planned",
        "ongoing",
        "done",
      ]);
      expect(mockedRepository.findAll).toHaveBeenCalledTimes(1);
    });
  });

  describe("getReleaseById", () => {
    it("returns a release with calculated status when found", async () => {
      mockedRepository.findById.mockResolvedValue(
        makeRecord({ completed_steps: [allStepIds[0]!] }),
      );

      const release = await releaseService.getReleaseById(validId);

      expect(release?.id).toBe(validId);
      expect(release?.status).toBe("ongoing");
      expect(mockedRepository.findById).toHaveBeenCalledWith(validId);
    });

    it("returns null when release does not exist", async () => {
      mockedRepository.findById.mockResolvedValue(null);

      const release = await releaseService.getReleaseById(validId);

      expect(release).toBeNull();
    });

    it("rejects an invalid UUID without querying the repository", async () => {
      await expect(releaseService.getReleaseById("not-a-uuid")).rejects.toMatchObject(
        {
          name: "ReleaseServiceError",
          code: "BAD_USER_INPUT",
          message: "Invalid release ID",
        },
      );
      expect(mockedRepository.findById).not.toHaveBeenCalled();
    });
  });

  describe("createRelease", () => {
    it("creates a release with trimmed name and planned status", async () => {
      mockedRepository.create.mockResolvedValue(
        makeRecord({
          name: "v2.0.0",
          additional_info: null,
          completed_steps: [],
        }),
      );

      const result = await releaseService.createRelease({
        name: "  v2.0.0  ",
        releaseDate: "2026-12-30T10:00:00.000Z",
      });

      expect(mockedRepository.create).toHaveBeenCalledWith({
        name: "v2.0.0",
        releaseDate: new Date("2026-12-30T10:00:00.000Z"),
        additionalInfo: null,
      });
      expect(result.status).toBe("planned");
    });

    it("rejects blank release name", async () => {
      await expect(
        releaseService.createRelease({
          name: "   ",
          releaseDate: "2026-12-30T10:00:00.000Z",
        }),
      ).rejects.toBeInstanceOf(ReleaseServiceError);
      expect(mockedRepository.create).not.toHaveBeenCalled();
    });

    it("rejects release name exceeding 255 characters", async () => {
      await expect(
        releaseService.createRelease({
          name: "a".repeat(256),
          releaseDate: "2026-12-30T10:00:00.000Z",
        }),
      ).rejects.toMatchObject({ code: "BAD_USER_INPUT" });
      expect(mockedRepository.create).not.toHaveBeenCalled();
    });

    it("rejects invalid release date", async () => {
      await expect(
        releaseService.createRelease({
          name: "v1.0.0",
          releaseDate: "not-a-date",
        }),
      ).rejects.toMatchObject({ code: "BAD_USER_INPUT" });
      expect(mockedRepository.create).not.toHaveBeenCalled();
    });
  });

  describe("updateRelease", () => {
    it("updates additional information", async () => {
      mockedRepository.updateAdditionalInfo.mockResolvedValue(
        makeRecord({ additional_info: "Hotfix release notes" }),
      );

      const result = await releaseService.updateRelease({
        id: validId,
        additionalInfo: "Hotfix release notes",
      });

      expect(mockedRepository.updateAdditionalInfo).toHaveBeenCalledWith(
        validId,
        "Hotfix release notes",
      );
      expect(result.additional_info).toBe("Hotfix release notes");
    });

    it("clears additional information when set to null", async () => {
      mockedRepository.updateAdditionalInfo.mockResolvedValue(
        makeRecord({ additional_info: null }),
      );

      const result = await releaseService.updateRelease({
        id: validId,
        additionalInfo: null,
      });

      expect(mockedRepository.updateAdditionalInfo).toHaveBeenCalledWith(
        validId,
        null,
      );
      expect(result.additional_info).toBeNull();
    });

    it("throws NOT_FOUND when updating a non-existent release", async () => {
      mockedRepository.updateAdditionalInfo.mockResolvedValue(null);

      await expect(
        releaseService.updateRelease({ id: validId, additionalInfo: "note" }),
      ).rejects.toMatchObject({
        code: "NOT_FOUND",
        message: "Release not found",
      });
    });

    it("rejects an invalid UUID", async () => {
      await expect(
        releaseService.updateRelease({ id: "bad-id", additionalInfo: "note" }),
      ).rejects.toMatchObject({ code: "BAD_USER_INPUT" });
      expect(mockedRepository.updateAdditionalInfo).not.toHaveBeenCalled();
    });
  });

  describe("toggleReleaseStep", () => {
    it("transitions status planned -> ongoing -> done -> ongoing", async () => {
      const firstStep = allStepIds[0]!;
      const lastStep = allStepIds[allStepIds.length - 1]!;

      // Initial state: planned
      mockedRepository.findById.mockResolvedValueOnce(
        makeRecord({ completed_steps: [] }),
      );
      expect((await releaseService.getReleaseById(validId))?.status).toBe(
        "planned",
      );

      // Toggle first step on -> ongoing
      mockedRepository.toggleStep.mockResolvedValueOnce(
        makeRecord({ completed_steps: [firstStep] }),
      );
      expect(
        (
          await releaseService.toggleReleaseStep({
            releaseId: validId,
            stepId: firstStep,
          })
        ).status,
      ).toBe("ongoing");

      // Toggle final step on -> done
      mockedRepository.toggleStep.mockResolvedValueOnce(
        makeRecord({ completed_steps: [...allStepIds] }),
      );
      expect(
        (
          await releaseService.toggleReleaseStep({
            releaseId: validId,
            stepId: lastStep,
          })
        ).status,
      ).toBe("done");

      // Toggle last step off -> ongoing
      mockedRepository.toggleStep.mockResolvedValueOnce(
        makeRecord({ completed_steps: allStepIds.slice(0, -1) }),
      );
      expect(
        (
          await releaseService.toggleReleaseStep({
            releaseId: validId,
            stepId: lastStep,
          })
        ).status,
      ).toBe("ongoing");
    });

    it("deduplicates duplicate completed steps when calculating status", async () => {
      const firstStep = allStepIds[0]!;
      mockedRepository.toggleStep.mockResolvedValue(
        makeRecord({
          completed_steps: Array(allStepIds.length).fill(firstStep),
        }),
      );

      const result = await releaseService.toggleReleaseStep({
        releaseId: validId,
        stepId: firstStep,
      });

      expect(result.completed_steps).toEqual([firstStep]);
      expect(result.status).toBe("ongoing");
    });

    it("rejects unknown checklist step IDs without calling the repository", async () => {
      await expect(
        releaseService.toggleReleaseStep({
          releaseId: validId,
          stepId: "unknown-step",
        }),
      ).rejects.toMatchObject({
        code: "BAD_USER_INPUT",
        message: "Invalid checklist step ID: unknown-step",
      });
      expect(mockedRepository.toggleStep).not.toHaveBeenCalled();
    });

    it("rejects invalid UUID without calling the repository", async () => {
      await expect(
        releaseService.toggleReleaseStep({
          releaseId: "invalid-uuid",
          stepId: allStepIds[0]!,
        }),
      ).rejects.toMatchObject({ code: "BAD_USER_INPUT" });
      expect(mockedRepository.toggleStep).not.toHaveBeenCalled();
    });

    it("throws NOT_FOUND when toggling a step on a non-existent release", async () => {
      mockedRepository.toggleStep.mockResolvedValue(null);

      await expect(
        releaseService.toggleReleaseStep({
          releaseId: validId,
          stepId: allStepIds[0]!,
        }),
      ).rejects.toMatchObject({ code: "NOT_FOUND" });
    });
  });

  describe("deleteRelease", () => {
    it("returns true when release is deleted", async () => {
      mockedRepository.delete.mockResolvedValue(true);

      await expect(releaseService.deleteRelease(validId)).resolves.toBe(true);
      expect(mockedRepository.delete).toHaveBeenCalledWith(validId);
    });

    it("throws NOT_FOUND when deleting a non-existent release", async () => {
      mockedRepository.delete.mockResolvedValue(false);

      await expect(releaseService.deleteRelease(validId)).rejects.toMatchObject(
        {
          code: "NOT_FOUND",
          message: "Release not found",
        },
      );
    });

    it("rejects invalid UUID without calling the repository", async () => {
      await expect(releaseService.deleteRelease("bad-id")).rejects.toMatchObject(
        { code: "BAD_USER_INPUT" },
      );
      expect(mockedRepository.delete).not.toHaveBeenCalled();
    });
  });
});
