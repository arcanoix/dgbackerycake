/**
 * Genera og-image.jpg (1200×630) y los PNG del manifest
 * a partir del logo y los colores de marca que ya están en el repo.
 * Uso: node scripts/generate-brand-assets.mjs
 */
import { mkdirSync } from 'node:fs';
import sharp from 'sharp';

const logoPath = 'src/assets/image/dg-logo.jpg';
const cream = '#fff8ef';
const coral = '#ff6666';
const peach = '#ffcc99';
const ink = '#1e1b13';
const coralText = '#b42318';

mkdirSync('public/icons', { recursive: true });

async function squareIcon(size, paddingRatio, out) {
	const inner = Math.round(size * (1 - paddingRatio * 2));
	const resized = await sharp(logoPath)
		.resize(inner, inner, { fit: 'contain', background: cream })
		.png()
		.toBuffer();
	await sharp({
		create: {
			width: size,
			height: size,
			channels: 3,
			background: cream,
		},
	})
		.composite([{ input: resized, gravity: 'centre' }])
		.png()
		.toFile(out);
}

await squareIcon(192, 0.1, 'public/icons/icon-192.png');
await squareIcon(512, 0.1, 'public/icons/icon-512.png');
await squareIcon(512, 0.22, 'public/icons/icon-maskable-512.png');

const logo = await sharp(logoPath)
	.resize(340, 340, { fit: 'contain', background: cream })
	.png()
	.toBuffer();

const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg width="1200" height="630" viewBox="0 0 1200 630" xmlns="http://www.w3.org/2000/svg">
  <rect width="1200" height="630" fill="${cream}"/>
  <rect width="18" height="630" fill="${coral}"/>
  <rect x="18" y="0" width="14" height="630" fill="${peach}"/>
  <text x="470" y="250" font-family="Liberation Serif, Times New Roman, serif" font-size="64" font-weight="700" fill="${ink}">DGBACKERY&amp;CAKE</text>
  <text x="470" y="320" font-family="Liberation Sans, Arial, sans-serif" font-size="32" fill="${coralText}">Repostería artesanal y pan fresco</text>
  <text x="470" y="390" font-family="Liberation Sans, Arial, sans-serif" font-size="26" fill="#50453b">Valencia, Carabobo</text>
</svg>`;

await sharp(Buffer.from(svg))
	.composite([{ input: logo, left: 90, top: 145 }])
	.jpeg({ quality: 82, mozjpeg: true })
	.toFile('public/og-image.jpg');

const meta = await sharp('public/og-image.jpg').metadata();
console.log(`og-image.jpg ${meta.width}x${meta.height} ${meta.format} ${meta.size} bytes`);
