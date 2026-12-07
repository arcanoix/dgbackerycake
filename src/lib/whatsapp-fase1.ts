/**
 * URLs de la Fase 1. El texto plano, antes de codificar, es el de SPEC §4.
 * Estas cadenas son las de la spec; el test comprueba que encodeURIComponent no se desvíe.
 */
const SPEC_URLS = {
	hero: 'https://wa.me/584128477968?text=Hola%2C%20quiero%20hacer%20un%20pedido%20en%20DG%20Bakery%20Cake.%20Mi%20entrega%20ser%C3%ADa%20en%20Valencia%2C%20Carabobo.%0ARef%3A%20hero-fase1',
	header:
		'https://wa.me/584128477968?text=Hola%2C%20quiero%20hacer%20un%20pedido%20en%20DG%20Bakery%20Cake.%20Mi%20entrega%20ser%C3%ADa%20en%20Valencia%2C%20Carabobo.%0ARef%3A%20header-fase1',
	menu: 'https://wa.me/584128477968?text=Hola%2C%20quiero%20hacer%20un%20pedido%20en%20DG%20Bakery%20Cake.%20Mi%20entrega%20ser%C3%ADa%20en%20Valencia%2C%20Carabobo.%0ARef%3A%20menu-fase1',
	float:
		'https://wa.me/584128477968?text=Hola%2C%20quiero%20hacer%20un%20pedido%20en%20DG%20Bakery%20Cake.%20Mi%20entrega%20ser%C3%ADa%20en%20Valencia%2C%20Carabobo.%0ARef%3A%20flotante-fase1',
} as const;

export type Fase1Ref = keyof typeof SPEC_URLS;

export const FASE1_WA: Record<Fase1Ref, string> = SPEC_URLS;

export const FASE1_REF: Record<Fase1Ref, string> = {
	hero: 'hero-fase1',
	header: 'header-fase1',
	menu: 'menu-fase1',
	float: 'flotante-fase1',
};

export function fase1WhatsappHref(ref: Fase1Ref): string {
	const text = `Hola, quiero hacer un pedido en DG Bakery Cake. Mi entrega sería en Valencia, Carabobo.\nRef: ${FASE1_REF[ref]}`;
	const built = `https://wa.me/584128477968?text=${encodeURIComponent(text)}`;
	if (built !== SPEC_URLS[ref]) {
		throw new Error(`La URL de WhatsApp (${ref}) no coincide con SPEC §4.`);
	}
	return SPEC_URLS[ref];
}
