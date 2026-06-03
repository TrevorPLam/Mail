import { Router } from "express";
import { getAuth } from "@clerk/express";
import { db } from "@workspace/db";
import { contactsTable } from "@workspace/db";
import { eq, and, ilike, or, sql } from "drizzle-orm";
import { CreateContactBody, UpdateContactBody, ListContactsQueryParams } from "@workspace/api-zod";

const router = Router();

function serializeContact(c: typeof contactsTable.$inferSelect) {
  return {
    ...c,
    createdAt: c.createdAt.toISOString(),
    updatedAt: c.updatedAt.toISOString(),
  };
}

router.get("/", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) return res.status(401).json({ error: "Unauthorized" });

  const parsed = ListContactsQueryParams.safeParse(req.query);
  const search = parsed.success ? parsed.data.search : undefined;

  const conditions = [eq(contactsTable.userId, userId)];

  if (search) {
    conditions.push(
      sql`(${contactsTable.name} ilike ${"%" + search + "%"} OR ${contactsTable.email} ilike ${"%" + search + "%"})`,
    );
  }

  const contacts = await db
    .select()
    .from(contactsTable)
    .where(and(...conditions));

  res.json(contacts.map(serializeContact));
});

router.post("/", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) return res.status(401).json({ error: "Unauthorized" });

  const parsed = CreateContactBody.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Invalid body" });

  const [contact] = await db
    .insert(contactsTable)
    .values({ userId, ...parsed.data })
    .returning();

  res.status(201).json(serializeContact(contact));
});

router.get("/:id", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) return res.status(401).json({ error: "Unauthorized" });

  const id = parseInt(req.params.id);
  if (isNaN(id)) return res.status(400).json({ error: "Invalid id" });

  const contact = await db.query.contactsTable.findFirst({
    where: and(eq(contactsTable.id, id), eq(contactsTable.userId, userId)),
  });
  if (!contact) return res.status(404).json({ error: "Not found" });

  res.json(serializeContact(contact));
});

router.patch("/:id", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) return res.status(401).json({ error: "Unauthorized" });

  const id = parseInt(req.params.id);
  if (isNaN(id)) return res.status(400).json({ error: "Invalid id" });

  const parsed = UpdateContactBody.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Invalid body" });

  const updates: Partial<typeof contactsTable.$inferInsert> = {};
  const data = parsed.data;
  if (data.name !== null && data.name !== undefined) updates.name = data.name;
  if (data.email !== null && data.email !== undefined) updates.email = data.email;
  if (data.phone !== null && data.phone !== undefined) updates.phone = data.phone;
  if (data.company !== null && data.company !== undefined) updates.company = data.company;
  if (data.notes !== null && data.notes !== undefined) updates.notes = data.notes;
  if (data.avatarUrl !== null && data.avatarUrl !== undefined) updates.avatarUrl = data.avatarUrl;

  const [contact] = await db
    .update(contactsTable)
    .set(updates)
    .where(and(eq(contactsTable.id, id), eq(contactsTable.userId, userId)))
    .returning();

  if (!contact) return res.status(404).json({ error: "Not found" });

  res.json(serializeContact(contact));
});

router.delete("/:id", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) return res.status(401).json({ error: "Unauthorized" });

  const id = parseInt(req.params.id);
  if (isNaN(id)) return res.status(400).json({ error: "Invalid id" });

  await db
    .delete(contactsTable)
    .where(and(eq(contactsTable.id, id), eq(contactsTable.userId, userId)));

  res.status(204).send();
});

export default router;
