import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const ingredient = z.object({
	qty: z.string().optional(),
	unit: z.string().optional(),
	name: z.string().min(1),
	note: z.string().optional(),
});

const recetario = defineCollection({
	loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/recetario' }),
	schema: ({ image }) =>
		z
			.object({
				title: z.string().min(1).max(120),
				description: z.string().min(1).max(300),
				seoTitle: z.string().min(1).max(70).optional(),
				photoCredit: z.string().optional(),
				authorName: z.string().optional(),
				/** El cuerpo ya trae ingredientes y pasos con el texto aprobado. */
				fullArticle: z.boolean().default(false),
				pubDate: z.coerce.date(),
				updatedDate: z.coerce.date().optional(),
				draft: z.boolean().default(true),
				featured: z.boolean().default(false),
				category: z.enum(['tortas', 'pan', 'pasteles', 'postres']),
				difficulty: z.enum(['facil', 'media', 'avanzada']),
				prepTime: z.number().int().nonnegative(),
				cookTime: z.number().int().nonnegative(),
				restTime: z.number().int().nonnegative().optional(),
				/** Esperas que no entran en el tiempo de trabajo. */
				waits: z
					.array(
						z.object({
							label: z.string().min(1),
							text: z.string().min(1),
						})
					)
					.optional(),
				servings: z.number().int().nonnegative(),
				servingsLabel: z.string().optional(),
				/** Tamaño del molde, aparte de las porciones. */
				mold: z.string().optional(),
				heroImage: image().optional(),
				heroImageAlt: z.string().default('[Foto pendiente de la clienta]'),
				/**
				 * Recorte del hero, índice, tarjetas y OG/JSON-LD.
				 * El default `top` conserva el encuadre actual de las recetas ya publicadas.
				 */
				heroFocus: z.enum(['top', 'center', 'bottom']).default('top'),
				/** Nota breve bajo la foto (p. ej. imagen referencial temporal). */
				photoNote: z.string().optional(),
				ingredients: z
					.array(
						z.object({
							group: z.string().optional(),
							items: z.array(ingredient).min(1),
						})
					)
					.default([]),
				steps: z
					.array(
						z.object({
							title: z.string().optional(),
							text: z.string().min(1),
							/** Otra vía del paso anterior, no un paso que se suma. */
							alternativeToPrevious: z.boolean().default(false),
						})
					)
					.default([]),
				tips: z.array(z.string()).optional(),
				orderable: z.boolean().default(false),
				relatedProduct: z.string().optional(),
				tags: z.array(z.string()).default([]),
				cuisine: z.string().optional(),
			})
			.superRefine((data, ctx) => {
				if (data.draft) return;
				if (data.servings < 1) {
					ctx.addIssue({
						code: z.ZodIssueCode.custom,
						message: 'Una receta publicada necesita el número de porciones.',
						path: ['servings'],
					});
				}
				if (data.ingredients.length < 1) {
					ctx.addIssue({
						code: z.ZodIssueCode.custom,
						message: 'Una receta publicada necesita ingredientes.',
						path: ['ingredients'],
					});
				}
				if (data.steps.length < 1) {
					ctx.addIssue({
						code: z.ZodIssueCode.custom,
						message: 'Una receta publicada necesita pasos.',
						path: ['steps'],
					});
				}
				if (!data.heroImage) {
					ctx.addIssue({
						code: z.ZodIssueCode.custom,
						message: 'Una receta publicada necesita foto.',
						path: ['heroImage'],
					});
				}
			}),
});

export const collections = { recetario };
