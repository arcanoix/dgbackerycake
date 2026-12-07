/**
 * Las piezas con ai:true del manifiesto del hero no pueden ilustrar
 * una tarjeta que muestre precio. El componente de tarjeta lo llama en el build.
 */

export function imageSource(image) {
	if (typeof image === 'string') return image;
	if (image && typeof image === 'object' && typeof image.src === 'string') return image.src;
	return '';
}

export function isAiHeroSource(src, assets) {
	if (!src) return false;
	const ids = assets.filter((asset) => asset.ai).map((asset) => asset.id);
	if (ids.length === 0) return false;
	const re = new RegExp(
		`(?:^|/)(?:${ids.join('|')})(?:-\\d+)?(?:\\.[A-Za-z0-9_-]+)?\\.(?:avif|webp|png|jpe?g)(?:$|[?#])`,
		'i'
	);
	return re.test(src);
}

export function isAiHeroImage(image, assets) {
	if (image && typeof image === 'object' && image.ai === true) return true;
	return isAiHeroSource(imageSource(image), assets);
}

export function rejectAiPricedImage(image, price, assets) {
	if (price == null || String(price).trim() === '') return;
	if (!isAiHeroImage(image, assets)) return;
	const src = imageSource(image) || '(ai:true)';
	throw new Error(
		`Imagen IA (${src}) no puede usarse en una tarjeta de producto con precio. ` +
			'Quítala de la tarjeta o marca ai:false en src/data/hero-assets.json cuando sea una foto real.'
	);
}
