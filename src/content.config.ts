import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const blog = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/blog' }),
  schema: z.object({
    title: z.string(),
    author: z.string().default('Jim Jeffers'),
    // Accept any type and coerce to string (handles YAML block literals)
    excerpt: z.any().transform((val) => {
      if (val === undefined || val === null) return undefined;
      if (typeof val === 'string') return val;
      return String(val);
    }).optional(),
    published: z.boolean().default(true),
    pubDate: z.coerce.date().optional(),
    permalink: z.string().optional(),
    layout: z.string().optional(), // Ignored, for Jekyll compat
    rawHtml: z.boolean().optional(), // HTML posts need special rendering
  }),
});

export const collections = { blog };
