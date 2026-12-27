import type { ReleaseStatus } from "../../constants/calculate-status";

export interface ReleaseRecord {
  id: string;
  name: string;
  release_date: Date;
  additional_info: string | null;
  completed_steps: string[];
  created_at: Date;
  updated_at: Date;
}

export interface ReleaseWithStatus extends ReleaseRecord {
  status: ReleaseStatus;
}

export interface CreateReleaseRecordInput {
  name: string;
  releaseDate: Date;
  additionalInfo: string | null;
}

export interface CreateReleaseInput {
  name: string;
  releaseDate: string;
  additionalInfo?: string | null | undefined;
}

export interface UpdateReleaseInput {
  id: string;
  additionalInfo?: string | null | undefined;
}

export interface ToggleReleaseStepInput {
  releaseId: string;
  stepId: string;
}
