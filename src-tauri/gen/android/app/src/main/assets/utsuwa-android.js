// Se ejecuta en el WebView de Android antes que la interfaz. Aquí van los
// ajustes de Android que no necesitan editar los componentes originales.
(() => {
	// El WebView de Android no trae la Web Speech API. Esta usa el reconocedor
	// del teléfono (SpeechBridge.kt), así la voz funciona sin ninguna llave.
	const native = window.UtsuwaSpeechNative;
	if (native?.available()) {
		let sessions = 0;
		let current = null;
		window.__utsuwaSpeech = ({ id, type, text, final, code }) => {
			if (!current || current.id !== id) return;
			const recognition = current.recognition;
			if (type === 'result') {
				const result = Object.assign([{ transcript: text, confidence: 1 }], { isFinal: final });
				recognition.onresult?.({ resultIndex: 0, results: [result] });
			} else if (type === 'error') {
				recognition.onerror?.({ error: code, message: code });
			} else if (type === 'end') {
				current = null;
				recognition.onend?.();
			}
		};
		window.SpeechRecognition = class {
			lang = '';
			start() {
				const id = ++sessions;
				current = { id, recognition: this };
				native.start(id, this.lang || navigator.language);
				this.onstart?.();
			}
			stop() {
				if (current?.recognition === this) native.stop(current.id);
			}
			abort() {
				if (current?.recognition !== this) return;
				native.abort(current.id);
				current = null;
				this.onend?.();
			}
		};
	}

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
