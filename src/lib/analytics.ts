/**
 * Eventos de contacto. La spec está en eventos-contacto:
 * un `click_whatsapp` por enlace a WhatsApp, y `generate_lead`
 * solo al enviar el formulario de /contacto/.
 *
 * Partytown clona `dataLayer.push` con `for...in`. gtag.js solo
 * ejecuta el comando si el valor tiene `callee` propio. El objeto
 * `arguments` pierde `callee` y `length` (no son enumerables) y un
 * Array no es un comando. El stub de Layout.astro empuja la misma
 * forma que `pushGtagCommand`.
 */

export const GA_MEASUREMENT_ID = 'G-4HDKR04H89';

/** Hosts de producción. El stub de Layout.astro usa la misma lista. */
export const GA_PRODUCTION_HOSTS = ['www.dgbakerycake.com', 'dgbakerycake.com'] as const;

export const INTERNAL_COOKIE = 'gh_internal';

export function isGaProductionHost(
	hostname = typeof location !== 'undefined' ? location.hostname : '',
): boolean {
	return (GA_PRODUCTION_HOSTS as readonly string[]).includes(hostname);
}

export const CAMPAIGN_STORAGE_KEY = 'dg_campaign';

const NONE_CAMPAIGN = '(none)';

/** Ubicación del markup → placement de la spec. `header_movil` es el botón del menú. */
const PLACEMENTS: Record<string, string> = {
	header: 'header',
	header_movil: 'header_menu_movil',
	header_menu_movil: 'header_menu_movil',
	flotante: 'flotante',
	footer: 'footer',
	tarjeta: 'tarjeta',
	home_cierre: 'home_cierre',
	hero: 'hero',
	productos_cierre: 'productos_cierre',
	galeria_cierre: 'galeria_cierre',
	contacto_metodo: 'contacto_metodo',
	contacto_texto: 'contacto_texto',
	recetario_vacio: 'recetario_vacio',
	recetario_suscripcion: 'recetario_suscripcion',
	receta_producto: 'receta_producto',
	receta_articulo: 'receta_articulo',
	receta_sticky: 'receta_sticky',
	receta_destacada: 'receta_destacada',
	'404': '404',
};

/**
 * Título visible → id fijo del catálogo. Lo que no está aquí no se envía:
 * el parámetro product no acepta texto libre.
 */
const CATALOG: Record<string, string> = {
	'Torta Royale de Chocolate': 'torta-royale',
	'Pan Rustique de Masa Madre': 'pan-rustique',
	'Cupcakes de Terciopelo': 'cupcakes-terciopelo',
	'Torta de Chocolate Premium': 'torta-chocolate-premium',
	'Torta de Vainilla Clásica': 'torta-vainilla-clasica',
	'Torta Red Velvet': 'torta-red-velvet',
	'Torta de Zanahoria': 'torta-zanahoria',
	'Torta Tres Leches': 'torta-tres-leches',
	'Torta Temática Infantil': 'torta-tematica-infantil',
	'Pan de Masa Madre': 'pan-masa-madre',
	'Pan Integral': 'pan-integral',
	'Baguette Francesa': 'baguette-francesa',
	'Pan de Centeno': 'pan-centeno',
	'Pan de Ajo': 'pan-ajo',
	Focaccia: 'focaccia',
	'Cupcakes Gourmet': 'cupcakes-gourmet',
	'Mini Cheesecakes': 'mini-cheesecakes',
	'Brownies Premium': 'brownies-premium',
	'Macarons Franceses': 'macarons-franceses',
	'Tartaletas de Frutas': 'tartaletas-frutas',
	'Alfajores Artesanales': 'alfajores-artesanales',
	'Tiramisú Clásico': 'tiramisu-clasico',
	'Pie de Limón': 'pie-limon',
	'Mousse de Chocolate': 'mousse-chocolate',
	'Flan de Caramelo': 'flan-caramelo',
	Pavlova: 'pavlova',
	'Crème Brûlée': 'creme-brulee',
};

const CATALOG_IDS = new Set(Object.values(CATALOG));

const SAME_TAB_TIMEOUT_MS = 300;

declare global {
	interface Window {
		dataLayer: unknown[];
		gtag?: (...args: unknown[]) => void;
	}
}

export function pushGtagCommand(command: unknown[]): void {
	if (!isGaProductionHost()) return;
	const cmd: Record<string | number, unknown> = {
		length: command.length,
		callee: 0,
	};
	for (let i = 0; i < command.length; i++) cmd[i] = command[i];
	window.dataLayer = window.dataLayer || [];
	window.dataLayer.push(cmd);
}

export function catalogProduct(value: string | null | undefined): string | undefined {
	const raw = (value || '').trim();
	if (!raw) return undefined;
	if (CATALOG[raw]) return CATALOG[raw];
	if (CATALOG_IDS.has(raw)) return raw;
	return undefined;
}

export function placementFromLocation(location: string | null | undefined): string | undefined {
	if (!location) return undefined;
	return PLACEMENTS[location];
}

export function readCampaign(): string {
	try {
		const stored = sessionStorage.getItem(CAMPAIGN_STORAGE_KEY);
		if (stored && (/^[A-Za-z0-9._~-]{1,80}$/.test(stored) || stored === NONE_CAMPAIGN)) {
			return stored;
		}
	} catch {
		/* sessionStorage no disponible */
	}
	return NONE_CAMPAIGN;
}

export type ClickParams = {
	placement: string;
	intent: 'pedido';
	page_path: string;
	campaign: string;
	product?: string;
	transport_type: 'beacon';
	event_callback?: () => void;
};

export function clickParamsFromLink(link: Element, onSent?: () => void): ClickParams | undefined {
	const placement = placementFromLocation(link.getAttribute('data-wa-location'));
	if (!placement) return undefined;
	const params: ClickParams = {
		placement,
		intent: 'pedido',
		page_path: window.location.pathname,
		campaign: readCampaign(),
		transport_type: 'beacon',
	};
	const product = catalogProduct(link.getAttribute('data-wa-product'));
	if (product) params.product = product;
	if (onSent) params.event_callback = onSent;
	return params;
}

export function trackClickWhatsapp(params: ClickParams): void {
	pushGtagCommand(['event', 'click_whatsapp', params]);
}

/** Solo el envío del formulario. Sin asunto, nombre, teléfono ni mensaje. */
export function trackFormLead(): void {
	pushGtagCommand([
		'event',
		'generate_lead',
		{
			placement: 'contacto_form',
			lead_source: 'formulario',
			transport_type: 'beacon',
		},
	]);
}

function openWhatsapp(link: HTMLAnchorElement): void {
	if (link.target === '_blank') {
		window.open(link.href, '_blank', 'noopener,noreferrer');
		return;
	}
	window.location.assign(link.href);
}

export function bindWhatsAppClicks(): void {
	document.addEventListener(
		'click',
		(event) => {
			const target = event.target;
			if (!(target instanceof Element)) return;
			const link = target.closest('a[data-wa-location]');
			if (!(link instanceof HTMLAnchorElement)) return;
			if (!placementFromLocation(link.getAttribute('data-wa-location'))) return;

			event.preventDefault();
			event.stopPropagation();

			const sameTab = link.target !== '_blank';
			let left = false;
			const go = () => {
				if (left) return;
				left = true;
				openWhatsapp(link);
			};

			const params = clickParamsFromLink(link, sameTab ? go : undefined);
			if (!params) return;
			trackClickWhatsapp(params);
			if (sameTab) window.setTimeout(go, SAME_TAB_TIMEOUT_MS);
			else go();
		},
		true,
	);
}
