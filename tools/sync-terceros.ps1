# Actualiza las skills de terceros de TotoDev desde upstream.
# Uso: .\tools\sync-terceros.ps1 [-PonytailRef v5.3.3] [-PluginsRef main]
# No edites a mano los archivos que este script copia: las adaptaciones viven en director, plan y revisar.
param([string]$PonytailRef = "", [string]$PluginsRef = "main")
$ErrorActionPreference = 'Stop'
$Root  = Split-Path $PSScriptRoot -Parent
$Cache = if ($env:LOCALAPPDATA) { "$env:LOCALAPPDATA\totodev\upstream" } else { Join-Path $HOME '.cache/totodev/upstream' }
function Invoke-Git { & git @args; if ($LASTEXITCODE -ne 0) { throw "git $($args -join ' ') falló" } }
function Sync-Repo($url, $dir, $ref) {
  if (-not (Test-Path (Join-Path $dir '.git'))) { Invoke-Git clone --quiet $url $dir }
  Invoke-Git -C $dir fetch --quiet --tags --prune origin
  if (-not $ref) { $ref = (& git -C $dir describe --tags --abbrev=0 origin/HEAD).Trim() }
  $target = if (& git -C $dir tag --list $ref) { $ref } else { "origin/$ref" }   # rama → siempre la remota
  Invoke-Git -C $dir checkout --quiet --detach $target
  "$ref ($((& git -C $dir rev-parse --short HEAD).Trim()))"
}
function Copy-Into($src, $dst) {
  New-Item -ItemType Directory -Force (Split-Path $dst -Parent) | Out-Null
  Copy-Item -LiteralPath $src -Destination $dst -Recurse -Force
}
$fecha = Get-Date -Format 'yyyy-MM-dd'

# Ponytail → skills/
$pt = Join-Path $Cache 'ponytail'
$v = Sync-Repo https://github.com/DietrichGebert/ponytail $pt $PonytailRef
foreach ($s in 'ponytail','ponytail-review','ponytail-audit','ponytail-debt') {
  Copy-Into (Join-Path $pt "skills/$s/SKILL.md") (Join-Path $Root "skills/$s/SKILL.md")
  Copy-Into (Join-Path $pt 'LICENSE') (Join-Path $Root "skills/$s/LICENSE-ponytail.txt")
}
"ponytail $v - copiado $fecha" | Set-Content -Encoding ascii (Join-Path $Root 'skills/ponytail/UPSTREAM.txt')
Write-Host "Ponytail: $v"

# cursor/plugins → vendor/
$cp = Join-Path $Cache 'cursor-plugins'
$v = Sync-Repo https://github.com/cursor/plugins $cp $PluginsRef
foreach ($s in Get-Content (Join-Path $Root 'vendor/pstack/SKILLS.txt')) {
  if (-not $s.Trim()) { continue }
  $src = Join-Path $cp "pstack/skills/$s"
  if (-not (Test-Path -LiteralPath $src)) { Write-Warning "Pstack ya no tiene '$s': revisá SKILLS.txt"; continue }
  $dst = Join-Path $Root "vendor/pstack/skills/$s"
  if (Test-Path -LiteralPath $dst) { Remove-Item -LiteralPath $dst -Recurse -Force }
  Copy-Into $src $dst
}
Copy-Into (Join-Path $cp 'pstack/LICENSE') (Join-Path $Root 'vendor/pstack/LICENSE')
"cursor/plugins $v - copiado $fecha" | Set-Content -Encoding ascii (Join-Path $Root 'vendor/pstack/UPSTREAM.txt')
$t = 'thermo-nuclear-code-quality-review'
Copy-Into (Join-Path $cp "cursor-team-kit/skills/$t/SKILL.md") (Join-Path $Root "vendor/cursor-team-kit/$t/SKILL.md")
Copy-Into (Join-Path $cp 'cursor-team-kit/LICENSE') (Join-Path $Root 'vendor/cursor-team-kit/LICENSE')
"cursor/plugins $v - copiado $fecha" | Set-Content -Encoding ascii (Join-Path $Root 'vendor/cursor-team-kit/UPSTREAM.txt')
Write-Host "cursor/plugins: $v"

Write-Host "`nÚltimos cambios upstream en lo que copiamos:"
& git -C $pt --no-pager log --oneline -5 -- skills
& git -C $cp --no-pager log --oneline -5 -- pstack/skills "cursor-team-kit/skills/$t"
Write-Host "`nSi algo cambió: revisalo, subí 'version' en .claude-plugin/plugin.json y corré /plugin marketplace update totodev."
