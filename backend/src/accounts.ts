import { and, eq, gt, isNull, or, sql } from "drizzle-orm";
import type { DrizzleD1Database } from "drizzle-orm/d1";
import { z } from "zod";

import { HttpError } from "./contracts";
import { passwordRecord, secretDigest, verifyPassword } from "./passwords";
import * as s from "./schema";

export const registration = z
  .strictObject({
    email: z.email().max(254),
    password: z.string().min(12).max(256),
    password_confirm: z.string(),
    username: z.string().regex(/^[a-z0-9_-]{3,40}$/),
  })
  .refine(
    (data) => data.password === data.password_confirm,
    "Passwords must match"
  );
export const credentials = z.strictObject({
  identifier: z.string().trim().min(1).max(254),
  password: z.string().min(1).max(256),
});
export const activation = z.strictObject({
  password: z.string().min(12).max(256),
  token: z.string().regex(/^[a-f0-9]{64}$/),
});
export const createAccountService = (db: DrizzleD1Database<typeof s>) => {
  const profile = async (id: string) => {
    const [row] = await db
      .select({ account: s.accounts, owner: s.owners })
      .from(s.accounts)
      .innerJoin(s.owners, eq(s.accounts.id, s.owners.id))
      .where(eq(s.accounts.id, id));
    if (!row) {
      throw new HttpError(401, "Account unavailable");
    }
    return {
      avatar_url: null,
      created_at: row.account.created_at,
      display_name: row.owner.name,
      email_verified: row.account.email_verified,
      id: row.account.id,
      is_active: row.account.is_active,
      primary_email: row.account.email ?? "",
      updated_at: row.account.updated_at,
      username: row.owner.handle,
    };
  };
  const loginRecord = async (identifier: string) => {
    const [row] = await db
      .select({ account: s.accounts })
      .from(s.accounts)
      .innerJoin(s.owners, eq(s.accounts.id, s.owners.id))
      .where(
        or(eq(s.accounts.email, identifier), eq(s.owners.handle, identifier))
      );
    return row?.account;
  };
  const admitAttempt = async (identifier: string) => {
    const key = secretDigest(identifier);
    const now = Date.now();
    await db
      .insert(s.accountAttempts)
      .values({ failures: 1, key, window_start: now })
      .onConflictDoUpdate({
        set: {
          failures: sql`CASE WHEN window_start < ${now - 900_000} THEN 1 ELSE failures+1 END`,
          window_start: sql`CASE WHEN window_start < ${now - 900_000} THEN ${now} ELSE window_start END`,
        },
        target: s.accountAttempts.key,
      });
    const [attempt] = await db
      .select()
      .from(s.accountAttempts)
      .where(eq(s.accountAttempts.key, key));
    if (attempt.failures > 8) {
      throw new HttpError(429, "Too many sign-in attempts; try again later");
    }
    return key;
  };
  return {
    async activate(data: z.infer<typeof activation>) {
      const digest = secretDigest(data.token);
      const hashes = await passwordRecord(data.password);
      const valid = and(
        eq(s.accountClaims.token_digest, digest),
        gt(s.accountClaims.expires_at, Date.now()),
        isNull(s.accountClaims.consumed_at)
      );
      const result = await db.batch([
        db
          .update(s.accounts)
          .set({
            ...hashes,
            credential_state: "active",
            updated_at: new Date().toISOString(),
          })
          .where(
            and(
              eq(s.accounts.credential_state, "activation_required"),
              sql`${s.accounts.id} IN (SELECT account_id FROM account_claims WHERE token_digest=${digest} AND expires_at>${Date.now()} AND consumed_at IS NULL)`
            )
          )
          .returning({ id: s.accounts.id }),
        db
          .update(s.accountClaims)
          .set({ consumed_at: Date.now() })
          .where(valid),
      ]);
      if (result[0].length !== 1) {
        throw new HttpError(
          409,
          "Activation ticket is invalid, expired or already used"
        );
      }
      return { activated: true };
    },
    async isActive(id: string) {
      const [row] = await db
        .select({
          active: s.accounts.is_active,
          state: s.accounts.credential_state,
        })
        .from(s.accounts)
        .where(eq(s.accounts.id, id));
      return row?.active === true && row.state === "active";
    },
    profile,
    async register(data: z.infer<typeof registration>) {
      const record = {
        ...(await passwordRecord(data.password)),
        created_at: new Date().toISOString(),
        credential_state: "active",
        email: data.email.toLowerCase(),
        id: crypto.randomUUID(),
        is_active: true,
        updated_at: new Date().toISOString(),
      };
      await db.batch([
        db.insert(s.owners).values({
          handle: data.username,
          id: record.id,
          name: data.username,
          type: "user",
        }),
        db.insert(s.accounts).values(record),
      ]);
      return profile(record.id);
    },
    async verify(data: z.infer<typeof credentials>) {
      const identifier = data.identifier.toLowerCase();
      const key = await admitAttempt(identifier);
      const row = await loginRecord(identifier);
      if (
        !row ||
        !row.is_active ||
        row.credential_state !== "active" ||
        !(await verifyPassword(data.password, row))
      ) {
        return null;
      }
      await db.delete(s.accountAttempts).where(eq(s.accountAttempts.key, key));
      return row.id;
    },
  };
};
export type AccountService = ReturnType<typeof createAccountService>;
