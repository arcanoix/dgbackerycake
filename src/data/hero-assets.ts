import { heroAlt, heroManifest, type HeroAsset } from './hero-meta';

import pan360a from '../assets/hero/pan-360.avif?url';
import pan480a from '../assets/hero/pan-480.avif?url';
import panA from '../assets/hero/pan.avif?url';
import pan360w from '../assets/hero/pan-360.webp?url';
import pan480w from '../assets/hero/pan-480.webp?url';
import panW from '../assets/hero/pan.webp?url';

import avena360a from '../assets/hero/avena-360.avif?url';
import avena480a from '../assets/hero/avena-480.avif?url';
import avenaA from '../assets/hero/avena.avif?url';
import avena360w from '../assets/hero/avena-360.webp?url';
import avena480w from '../assets/hero/avena-480.webp?url';
import avenaW from '../assets/hero/avena.webp?url';

import torta360a from '../assets/hero/torta-360.avif?url';
import torta480a from '../assets/hero/torta-480.avif?url';
import tortaA from '../assets/hero/torta.avif?url';
import torta360w from '../assets/hero/torta-360.webp?url';
import torta480w from '../assets/hero/torta-480.webp?url';
import tortaW from '../assets/hero/torta.webp?url';

import fresa360a from '../assets/hero/fresa-360.avif?url';
import fresa480a from '../assets/hero/fresa-480.avif?url';
import fresaA from '../assets/hero/fresa.avif?url';
import fresa360w from '../assets/hero/fresa-360.webp?url';
import fresa480w from '../assets/hero/fresa-480.webp?url';
import fresaW from '../assets/hero/fresa.webp?url';

import galleta360a from '../assets/hero/galleta-360.avif?url';
import galleta480a from '../assets/hero/galleta-480.avif?url';
import galletaA from '../assets/hero/galleta.avif?url';
import galleta360w from '../assets/hero/galleta-360.webp?url';
import galleta480w from '../assets/hero/galleta-480.webp?url';
import galletaW from '../assets/hero/galleta.webp?url';

import aguacate360a from '../assets/hero/aguacate-360.avif?url';
import aguacate480a from '../assets/hero/aguacate-480.avif?url';
import aguacateA from '../assets/hero/aguacate.avif?url';
import aguacate360w from '../assets/hero/aguacate-360.webp?url';
import aguacate480w from '../assets/hero/aguacate-480.webp?url';
import aguacateW from '../assets/hero/aguacate.webp?url';

export interface HeroSource {
	url: string;
	w: number;
}

export interface HeroLayer extends HeroAsset {
	altText: string;
	avif: HeroSource[];
	webp: HeroSource[];
}

const files: Record<string, { avif: string[]; webp: string[] }> = {
	pan: { avif: [pan360a, pan480a, panA], webp: [pan360w, pan480w, panW] },
	avena: { avif: [avena360a, avena480a, avenaA], webp: [avena360w, avena480w, avenaW] },
	torta: { avif: [torta360a, torta480a, tortaA], webp: [torta360w, torta480w, tortaW] },
	fresa: { avif: [fresa360a, fresa480a, fresaA], webp: [fresa360w, fresa480w, fresaW] },
	galleta: { avif: [galleta360a, galleta480a, galletaA], webp: [galleta360w, galleta480w, galletaW] },
	aguacate: {
		avif: [aguacate360a, aguacate480a, aguacateA],
		webp: [aguacate360w, aguacate480w, aguacateW],
	},
};

function sources(id: string, fullWidth: number, kind: 'avif' | 'webp'): HeroSource[] {
	const widths = [360, 480, fullWidth];
	return files[id][kind].map((url, index) => ({ url, w: widths[index] }));
}

export function srcset(list: HeroSource[]): string {
	return list.map((item) => `${item.url} ${item.w}w`).join(', ');
}

/** Orden del DOM: de atrás hacia delante. Las posiciones viven en fase1.css. */
export const heroLayers: HeroLayer[] = heroManifest.map((asset) => ({
	...asset,
	altText: heroAlt(asset),
	avif: sources(asset.id, asset.width, 'avif'),
	webp: sources(asset.id, asset.width, 'webp'),
}));

const torta = heroLayers.find((layer) => layer.lcp);
if (!torta) throw new Error('El manifiesto del hero no tiene la capa LCP (torta).');

export const tortaPreload = {
	srcset: srcset(torta.avif),
	sizes: torta.sizes,
};
