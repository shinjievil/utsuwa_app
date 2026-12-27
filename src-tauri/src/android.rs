//! Rust propio de Android. Vive aquí para tocar lo mínimo los archivos del
//! proyecto original: `lib.rs` y `recovery.rs` solo llaman a este módulo.
use std::{fs, io, path::Path};

/// El plugin de atajos globales no existe en Android. `lib.rs` usa este en su
/// lugar, con la misma forma, para no editar la lista de plugins del original.
#[cfg(target_os = "android")]
pub mod no_shortcuts {
    use tauri::{plugin, Runtime};

    pub struct Builder;

    impl Builder {
        pub fn new() -> Self {
            Self
        }

        pub fn build<R: Runtime>(self) -> plugin::TauriPlugin<R> {
            plugin::Builder::new("global-shortcut").build()
        }
    }
}

/// Reemplaza a `fs::hard_link`: Android prohíbe los enlaces duros en los datos
/// de una app. Igual que el original, falla si el destino ya existe y nunca
/// deja un archivo a medio escribir con el nombre final.
pub fn publish_file(from: &Path, to: &Path) -> io::Result<()> {
    if to.symlink_metadata().is_ok() {
        return Err(io::ErrorKind::AlreadyExists.into());
    }
    let ready = from.with_extension("ready");
    fs::copy(from, &ready)?;
    fs::File::open(&ready)?.sync_all()?;
    fs::rename(ready, to)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn publishes_once_and_never_overwrites() {
        let dir = std::env::temp_dir().join(format!("utsuwa-android-{}", std::process::id()));
        fs::create_dir(&dir).unwrap();
        let (temp, key) = (dir.join("new.key"), dir.join("device.key"));
        fs::write(&temp, b"first").unwrap();
        publish_file(&temp, &key).unwrap();
        assert_eq!(fs::read(&key).unwrap(), b"first");
        // El código que llama borra el temporal después.
        assert!(temp.exists());
        fs::write(&temp, b"second").unwrap();
        let again = publish_file(&temp, &key).unwrap_err();
        assert_eq!(again.kind(), io::ErrorKind::AlreadyExists);
        assert_eq!(fs::read(&key).unwrap(), b"first");
        fs::remove_dir_all(dir).unwrap();
    }
}
