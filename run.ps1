# Run Moneta locally: FastAPI backend (default :8000) and Next.js frontend (default :3000).
# Usage: .\run.ps1 [-Build]     -Build serves the production frontend build instead of `next dev`.
# Env:   API_PORT, WEB_PORT
[CmdletBinding()]
param(
    [switch]$Build
)

$ErrorActionPreference = "Stop"

$Root = $PSScriptRoot
$ApiPort = if ($env:API_PORT) { $env:API_PORT } else { "8000" }
$WebPort = if ($env:WEB_PORT) { $env:WEB_PORT } else { "3000" }

$VenvDir = Join-Path $Root ".venv"
$Python = Join-Path $VenvDir "Scripts\python.exe"
if (-not (Test-Path -LiteralPath $VenvDir -PathType Container) -or -not (Test-Path -LiteralPath $Python -PathType Leaf)) {
    [Console]::Error.WriteLine("missing .venv: run .\setup.ps1")
    exit 1
}

$TenkDocs = Join-Path $Root "indexes\tenk\docs.jsonl"
if (-not (Test-Path -LiteralPath $TenkDocs -PathType Leaf)) {
    [Console]::Error.WriteLine("missing indexes/: run .\setup.ps1 (or .\setup.ps1 -BuildIndexes)")
    exit 1
}

$BackendDir = Join-Path $Root "backend"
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

$ApiProc = $null
$WebProc = $null

try {
    $ApiProc = Start-Process -FilePath $Python `
        -ArgumentList @("-m", "uvicorn", "api.main:app", "--port", $ApiPort) `
        -WorkingDirectory $BackendDir `
        -NoNewWindow `
        -PassThru

    # wait for the API (it loads the indexes at startup)
    $Ready = $false
    for ($i = 0; $i -lt 60; $i++) {
        if ($ApiProc.HasExited) {
            [Console]::Error.WriteLine("API failed to start")
            exit 1
        }
        try {
            $resp = Invoke-WebRequest -Uri "http://localhost:$ApiPort/health" -UseBasicParsing -TimeoutSec 2
            if ($resp.StatusCode -eq 200) {
                $Ready = $true
                break
            }
        } catch {
            # API not ready yet
        }
        Start-Sleep -Seconds 1
    }
    if (-not $Ready) {
        [Console]::Error.WriteLine("API failed to start within 60s")
        exit 1
    }

    if ($Build) {
        Push-Location $FrontendDir
        $prevApiUrl = $env:NEXT_PUBLIC_API_URL
        try {
            $env:NEXT_PUBLIC_API_URL = "http://localhost:$ApiPort"
            & npm.cmd run build
            if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
        } finally {
            if ($null -eq $prevApiUrl) {
                Remove-Item Env:\NEXT_PUBLIC_API_URL -ErrorAction SilentlyContinue
            } else {
                $env:NEXT_PUBLIC_API_URL = $prevApiUrl
            }
            Pop-Location
        }
        $NpmScript = "start"
    } else {
        $NpmScript = "dev"
    }

    $WebProc = Start-Process -FilePath "cmd.exe" `
        -ArgumentList @("/c", "npm.cmd", "run", $NpmScript, "--", "--port", $WebPort) `
        -WorkingDirectory $FrontendDir `
        -NoNewWindow `
        -PassThru

    Write-Host "API: http://localhost:$ApiPort   App: http://localhost:$WebPort   (Ctrl+C stops both)"
    while (-not $ApiProc.HasExited -and -not $WebProc.HasExited) {
        Start-Sleep -Milliseconds 300
    }
    if ($ApiProc.HasExited -and $ApiProc.ExitCode -ne 0) {
        exit $ApiProc.ExitCode
    }
    if ($WebProc.HasExited -and $WebProc.ExitCode -ne 0) {
        exit $WebProc.ExitCode
    }
} finally {
    $ErrorActionPreference = "SilentlyContinue"
    foreach ($proc in @($WebProc, $ApiProc)) {
        if ($null -ne $proc -and -not $proc.HasExited) {
            & taskkill.exe /T /F /PID $proc.Id *>$null
        }
    }
}
