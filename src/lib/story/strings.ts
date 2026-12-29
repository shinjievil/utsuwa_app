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
		userName: 'Tu nombre en las historias', userNameHint: 'Sustituye a {{user}} y es el mismo en todas las historias. {{char}} es el personaje.',
		dialogueVoiceHint: 'El diálogo en negrita se lee con este modelo de voz (TTS).',
		narrator: 'Voz del narrador', narratorHint: 'Lee el texto de contexto con otra voz. Si está apagada, solo se lee el diálogo.',
		narratorProvider: 'Proveedor del narrador', narratorModel: 'Modelo del narrador', narratorVoice: 'Voz del contexto',
		prompts: 'Prompts de historia', promptsHint: 'Escríbelos o sube un .txt. Se guardan en este teléfono y se usan para los personajes nuevos.',
		generatorPrompt: 'Prompt para generar el personaje', roleplayPrompt: 'Prompt del roleplay (después de crearlo)', upload: 'Subir .txt', template: 'Usar plantilla',
		notText: 'No se pudo leer el archivo. Usa un .txt de hasta 20 000 caracteres.',
		missing: 'No se puede generar porque faltan los prompts de historia.',
		noModel: 'Activa el chat aquí arriba, elige un proveedor, pon tu clave, elige el modelo y vuelve a pulsar Generar.',
		chatReady: 'Chat listo. Ya puedes generar.', sheet: 'Ficha de la historia', sheetHint: 'Se guarda al salir de cada campo. El saludo solo aparece antes de tu primer mensaje.', failed: 'No se pudo crear el personaje. Inténtalo de nuevo o cambia las opciones.'
	},
	en: {
		mode: 'Story', intro: 'Interactive roleplay with a character. Start from an example, import a card or write your own.',
		import: 'Import card (PNG or JSON)', description: 'Background', personality: 'Personality', scenario: 'Scenario',
		greeting: 'Opening message', notCard: 'That file is not a character card.', tooBig: 'The file is larger than 10 MB.',
		ai: 'Create with AI', aiIntro: 'Pick categories or use Random. It uses the current companion\'s chat model.', idea: 'Your idea (optional)',
		random: 'Random', create: 'Generate', creating: 'Generating…', close: 'Close',
		userName: 'Your name in stories', userNameHint: 'Replaces {{user}} and is the same in every story. {{char}} is the character.',
		dialogueVoiceHint: 'Bold dialogue is read with this voice (TTS) model.',
		narrator: 'Narrator voice', narratorHint: 'Reads the narration with another voice. When off, only dialogue is read.',
		narratorProvider: 'Narrator provider', narratorModel: 'Narrator model', narratorVoice: 'Narration voice',
		prompts: 'Story prompts', promptsHint: 'Write them or upload a .txt. They are saved on this device and used for new characters.',
		generatorPrompt: 'Prompt to generate the character', roleplayPrompt: 'Roleplay prompt (after creating it)', upload: 'Upload .txt', template: 'Use template',
		notText: 'Could not read the file. Use a .txt of up to 20,000 characters.',
		missing: 'Cannot generate because the story prompts are missing.',
		noModel: 'Turn chat on above, pick a provider, add your key, choose a model and press Generate again.',
		chatReady: 'Chat is ready. You can generate now.', sheet: 'Story sheet', sheetHint: 'Saved when you leave each field. The opening message only shows before your first message.', failed: 'Could not create the character. Try again or change the options.'
	}
};

export const storyLang = (): StoryLang => (getLocale() === 'es' ? 'es' : 'en');
export const storyStrings = () => STRINGS[storyLang()];
