import { pool } from "../../db/pool";
import { RELEASE_STEPS } from "../../constants/release-step";
import type {
  CreateReleaseRecordInput,
  ReleaseRecord,
} from "./releases.type";

const RELEASE_COLUMNS = `
  id,
  name,
  release_date,
  additional_info,
  completed_steps,
  created_at,
  updated_at
`;

const VALID_STEP_IDS = new Set<string>(RELEASE_STEPS.map((step) => step.id));

export const releaseRepository = {
  async findAll(): Promise<ReleaseRecord[]> {
    const result = await pool.query<ReleaseRecord>(
      `SELECT ${RELEASE_COLUMNS}
      FROM releases
      ORDER BY release_date ASC`,
    );

    return result.rows;
  },

  async findById(id: string): Promise<ReleaseRecord | null> {
    const result = await pool.query<ReleaseRecord>(
      `SELECT ${RELEASE_COLUMNS}
      FROM releases
      WHERE id = $1`,
      [id],
    );

    return result.rows[0] ?? null;
  },

  async create(input: CreateReleaseRecordInput): Promise<ReleaseRecord> {
    const result = await pool.query<ReleaseRecord>(
      `INSERT INTO releases (name, release_date, additional_info, completed_steps)
      VALUES ($1, $2, $3, '{}'::text[])
      RETURNING ${RELEASE_COLUMNS}`,
      [input.name, input.releaseDate, input.additionalInfo],
    );

    const record = result.rows[0];
    if (!record) {
      throw new Error("Failed to create release record");
    }

    return record;
  },

  async updateAdditionalInfo(
    id: string,
    additionalInfo: string | null,
  ): Promise<ReleaseRecord | null> {
    const result = await pool.query<ReleaseRecord>(
      `UPDATE releases
      SET additional_info = $1,
          updated_at = NOW()
      WHERE id = $2
      RETURNING ${RELEASE_COLUMNS}`,
      [additionalInfo, id],
    );

    return result.rows[0] ?? null;
  },

  async toggleStep(id: string, stepId: string): Promise<ReleaseRecord | null> {
    if (!VALID_STEP_IDS.has(stepId)) {
      throw new Error(`Invalid checklist step ID: ${stepId}`);
    }

    const result = await pool.query<ReleaseRecord>(
      `UPDATE releases
      SET completed_steps = CASE
        WHEN $2 = ANY(completed_steps) THEN array_remove(completed_steps, $2)
        ELSE array_append(completed_steps, $2)
      END,
      updated_at = NOW()
      WHERE id = $1
      RETURNING ${RELEASE_COLUMNS}`,
      [id, stepId],
    );

    return result.rows[0] ?? null;
  },

  async delete(id: string): Promise<boolean> {
    const result = await pool.query(
      `DELETE FROM releases
      WHERE id = $1
      RETURNING id`,
      [id],
    );

    return (result.rowCount ?? 0) > 0;
  },
};
