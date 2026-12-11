import { readFile, writeFile } from 'node:fs/promises';

const site = new URL('../dist/', import.meta.url);
const load = file => readFile(new URL(file, site), 'utf8');
const [template, css, app, data, license, mark] = await Promise.all(
  ['index.html', 'site.css', 'app.js', 'database/blacklist.json', 'LICENSE', 'mark.svg'].map(load),
);
const database = JSON.parse(data);
const output = new URL('../品牌黑名单.html', import.meta.url);
const formats = { png: 'png', jpeg: 'jpeg', jpg: 'jpeg', webp: 'webp', gif: 'gif' };
const paths = new Set(database.records.filter(record => !record.isDemo).flatMap(record => record.images.map(image => image.src)));
const pictures = await Promise.all([...paths].map(async path => {
  if (!/^assert\/[a-z0-9][a-z0-9._-]*\.(?:png|jpe?g|webp|gif)$/i.test(path)) throw new Error(`无效的截图路径：${path}`);
  const image = await readFile(new URL(path, site));
  return [path, `data:image/${formats[path.split('.').at(-1).toLowerCase()]};base64,${image.toString('base64')}`];
}));

const payload = JSON.stringify({ database, images: Object.fromEntries(pictures), license }).replaceAll('<', '\\u003c');
const code = `globalThis.brandArchiveOffline = ${payload};\n${app}`;
const logo = `data:image/svg+xml;base64,${Buffer.from(mark).toString('base64')}`;
const html = template
  .replaceAll('mark.svg', logo)
  .replace('<link rel="stylesheet" href="site.css">', () => `<style>\n${css}\n</style>`)
  .replace('<script type="module" src="app.js"></script>', '')
  .replace('，或<a href="database/blacklist.json">直接打开数据库</a>', '')
  .replace('</body>', () => `<script>\n(async () => {\n${code.replaceAll(/<\/script/gi, '<\\/script')}\n})();\n</script>\n</body>`);
await writeFile(output, html);
console.log(`已导出独立网页，内含 ${paths.size} 张存档截图。`);
