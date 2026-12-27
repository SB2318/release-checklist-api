import { pool } from "../../db/pool";
import { ReleaseRecord } from "./releases.type";

export const releaseRepository = {
  async findAll(): Promise<ReleaseRecord[]> {
    const result = await pool.query<ReleaseRecord>(
      `SELECT
        id,
        name,
        release_date,
        additional_info,
        completed_steps,
        created_at,
        updated_at
      FROM releases
      ORDER BY release_date ASC`
    );

    return result.rows;
  },

  async findById(id: string): Promise<ReleaseRecord | null> {
    const result = await pool.query<ReleaseRecord>(
      `SELECT
        id,
        name,
        release_date,
        additional_info,
        completed_steps,
        created_at,
        updated_at
      FROM releases
      WHERE id = $1`, // dynamically bind the id parameter to prevent SQL injection
      [id]
    );

    return result.rows[0] ?? null;
  }
};