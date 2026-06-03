import { Router } from "express";
import { getAuth } from "@clerk/express";
import { db } from "@workspace/db";
import { draftsTable, messagesTable, threadsTable } from "@workspace/db";
import { eq, and, desc } from "drizzle-orm";
import { CreateDraftBody, UpdateDraftBody } from "@workspace/api-zod";

const router = Router();

function serializeDraft(d: typeof draftsTable.$inferSelect) {
  return {
    ...d,
    toAddresses: d.toAddresses ?? [],
    ccAddresses: d.ccAddresses ?? [],
    bccAddresses: d.bccAddresses ?? [],
    createdAt: d.createdAt.toISOString(),
    updatedAt: d.updatedAt.toISOString(),
  };
}

router.get("/", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) return res.status(401).json({ error: "Unauthorized" });

  const drafts = await db
    .select()
    .from(draftsTable)
    .where(eq(draftsTable.userId, userId))
    .orderBy(desc(draftsTable.updatedAt));

  res.json(drafts.map(serializeDraft));
});

router.post("/", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) return res.status(401).json({ error: "Unauthorized" });

  const parsed = CreateDraftBody.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Invalid body" });

  const [draft] = await db
    .insert(draftsTable)
    .values({ userId, ...parsed.data })
    .returning();

  res.status(201).json(serializeDraft(draft));
});

router.patch("/:id", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) return res.status(401).json({ error: "Unauthorized" });

  const id = parseInt(req.params.id);
  if (isNaN(id)) return res.status(400).json({ error: "Invalid id" });

  const parsed = UpdateDraftBody.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Invalid body" });

  const updates: Partial<typeof draftsTable.$inferInsert> = {};
  const data = parsed.data;
  if (data.toAddresses !== undefined) updates.toAddresses = data.toAddresses;
  if (data.ccAddresses !== undefined) updates.ccAddresses = data.ccAddresses;
  if (data.bccAddresses !== undefined) updates.bccAddresses = data.bccAddresses;
  if (data.subject !== null && data.subject !== undefined) updates.subject = data.subject;
  if (data.body !== null && data.body !== undefined) updates.body = data.body;

  const [draft] = await db
    .update(draftsTable)
    .set(updates)
    .where(and(eq(draftsTable.id, id), eq(draftsTable.userId, userId)))
    .returning();

  if (!draft) return res.status(404).json({ error: "Not found" });

  res.json(serializeDraft(draft));
});

router.delete("/:id", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) return res.status(401).json({ error: "Unauthorized" });

  const id = parseInt(req.params.id);
  if (isNaN(id)) return res.status(400).json({ error: "Invalid id" });

  await db
    .delete(draftsTable)
    .where(and(eq(draftsTable.id, id), eq(draftsTable.userId, userId)));

  res.status(204).send();
});

router.post("/:id/send", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) return res.status(401).json({ error: "Unauthorized" });

  const id = parseInt(req.params.id);
  if (isNaN(id)) return res.status(400).json({ error: "Invalid id" });

  const draft = await db.query.draftsTable.findFirst({
    where: and(eq(draftsTable.id, id), eq(draftsTable.userId, userId)),
  });
  if (!draft) return res.status(404).json({ error: "Not found" });

  let threadId = draft.threadId;
  if (!threadId) {
    const [thread] = await db
      .insert(threadsTable)
      .values({
        userId,
        subject: draft.subject || "(no subject)",
        latestAt: new Date(),
      })
      .returning();
    threadId = thread.id;
  }

  const [msg] = await db
    .insert(messagesTable)
    .values({
      threadId,
      userId,
      fromName: "Me",
      fromEmail: `${userId}@mail.app`,
      toAddresses: draft.toAddresses ?? [],
      ccAddresses: draft.ccAddresses ?? [],
      bccAddresses: draft.bccAddresses ?? [],
      subject: draft.subject || "(no subject)",
      body: draft.body || "",
      bodyText: (draft.body || "").replace(/<[^>]*>/g, ""),
      folder: "sent",
      isRead: true,
      sentAt: new Date(),
    })
    .returning();

  await db.delete(draftsTable).where(eq(draftsTable.id, id));
  await db
    .update(threadsTable)
    .set({ latestAt: new Date() })
    .where(eq(threadsTable.id, threadId));

  res.json({
    ...msg,
    toAddresses: msg.toAddresses ?? [],
    ccAddresses: msg.ccAddresses ?? [],
    bccAddresses: msg.bccAddresses ?? [],
    sentAt: msg.sentAt?.toISOString() ?? null,
    createdAt: msg.createdAt.toISOString(),
    labels: [],
  });
});

export default router;
