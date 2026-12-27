export interface ReleaseRecord {
  id: string;
  name: string;
  release_date: Date;
  additional_info: string | null;
  completed_steps: string[];
  created_at: Date;
  updated_at: Date;
}