import { getCollection, type CollectionEntry } from 'astro:content';

export const CATEGORIES = [
	{ id: 'tortas', label: 'Tortas' },
	{ id: 'pan', label: 'Pan' },
	{ id: 'pasteles', label: 'Pasteles y cupcakes' },
	{ id: 'postres', label: 'Postres' },
] as const;

export type RecipeCategory = (typeof CATEGORIES)[number]['id'];
export type Recipe = CollectionEntry<'recetario'>;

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
