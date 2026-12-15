import type { Recipe } from './recipes';
import { categoryLabel, ingredientLine, isoDuration, totalMinutes } from './recipes';
import { SITE } from '../data/site';

export function recipeJsonLd(recipe: Recipe, pageUrl: string, imageUrls: string[]) {
	const data = recipe.data;
	const ingredients = data.ingredients.flatMap((group) => group.items.map(ingredientLine));
	const instructions: {
		'@type': 'HowToStep';
		position: number;
		name: string;
		text: string;
		url: string;
	}[] = [];
	data.steps.forEach((step, index) => {
		const url = `${pageUrl}#paso-${index + 1}`;
		const previous = instructions[instructions.length - 1];
		if (step.alternativeToPrevious && previous) {
			previous.name = 'Elige una sola vía';
			previous.text = `Elige una sola vía, no las dos. ${previous.text} Alternativa: ${step.text}`;
			return;
		}
		instructions.push({
			'@type': 'HowToStep',
			position: instructions.length + 1,
			name: step.title || `Paso ${index + 1}`,
			text: step.text,
			url,
		});
	});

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
		...(data.servings
			? { recipeYield: `${data.servings} porciones` }
			: data.servingsLabel
				? { recipeYield: data.servingsLabel }
				: {}),
		...(ingredients.length ? { recipeIngredient: ingredients } : {}),
		...(instructions.length ? { recipeInstructions: instructions } : {}),
	};
}
