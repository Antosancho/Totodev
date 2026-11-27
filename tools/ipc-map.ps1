param([string]$Root = ".", [string]$Out = ".plans\ipc.txt")
$ErrorActionPreference = 'Stop'
$skip    = '[\\/](node_modules|\.vite|out|dist|\.git|\.codegraph)[\\/]'
$files   = Get-ChildItem -LiteralPath $Root -Recurse -File |
  Where-Object { $_.Extension -in '.ts','.tsx','.js','.mjs' -and $_.FullName -notmatch $skip }
$constRx = '(?:export\s+)?const\s+([A-Za-z_$][\w$]*)\s*=\s*[''"`]([^''"`$]+)[''"`]'
$callRx  = '(ipcMain\.(?:handle|handleOnce|on|once)|webContents\.send|ipcRenderer\.(?:invoke|send|sendSync|on|once))\(\s*(?:[''"`]([^''"`]+)[''"`]|([A-Za-z_$][\w$.]*))'
$texts   = @{}
foreach ($f in $files) { $t = Get-Content -Raw -LiteralPath $f.FullName; if ($t) { $texts[$f.FullName] = $t } }
$consts  = @{}
foreach ($t in $texts.Values) { foreach ($m in [regex]::Matches($t, $constRx)) { $consts[$m.Groups[1].Value] = $m.Groups[2].Value } }
$base = (Resolve-Path -LiteralPath $Root).Path
$rows = foreach ($path in $texts.Keys) {
  $t = $texts[$path]
  foreach ($m in [regex]::Matches($t, $callRx)) {
    $id = $m.Groups[3].Value
    $canal = if ($m.Groups[2].Success -and $m.Groups[2].Value -match '\$\{') { "?$($m.Groups[2].Value)" }
             elseif ($m.Groups[2].Success) { $m.Groups[2].Value }
             elseif ($id -notmatch '\.' -and $consts.ContainsKey($id)) { $consts[$id] }
             else { "?$id" }
    $linea = ($t.Substring(0, $m.Index) -split "`n").Count
    [pscustomobject]@{
      Canal = $canal
      Lado  = if ($m.Groups[1].Value -like 'ipcRenderer*') { 'renderer/preload' } else { 'main' }
      Donde = "$($path.Substring($base.Length).TrimStart('\','/')):$linea"
    }
  }
}
$outDir = Split-Path $Out
if ($outDir) { New-Item -ItemType Directory -Force $outDir | Out-Null }
if (-not $rows) { "No se encontraron llamadas IPC en $Root." | Out-File -Encoding utf8 $Out; return }
$rows | Sort-Object Canal, Lado | Format-Table -AutoSize | Out-String -Width 300 | Out-File -Encoding utf8 $Out
$rows | Group-Object Canal | Where-Object { @($_.Group.Lado | Sort-Object -Unique).Count -lt 2 } |
  ForEach-Object { "SOLO UN LADO: $($_.Name)" } | Out-File -Append -Encoding utf8 $Out
