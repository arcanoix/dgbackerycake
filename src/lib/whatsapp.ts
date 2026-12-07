import { SITE } from '../data/site';

export interface WhatsAppOptions {
	/** Ruta de la página (conservada por compatibilidad en llamadas existentes; ya no se incluye en el texto). */
	page: string;
	/** Nombre del producto, si el enlace sale de una ficha. */
	product?: string;
	/** Texto adicional, sin la línea Ref. */
	extra?: string;
}

/**
 * Mensaje prellenado sin identificadores ni datos personales.
 * La página y la campaña van en el evento, no en el texto.
 */
export function whatsappHref({ page: _page, product, extra }: WhatsAppOptions): string {
	const lines = [
		product
			? `Hola DG Bakery Cake, quiero pedir: ${product}.`
			: 'Hola DG Bakery Cake, quiero hacer un pedido.',
	];
	if (extra) lines.push(extra);
	return `https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(lines.join('\n'))}`;
}
