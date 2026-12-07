import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { isAiHeroImage, rejectAiPricedImage } from './ai-hero-guard.mjs';

const assets = JSON.parse(readFileSync(new URL('../data/hero-assets.json', import.meta.url), 'utf8'));

test('una pieza IA con precio rompe el build', () => {
	assert.throws(() => rejectAiPricedImage({ src: '/_astro/torta.abc123.avif' }, 'Desde $55', assets));
	assert.throws(() => rejectAiPricedImage({ src: '/src/assets/hero/pan-360.webp' }, 'Desde $12', assets));
	assert.throws(() => rejectAiPricedImage({ ai: true, src: '/fotos/real.jpg' }, '$10', assets));
});

test('el logo con precio y la pieza IA sin precio pasan', () => {
	assert.doesNotThrow(() => rejectAiPricedImage({ src: '/_astro/dg-logo.hash.jpg' }, 'Desde $55', assets));
	assert.doesNotThrow(() => rejectAiPricedImage({ src: '/src/assets/hero/torta.avif' }, '', assets));
	assert.equal(isAiHeroImage({ src: '/galeria/company-span.avif' }, assets), false);
});

test('si ninguna pieza es IA, el nombre del archivo ya no bloquea', () => {
	const reales = assets.map((asset) => ({ ...asset, ai: false }));
	assert.doesNotThrow(() => rejectAiPricedImage({ src: '/_astro/torta.abc.avif' }, 'Desde $55', reales));
});
