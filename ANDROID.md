# Utsuwa para Android

Este fork compila [Utsuwa](https://github.com/JuiceBoxxGames/utsuwa) como APK y guarda tus cambios aparte del proyecto original.

| Rama | Qué contiene | Quién la cambia |
| --- | --- | --- |
| `main` | Copia exacta del proyecto original | Solo el botón **Sync fork** |
| `android` | El original + la app Android + tus cambios | Tú |

Una actualización del original llega a `main` y ahí se queda. No entra a `android` hasta que tú aceptes el pull request.

## Primera vez

1. **Activa Actions.** En la pestaña [Actions](https://github.com/shinjievil/utsuwa_app/actions), pulsa el botón que habilita los workflows. GitHub los apaga en los forks nuevos.
2. **Crea tu llave de firma.** En PowerShell, desde la carpeta del proyecto:

   ```powershell
   powershell -ExecutionPolicy Bypass -File scripts\android\crear-llave.ps1
   ```

   El script deja la llave en `utsuwa-llave`, dentro de tu carpeta de usuario, y te dice qué dos secretos crear en GitHub. Guarda una copia de esa carpeta: sin la misma llave, Android no deja instalar una versión nueva encima de la anterior y al desinstalar se pierden tus conversaciones.
3. **Pon `android` como rama principal** en [Settings](https://github.com/shinjievil/utsuwa_app/settings), sección *Default branch*. Sin esto no aparece el botón **Run workflow**.

## Generar el APK

Cada push a `android` compila uno. Está en **Actions > APK de Android > la ejecución > Artifacts > apk**, dentro de un .zip.

Para descargarlo directo desde el teléfono: **Actions > APK de Android > Run workflow**, rama `android`, marca **Publicar también en Releases**.
Esa misma release incluye además los instaladores de Windows (`.exe`), Linux (`.AppImage`, `.deb`, `.rpm`) y Mac (`.dmg`). No uses el workflow **Release**: es el del proyecto original y falla en el fork porque pide su clave de firma.

## Español

Los textos están en `messages/es.json`, que es un archivo solo de este fork. Para activarlo hay líneas cambiadas en `project.inlang/settings.json`, `project.inlang/paraglide.config.js`, `src/lib/utils/marketing-routes.ts` y `src/routes/app/settings/+layout.svelte`.

Cuando el proyecto original agregue textos nuevos, saldrán en inglés hasta traducirlos, y la comprobación `CI` marcará que faltan en `es.json`. El APK se compila igual.

## Hacer tus cambios

```bash
git switch android
# edita
git add -A
git commit -m "Describe el cambio"
git push
```

Para que el original no choque con lo tuyo:

- Pon el código nuevo en archivos nuevos y, en los del original, solo la línea que los llama.
- No reformatees ni reordenes archivos del original.
- Haz commits pequeños, uno por cambio.
- Nunca hagas commits en `main`.

## Traer una actualización del original

1. En GitHub, abre la rama `main` y pulsa **Sync fork > Update branch**.
2. Abre [este pull request de `main` hacia `android`](https://github.com/shinjievil/utsuwa_app/compare/android...main?expand=1) y créalo.
3. Espera el APK de prueba en Actions. Se instala como **Utsuwa prueba**, al lado de tu app y con datos propios. Si ya tenías otra versión de prueba, desinstálala antes.
4. Decide:
   - **Funciona:** pulsa **Merge pull request**. Usa siempre *Create a merge commit*; con *Squash* las siguientes actualizaciones chocarían.
   - **No funciona o no te interesa:** cierra el pull request. `android` queda como estaba.

Si GitHub avisa de conflictos, el original cambió las mismas líneas que tú. Nada se modifica hasta que los resuelvas:

```bash
git switch android
git pull
git fetch origin
git merge origin/main
# corrige los archivos marcados con <<<<<<<
git add -A
git commit
git push
```

Para arrepentirte a mitad de camino: `git merge --abort`. Para deshacer una actualización ya aceptada, usa el botón **Revert** de su pull request; si luego la quieres de vuelta, primero revierte ese *revert* o entrará a medias. Ojo: la app instalada puede haber convertido tus datos al formato nuevo, así que exporta una copia desde *Settings > Data* antes de actualizar.

## Qué se tocó del original

Las primeras versiones casi no tocaban archivos del original. El español, la voz y el modo Historia sí los modifican, sobre todo en:

- `src/lib/profiles/` (crear compañeros)
- `src/lib/ai/` y `src/lib/services/` (respuestas, voz y voz a texto)
- `src/routes/app/` y `src/lib/components/` (pantallas)
- `src-tauri/src/` y `src-tauri/capabilities/default.json` (Rust y permisos)

Ahí pueden salir conflictos al traer una actualización. La lista exacta: `git diff --stat origin/main android`.

Archivos que el original no tiene:

| Ruta | Para qué |
| --- | --- |
| `src-tauri/tauri.android.conf.json` | Nombre, identificador y ventana de la app |
| `src-tauri/capabilities/android.json` | Permisos de la interfaz |
| `src-tauri/src/android.rs` | Rust propio de Android |
| `src-tauri/gen/android/` | Proyecto de Android Studio. Tu Kotlin va aquí, y en `app/src/main/assets/utsuwa-android.js` el JavaScript que se carga antes que la interfaz |
| `.github/workflows/android-apk.yml` | Compilación del APK |
| `scripts/android/` | Creación de la llave |
| `src/lib/story/`, `src/lib/update/` | Modo Historia y actualizaciones |
| `messages/es.json` | Textos en español |
| `.github/README.md`, `CHANGELOG-ANDROID.md` | Presentación y cambios del fork |

No cambies el identificador `pe.shinjievil.utsuwa` después de instalar la app: Android la trataría como otra distinta.

## Diferencias con la versión de PC

- No hay ventana flotante ni atajos de teclado globales.
- La app avisa de versiones nuevas; tú confirmas la instalación.
- La voz usa el reconocedor del teléfono. Si pones en *Settings > STT* un servidor
  propio o una llave de Groq u OpenAI, se usa eso. DeepSeek va en el servidor
  propio: URL `https://api.deepseek.com/v1/tools/asr` y tu llave.
- El mensaje se envía solo cuando dejas de hablar (o al tocar el botón de parar).
- Las exportaciones van a **Descargas/Utsuwa** (Android 10 o superior).
- Solo teléfonos de 64 bits (arm64), con Android 8 o superior.

## Compilar en tu PC (opcional)

Necesitas Android Studio con SDK y NDK, [Rust](https://rustup.rs), Node 22, pnpm y el *Modo de desarrollador* de Windows activado.

```powershell
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
$env:NDK_HOME = (Get-ChildItem "$env:ANDROID_HOME\ndk" | Sort-Object { [version]$_.Name } | Select-Object -Last 1).FullName
rustup target add aarch64-linux-android
pnpm install
pnpm exec tauri android build --apk --target aarch64
```

Compilar en tu PC reescribe archivos de `src-tauri/gen/schemas`. Descártalos antes de tu commit con `git checkout -- src-tauri/gen/schemas`.

Con el teléfono conectado por USB, `pnpm exec tauri android dev` muestra tus cambios al guardar.

## Licencia

Utsuwa usa AGPL-3.0. Si compartes el APK con alguien, tiene que poder obtener el código de esa versión; con este repositorio público alcanza.

## Modo Historia

Al añadir un compañero, **Modo de la app > Historia** crea un personaje de rol con trasfondo, escenario y saludo inicial. Admite fichas PNG o JSON compatibles con SillyTavern. **Crear por IA** genera una ficha a partir de categorías o al azar con el modelo de chat actual. Los personajes de historia se crean en modo simulador de citas (salvo que la ficha describa a un menor), escriben el diálogo en **negrita** y la voz lee solo eso; sin otra voz configurada usan la del teléfono, que se cambia en Ajustes > Personaje. Si el chat no está configurado, se configura ahí mismo. La ficha y las reglas se editan después en Ajustes > Personaje. Código en `src/lib/story/`.

## Actualizaciones desde la app

Al abrir, la app avisa si hay una release más nueva; también en **Acerca de > Buscar actualizaciones**. En Android descarga el APK y abre el instalador (la primera vez hay que permitir a Utsuwa instalar apps). En escritorio abre la página de descarga. Código en `src/lib/update/`.
