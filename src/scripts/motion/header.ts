/**
 * Respaldo del header cuando no hay CSS scroll-driven, o cuando el dispositivo
 * va en modo ligero (ahí la animación de scroll se apaga y el estado cambia al instante).
 * El menú es un disclosure: no atrapa el foco ni bloquea el scroll.
 * El clic del botón burbujea hasta trackEvent en el layout (no se llama a gtag desde aquí).
 */

export function mountHeader(scene: HTMLElement): void {
	const header = scene.querySelector<HTMLElement>('#site-header');
	const sentinel = scene.querySelector<HTMLElement>('#dg-header-sentinel');
	const btn = scene.querySelector<HTMLButtonElement>('#menu-btn');
	const panel = scene.querySelector<HTMLElement>('#menu-panel');
	if (!header || header.dataset.bound === '1') return;
	header.dataset.bound = '1';

	const scrollDriven = CSS.supports('animation-timeline', 'scroll()');
	const lite = document.documentElement.classList.contains('dg-lite');
	let away = false;

	if (sentinel && (!scrollDriven || lite)) {
		new IntersectionObserver(([entry]) => {
			away = !entry.isIntersecting;
			if (header.classList.contains('is-menu-open')) return;
			header.classList.toggle('is-compact', away);
		}).observe(sentinel);
	}

	if (!btn || !panel) return;

	const setOpen = (open: boolean) => {
		panel.classList.toggle('is-open', open);
		header.classList.toggle('is-menu-open', open);
		if (open) header.classList.add('is-compact');
		else if (!scrollDriven || lite) header.classList.toggle('is-compact', away);
		else header.classList.remove('is-compact');
		btn.setAttribute('aria-expanded', open ? 'true' : 'false');
		btn.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
	};

	btn.addEventListener('click', () => setOpen(!panel.classList.contains('is-open')));
	panel.addEventListener('click', (event) => {
		const target = event.target;
		if (target instanceof Element && target.closest('a')) setOpen(false);
	});
	window.addEventListener('keydown', (event) => {
		if (event.key !== 'Escape' || !panel.classList.contains('is-open')) return;
		setOpen(false);
		btn.focus();
	});
}
