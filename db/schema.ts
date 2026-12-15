import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const libraries = sqliteTable("libraries", {
  owner: text("owner").primaryKey(),
  revision: integer("revision").notNull().default(1),
  data: text("data").notNull(),
});
