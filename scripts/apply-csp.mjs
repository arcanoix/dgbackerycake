/**
 * Recalcula los sha256 de scripts y estilos en línea del build
 * y escribe vercel.json. Hay que commitear el resultado: Vercel lee
 * vercel.json del repo, no el que el build reescriba al final.
 *
 * La política sigue el informe de Ciberseguridad (Report-Only, HSTS
 * con includeSubDomains y sin preload, sw.js en no-cache).
 * Fuentes autoalojadas: no hace falta fonts.googleapis.com ni fonts.gstatic.com.
 * Se quitó la textura de transparenttextures.com, así que tampoco va en img-src.
 */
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

function sha256(content) {
	return `'sha256-${createHash('sha256').update(content, 'utf8').digest('base64')}'`;
}

function collect(files) {
	const scripts = new Set();
	const styles = new Set();
	const scriptRe = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
	const styleRe = /<style\b([^>]*)>([\s\S]*?)<\/style>/gi;

	for (const file of files) {
		const html = readFileSync(file, 'utf8');
		for (const match of html.matchAll(scriptRe)) {
			const attrs = match[1];
			const body = match[2];
			if (/\bsrc\s*=/.test(attrs)) continue;
			if (/type\s*=\s*["']application\/ld\+json["']/i.test(attrs)) continue;
			if (!body.trim()) continue;
			scripts.add(sha256(body));
		}
		for (const match of html.matchAll(styleRe)) {
			const body = match[2];
			if (!body.trim()) continue;
			styles.add(sha256(body));
		}
	}

	return {
		scripts: [...scripts].sort(),
		styles: [...styles].sort(),
	};
}

const files = walk('dist');
const { scripts, styles } = collect(files);
if (scripts.length === 0) {
	console.error('No se encontraron scripts en línea. Revisa el build.');
	process.exit(1);
}

const csp = [
	"default-src 'self'",
	"base-uri 'self'",
	"object-src 'none'",
	"frame-ancestors 'none'",
	"form-action 'self'",
	`script-src 'self' ${scripts.join(' ')} https://www.googletagmanager.com https://www.google-analytics.com`,
	`style-src 'self' ${styles.join(' ')}`,
	"style-src-attr 'unsafe-inline'",
	"img-src 'self' data: https://www.google-analytics.com https://*.google-analytics.com https://www.googletagmanager.com",
	"font-src 'self'",
	"connect-src 'self' https://www.google-analytics.com https://*.google-analytics.com https://analytics.google.com https://*.analytics.google.com https://www.googletagmanager.com",
	"worker-src 'self' blob:",
	"manifest-src 'self'",
	'upgrade-insecure-requests',
].join('; ');

const vercel = {
	trailingSlash: true,
	redirects: [
		{
			source: '/sitemap.xml',
			destination: '/sitemap-index.xml',
			permanent: true,
		},
	],
	headers: [
		{
			source: '/sw.js',
			headers: [{ key: 'Cache-Control', value: 'no-cache' }],
		},
		{
			source: '/_astro/(.*)',
			headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
		},
		{
			source: '/(.*)',
			headers: [
				{ key: 'X-Content-Type-Options', value: 'nosniff' },
				{ key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
				{ key: 'X-Frame-Options', value: 'DENY' },
				{
					key: 'Permissions-Policy',
					value:
						'accelerometer=(), camera=(), geolocation=(), gyroscope=(), magnetometer=(), microphone=(), payment=(), usb=(), browsing-topics=()',
				},
				{ key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
				{ key: 'Cross-Origin-Resource-Policy', value: 'same-origin' },
				{
					key: 'Strict-Transport-Security',
					value: 'max-age=63072000; includeSubDomains',
				},
				{ key: 'Content-Security-Policy-Report-Only', value: csp },
			],
		},
	],
};

writeFileSync('vercel.json', `${JSON.stringify(vercel, null, 2)}\n`);
console.log(
	`vercel.json: ${scripts.length} script hashes, ${styles.length} style hashes`
);
