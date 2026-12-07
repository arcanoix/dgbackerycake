import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { categoryLabel, getPublishedRecipes, recipePath } from '../../lib/recipes';

export async function GET(context: APIContext) {
	const recipes = await getPublishedRecipes();
	return rss({
		title: 'Recetario · DGBACKERY&CAKE',
		description: 'Una receta nueva cada semana, de DGBACKERY&CAKE en Valencia.',
		site: context.site ?? 'https://www.dgbakerycake.com',
		trailingSlash: true,
		customData: '<language>es-ve</language>',
		items: recipes.map((recipe) => ({
			title: recipe.data.title,
			description: recipe.data.description,
			pubDate: recipe.data.pubDate,
			link: recipePath(recipe),
			categories: [categoryLabel(recipe.data.category)],
		})),
	});
}
