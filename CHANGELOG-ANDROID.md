# Cambios de este fork

Todo lo que este fork agrega sobre [Utsuwa](https://github.com/JuiceBoxxGames/utsuwa) 0.24.0. Los cambios del proyecto original están en [CHANGELOG.md](CHANGELOG.md).

El número después del guion (`0.24.0-25`) es la compilación; cada apartado corresponde a una [release](https://github.com/shinjievil/utsuwa_app/releases) y es el texto que aparece en ella.

Antes de publicar una versión, anota sus cambios arriba en un apartado `## Próxima versión`; al publicarla, cambia ese título por su número.

## 0.24.0-58 · 02/01/2027

### Cambiado
- Al entrar a un compañero ya no se abre la ventana del chat: su última respuesta aparece en el globo, como si acabara de contestarte.

## 0.24.0-56 · 02/01/2027

### Añadido
- Al entrar a un compañero se abre el chat con la última conversación, para saber dónde te quedaste.
- En la lista de compañeros, cada uno muestra su modo: Historia, Asistente AI, Compañero o Citas.

## 0.24.0-54 · 02/01/2027

### Cambiado
- Ahora puedes eliminar un avatar 3D aunque esté en uso: la app te avisa quién lo usa y, si aceptas, pasa al avatar predeterminado.

### Corregido
- Al cambiar de compañero con el chat abierto ya no aparece «Aún no hay mensajes» cuando sí los hay.

## 0.24.0-52 · 02/01/2027

### Corregido
- **Permisos de MCP:** ahora se guardan también en el almacenamiento de Android, para que no vuelvan a «Preguntar» al cerrar o reiniciar la app.

## 0.24.0-50 · 31/12/2026

### Corregido
- **Gemini en vivo** no conectaba con las claves nuevas de Google: ahora usa un pase temporal. Si falla, muestra el motivo que da Google.

## 0.24.0-48 · 31/12/2026

### Añadido
- **Asistente AI** al añadir un compañero: contesta con Google Gemini, habla con tu avatar 3D, escribe en el chat y busca en Google. Necesita una clave de API de Gemini.
- **Gemini en vivo:** botón para conversar por voz en tiempo real (Gemini Live API). El avatar mueve la boca, la conversación queda escrita en el chat y puedes interrumpirlo.

### Corregido
- Gemini ya puede usar herramientas (se le devuelve su firma de razonamiento).

## 0.24.0-46 · 31/12/2026

### Añadido
- **Crear y editar eventos de Google Calendar**, confirmando cada cambio. Requiere añadir el permiso `calendar.events` en Google Cloud y volver a tocar «Conectar con Google».

## 0.24.0-44 · 31/12/2026

### Añadido
- **Permisos de herramientas:** al confirmar puedes elegir **Una vez**, **Siempre** o **Nunca**, y cambiarlo en Ajustes > MCP > Permisos.
- **Llamadas:** pide «llama a…» y, tras confirmar, la app marca el número. Se confirma cada vez.
- **Eliminar modelos 3D subidos** desde «Añadir compañero», confirmando con Sí o No. No deja borrar uno que algún personaje esté usando.

## 0.24.0-42 · 31/12/2026

### Corregido
- **Contactos de Google:** ahora el compañero puede dar los números de teléfono; la herramienta de Google solo entregaba nombre y correo.

## 0.24.0-40 · 31/12/2026

### Corregido
- **Google:** cuando rechaza el acceso (error 403), se muestra el motivo en lugar de la lista de herramientas en bruto.

## 0.24.0-38 · 31/12/2026

### Añadido
- **Conectar con Google** (Ajustes > MCP): el compañero puede leer correo, calendario, Drive, documentos y contactos. Solo lectura. Requiere configurar un proyecto propio en Google Cloud.
- Al **crear un personaje** puedes elegir los **modelos 3D que ya subiste**, además de los incluidos.

### Cambiado
- **Eliminar un personaje de historia** solo pide confirmar con **Sí** o **No**, sin escribir su nombre.

## 0.24.0-36 · 29/12/2026

### Corregido
- **Pegar imagen:** el botón desaparece después de pegar la imagen o al cerrarlo con ✕, y solo vuelve si copias otra.

## 0.24.0-34 · 28/12/2026

### Añadido
- **Botón para escuchar** cada respuesta, y opción **Automático** o **Manual** en la voz (TTS).
- **Voz del narrador** en las historias: el texto de contexto puede leerse con otro proveedor y otra voz.
- **Pegar imagen:** si tienes una imagen copiada, aparece un botón sobre la caja de texto para enviarla. Hace falta un modelo que pueda ver imágenes.

## 0.24.0-32 · 28/12/2026

### Añadido
- **Micrófono continuo:** mantén presionado el micrófono para que escuche siempre; un toque lo cancela.
- Botón para **ver la conversación**, arriba a la derecha.
- Etiqueta **Historia** junto a los personajes de historia, en la lista de compañeros y en el selector.

## 0.24.0-30 · 28/12/2026

### Añadido
- **Bloqueo con huella:** se activa en **Acerca de**. Pide la huella al abrir la app y al volver a ella, sin PIN ni patrón como alternativa.
- Botón **Eliminar** al editar un personaje de historia (**Ajustes > Personaje**, icono del lápiz). Pide escribir el nombre para confirmar; si es el que está en uso, la app cambia antes a otro.

## 0.24.0-28 · 28/12/2026

### Añadido
- **Prompts de historia propios:** escribes, o subes en un .txt, el prompt que genera el personaje y el del roleplay. Hay un botón para cargar una plantilla.
- **Tu nombre en las historias:** reemplaza a `{{user}}` y es el mismo para todas. `{{char}}` es el personaje.

### Cambiado
- Sin los dos prompts no se pueden crear personajes de historia; la app avisa qué falta. Los personajes ya creados siguen igual.
- El texto en **negrita** de las historias se ve más grande.

## 0.24.0-25 · 27/12/2026

### Añadido
- **Voz del teléfono:** voces de Android para que el personaje hable, gratis y sin clave. Cada compañero guarda la suya (**Ajustes > Personaje**).

### Cambiado
- Los personajes de historia nuevos se crean en modo simulador de citas. Si la ficha describe a un menor, quedan en modo compañero.
- En las historias el diálogo va en **negrita** y las acciones en *cursiva*; la voz lee solo el diálogo.
- El globo de respuesta muestra ese formato en las historias.

## 0.24.0-23 · 27/12/2026

### Corregido
- En Android el botón **Buscar actualizaciones** de **Acerca de** estaba oculto.

### Añadido
- **Acerca de** muestra el número de compilación.

## 0.24.0-21 · 27/12/2026

### Añadido
- **Ficha de la historia** en **Ajustes > Personaje**: editar trasfondo, personalidad, escenario y saludo, también de personajes ya creados.
- Configurar el chat desde la misma ventana de **Crear por IA**, sin perder lo escrito.

### Corregido
- Los personajes de historia nuevos nacían con el chat apagado.

## 0.24.0-19 · 27/12/2026

### Añadido
- **Actualizaciones desde la app:** aviso al abrir y búsqueda manual. En Android descarga el APK y abre el instalador; en escritorio abre la página de descarga.

## 0.24.0-17 · 27/12/2026

### Añadido
- **Crear por IA:** genera un personaje adulto a partir de categorías (género, personalidad, relación, identidad) o al azar.

## 0.24.0-16 · 27/12/2026

Recompilación de la 15, sin cambios.

## 0.24.0-15 · 27/12/2026

### Añadido
- **Modo Historia:** personajes de rol con trasfondo, escenario y saludo inicial.
- Personajes de ejemplo: Akari, Dante y Lyra.
- Importar fichas PNG o JSON compatibles con SillyTavern.

### Corregido
- Se quitaron de la release archivos sobrantes de la compilación de Linux.

## 0.24.0-13 · 27/12/2026

### Añadido
- Instaladores de Windows, Linux y macOS en la misma release que el APK. El de macOS no está en las releases siguientes.

## 0.24.0-11 · 27/12/2026

Primer intento de publicar instaladores de escritorio; en esta release solo salió el APK.

## 0.24.0-9 · 27/12/2026

### Corregido
- El globo de respuesta tapaba el cuadro de texto al abrir el teclado.

## 0.24.0-7 · 27/12/2026

Primera versión del fork.

### Añadido
- **App para Android** (arm64, Android 8 o superior), instalable junto a una versión de prueba.
- Compilación y publicación automáticas con GitHub Actions, firmadas con llave propia.
- **Idioma español.**
- **Voz a texto:** reconocedor del teléfono cuando no hay clave ni servidor, clave de API para el servidor propio y compatibilidad con DeepSeek.
- El mensaje de voz se envía solo cuando dejas de hablar.
