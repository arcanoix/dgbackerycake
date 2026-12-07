/**
 * Datos públicos del sitio. La calle no está: no se inventa.
 * Valencia / Carabobo / VE los confirmó Gustavo para el JSON-LD.
 */

export const SHOW_TESTIMONIALS = false;

/**
 * Las cifras de /nosotros (5+ años, 500+ pedidos, 100% clientes felices)
 * no se pudieron verificar. Quedan ocultas hasta que la clienta las confirme.
 */
export const SHOW_UNVERIFIED_STATS = false;

/** Fecha de esta revisión de contenido. El sitemap la usa como lastmod. */
export const SITE_UPDATED = '2026-12-07';

export const SITE = {
	name: 'DGBACKERY&CAKE',
	url: 'https://www.dgbakerycake.com',
	locale: 'es_VE',
	email: 'dgbakerycake@gmail.com',
	telephone: '+58-412-8477968',
	telephoneDisplay: '+58 412-8477968',
	whatsapp: '584128477968',
	/**
	 * La portada publicaba priceRange "$" y el resto "$$".
	 * Se unifica al valor más bajo para no afirmar un rango mayor.
	 */
	priceRange: '$',
	description:
		'Tortas personalizadas, pan artesanal y repostería de calidad. Hacemos realidad tus momentos especiales con sabor y dedicación.',
	image: 'https://www.dgbakerycake.com/og-image.jpg',
	logo: 'https://www.dgbakerycake.com/icons/icon-512.png',
	sameAs: [
		'https://www.instagram.com/dgbackerycake',
		'https://www.facebook.com/profile.php?id=100090394729895',
		'https://www.tiktok.com/@dgbackerycake',
	],
} as const;

const openingHours = [
	{
		'@type': 'OpeningHoursSpecification',
		dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
		opens: '08:00',
		closes: '18:00',
	},
	{
		'@type': 'OpeningHoursSpecification',
		dayOfWeek: 'Saturday',
		opens: '09:00',
		closes: '17:00',
	},
];

export function bakeryJsonLd() {
	return {
		'@context': 'https://schema.org',
		'@type': 'Bakery',
		'@id': `${SITE.url}/#bakery`,
		name: SITE.name,
		description: SITE.description,
		url: SITE.url,
		telephone: SITE.telephone,
		email: SITE.email,
		image: SITE.image,
		logo: SITE.logo,
		priceRange: SITE.priceRange,
		address: {
			'@type': 'PostalAddress',
			addressLocality: 'Valencia',
			addressRegion: 'Carabobo',
			addressCountry: 'VE',
		},
		openingHoursSpecification: openingHours,
		sameAs: [...SITE.sameAs],
	};
}

/** WebSite sin SearchAction: /productos no tiene buscador. */
export function websiteJsonLd() {
	return {
		'@context': 'https://schema.org',
		'@type': 'WebSite',
		'@id': `${SITE.url}/#website`,
		name: SITE.name,
		url: SITE.url,
		inLanguage: 'es-VE',
		publisher: { '@id': `${SITE.url}/#bakery` },
	};
}
