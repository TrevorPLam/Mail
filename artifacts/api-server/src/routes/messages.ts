import { Router } from "express";
import { getAuth } from "@clerk/express";
import { db } from "@workspace/db";
import {
  messagesTable,
  threadsTable,
  labelsTable,
  messageLabelsTable,
  draftsTable,
} from "@workspace/db";
import { eq, and, ilike, inArray, desc, count, sql } from "drizzle-orm";
import {
  ListMessagesQueryParams,
  SendMessageBody,
  UpdateMessageBody,
  ReplyToMessageBody,
  ForwardMessageBody,
  AddLabelToMessageBody,
  RemoveLabelFromMessageBody,
} from "@workspace/api-zod";

const router = Router();

async function getMessageWithLabels(messageId: number, userId: string) {
  const message = await db.query.messagesTable.findFirst({
    where: and(eq(messagesTable.id, messageId), eq(messagesTable.userId, userId)),
  });
  if (!message) return null;

  const labelLinks = await db
    .select({ label: labelsTable })
    .from(messageLabelsTable)
    .innerJoin(labelsTable, eq(messageLabelsTable.labelId, labelsTable.id))
    .where(eq(messageLabelsTable.messageId, messageId));

  return {
    ...message,
    toAddresses: message.toAddresses ?? [],
    ccAddresses: message.ccAddresses ?? [],
    bccAddresses: message.bccAddresses ?? [],
    sentAt: message.sentAt?.toISOString() ?? null,
    createdAt: message.createdAt.toISOString(),
    labels: labelLinks.map((r) => ({
      ...r.label,
      messageCount: 0,
      createdAt: r.label.createdAt.toISOString(),
    })),
  };
}

router.get("/", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) return res.status(401).json({ error: "Unauthorized" });

  const parsed = ListMessagesQueryParams.safeParse(req.query);
  const params = parsed.success ? parsed.data : {};

  const page = params.page ?? 1;
  const limit = params.limit ?? 50;
  const offset = (page - 1) * limit;

  const conditions = [eq(messagesTable.userId, userId)];

  if (params.folder && params.folder !== "all") {
    if (params.folder === "starred") {
      conditions.push(eq(messagesTable.isStarred, true));
    } else {
      conditions.push(eq(messagesTable.folder, params.folder));
    }
  }

  if (params.search) {
    conditions.push(
      sql`(${messagesTable.subject} ilike ${"%" + params.search + "%"} OR ${messagesTable.bodyText} ilike ${"%" + params.search + "%"} OR ${messagesTable.fromEmail} ilike ${"%" + params.search + "%"})`,
    );
  }

  if (params.isRead !== undefined && params.isRead !== null) {
    conditions.push(eq(messagesTable.isRead, params.isRead));
  }

  if (params.labelId) {
    const labelledMsgIds = await db
      .select({ messageId: messageLabelsTable.messageId })
      .from(messageLabelsTable)
      .where(eq(messageLabelsTable.labelId, params.labelId));
    const ids = labelledMsgIds.map((r) => r.messageId);
    if (ids.length === 0) {
      return res.json({ messages: [], total: 0, page, limit });
    }
    conditions.push(inArray(messagesTable.id, ids));
  }

  const [rows, totalRows] = await Promise.all([
    db
      .select()
      .from(messagesTable)
      .where(and(...conditions))
      .orderBy(desc(messagesTable.createdAt))
      .limit(limit)
      .offset(offset),
    db
      .select({ cnt: count() })
      .from(messagesTable)
      .where(and(...conditions)),
  ]);

  const messagesWithLabels = await Promise.all(
    rows.map(async (msg) => {
      const labelLinks = await db
        .select({ label: labelsTable })
        .from(messageLabelsTable)
        .innerJoin(labelsTable, eq(messageLabelsTable.labelId, labelsTable.id))
        .where(eq(messageLabelsTable.messageId, msg.id));

      return {
        ...msg,
        toAddresses: msg.toAddresses ?? [],
        ccAddresses: msg.ccAddresses ?? [],
        bccAddresses: msg.bccAddresses ?? [],
        sentAt: msg.sentAt?.toISOString() ?? null,
        createdAt: msg.createdAt.toISOString(),
        labels: labelLinks.map((r) => ({
          ...r.label,
          messageCount: 0,
          createdAt: r.label.createdAt.toISOString(),
        })),
      };
    }),
  );

  res.json({
    messages: messagesWithLabels,
    total: totalRows[0]?.cnt ?? 0,
    page,
    limit,
  });
});

router.post("/", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) return res.status(401).json({ error: "Unauthorized" });

  const parsed = SendMessageBody.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Invalid body" });

  const data = parsed.data;

  let threadId: number;
  if (data.threadId) {
    threadId = data.threadId;
  } else {
    const [thread] = await db
      .insert(threadsTable)
      .values({
        userId,
        subject: data.subject ?? "(no subject)",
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
      toAddresses: data.toAddresses ?? [],
      ccAddresses: data.ccAddresses ?? [],
      bccAddresses: data.bccAddresses ?? [],
      subject: data.subject ?? "(no subject)",
      body: data.body ?? "",
      bodyText: (data.body ?? "").replace(/<[^>]*>/g, ""),
      folder: "sent",
      isRead: true,
      sentAt: new Date(),
    })
    .returning();

  await db
    .update(threadsTable)
    .set({ latestAt: new Date() })
    .where(eq(threadsTable.id, threadId));

  const result = await getMessageWithLabels(msg.id, userId);
  res.status(201).json(result);
});

router.get("/:id", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) return res.status(401).json({ error: "Unauthorized" });

  const id = parseInt(req.params.id);
  if (isNaN(id)) return res.status(400).json({ error: "Invalid id" });

  const msg = await getMessageWithLabels(id, userId);
  if (!msg) return res.status(404).json({ error: "Not found" });

  res.json(msg);
});

router.patch("/:id", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) return res.status(401).json({ error: "Unauthorized" });

  const id = parseInt(req.params.id);
  if (isNaN(id)) return res.status(400).json({ error: "Invalid id" });

  const parsed = UpdateMessageBody.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Invalid body" });

  const updates: Partial<typeof messagesTable.$inferInsert> = {};
  const data = parsed.data;

  if (data.isRead !== null && data.isRead !== undefined) updates.isRead = data.isRead;
  if (data.isStarred !== null && data.isStarred !== undefined) updates.isStarred = data.isStarred;
  if (data.folder !== null && data.folder !== undefined) updates.folder = data.folder;

  await db
    .update(messagesTable)
    .set(updates)
    .where(and(eq(messagesTable.id, id), eq(messagesTable.userId, userId)));

  const msg = await getMessageWithLabels(id, userId);
  if (!msg) return res.status(404).json({ error: "Not found" });

  res.json(msg);
});

router.delete("/:id", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) return res.status(401).json({ error: "Unauthorized" });

  const id = parseInt(req.params.id);
  if (isNaN(id)) return res.status(400).json({ error: "Invalid id" });

  const existing = await db.query.messagesTable.findFirst({
    where: and(eq(messagesTable.id, id), eq(messagesTable.userId, userId)),
  });

  if (!existing) return res.status(404).json({ error: "Not found" });

  if (existing.folder === "trash") {
    await db
      .delete(messageLabelsTable)
      .where(eq(messageLabelsTable.messageId, id));
    await db
      .delete(messagesTable)
      .where(and(eq(messagesTable.id, id), eq(messagesTable.userId, userId)));
  } else {
    await db
      .update(messagesTable)
      .set({ folder: "trash" })
      .where(and(eq(messagesTable.id, id), eq(messagesTable.userId, userId)));
  }

  res.status(204).send();
});

router.post("/:id/reply", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) return res.status(401).json({ error: "Unauthorized" });

  const id = parseInt(req.params.id);
  if (isNaN(id)) return res.status(400).json({ error: "Invalid id" });

  const parsed = ReplyToMessageBody.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Invalid body" });

  const original = await db.query.messagesTable.findFirst({
    where: and(eq(messagesTable.id, id), eq(messagesTable.userId, userId)),
  });
  if (!original) return res.status(404).json({ error: "Not found" });

  const data = parsed.data;
  const toAddresses = data.replyAll
    ? [original.fromEmail, ...(original.toAddresses ?? [])].filter(
        (e) => e !== `${userId}@mail.app`,
      )
    : data.toAddresses?.length
      ? data.toAddresses
      : [original.fromEmail];

  const [reply] = await db
    .insert(messagesTable)
    .values({
      threadId: original.threadId,
      userId,
      fromName: "Me",
      fromEmail: `${userId}@mail.app`,
      toAddresses,
      ccAddresses: data.ccAddresses ?? [],
      bccAddresses: [],
      subject: `Re: ${original.subject}`,
      body: data.body ?? "",
      bodyText: (data.body ?? "").replace(/<[^>]*>/g, ""),
      folder: "sent",
      isRead: true,
      sentAt: new Date(),
    })
    .returning();

  await db
    .update(threadsTable)
    .set({ latestAt: new Date() })
    .where(eq(threadsTable.id, original.threadId));

  const result = await getMessageWithLabels(reply.id, userId);
  res.status(201).json(result);
});

router.post("/:id/forward", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) return res.status(401).json({ error: "Unauthorized" });

  const id = parseInt(req.params.id);
  if (isNaN(id)) return res.status(400).json({ error: "Invalid id" });

  const parsed = ForwardMessageBody.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Invalid body" });

  const original = await db.query.messagesTable.findFirst({
    where: and(eq(messagesTable.id, id), eq(messagesTable.userId, userId)),
  });
  if (!original) return res.status(404).json({ error: "Not found" });

  const data = parsed.data;

  const [thread] = await db
    .insert(threadsTable)
    .values({
      userId,
      subject: `Fwd: ${original.subject}`,
      latestAt: new Date(),
    })
    .returning();

  const [fwd] = await db
    .insert(messagesTable)
    .values({
      threadId: thread.id,
      userId,
      fromName: "Me",
      fromEmail: `${userId}@mail.app`,
      toAddresses: data.toAddresses ?? [],
      ccAddresses: [],
      bccAddresses: [],
      subject: `Fwd: ${original.subject}`,
      body: data.body ?? "",
      bodyText: (data.body ?? "").replace(/<[^>]*>/g, ""),
      folder: "sent",
      isRead: true,
      sentAt: new Date(),
    })
    .returning();

  const result = await getMessageWithLabels(fwd.id, userId);
  res.status(201).json(result);
});

router.post("/:id/labels", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) return res.status(401).json({ error: "Unauthorized" });

  const id = parseInt(req.params.id);
  const parsed = AddLabelToMessageBody.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Invalid body" });

  await db
    .insert(messageLabelsTable)
    .values({ messageId: id, labelId: parsed.data.labelId })
    .onConflictDoNothing();

  const msg = await getMessageWithLabels(id, userId);
  if (!msg) return res.status(404).json({ error: "Not found" });

  res.json(msg);
});

router.delete("/:id/labels", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) return res.status(401).json({ error: "Unauthorized" });

  const id = parseInt(req.params.id);
  const parsed = RemoveLabelFromMessageBody.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Invalid body" });

  await db
    .delete(messageLabelsTable)
    .where(
      and(
        eq(messageLabelsTable.messageId, id),
        eq(messageLabelsTable.labelId, parsed.data.labelId),
      ),
    );

  const msg = await getMessageWithLabels(id, userId);
  if (!msg) return res.status(404).json({ error: "Not found" });

  res.json(msg);
});

export default router;
