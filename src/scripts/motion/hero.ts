import { isSaveData, motionAllowed } from './guards';
import { bindSceneProgress } from './scene';

/**
 * Parallax del hero. La entrada es CSS. Aquí solo se escribe --p.
 * saveData / 2g: se quitan las 5 capas decorativas y no hay recorrido.
 */
export function mountHero(scene: HTMLElement): void {
	const root = scene.querySelector<HTMLElement>('[data-dg-hero]');
	if (!root || root.dataset.bound === '1') return;
	root.dataset.bound = '1';

	const save = document.documentElement.classList.contains('dg-save-data') || isSaveData();
	if (save) {
		root.querySelectorAll('.dg-layer:not(.l-torta)').forEach((node) => node.remove());
		root.style.setProperty('--p', '0');
		return;
	}

	let limit = 0;
	const measure = () => {
		const mobile = window.innerWidth <= 767;
		const height = root.offsetHeight;
		limit = Math.min(height * (mobile ? 0.55 : 0.6), mobile ? 480 : 520);
	};
	measure();

	const resize = new ResizeObserver(() => measure());
	resize.observe(root);

	bindSceneProgress({
		root,
		range: () => limit,
		enabled: () => motionAllowed(),
	});

	window.addEventListener('resize', () => measure(), { passive: true });
}
