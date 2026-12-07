import { SITE } from '../data/site';

export interface WhatsAppOptions {
	/** Ruta de la página, por ejemplo `/productos/`. Se envía como `Ref:`. */
	page: string;
	/** Nombre del producto, si el enlace sale de una ficha. */
	product?: string;
	/** Texto adicional, sin la línea Ref. */
	extra?: string;
}

/**
 * Enlace wa.me con el producto (cuando aplica) y `Ref: <página>`.
 * El número es el que ya publica el sitio.
 */
export function whatsappHref({ page, product, extra }: WhatsAppOptions): string {
	const ref = page.startsWith('/') ? page : `/${page}`;
	const lines = [
		product
			? `Hola DG Bakery Cake, quiero pedir: ${product}.`
			: 'Hola DG Bakery Cake, quiero hacer un pedido.',
	];
	if (extra) lines.push(extra);
	lines.push(`Ref: ${ref}`);
	return `https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(lines.join('\n'))}`;
}
