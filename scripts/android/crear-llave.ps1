# Crea la llave que firma tu APK. Se ejecuta UNA sola vez, en tu PC:
#   powershell -ExecutionPolicy Bypass -File scripts\android\crear-llave.ps1
# Si no encuentra keytool:  ... crear-llave.ps1 -Keytool "D:\ruta\jbr\bin\keytool.exe"
param(
    [string]$Keytool = '',
    [string]$Repo = 'shinjievil/utsuwa_app',
    [string]$Carpeta = (Join-Path $HOME 'utsuwa-llave')
)
$ErrorActionPreference = 'Stop'

$jks = Join-Path $Carpeta 'utsuwa.jks'
if (Test-Path $jks) {
    Write-Host "Ya tienes una llave en $jks. No la reemplazo: con otra llave no podrias actualizar la app instalada."
    exit 1
}

if (-not $Keytool) {
    $rutas = @()
    if ($env:JAVA_HOME) { $rutas += "$env:JAVA_HOME\bin\keytool.exe" }
    foreach ($base in @($env:ProgramFiles, $env:LOCALAPPDATA, 'D:\Program Files')) {
        if ($base) {
            $rutas += "$base\Android\Android Studio\jbr\bin\keytool.exe"
            $rutas += "$base\Programs\Android Studio\jbr\bin\keytool.exe"
        }
    }
    $Keytool = $rutas | Where-Object { Test-Path $_ -ErrorAction SilentlyContinue } | Select-Object -First 1
    if (-not $Keytool) {
        $cmd = Get-Command keytool -ErrorAction SilentlyContinue
        if ($cmd) { $Keytool = $cmd.Source }
    }
}
if (-not $Keytool -or -not (Test-Path $Keytool)) {
    Write-Host 'No encontre keytool. Viene con Android Studio, en la carpeta jbr\bin. Pasa la ruta con -Keytool.'
    exit 1
}

New-Item -ItemType Directory -Force -Path $Carpeta | Out-Null
$bytes = New-Object byte[] 64
$rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
$rng.GetBytes($bytes)
$clave = ([Convert]::ToBase64String($bytes) -replace '[^A-Za-z0-9]', '').Substring(0, 32)

$env:UTSUWA_CLAVE = $clave
try {
    & $Keytool -genkeypair -keystore $jks -storetype PKCS12 -alias utsuwa -keyalg RSA -keysize 4096 `
        -validity 10000 -dname 'CN=Utsuwa Android' -storepass:env UTSUWA_CLAVE -keypass:env UTSUWA_CLAVE
    if ($LASTEXITCODE -ne 0 -or -not (Test-Path $jks)) { Write-Host 'keytool fallo.'; exit 1 }
} finally {
    Remove-Item Env:UTSUWA_CLAVE
}

$base64 = [Convert]::ToBase64String([IO.File]::ReadAllBytes($jks))
[IO.File]::WriteAllText((Join-Path $Carpeta 'ANDROID_KEYSTORE_BASE64.txt'), $base64)
[IO.File]::WriteAllText((Join-Path $Carpeta 'ANDROID_KEYSTORE_PASSWORD.txt'), $clave)

$subidos = $false
if (Get-Command gh -ErrorAction SilentlyContinue) {
    gh secret set ANDROID_KEYSTORE_BASE64 --repo $Repo --body $base64
    $primero = $LASTEXITCODE
    gh secret set ANDROID_KEYSTORE_PASSWORD --repo $Repo --body $clave
    $subidos = ($primero -eq 0) -and ($LASTEXITCODE -eq 0)
}

Write-Host ''
Write-Host "Llave creada en $Carpeta"
Write-Host 'GUARDA UNA COPIA de esa carpeta fuera de la PC. Si la pierdes, no podras actualizar la app sin desinstalarla.'
if ($subidos) {
    Write-Host "Los dos secretos ya estan en $Repo."
} else {
    Write-Host ''
    Write-Host "Falta subirla. Abre https://github.com/$Repo/settings/secrets/actions y crea dos secretos."
    Write-Host 'El nombre de cada uno es el nombre del archivo .txt, y el valor es su contenido:'
    Write-Host '  ANDROID_KEYSTORE_BASE64'
    Write-Host '  ANDROID_KEYSTORE_PASSWORD'
}
