/**
 * Progreso de una escena (--p en la raíz) mientras es visible.
 * Las escenas futuras (torta, pan, galletas) reutilizan esto: solo transform y opacity
 * deben leer --p. El frame no mide layout; el alto se cachea fuera.
 */
export interface SceneProgress {
	root: HTMLElement;
	/** Recorrido en px ya cacheado. No leer el DOM aquí. */
	range: () => number;
	enabled: () => boolean;
}

export function bindSceneProgress({ root, range, enabled }: SceneProgress): () => void {
	let ticking = false;
	let visible = true;
	let running = false;

	const write = () => {
		ticking = false;
		if (!running) return;
		const limit = range();
		const p = limit > 0 ? Math.min(Math.max(window.scrollY / limit, 0), 1) : 0;
		root.style.setProperty('--p', p.toFixed(4));
	};

	const onScroll = () => {
		if (!running || !visible || ticking) return;
		ticking = true;
		requestAnimationFrame(write);
	};

	const io = new IntersectionObserver(([entry]) => {
		visible = entry.isIntersecting;
		root.dataset.animating = String(running && visible);
		if (running && visible) write();
	});
	io.observe(root);

	const start = () => {
		if (running || !enabled()) return;
		running = true;
		root.dataset.animating = visible ? 'true' : 'false';
		window.addEventListener('scroll', onScroll, { passive: true });
		write();
	};

	const stop = () => {
		running = false;
		root.dataset.animating = 'false';
		window.removeEventListener('scroll', onScroll);
		root.style.setProperty('--p', '0');
	};

	const sync = () => {
		if (enabled()) start();
		else stop();
	};

	sync();

	const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
	const onReduce = () => sync();
	reduce.addEventListener('change', onReduce);

	const onHide = () => {
		if (document.hidden) stop();
		else sync();
	};
	document.addEventListener('visibilitychange', onHide);

	return () => {
		stop();
		io.disconnect();
		reduce.removeEventListener('change', onReduce);
		document.removeEventListener('visibilitychange', onHide);
	};
}
