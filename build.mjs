import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';

const defaultSiteUrl = 'https://yigit-teknik.netlify.app/';
const siteUrl = process.env.NETLIFY === 'true' && process.env.URL
  ? `https://${new URL(process.env.URL).hostname}/`
  : defaultSiteUrl;

await rm('dist', { recursive: true, force: true });
await mkdir('dist', { recursive: true });
for (const file of ['app.js', 'style.css']) {
  await cp(file, `dist/${file}`);
}
for (const file of ['index.html', 'robots.txt', 'sitemap.xml']) {
  const source = await readFile(file, 'utf8');
  await writeFile(`dist/${file}`, source.replaceAll(defaultSiteUrl, siteUrl));
}
