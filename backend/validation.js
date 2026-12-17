const { z } = require("zod");
const category = z.enum(
  "library podcasts videos youth news events pastor testimonies departments home announcements music".split(
    " ",
  ),
);
const status = z.enum(["draft", "review", "published", "archived"]);
const pagination = {
  page: z.coerce.number().int().min(1).max(100000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
};
const query = z.strictObject({
  ...pagination,
  category: category.optional(),
  status: status.optional(),
  q: z.string().trim().max(120).default(""),
});
const entry = z.strictObject({
  title: z.string().trim().max(250),
  body: z.string().trim().max(12000),
});
const publication = z
  .strictObject({
    category,
    status,
    media: z
      .union([z.literal(""), z.url({ protocol: /^https?$/ }).max(2048)])
      .default(""),
    translations: z.strictObject({
      fr: entry,
      en: entry,
      zh: entry,
      hi: entry,
    }),
  })
  .refine(
    (p) =>
      p.status !== "published" ||
      Object.values(p.translations).every((e) => e.title && e.body),
  );
module.exports = { publication, query, pagination, category };
