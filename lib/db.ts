import { neon } from "@neondatabase/serverless";

export const sql = neon(process.env.DATABASE_URL!);

export type Channel = {
  id: number; name: string; url: string; logo: string | null; grp: string;
  tvg_id: string | null; sort_order: number; active: boolean;
  healthy: boolean | null; last_checked: string | null;
};
