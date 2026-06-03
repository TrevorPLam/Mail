import { Router } from "express";
import { getAuth } from "@clerk/express";
import { db } from "@workspace/db";
import { messagesTable, draftsTable } from "@workspace/db";
import { eq, and, count } from "drizzle-orm";

const router = Router();

router.get("/", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) return res.status(401).json({ error: "Unauthorized" });

  const [
    inboxUnreadRow,
    inboxTotalRow,
    sentTotalRow,
    trashTotalRow,
    spamUnreadRow,
    starredTotalRow,
    draftTotalRow,
  ] = await Promise.all([
    db
      .select({ cnt: count() })
      .from(messagesTable)
      .where(
        and(
          eq(messagesTable.userId, userId),
          eq(messagesTable.folder, "inbox"),
          eq(messagesTable.isRead, false),
        ),
      ),
    db
      .select({ cnt: count() })
      .from(messagesTable)
      .where(and(eq(messagesTable.userId, userId), eq(messagesTable.folder, "inbox"))),
    db
      .select({ cnt: count() })
      .from(messagesTable)
      .where(and(eq(messagesTable.userId, userId), eq(messagesTable.folder, "sent"))),
    db
      .select({ cnt: count() })
      .from(messagesTable)
      .where(and(eq(messagesTable.userId, userId), eq(messagesTable.folder, "trash"))),
    db
      .select({ cnt: count() })
      .from(messagesTable)
      .where(
        and(
          eq(messagesTable.userId, userId),
          eq(messagesTable.folder, "spam"),
          eq(messagesTable.isRead, false),
        ),
      ),
    db
      .select({ cnt: count() })
      .from(messagesTable)
      .where(and(eq(messagesTable.userId, userId), eq(messagesTable.isStarred, true))),
    db
      .select({ cnt: count() })
      .from(draftsTable)
      .where(eq(draftsTable.userId, userId)),
  ]);

  res.json({
    inboxUnread: inboxUnreadRow[0]?.cnt ?? 0,
    inboxTotal: inboxTotalRow[0]?.cnt ?? 0,
    sentTotal: sentTotalRow[0]?.cnt ?? 0,
    draftTotal: draftTotalRow[0]?.cnt ?? 0,
    spamUnread: spamUnreadRow[0]?.cnt ?? 0,
    starredTotal: starredTotalRow[0]?.cnt ?? 0,
    trashTotal: trashTotalRow[0]?.cnt ?? 0,
  });
});

export default router;
