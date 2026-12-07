/**
 * Define <dg-scene> y carga el módulo de cada escena al mejorarse.
 * El HTML ya es usable antes de que esto llegue.
 */
export function defineScenes(): void {
	if (customElements.get('dg-scene')) return;

	class DgScene extends HTMLElement {
		connectedCallback(): void {
			if (this.dataset.mounted === '1') return;
			this.dataset.mounted = '1';
			const name = this.dataset.scene;
			if (name === 'header') {
				void import('./header').then((mod) => mod.mountHeader(this));
			} else if (name === 'hero') {
				void import('./hero').then((mod) => mod.mountHero(this));
			}
		}
	}

	customElements.define('dg-scene', DgScene);
}
