// Static build of the demo site (dist/), e.g. for GitHub Pages.
import tailwind from 'bun-plugin-tailwind';

const result = await Bun.build({
  entrypoints: ['./demo/index.html'],
  outdir: './dist',
  minify: true,
  plugins: [tailwind],
});
for (const log of result.logs) console.error(log);
if (!result.success) process.exit(1);
console.log(result.outputs.map((o) => o.path).join('\n'));
