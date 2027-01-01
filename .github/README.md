# Utsuwa para Android (fork)

Compañero de IA con avatar 3D, basado en [Utsuwa](https://github.com/JuiceBoxxGames/utsuwa) de Juice Boxx Games, con app para Android, español y modo Historia.

**[Descargar la última versión](https://github.com/shinjievil/utsuwa_app/releases/latest)** · [Cambios](../CHANGELOG-ANDROID.md) · [Guía de Android y desarrollo](../ANDROID.md) · [README del proyecto original](../README.md)

## Qué agrega este fork

| Función | Dónde está |
| --- | --- |
| App para Android y actualizaciones desde la app | **Acerca de > Buscar actualizaciones** |
| Interfaz en español | Selector de idioma en Ajustes |
| Modo Historia, con ejemplos, fichas importadas y **Crear por IA** | **Añadir compañero > Historia** |
| Prompts propios y tu nombre (`{{user}}`) en las historias | **Añadir compañero > Historia** |
| Bloqueo de la app con huella | **Acerca de** |
| Edición de la ficha de la historia | **Ajustes > Personaje** |
| Eliminar un personaje de historia | **Ajustes > Personaje**, icono del lápiz |
| Pegar una imagen copiada en el chat | Botón **Pegar imagen** |
| Voz automática o manual, con botón para escuchar cada respuesta | Voz (TTS) |
| Otra voz para la narración de las historias | **Ajustes > Personaje** |
| Elegir al crear un personaje los modelos 3D ya subidos | **Añadir compañero** |
| Leer tu correo, calendario, Drive, documentos y contactos de Google; crear y editar eventos (MCP) | **Ajustes > MCP > Conectar con Google** |
| Permisos por herramienta: una vez, siempre o nunca | **Ajustes > MCP > Permisos** |
| Hacer llamadas desde el chat, confirmando cada una | En el chat: «llama a…» |
| Asistente AI con Google Gemini y avatar 3D | **Añadir compañero > Asistente AI** |
| Conversación de voz en tiempo real con Gemini Live | Botón **Gemini en vivo** |
| Voces del teléfono, gratis | **Ajustes > Personaje** o voz (TTS) |
| Voz a texto con el teléfono, DeepSeek o servidor propio | **Ajustes > STT** |

## Instalar

1. En [Releases](https://github.com/shinjievil/utsuwa_app/releases/latest), descarga el archivo `.apk` (Android), `.exe` (Windows) o `.AppImage`, `.deb`, `.rpm` (Linux).
2. En Android, permite instalar apps desde el navegador cuando lo pida.
3. Para usar el chat, elige un proveedor y pon tu clave en **Ajustes > Modelo LLM**.

Requiere un teléfono de 64 bits con Android 8 o superior. Instala las versiones nuevas encima, sin desinstalar, para conservar tus datos.

## Modo Historia

1. En **Añadir compañero > Historia**, escribe tu nombre. Reemplaza a `{{user}}` en todas las historias; `{{char}}` es el personaje.
2. Escribe o sube (.txt) los dos prompts: el que genera el personaje y el del roleplay. Sin ellos no se pueden crear personajes de historia; **Usar plantilla** carga un texto base.
3. Elige un ejemplo, importa una ficha, usa **Crear por IA** o escribe la tuya.

## Bloqueo con huella

Se activa en **Acerca de**. Pide la huella al abrir la app y cada vez que vuelves a ella, sin PIN ni patrón. Si borras las huellas del teléfono, registra una en los ajustes de Android para volver a entrar.

## Licencia

[AGPL-3.0](../LICENSE), igual que el proyecto original.
