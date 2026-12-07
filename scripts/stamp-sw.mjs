import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

function walk(dir, acc = []) {
	for (const name of readdirSync(dir)) {
		const path = join(dir, name);
		if (statSync(path).isDirectory()) walk(path, acc);
		else if (name.endsWith('.html')) acc.push(path);
	}
	return acc;
}

const hash = createHash('sha256');
for (const file of walk('dist').sort()) {
	hash.update(file.replaceAll('\\', '/'));
	hash.update(readFileSync(file));
}
const id = hash.digest('hex').slice(0, 12);
const swPath = 'dist/sw.js';
const source = readFileSync(swPath, 'utf8');
if (!source.includes('__SW_BUILD_ID__')) {
	console.error('dist/sw.js no tiene el marcador __SW_BUILD_ID__');
	process.exit(1);
}
writeFileSync(swPath, source.replaceAll('__SW_BUILD_ID__', id));
console.log(`sw.js cache version ${id}`);
