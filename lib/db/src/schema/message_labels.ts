import { pgTable, integer, primaryKey, timestamp } from "drizzle-orm/pg-core";

export const messageLabelsTable = pgTable("message_labels", {
  messageId: integer("message_id").notNull(),
  labelId: integer("label_id").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  primaryKey({ columns: [t.messageId, t.labelId] }),
]);
