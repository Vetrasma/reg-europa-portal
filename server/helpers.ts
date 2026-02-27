import { eq } from "drizzle-orm";
import { users } from "../drizzle/schema";
import { getDb } from "./db";
import { getPropietarioByEmail } from "./airtable";

/**
 * Resolve the Airtable propietario ID for a given user.
 * First checks if the user already has a linked propietario ID.
 * If not, tries to find by email in Airtable and links it.
 */
export async function resolveAirtablePropietarioId(userId: number, userEmail?: string | null): Promise<string | null> {
  const db = await getDb();
  if (!db) return null;

  const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  if (user?.airtablePropietarioId) return user.airtablePropietarioId;

  // Try to find by email in Airtable
  if (userEmail) {
    const propietario = await getPropietarioByEmail(userEmail).catch(() => null);
    if (propietario) {
      await db.update(users).set({ airtablePropietarioId: propietario.id }).where(eq(users.id, userId));
      return propietario.id;
    }
  }

  return null;
}
