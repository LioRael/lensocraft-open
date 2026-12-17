import { eq, desc } from "drizzle-orm";

import { HttpError } from "./contracts";
import type { DocumentDatabase } from "./document-store";
import * as s from "./schema";
export interface InvitationEmail {
  to: string;
  subject: string;
  text: string;
  html: string;
}
const escaped = (value: string) =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
export const invitationEmail = (
  to: string,
  team: string,
  url: string
): InvitationEmail => ({
  html: `<p>You have been invited to ${escaped(team)}.</p><p><a href="${escaped(url)}">Open invitation</a></p>`,
  subject: `Invitation to ${team}`,
  text: `You have been invited to ${team}. Sign in with the invited account and open: ${url}`,
  to,
});
// Adapter boundary only. The application never constructs/calls this sender in local mode.
export const cloudflareInvitationSender =
  (binding: SendEmail, from: EmailAddress) => (mail: InvitationEmail) =>
    binding.send({ ...mail, from });
export const requireLocalMail = (request: Request, mode: string) => {
  if (
    mode !== "local" ||
    !["localhost", "127.0.0.1", "local"].includes(new URL(request.url).hostname)
  ) {
    throw new HttpError(404, "Local mail receiver unavailable");
  }
};
export const createLocalInvitationMail = (db: DocumentDatabase) => ({
  capture(invitationId: string, recipientId: string, mail: InvitationEmail) {
    return db.insert(s.localInvitationMail).values({
      created_at: new Date().toISOString(),
      html: mail.html,
      id: crypto.randomUUID(),
      invitation_id: invitationId,
      recipient_email: mail.to,
      recipient_id: recipientId,
      subject: mail.subject,
      text: mail.text,
    });
  },
  async inbox(userId: string) {
    return {
      items: await db
        .select({
          created_at: s.localInvitationMail.created_at,
          id: s.localInvitationMail.id,
          subject: s.localInvitationMail.subject,
          text: s.localInvitationMail.text,
        })
        .from(s.localInvitationMail)
        .where(eq(s.localInvitationMail.recipient_id, userId))
        .orderBy(desc(s.localInvitationMail.created_at))
        .limit(50),
    };
  },
});
