export type ReleaseStatus = "PLANNED" | "ONGOING" | "DONE";

export interface ReleaseStep {
  id: string;
  label: string;
  description: string;
  completed: boolean;
}

export interface Release {
  id: string;
  name: string;
  releaseDate: string;
  additionalInfo: string | null;
  status: ReleaseStatus;
  steps: ReleaseStep[];
  completedSteps: string[];
  createdAt: string;
  updatedAt: string;
}
