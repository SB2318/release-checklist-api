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