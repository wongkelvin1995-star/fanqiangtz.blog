import { getCollection, getEntry, type CollectionEntry } from 'astro:content';
import { SITE } from '../data/site';

export type Article = CollectionEntry<'articles'>;

export async function getArticles() {
  const all = await getCollection('articles');
  return all.sort((a, b) => a.data.num - b.data.num);
}

export async function articleAt(path: string) {
  const all = await getArticles();
  const a = all.find((x) => x.data.canonicalPath === path);
  if (!a) throw new Error(`没有文章指定正式 URL ${path}`);
  return a;
}

export async function brandNote(slug: string) {
  const all = await getCollection('brandNotes');
  return all.find((n) => n.data.slug === slug);
}

export async function homeBlock(id: string) {
  return getEntry('home', id);
}

export const fmtDate = (d: Date) => d.toISOString().slice(0, 10);

export function articleSchema(a: Article) {
  const url = new URL(a.data.canonicalPath, SITE.url).href;
  return {
    '@type': 'BlogPosting',
    '@id': url + '#article',
    headline: a.data.title,
    description: a.data.description,
    inLanguage: 'zh-CN',
    datePublished: fmtDate(a.data.published),
    dateModified: fmtDate(a.data.updated),
    mainEntityOfPage: url,
    author: { '@type': 'Person', name: SITE.author, url: new URL(SITE.authorPath, SITE.url).href },
    publisher: { '@type': 'Organization', name: SITE.name, url: SITE.url + '/' },
    keywords: a.data.keywords.join(','),
  };
}

/** 去掉 Markdown 后统计正文汉字数（用于审计） */
export const hanCount = (s: string) => (s.match(/[一-鿿]/g) || []).length;
