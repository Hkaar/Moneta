# One-time setup for Moneta: Python 3.11+ venv, backend deps, indexes, frontend deps, .env.local.
# Usage: .\setup.ps1 [-BuildIndexes]
[CmdletBinding()]
param(
    [switch]$BuildIndexes
)

$ErrorActionPreference = "Stop"

$Root = $PSScriptRoot
$ApiPort = if ($env:API_PORT) { $env:API_PORT } else { "8000" }

function Test-Python311 {
    param(
        [string]$Exe,
        [string[]]$BaseArgs = @()
    )
    if (-not (Get-Command $Exe -ErrorAction SilentlyContinue)) {
        return $false
    }
    $prevEap = $ErrorActionPreference
    $ErrorActionPreference = "Continue"
    try {
        & $Exe @BaseArgs -c "import sys; raise SystemExit(0 if sys.version_info >= (3, 11) else 1)" *> $null
        return ($LASTEXITCODE -eq 0)
    } catch {
        return $false
    } finally {
        $ErrorActionPreference = $prevEap
    }
}

$PyExe = $null
$PyArgs = @()
if (Test-Python311 -Exe "py" -BaseArgs @("-3.11")) {
    $PyExe = "py"
    $PyArgs = @("-3.11")
} elseif (Test-Python311 -Exe "python") {
    $PyExe = "python"
    $PyArgs = @()
} else {
    [Console]::Error.WriteLine("missing Python 3.11+: install Python 3.11+ and re-run .\setup.ps1")
    exit 1
}

$VenvDir = Join-Path $Root ".venv"
$VenvPython = Join-Path $VenvDir "Scripts\python.exe"
if (-not (Test-Path -LiteralPath $VenvDir -PathType Container)) {
    Write-Host "Creating .venv..."
    & $PyExe @PyArgs -m venv $VenvDir
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
}
if (-not (Test-Path -LiteralPath $VenvPython -PathType Leaf)) {
    [Console]::Error.WriteLine("missing venv python at $VenvPython (remove .venv and re-run .\setup.ps1)")
    exit 1
}

$prevEap = $ErrorActionPreference
$ErrorActionPreference = "Continue"
try {
    & $VenvPython -m pip --version *> $null
    $hasPip = ($LASTEXITCODE -eq 0)
} finally {
    $ErrorActionPreference = $prevEap
}
if (-not $hasPip) {
    & $VenvPython -m ensurepip --default-pip
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
}
& $VenvPython -m pip install -r (Join-Path $Root "backend\requirements.txt")
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

$TenkDocs = Join-Path $Root "indexes\tenk\docs.jsonl"
if (-not (Test-Path -LiteralPath $TenkDocs -PathType Leaf)) {
    if ($BuildIndexes) {
        foreach ($script in @("01_download.py", "02_prepare.py", "03_build_indexes.py")) {
            & $VenvPython (Join-Path $Root "backend\scripts\$script")
            if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
        }
    } else {
        & $VenvPython (Join-Path $Root "backend\scripts\fetch_indexes.py")
        if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
    }
}

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    [Console]::Error.WriteLine("missing node: install Node 20+ and re-run .\setup.ps1")
    exit 1
}
if (-not (Get-Command npm.cmd -ErrorAction SilentlyContinue)) {
    [Console]::Error.WriteLine("missing npm.cmd: install Node 20+ (with npm) and re-run .\setup.ps1")
    exit 1
}

$FrontendDir = Join-Path $Root "frontend"
$NodeModules = Join-Path $FrontendDir "node_modules"
if (-not (Test-Path -LiteralPath $NodeModules -PathType Container)) {
    Push-Location $FrontendDir
    try {
        & npm.cmd install
        if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
    } finally {
        Pop-Location
    }
}

$EnvLocal = Join-Path $FrontendDir ".env.local"
if (-not (Test-Path -LiteralPath $EnvLocal -PathType Leaf)) {
    $utf8NoBom = New-Object System.Text.UTF8Encoding $false
    [System.IO.File]::WriteAllText($EnvLocal, "NEXT_PUBLIC_API_URL=http://localhost:$ApiPort`n", $utf8NoBom)
}

Write-Host "Setup complete. Next: .\run.ps1"
