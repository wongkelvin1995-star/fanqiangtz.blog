// @ts-check
import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://fanqiangtz.blog',
  trailingSlash: 'always',
  build: { format: 'directory', inlineStylesheets: 'always' },
  compressHTML: true,
  prefetch: false,
  markdown: { syntaxHighlight: false, smartypants: false },
});
