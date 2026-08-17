# Copies Blender MCP addon into the current Blender version's addons folder.
$ErrorActionPreference = "Stop"
$addonSrc = Join-Path $PSScriptRoot "addon.py"

$blenderExe = $null
$candidates = @(
  "$env:ProgramFiles\Blender Foundation",
  "${env:ProgramFiles(x86)}\Blender Foundation",
  "$env:LOCALAPPDATA\Programs\Blender Foundation",
  "D:\.Programms & Applications\Blendor"
)
foreach ($root in $candidates) {
  if (Test-Path -LiteralPath $root) {
    $found = Get-ChildItem -LiteralPath $root -Recurse -Filter "blender.exe" -ErrorAction SilentlyContinue |
      Select-Object -First 1
    if ($found) { $blenderExe = $found.FullName; break }
  }
}
if (-not $blenderExe) {
  $cmd = Get-Command blender -ErrorAction SilentlyContinue
  if ($cmd) { $blenderExe = $cmd.Source }
}
if (-not $blenderExe) {
  $installLoc = Get-ItemProperty HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\* ,
    HKLM:\SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall\* -ErrorAction SilentlyContinue |
    Where-Object { $_.DisplayName -match "Blender" -and $_.InstallLocation } |
    Select-Object -First 1 -ExpandProperty InstallLocation
  if ($installLoc) {
    $candidate = Join-Path $installLoc "blender.exe"
    if (Test-Path -LiteralPath $candidate) { $blenderExe = $candidate }
  }
}
if (-not $blenderExe) {
  throw "blender.exe not found. Install Blender, then re-run this script."
}

$versionLine = & $blenderExe --version | Select-Object -First 1
if ($versionLine -notmatch "(\d+\.\d+)") {
  throw "Could not parse Blender version from: $versionLine"
}
$majorMinor = $Matches[1]
$addonsDir = Join-Path $env:APPDATA "Blender Foundation\Blender\$majorMinor\scripts\addons"
New-Item -ItemType Directory -Force -Path $addonsDir | Out-Null
$dest = Join-Path $addonsDir "blender_mcp.py"
Copy-Item $addonSrc $dest -Force
Write-Output "Installed addon -> $dest"
Write-Output "Blender: $blenderExe ($versionLine)"
Write-Output "Next: open Blender -> Edit -> Preferences -> Add-ons -> enable 'Blender MCP'"
Write-Output "Then in 3D View press N -> BlenderMCP -> Connect to Claude"
