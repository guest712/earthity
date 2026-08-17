param(
  [ValidateRange(64, 1024)]
  [int]$Size = 256
)

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

$projectRoot = Split-Path -Parent $PSScriptRoot
$assetGroups = @(
  @{
    Source = Join-Path $projectRoot 'assets/images/creatures'
    Target = Join-Path $projectRoot 'assets/images/creatures/markers'
    Mode = 'contain'
  },
  @{
    Source = Join-Path $projectRoot 'assets/images/avatars'
    Target = Join-Path $projectRoot 'assets/images/avatars/markers'
    Mode = 'cover'
  }
)

$generated = 0
$sourceBytes = 0L
$targetBytes = 0L

foreach ($group in $assetGroups) {
  New-Item -ItemType Directory -Path $group.Target -Force | Out-Null

  foreach ($sourceFile in Get-ChildItem -LiteralPath $group.Source -File -Filter '*.png') {
    $targetPath = Join-Path $group.Target $sourceFile.Name
    $sourceImage = [System.Drawing.Image]::FromFile($sourceFile.FullName)
    $bitmap = $null
    $graphics = $null

    try {
      $bitmap = [System.Drawing.Bitmap]::new(
        $Size,
        $Size,
        [System.Drawing.Imaging.PixelFormat]::Format32bppArgb
      )
      $bitmap.SetResolution(96, 96)

      $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
      $graphics.Clear([System.Drawing.Color]::Transparent)
      $graphics.CompositingMode =
        [System.Drawing.Drawing2D.CompositingMode]::SourceCopy
      $graphics.CompositingQuality =
        [System.Drawing.Drawing2D.CompositingQuality]::HighQuality
      $graphics.InterpolationMode =
        [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
      $graphics.PixelOffsetMode =
        [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
      $graphics.SmoothingMode =
        [System.Drawing.Drawing2D.SmoothingMode]::HighQuality

      if ($group.Mode -eq 'cover') {
        $sourceSide = [Math]::Min($sourceImage.Width, $sourceImage.Height)
        $sourceX = [int][Math]::Floor(($sourceImage.Width - $sourceSide) / 2)
        $sourceY = [int][Math]::Floor(($sourceImage.Height - $sourceSide) / 2)
        $graphics.DrawImage(
          $sourceImage,
          [System.Drawing.Rectangle]::new(0, 0, $Size, $Size),
          [System.Drawing.Rectangle]::new(
            $sourceX,
            $sourceY,
            $sourceSide,
            $sourceSide
          ),
          [System.Drawing.GraphicsUnit]::Pixel
        )
      } else {
        $scale = [Math]::Min(
          $Size / [double]$sourceImage.Width,
          $Size / [double]$sourceImage.Height
        )
        $drawWidth =
          [Math]::Max(1, [int][Math]::Round($sourceImage.Width * $scale))
        $drawHeight =
          [Math]::Max(1, [int][Math]::Round($sourceImage.Height * $scale))
        $drawX = [int][Math]::Floor(($Size - $drawWidth) / 2)
        $drawY = [int][Math]::Floor(($Size - $drawHeight) / 2)
        $graphics.DrawImage(
          $sourceImage,
          [System.Drawing.Rectangle]::new(
            $drawX,
            $drawY,
            $drawWidth,
            $drawHeight
          )
        )
      }
      $bitmap.Save($targetPath, [System.Drawing.Imaging.ImageFormat]::Png)
    } finally {
      if ($graphics) { $graphics.Dispose() }
      if ($bitmap) { $bitmap.Dispose() }
      $sourceImage.Dispose()
    }

    $generated += 1
    $sourceBytes += $sourceFile.Length
    $targetBytes += (Get-Item -LiteralPath $targetPath).Length
  }
}

$sourceMb = [Math]::Round($sourceBytes / 1MB, 2)
$targetMb = [Math]::Round($targetBytes / 1MB, 2)
Write-Output "Generated $generated marker assets at ${Size}x${Size}."
Write-Output "Source: $sourceMb MB; marker copies: $targetMb MB."
