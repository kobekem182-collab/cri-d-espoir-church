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
const photo = z.union([
  z.url({ protocol: /^https$/ }).max(2048),
  z
    .string()
    .regex(
      /^\/(?:images\/[a-z0-9-]+\.jpe?g|api\/v1\/photos\/[a-f0-9-]{36}\.jpg)$/,
    ),
]);
const publication = z
  .strictObject({
    category,
    status,
    details: z
      .strictObject({
        photos: z.array(photo).max(8).default([]),
        author: z.string().trim().max(100).default(""),
        content: z.string().trim().max(12000).default(""),
        date: z
          .union([z.literal(""), z.iso.datetime({ precision: 3 })])
          .default(""),
        destinations: z
          .array(
            z.enum([
              "home",
              "news",
              "youth",
              "media",
              "events",
              "gallery",
              "boutique",
              "dons",
              "genese",
              "pastor",
              "library",
            ]),
          )
          .min(1)
          .max(11)
          .optional(),
        format: z.string().trim().max(64).optional(),
        clip: z.union([z.uuid(), z.literal("")]).optional(),
        album: z.string().trim().max(100).optional(),
        download: z.boolean().optional(),
        comments: z.boolean().default(false),
        pinned: z.boolean().default(false),
        notify: z.boolean().default(false),
        event: z.union([z.literal(""), z.iso.date()]).default(""),
      })
      .optional(),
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
      Object.values(p.translations).some((e) => e.title && e.body),
  );
module.exports = { photo, publication, query, pagination, category };
