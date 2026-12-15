$ErrorActionPreference = 'Stop'
Push-Location (Join-Path $PSScriptRoot '..')
try {
    $build = 'engine/build'
    $triple = ((rustc -vV | Select-String '^host: ').Line -split ' ')[1]
    if (-not $triple) {throw 'Install Rust with the Windows MSVC toolchain first.'}
    .\.venv\Scripts\python.exe -m PyInstaller --noconfirm --onefile --noupx --paths engine `
      --name "songforge-engine-$triple" --specpath "$build/spec" --workpath "$build/work" `
      --distpath src-tauri/binaries engine/songforge_engine/ipc.py
    if ($LASTEXITCODE -ne 0) {throw 'Engine build failed'}
} finally { Pop-Location }
