import { Router } from "express";
import { getAuth } from "@clerk/express";
import { db } from "@workspace/db";
import { messagesTable, threadsTable, labelsTable, messageLabelsTable } from "@workspace/db";
import { eq, and, ilike, desc, count, sql } from "drizzle-orm";
import { ListThreadsQueryParams } from "@workspace/api-zod";

const router = Router();

async function buildThreadSummary(thread: typeof threadsTable.$inferSelect, userId: string) {
  const messages = await db
    .select()
    .from(messagesTable)
    .where(and(eq(messagesTable.threadId, thread.id), eq(messagesTable.userId, userId)))
    .orderBy(desc(messagesTable.createdAt));

  const unreadCount = messages.filter((m) => !m.isRead).length;
  const latestMessage = messages[0];

  if (!latestMessage) return null;

  const labelLinks = await db
    .select({ label: labelsTable })
    .from(messageLabelsTable)
    .innerJoin(labelsTable, eq(messageLabelsTable.labelId, labelsTable.id))
    .where(eq(messageLabelsTable.messageId, latestMessage.id));

  return {
    id: thread.id,
    userId: thread.userId,
    subject: thread.subject,
    messageCount: messages.length,
    unreadCount,
    isStarred: thread.isStarred,
    latestAt: thread.latestAt.toISOString(),
    createdAt: thread.createdAt.toISOString(),
    latestMessage: {
      ...latestMessage,
      toAddresses: latestMessage.toAddresses ?? [],
      ccAddresses: latestMessage.ccAddresses ?? [],
      bccAddresses: latestMessage.bccAddresses ?? [],
      sentAt: latestMessage.sentAt?.toISOString() ?? null,
      createdAt: latestMessage.createdAt.toISOString(),
      labels: labelLinks.map((r) => ({
        ...r.label,
        messageCount: 0,
        createdAt: r.label.createdAt.toISOString(),
      })),
    },
  };
}

router.get("/", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) return res.status(401).json({ error: "Unauthorized" });

  const parsed = ListThreadsQueryParams.safeParse(req.query);
  const params = parsed.success ? parsed.data : {};

  const page = params.page ?? 1;
  const limit = params.limit ?? 25;
  const offset = (page - 1) * limit;

  let threadIdsQuery = db
    .selectDistinct({ threadId: messagesTable.threadId })
    .from(messagesTable)
    .where(eq(messagesTable.userId, userId))
    .$dynamic();

  if (params.folder && params.folder !== "all") {
    if (params.folder === "starred") {
      threadIdsQuery = threadIdsQuery.where(
        and(eq(messagesTable.userId, userId), eq(messagesTable.isStarred, true)),
      );
    } else {
      threadIdsQuery = threadIdsQuery.where(
        and(eq(messagesTable.userId, userId), eq(messagesTable.folder, params.folder)),
      );
    }
  }

  if (params.search) {
    threadIdsQuery = threadIdsQuery.where(
      and(
        eq(messagesTable.userId, userId),
        sql`(${messagesTable.subject} ilike ${"%" + params.search + "%"} OR ${messagesTable.bodyText} ilike ${"%" + params.search + "%"})`,
      ),
    );
  }

  const threadIds = await threadIdsQuery;
  const ids = threadIds.map((r) => r.threadId);

  if (ids.length === 0) {
    return res.json({ threads: [], total: 0, page, limit });
  }

  const threads = await db
    .select()
    .from(threadsTable)
    .where(and(eq(threadsTable.userId, userId)))
    .orderBy(desc(threadsTable.latestAt))
    .limit(limit)
    .offset(offset);

  const summaries = await Promise.all(
    threads.map((t) => buildThreadSummary(t, userId)),
  );

  const validSummaries = summaries.filter(Boolean);

  res.json({ threads: validSummaries, total: ids.length, page, limit });
});

router.get("/:id", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) return res.status(401).json({ error: "Unauthorized" });

  const id = parseInt(req.params.id);
  if (isNaN(id)) return res.status(400).json({ error: "Invalid id" });

  const thread = await db.query.threadsTable.findFirst({
    where: and(eq(threadsTable.id, id), eq(threadsTable.userId, userId)),
  });
  if (!thread) return res.status(404).json({ error: "Not found" });

  const messages = await db
    .select()
    .from(messagesTable)
    .where(and(eq(messagesTable.threadId, id), eq(messagesTable.userId, userId)))
    .orderBy(desc(messagesTable.createdAt));

  const messagesWithLabels = await Promise.all(
    messages.map(async (msg) => {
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

  const unreadCount = messages.filter((m) => !m.isRead).length;

  res.json({
    id: thread.id,
    userId: thread.userId,
    subject: thread.subject,
    messages: messagesWithLabels,
    messageCount: messages.length,
    unreadCount,
    isStarred: thread.isStarred,
    latestAt: thread.latestAt.toISOString(),
    createdAt: thread.createdAt.toISOString(),
  });
});

export default router;
