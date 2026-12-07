import { cp, mkdir } from 'node:fs/promises';

await cp('public', 'dist', { recursive: true });
await mkdir('dist/fonts', { recursive: true });

for (const subset of ['bengali', 'latin']) {
  const file = 'noto-sans-bengali-' + subset + '-wght-normal.woff2';
  await cp('node_modules/@fontsource-variable/noto-sans-bengali/files/' + file, 'dist/fonts/' + file);
}
