#!/usr/bin/env npx tsx

import { readdir, readFile, writeFile, mkdir } from 'fs/promises';
import { join, extname, basename } from 'path';

const JEKYLL_POSTS = '../DTTG-Jekyll/_posts';
const ASTRO_CONTENT = './src/content/blog';

interface PostMeta {
  filename: string;
  date: Date;
  slug: string;
  ext: string;
}

function parseFilename(filename: string): PostMeta | null {
  const match = filename.match(/^(\d{4})-(\d{2})-(\d{2})-(.+)\.(md|html)$/);
  if (!match) return null;

  const [, year, month, day, slug, ext] = match;
  return {
    filename,
    date: new Date(`${year}-${month}-${day}`),
    slug,
    ext,
  };
}

async function migrate() {
  await mkdir(ASTRO_CONTENT, { recursive: true });

  const files = await readdir(JEKYLL_POSTS);

  let migrated = 0;
  let skipped = 0;

  for (const file of files) {
    const meta = parseFilename(file);
    if (!meta) {
      console.warn(`Skipping ${file}: doesn't match expected format`);
      skipped++;
      continue;
    }

    const content = await readFile(join(JEKYLL_POSTS, file), 'utf-8');

    // Parse frontmatter - handle various ending patterns
    const fmMatch = content.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n+([\s\S]*)$/);
    if (!fmMatch) {
      console.warn(`Skipping ${file}: no frontmatter`);
      skipped++;
      continue;
    }

    let [, frontmatter, body] = fmMatch;

    // Fix multi-line excerpt fields - convert to single-line quoted string
    // Match excerpt: followed by newline and indented content
    frontmatter = frontmatter.replace(
      /^(excerpt:)\s*\n(\s+)([\s\S]*?)(?=\n[a-zA-Z]|\n---|\n$)/m,
      (match, key, indent, content) => {
        // Join the multi-line content and escape quotes
        const singleLine = content.replace(/\n\s*/g, ' ').trim().replace(/"/g, '\\"');
        return `${key} "${singleLine}"`;
      }
    );

    // Add pubDate if not present
    if (!frontmatter.includes('pubDate:')) {
      frontmatter += `\npubDate: ${meta.date.toISOString().split('T')[0]}`;
    }

    // Convert Jekyll highlight tags to markdown fenced code blocks
    body = body.replace(
      /\{%\s*highlight\s+([\w-]+)\s*%\}\n?([\s\S]*?)\n?\{%\s*endhighlight\s*%\}/g,
      (_, lang, code) => `\`\`\`${lang}\n${code.trim()}\n\`\`\``
    );

    // For HTML files, store the content in frontmatter and keep as .md
    // This avoids MDX parsing issues with legacy HTML
    const outExt = '.md';
    const outFile = `${meta.slug}${outExt}`;

    let output: string;
    if (meta.ext === 'html') {
      // Remove HTML comments (Jekyll-specific markers)
      body = body.replace(/<!--[\s\S]*?-->/g, '');
      // Store HTML content in frontmatter as rawHtml
      // We need to escape it properly for YAML
      const escapedBody = body.trim().replace(/\\/g, '\\\\').replace(/"/g, '\\"');
      frontmatter += `\nrawHtml: true`;
      output = `---\n${frontmatter.trim()}\n---\n\n${body.trim()}\n`;
    } else {
      output = `---\n${frontmatter.trim()}\n---\n\n${body.trim()}\n`;
    }

    await writeFile(join(ASTRO_CONTENT, outFile), output);
    console.log(`Migrated: ${file} -> ${outFile}`);
    migrated++;
  }

  console.log(`\nMigration complete: ${migrated} files migrated, ${skipped} skipped`);
}

migrate().catch(console.error);
