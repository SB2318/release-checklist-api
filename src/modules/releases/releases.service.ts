
import { releaseRepository } from "./releases.repository";
import type { ReleaseRecord, ReleaseWithStatus } from "./releases.type";
import { calculateStatus } from "../../constants/calculate-status";
import { isValidUUID } from "../../constants/is-valid-uuid";

// Add calculated status to a database release record.
function addStatus(release: ReleaseRecord): ReleaseWithStatus {
  return {
    ...release,
    status: calculateStatus(release.completed_steps)
  };
}

export const releaseService = {
  // Fetch all releases with their calculated status.
  async getReleases(): Promise<ReleaseWithStatus[]> {
    const releases = await releaseRepository.findAll();

    return releases.map(addStatus);
  },

  // Fetch one release by ID.
  async getReleaseById(id: string): Promise<ReleaseWithStatus | null> {
    if (!isValidUUID(id)) {
      throw new Error("Invalid release ID");
    }

    const release = await releaseRepository.findById(id);

    if (!release) {
      return null;
    }

    return addStatus(release);
  }
};
