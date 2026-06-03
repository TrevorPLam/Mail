import { Router } from "express";
import { getAuth } from "@clerk/express";
import { db } from "@workspace/db";
import { labelsTable, messageLabelsTable } from "@workspace/db";
import { eq, and, count } from "drizzle-orm";
import { CreateLabelBody, UpdateLabelBody } from "@workspace/api-zod";

const router = Router();

router.get("/", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) return res.status(401).json({ error: "Unauthorized" });

  const labels = await db
    .select()
    .from(labelsTable)
    .where(eq(labelsTable.userId, userId));

  const withCounts = await Promise.all(
    labels.map(async (label) => {
      const [countRow] = await db
        .select({ cnt: count() })
        .from(messageLabelsTable)
        .where(eq(messageLabelsTable.labelId, label.id));
      return {
        ...label,
        messageCount: countRow?.cnt ?? 0,
        createdAt: label.createdAt.toISOString(),
      };
    }),
  );

  res.json(withCounts);
});

router.post("/", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) return res.status(401).json({ error: "Unauthorized" });

  const parsed = CreateLabelBody.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Invalid body" });

  const [label] = await db
    .insert(labelsTable)
    .values({ userId, ...parsed.data })
    .returning();

  res.status(201).json({ ...label, messageCount: 0, createdAt: label.createdAt.toISOString() });
});

router.patch("/:id", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) return res.status(401).json({ error: "Unauthorized" });

  const id = parseInt(req.params.id);
  if (isNaN(id)) return res.status(400).json({ error: "Invalid id" });

  const parsed = UpdateLabelBody.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Invalid body" });

  const updates: Partial<typeof labelsTable.$inferInsert> = {};
  if (parsed.data.name !== null && parsed.data.name !== undefined) updates.name = parsed.data.name;
  if (parsed.data.color !== null && parsed.data.color !== undefined) updates.color = parsed.data.color;

  const [label] = await db
    .update(labelsTable)
    .set(updates)
    .where(and(eq(labelsTable.id, id), eq(labelsTable.userId, userId)))
    .returning();

  if (!label) return res.status(404).json({ error: "Not found" });

  const [countRow] = await db
    .select({ cnt: count() })
    .from(messageLabelsTable)
    .where(eq(messageLabelsTable.labelId, id));

  res.json({ ...label, messageCount: countRow?.cnt ?? 0, createdAt: label.createdAt.toISOString() });
});

router.delete("/:id", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) return res.status(401).json({ error: "Unauthorized" });

  const id = parseInt(req.params.id);
  if (isNaN(id)) return res.status(400).json({ error: "Invalid id" });

  await db.delete(messageLabelsTable).where(eq(messageLabelsTable.labelId, id));
  await db
    .delete(labelsTable)
    .where(and(eq(labelsTable.id, id), eq(labelsTable.userId, userId)));

  res.status(204).send();
});

export default router;
