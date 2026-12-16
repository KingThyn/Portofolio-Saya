import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const projects = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/projects' }),
  schema: z.object({
    title: z.string(),
    category: z.enum(['ai', 'game', 'web']),
    status: z.enum(['rilis', 'dikembangkan', 'segera']),
    // true = slot kosong yang menunggu project asli
    placeholder: z.boolean().default(false),
    summary: z.string(),
    tech: z.array(z.string()).default([]),
    engine: z.string().optional(),
    repo: z.url().optional(),
    demo: z.url().optional(),
    order: z.number().default(99),
  }),
});

export const collections = { projects };
