import { z } from "zod";
export const invitationInput = z
  .strictObject({
    email: z.email().max(254).nullable().optional(),
    message: z.string().max(500).nullable().optional(),
    role_id: z.enum(["editor", "viewer"]),
    user_id: z.uuid().nullable().optional(),
  })
  .refine(
    (value) => Boolean(value.email) !== Boolean(value.user_id),
    "Choose exactly one recipient"
  );
