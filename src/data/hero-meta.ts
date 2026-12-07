import manifest from './hero-assets.json';

export interface HeroAsset {
	id: string;
	ai: boolean;
	/** Texto base. El sufijo "(imagen ilustrativa)" lo añade el hero si alguna pieza sigue siendo IA. */
	alt: string;
	width: number;
	height: number;
	sizes: string;
	lcp?: boolean;
}

export const heroManifest = manifest as HeroAsset[];

/** Leyenda, sufijo de alt y hero_variant salen del mismo flag. */
export const heroHasAI = heroManifest.some((asset) => asset.ai);

export const heroVariant: 'fase1_ia' | 'fase1_real' = heroHasAI ? 'fase1_ia' : 'fase1_real';

export function heroAlt(asset: HeroAsset): string {
	if (!asset.alt) return '';
	if (!heroHasAI) return asset.alt;
	return `${asset.alt} (imagen ilustrativa)`;
}
