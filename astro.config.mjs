// @ts-check
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import partytown from '@astrojs/partytown'
import tailwind from '@astrojs/tailwind';
import sitemap from '@astrojs/sitemap';
import fs from 'node:fs';
import path from 'node:path';

const SITE_UPDATED = '2026-12-07';

/** lastmod de recetas publicadas, leído del frontmatter. Los borradores no entran. */
function recipeLastmods() {
    const dir = path.join(process.cwd(), 'src/content/recetario');
    /** @type {Record<string, string>} */
    const map = {};
    if (!fs.existsSync(dir)) return map;
    for (const name of fs.readdirSync(dir)) {
        if (!name.endsWith('.md') && !name.endsWith('.mdx')) continue;
        const raw = fs.readFileSync(path.join(dir, name), 'utf8');
        const front = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/);
        if (!front) continue;
        if (/^draft:\s*true\s*$/m.test(front[1])) continue;
        const updated = front[1].match(/^updatedDate:\s*(\d{4}-\d{2}-\d{2})/m);
        const published = front[1].match(/^pubDate:\s*(\d{4}-\d{2}-\d{2})/m);
        const date = updated?.[1] || published?.[1];
        if (!date) continue;
        const slug = name.replace(/\.(md|mdx)$/, '');
        map[`/recetario/${slug}/`] = date;
    }
    return map;
}

// https://astro.build/config
export default defineConfig({
    site: 'https://www.dgbakerycake.com',
    trailingSlash: 'always',
    integrations: [
        mdx(), 
        sitemap({
            serialize(item) {
                const pathname = new URL(item.url).pathname;
                const recipes = recipeLastmods();
                item.lastmod = recipes[pathname] || SITE_UPDATED;
                return item;
            },
        }),
        tailwind({
            applyBaseStyles: false,
        }),
        partytown({
            config: {
              forward: ["dataLayer.push"],
            },
        }),
    ],
    vite: {
        server: {
            watch: { usePolling: true }
        },
    },
    image: {
        service: { entrypoint: 'astro/assets/services/sharp' }
    }
});
