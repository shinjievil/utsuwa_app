// Se ejecuta en el WebView de Android antes que la interfaz. Aquí van los
// ajustes de Android que no necesitan editar los componentes originales.
(() => {
	// El selector de archivos de Android cierra la app si el filtro solo tiene
	// extensiones que el sistema no conoce, como ".vrm" o ".vrma". Sin filtro se
	// ven todos los archivos y la interfaz valida el elegido.
	document.addEventListener(
		'click',
		(event) => {
			const input = event.target;
			if (!(input instanceof HTMLInputElement) || input.type !== 'file') return;
			if (input.accept.split(',').some((type) => type.trim().startsWith('.'))) {
				input.removeAttribute('accept');
			}
		},
		true
	);

	// Funciones de escritorio que en el teléfono no hacen nada: la ventana
	// flotante y el buscador de actualizaciones (apunta a los instaladores de PC).
	const css = `
		.top-right-buttons .button-row > .btn-primary.btn-icon,
		.hero-meta > button,
		.hero > .update-status { display: none !important; }
	`;
	const sheet = new CSSStyleSheet();
	sheet.replaceSync(css);
	document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
})();
