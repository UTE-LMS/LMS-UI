import { copyFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

const target = resolve('src/environments/environment.ts');
const example = resolve('src/environments/environment.example.ts');

if (!existsSync(target)) {
  copyFileSync(example, target);
  console.log('Created src/environments/environment.ts from environment.example.ts');
}
