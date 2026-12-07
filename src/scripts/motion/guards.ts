/**
 * Compuerta compartida por el header, el hero y las escenas de la Fase 2.
 * El primer pantallazo la deja en <html> (dg-lite / dg-save-data) para que el CSS
 * no espere a este módulo.
 */

interface NetInfo {
	saveData?: boolean;
	effectiveType?: string;
}

function connection(): NetInfo | undefined {
	return (navigator as Navigator & { connection?: NetInfo }).connection;
}

export function prefersReducedMotion(): boolean {
	return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function isSaveData(): boolean {
	const net = connection();
	if (!net) return false;
	return Boolean(net.saveData) || net.effectiveType === '2g' || net.effectiveType === 'slow-2g';
}

/** Memoria < 4 GB o ≤ 4 núcleos, solo cuando el navegador lo expone. */
export function isLowDevice(): boolean {
	const nav = navigator as Navigator & { deviceMemory?: number };
	if (typeof nav.deviceMemory === 'number' && nav.deviceMemory < 4) return true;
	if (typeof navigator.hardwareConcurrency === 'number' && navigator.hardwareConcurrency <= 4) return true;
	return false;
}

export function motionAllowed(): boolean {
	const root = document.documentElement;
	if (root.classList.contains('dg-lite')) return false;
	if (prefersReducedMotion()) return false;
	if (isSaveData()) return false;
	if (isLowDevice()) return false;
	return true;
}
