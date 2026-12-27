import { getLocale } from '$lib/paraglide/runtime';
import type { StoryLang } from './story';

// Kept here instead of messages/*.json so upstream updates don't conflict.
const STRINGS = {
	es: {
		mode: 'Historia', intro: 'Rol interactivo con un personaje. Parte de un ejemplo, importa una ficha o escribe la tuya.',
		import: 'Importar ficha (PNG o JSON)', description: 'Trasfondo', personality: 'Personalidad', scenario: 'Escenario',
		greeting: 'Saludo inicial', notCard: 'Ese archivo no es una ficha de personaje.', tooBig: 'El archivo supera los 10 MB.',
		ai: 'Crear por IA', aiIntro: 'Elige categorías o usa Aleatorio. Se genera con el modelo de chat del compañero actual.', idea: 'Tu idea (opcional)',
		random: 'Aleatorio', create: 'Generar', creating: 'Generando…', close: 'Cerrar',
		noModel: 'Primero configura un proveedor de chat en Ajustes > Modelo de lenguaje.', failed: 'No se pudo crear el personaje. Inténtalo de nuevo o cambia las opciones.'
	},
	en: {
		mode: 'Story', intro: 'Interactive roleplay with a character. Start from an example, import a card or write your own.',
		import: 'Import card (PNG or JSON)', description: 'Background', personality: 'Personality', scenario: 'Scenario',
		greeting: 'Opening message', notCard: 'That file is not a character card.', tooBig: 'The file is larger than 10 MB.',
		ai: 'Create with AI', aiIntro: 'Pick categories or use Random. It uses the current companion\'s chat model.', idea: 'Your idea (optional)',
		random: 'Random', create: 'Generate', creating: 'Generating…', close: 'Close',
		noModel: 'Set up a chat provider first in Settings > LLM Model.', failed: 'Could not create the character. Try again or change the options.'
	}
};

export const storyLang = (): StoryLang => (getLocale() === 'es' ? 'es' : 'en');
export const storyStrings = () => STRINGS[storyLang()];
