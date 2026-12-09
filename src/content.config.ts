import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

export const ARTICLE_GROUPS = ['翻墙知识研究', '翻墙梯子知识', '梯子导航与品牌选择', '套餐与消费者研究', '测速与风险研究'] as const;

const articles = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/articles' }),
  schema: z.object({
    num: z.number().int().min(1).max(99),
    title: z.string().min(6),
    seoTitle: z.string().min(8),
    description: z.string().min(40).max(220),
    summary: z.string().min(50).max(260),
    group: z.enum(ARTICLE_GROUPS),
    keywords: z.array(z.string()).default([]),
    canonicalPath: z.string().regex(/^\/.*\/$/),
    published: z.coerce.date(),
    updated: z.coerce.date(),
  }),
});

const brandNotes = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/brand-notes' }),
  schema: z.object({
    slug: z.string(),
    summary: z.string().min(40).max(260),
    tags: z.array(z.string()).default([]),
    suits: z.array(z.string()).default([]),
    cautions: z.array(z.string()).default([]),
  }),
});

const speedtests = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/speedtests' }),
  schema: z.object({
    id: z.string(),
    title: z.string(),
    seoTitle: z.string(),
    description: z.string().min(40).max(220),
    summary: z.string().min(40).max(260),
    imageAlt: z.string().default(''),
    caption: z.string().default(''),
  }),
});

const home = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/home' }),
  schema: z.object({ title: z.string() }),
});

export const collections = { articles, brandNotes, speedtests, home };
