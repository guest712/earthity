param(
  [ValidateRange(32, 96)]
  [int]$BaseSize = 50
)

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

$projectRoot = Split-Path -Parent $PSScriptRoot
$sourceRoot = Join-Path $projectRoot 'assets/images/avatars'
$targetRoot = Join-Path $sourceRoot 'map-markers'
$avatarFiles = @(
  'earthity.png',
  'loone.png',
  'lumi.png',
  'earthity1.png',
  'halley.png',
  'vea.png',
  'red_moon.png'
)

New-Item -ItemType Directory -Path $targetRoot -Force | Out-Null

foreach ($avatarFile in $avatarFiles) {
  $sourcePath = Join-Path $sourceRoot $avatarFile
  $stem = [System.IO.Path]::GetFileNameWithoutExtension($avatarFile)
  $sourceImage = [System.Drawing.Image]::FromFile($sourcePath)

  try {
    foreach ($scale in 1, 2, 3, 4) {
      $size = $BaseSize * $scale
      $suffix = if ($scale -eq 1) { '' } else { "@${scale}x" }
      $targetPath = Join-Path $targetRoot "${stem}${suffix}.png"
      $bitmap = [System.Drawing.Bitmap]::new(
        $size,
        $size,
        [System.Drawing.Imaging.PixelFormat]::Format32bppArgb
      )
      $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
      $clipPath = [System.Drawing.Drawing2D.GraphicsPath]::new()
      $outerPen = $null
      $innerPen = $null

      try {
        $graphics.Clear([System.Drawing.Color]::Transparent)
        $graphics.CompositingMode =
          [System.Drawing.Drawing2D.CompositingMode]::SourceOver
        $graphics.CompositingQuality =
          [System.Drawing.Drawing2D.CompositingQuality]::HighQuality
        $graphics.InterpolationMode =
          [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
        $graphics.PixelOffsetMode =
          [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
        $graphics.SmoothingMode =
          [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias

        $faceInset = 5 * $scale
        $faceSize = $size - $faceInset * 2
        $faceRect = [System.Drawing.RectangleF]::new(
          $faceInset,
          $faceInset,
          $faceSize,
          $faceSize
        )
        $clipPath.AddEllipse($faceRect)
        $graphics.SetClip($clipPath)

        $sourceSide = [Math]::Min($sourceImage.Width, $sourceImage.Height)
        $sourceX = [int][Math]::Floor(($sourceImage.Width - $sourceSide) / 2)
        $sourceY = [int][Math]::Floor(($sourceImage.Height - $sourceSide) / 2)
        $graphics.DrawImage(
          $sourceImage,
          $faceRect,
          [System.Drawing.Rectangle]::new(
            $sourceX,
            $sourceY,
            $sourceSide,
            $sourceSide
          ),
          [System.Drawing.GraphicsUnit]::Pixel
        )
        $graphics.ResetClip()

        $outerPen = [System.Drawing.Pen]::new(
          [System.Drawing.Color]::FromArgb(255, 94, 232, 255),
          3 * $scale
        )
        $innerPen = [System.Drawing.Pen]::new(
          [System.Drawing.Color]::FromArgb(255, 192, 132, 252),
          1.25 * $scale
        )
        $outerInset = 2.25 * $scale
        $innerInset = 4.25 * $scale
        $graphics.DrawEllipse(
          $outerPen,
          $outerInset,
          $outerInset,
          $size - $outerInset * 2,
          $size - $outerInset * 2
        )
        $graphics.DrawEllipse(
          $innerPen,
          $innerInset,
          $innerInset,
          $size - $innerInset * 2,
          $size - $innerInset * 2
        )

        $bitmap.Save($targetPath, [System.Drawing.Imaging.ImageFormat]::Png)
      } finally {
        if ($innerPen) { $innerPen.Dispose() }
        if ($outerPen) { $outerPen.Dispose() }
        $clipPath.Dispose()
        $graphics.Dispose()
        $bitmap.Dispose()
      }
    }
  } finally {
    $sourceImage.Dispose()
  }
}

Write-Output "Generated $($avatarFiles.Count * 4) native avatar map marker assets."
