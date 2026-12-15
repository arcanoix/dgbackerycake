import type { Recipe } from './recipes';
import { categoryLabel, ingredientLine, isoDuration, totalMinutes } from './recipes';
import { SITE } from '../data/site';

export function recipeJsonLd(recipe: Recipe, pageUrl: string, imageUrls: string[]) {
	const data = recipe.data;
	const ingredients = data.ingredients.flatMap((group) => group.items.map(ingredientLine));
	const instructions = data.steps.map((step, index) => ({
		'@type': 'HowToStep',
		position: index + 1,
		name: step.title || `Paso ${index + 1}`,
		text: step.text,
		url: `${pageUrl}#paso-${index + 1}`,
	}));

	return {
		'@context': 'https://schema.org/',
		'@type': 'Recipe',
		'@id': `${pageUrl}#recipe`,
		name: data.title,
		description: data.description,
		...(imageUrls.length ? { image: imageUrls } : {}),
		author: {
			'@type': 'Organization',
			name: data.authorName || SITE.name,
			url: SITE.url,
		},
		publisher: {
			'@type': 'Organization',
			name: data.authorName || SITE.name,
			url: SITE.url,
		},
		datePublished: data.pubDate.toISOString().slice(0, 10),
		dateModified: (data.updatedDate ?? data.pubDate).toISOString().slice(0, 10),
		recipeCategory: categoryLabel(data.category),
		...(data.cuisine ? { recipeCuisine: data.cuisine } : {}),
		...(data.tags.length ? { keywords: data.tags.join(', ') } : {}),
		...(isoDuration(data.prepTime) ? { prepTime: isoDuration(data.prepTime) } : {}),
		...(isoDuration(data.cookTime) ? { cookTime: isoDuration(data.cookTime) } : {}),
		...(isoDuration(totalMinutes(data)) ? { totalTime: isoDuration(totalMinutes(data)) } : {}),
		...(data.servingsLabel || data.servings
			? { recipeYield: data.servingsLabel || `${data.servings} porciones` }
			: {}),
		...(ingredients.length ? { recipeIngredient: ingredients } : {}),
		...(instructions.length ? { recipeInstructions: instructions } : {}),
	};
}
