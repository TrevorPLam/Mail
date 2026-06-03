import { pgTable, text, serial, timestamp, integer, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const messagesTable = pgTable("messages", {
  id: serial("id").primaryKey(),
  threadId: integer("thread_id").notNull(),
  userId: text("user_id").notNull(),
  fromName: text("from_name").notNull(),
  fromEmail: text("from_email").notNull(),
  toAddresses: text("to_addresses").array().notNull().default([]),
  ccAddresses: text("cc_addresses").array().notNull().default([]),
  bccAddresses: text("bcc_addresses").array().notNull().default([]),
  subject: text("subject").notNull().default("(no subject)"),
  body: text("body").notNull().default(""),
  bodyText: text("body_text").notNull().default(""),
  folder: text("folder").notNull().default("inbox"),
  isRead: boolean("is_read").notNull().default(false),
  isStarred: boolean("is_starred").notNull().default(false),
  hasAttachment: boolean("has_attachment").notNull().default(false),
  sentAt: timestamp("sent_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertMessageSchema = createInsertSchema(messagesTable).omit({ id: true, createdAt: true });
export type InsertMessage = z.infer<typeof insertMessageSchema>;
export type Message = typeof messagesTable.$inferSelect;
