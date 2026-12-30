import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const projects = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/projects' }),
  schema: z.object({
    title: z.string(),
    category: z.enum(['app', 'ai', 'game', 'web']),
    status: z.enum(['rilis', 'dikembangkan', 'segera']),
    // true = slot kosong yang menunggu project asli
    placeholder: z.boolean().default(false),
    summary: z.string(),
    tech: z.array(z.string()).default([]),
    engine: z.string().optional(),
    repo: z.url().optional(),
    demo: z.url().optional(),
    // Khusus aplikasi yang dijual (harga dalam rupiah)
    price: z.number().optional(),
    salePrice: z.number().optional(),
    // Tautan checkout. Kosong = tombol beli membuka email pemesanan.
    buy: z.url().optional(),
    // Screenshot di public/apps/<nama file>/. Tiga pertama tampil di kartu, yang kedua di tengah.
    shots: z.array(z.object({ file: z.string(), alt: z.string() })).default([]),
    // Gambar sampul asli di public/covers/. Kosong = ilustrasi src/assets/covers/<nama file>.svg.
    cover: z.object({ file: z.string(), alt: z.string() }).optional(),
    order: z.number().default(99),
  }),
});

export const collections = { projects };
