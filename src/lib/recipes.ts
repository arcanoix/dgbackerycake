import { getCollection, type CollectionEntry } from 'astro:content';

export const CATEGORIES = [
	{ id: 'tortas', label: 'Tortas' },
	{ id: 'pan', label: 'Pan' },
	{ id: 'pasteles', label: 'Pasteles y cupcakes' },
	{ id: 'postres', label: 'Postres' },
] as const;

export type RecipeCategory = (typeof CATEGORIES)[number]['id'];
export type Recipe = CollectionEntry<'recetario'>;
export type HeroFocus = Recipe['data']['heroFocus'];

export function resolveHeroFocus(focus?: HeroFocus): HeroFocus {
	return focus ?? 'top';
}

/**
 * Recorte CSS del hero y del índice. El default `top` conserva `object-top`.
 * `bottom` usa 70 %: en esta foto vertical, `object-bottom` corta la corteza.
 */
export function heroFocusObjectClass(focus?: HeroFocus) {
	const value = resolveHeroFocus(focus);
	if (value === 'bottom') return 'object-[center_70%]';
	if (value === 'center') return 'object-center';
	return 'object-top';
}

/**
 * RecipeCard recorta al centro por defecto.
 * Solo se cambia el encuadre cuando la receta pide `center` o `bottom`.
 */
export function recipeCardObjectClass(focus?: HeroFocus) {
	const value = resolveHeroFocus(focus);
	if (value === 'bottom') return 'object-[center_70%]';
	if (value === 'center') return 'object-center';
	return '';
}

export function heroFocusSharpPosition(focus?: HeroFocus): 'north' | 'centre' | 'attention' {
	const value = resolveHeroFocus(focus);
	if (value === 'bottom') return 'attention';
	if (value === 'center') return 'centre';
	return 'north';
}

export function recipeCardSharpPosition(focus?: HeroFocus): 'centre' | 'attention' | undefined {
	const value = resolveHeroFocus(focus);
	if (value === 'bottom') return 'attention';
	if (value === 'center') return 'centre';
	return undefined;
}

/** Evita pedir anchos mayores que el archivo original. */
export function cappedImageWidths(nativeWidth: number, requested: number[]) {
	const capped = requested.filter((width) => width <= nativeWidth);
	if (!capped.includes(nativeWidth) && nativeWidth < Math.max(...requested)) {
		capped.push(nativeWidth);
	}
	return capped.length ? capped : [nativeWidth];
}

export function isLowResHero(image?: { width: number } | null) {
	return Boolean(image && image.width < 1200);
}

/**
 * Astro no agranda si hay `fit`, así que un pedido de 1200 px sobre una foto
 * más chica no recorta. Se baja el lienzo al ancho nativo y se conserva la proporción.
 */
export function coverSize(image: { width: number }, targetWidth: number, targetHeight: number) {
	const width = Math.min(targetWidth, image.width);
	const height = Math.max(1, Math.round((width * targetHeight) / targetWidth));
	return { width, height };
}

const difficultyLabels: Record<Recipe['data']['difficulty'], string> = {
	facil: 'Fácil',
	media: 'Media',
	avanzada: 'Avanzada',
};

export function categoryLabel(id: string) {
	return CATEGORIES.find((category) => category.id === id)?.label ?? id;
}

export function difficultyLabel(id: Recipe['data']['difficulty']) {
	return difficultyLabels[id];
}

export function totalMinutes(data: Recipe['data']) {
	return data.prepTime + data.cookTime + (data.restTime ?? 0);
}

export function formatMinutes(minutes: number) {
	if (!minutes) return '—';
	const hours = Math.floor(minutes / 60);
	const rest = minutes % 60;
	if (!hours) return `${rest} min`;
	if (!rest) return `${hours} h`;
	return `${hours} h ${rest} min`;
}

export function isoDuration(minutes: number | undefined) {
	if (!minutes || minutes <= 0) return undefined;
	const hours = Math.floor(minutes / 60);
	const rest = minutes % 60;
	return `PT${hours ? `${hours}H` : ''}${rest ? `${rest}M` : ''}`;
}

export function ingredientLine(item: { qty?: string; unit?: string; name: string; note?: string }) {
	return [item.qty, item.unit, item.name, item.note ? `(${item.note})` : '']
		.filter(Boolean)
		.join(' ');
}

export function isPublished(recipe: Recipe, now = new Date()) {
	return !recipe.data.draft && recipe.data.pubDate.getTime() <= now.getTime();
}

export async function getPublishedRecipes(now = new Date()) {
	const all = await getCollection('recetario');
	return all
		.filter((recipe) => isPublished(recipe, now))
		.sort((a, b) => b.data.pubDate.getTime() - a.data.pubDate.getTime());
}

/** En desarrollo también entran los borradores, para revisar la ficha. El build no los incluye. */
export async function getRecipePaths(now = new Date()) {
	const all = await getCollection('recetario');
	const visible = import.meta.env.DEV ? all : all.filter((recipe) => isPublished(recipe, now));
	return visible.sort((a, b) => b.data.pubDate.getTime() - a.data.pubDate.getTime());
}

export function recipePath(recipe: Recipe) {
	return `/recetario/${recipe.id}/`;
}
