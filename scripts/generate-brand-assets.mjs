/**
 * Genera og-image.jpg (1200×630), los PNG del manifest, los favicon
 * y el logo redondeado del header a partir del logo de marca.
 * Uso: node scripts/generate-brand-assets.mjs
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';

const logoPath = 'src/assets/image/dg-logo.jpg';
const cream = '#fff8ef';
const coral = '#ff6666';
const peach = '#ffcc99';
const ink = '#1e1b13';
const coralText = '#b42318';
/** Radio proporcional (~20% del lado), dentro del rango 18–22%. */
const FAVICON_RADIUS_RATIO = 0.2;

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

async function roundedEmblem(size, radiusRatio = FAVICON_RADIUS_RATIO) {
	const emblem = await sharp(logoPath)
		.resize(size, size, { fit: 'cover' })
		.ensureAlpha()
		.png()
		.toBuffer();
	const radius = size * radiusRatio;
	const mask = Buffer.from(
		`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><rect width="${size}" height="${size}" rx="${radius}" ry="${radius}" fill="#fff"/></svg>`
	);
	const rounded = await sharp(emblem)
		.composite([{ input: mask, blend: 'dest-in' }])
		.ensureAlpha()
		.raw()
		.toBuffer({ resolveWithObject: true });
	for (let i = 3; i < rounded.data.length; i += 4) {
		if (rounded.data[i] < 8) rounded.data[i] = 0;
	}
	return sharp(rounded.data, {
		raw: { width: rounded.info.width, height: rounded.info.height, channels: 4 },
	})
		.png()
		.toBuffer();
}

function icoFromPngs(pngs) {
	const count = pngs.length;
	const header = Buffer.alloc(6);
	header.writeUInt16LE(0, 0);
	header.writeUInt16LE(1, 2);
	header.writeUInt16LE(count, 4);
	let offset = 6 + 16 * count;
	const entries = [];
	for (const { size, buffer } of pngs) {
		const entry = Buffer.alloc(16);
		entry.writeUInt8(size >= 256 ? 0 : size, 0);
		entry.writeUInt8(size >= 256 ? 0 : size, 1);
		entry.writeUInt8(0, 2);
		entry.writeUInt8(0, 3);
		entry.writeUInt16LE(1, 4);
		entry.writeUInt16LE(32, 6);
		entry.writeUInt32LE(buffer.length, 8);
		entry.writeUInt32LE(offset, 12);
		entries.push(entry);
		offset += buffer.length;
	}
	return Buffer.concat([header, ...entries, ...pngs.map((png) => png.buffer)]);
}

const favicon16 = await roundedEmblem(16);
const favicon32 = await roundedEmblem(32);
const favicon48 = await roundedEmblem(48);
const favicon192 = await roundedEmblem(192);
await sharp(favicon32).toFile('public/favicon-32x32.png');
await sharp(favicon48).toFile('public/favicon-48x48.png');
await sharp(favicon192).toFile('public/favicon-192x192.png');
await sharp(await roundedEmblem(160)).toFile('public/logo-header.png');
writeFileSync(
	'public/favicon.ico',
	icoFromPngs([
		{ size: 16, buffer: favicon16 },
		{ size: 32, buffer: favicon32 },
		{ size: 48, buffer: favicon48 },
	])
);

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
