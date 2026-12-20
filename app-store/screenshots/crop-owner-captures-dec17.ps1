Add-Type -AssemblyName System.Drawing
$captureOutput = Join-Path $PSScriptRoot 'clean-dec17'
New-Item -ItemType Directory -Force -Path $captureOutput | Out-Null
$captureNames = @('01-goal','02-tour','03-today','04-learn-example','05-learn-resources')
$captureReceipt = @()
$contactSheet = [System.Drawing.Bitmap]::new(1180,512,[System.Drawing.Imaging.PixelFormat]::Format24bppRgb)
$contactGraphics = [System.Drawing.Graphics]::FromImage($contactSheet)
$contactGraphics.Clear([System.Drawing.Color]::Black)
for ($captureIndex=0; $captureIndex -lt 5; $captureIndex++) {
    $sourcePath = 'C:\Users\prans\Downloads\IMG_' + (3674+$captureIndex) + '.jpeg'
    $sourceBitmap = [System.Drawing.Bitmap]::new($sourcePath)
    $cropTop = if ($sourceBitmap.Height -eq 2556) { 177 } else { 0 }
    $cropRectangle = [System.Drawing.Rectangle]::new(0,$cropTop,1179,2379)
    $croppedBitmap = $sourceBitmap.Clone($cropRectangle,[System.Drawing.Imaging.PixelFormat]::Format24bppRgb)
    $croppedBitmap.SetResolution(96,96)
    $rawPath = Join-Path $captureOutput ($captureNames[$captureIndex] + '-crop.png')
    $croppedBitmap.Save($rawPath,[System.Drawing.Imaging.ImageFormat]::Png)
    $storeBitmap = [System.Drawing.Bitmap]::new(1179,2556,[System.Drawing.Imaging.PixelFormat]::Format24bppRgb)
    $storeBitmap.SetResolution(96,96)
    $storeGraphics = [System.Drawing.Graphics]::FromImage($storeBitmap)
    $storeGraphics.Clear([System.Drawing.Color]::FromArgb(8,10,9))
    $storeGraphics.DrawImageUnscaled($croppedBitmap,0,88)
    foreach ($pixelX in @(20,200,600,1100)) {
        foreach ($pixelY in @(20,200,800,1500,2300)) {
            if ($storeBitmap.GetPixel($pixelX,$pixelY+88).ToArgb() -ne $croppedBitmap.GetPixel($pixelX,$pixelY).ToArgb()) {
                throw 'Export changed source pixels; do not upload.'
            }
        }
    }
    $storePath = Join-Path $captureOutput ($captureNames[$captureIndex] + '-store.png')
    $storeBitmap.Save($storePath,[System.Drawing.Imaging.ImageFormat]::Png)
    $contactGraphics.DrawImage($storeBitmap,[System.Drawing.Rectangle]::new($captureIndex*236,0,236,512))
    $captureReceipt += [pscustomobject]@{
        sourceFile=[System.IO.Path]::GetFileName($sourcePath)
        sourceSha256=(Get-FileHash -LiteralPath $sourcePath -Algorithm SHA256).Hash.ToLowerInvariant()
        sourceWidth=$sourceBitmap.Width; sourceHeight=$sourceBitmap.Height
        crop=[pscustomobject]@{x=0;y=$cropTop;width=1179;height=2379}
        storeFile=[System.IO.Path]::GetFileName($storePath)
        storeSha256=(Get-FileHash -LiteralPath $storePath -Algorithm SHA256).Hash.ToLowerInvariant()
        canvas=[pscustomobject]@{width=1179;height=2556;pasteX=0;pasteY=88;scaled=$false;uiRedrawn=$false}
    }
    $storeGraphics.Dispose();$storeBitmap.Dispose();$croppedBitmap.Dispose();$sourceBitmap.Dispose()
}
$contactSheet.Save((Join-Path $captureOutput 'review-contact-sheet.jpg'),[System.Drawing.Imaging.ImageFormat]::Jpeg)
$contactGraphics.Dispose();$contactSheet.Dispose()
@{createdAt=(Get-Date -Format o);images=$captureReceipt;uploaded=$false;capturedFromExactBuild43=$false;provenance='Owner supplied December15 captures; two177px phone-status crops, three already-cropped originals. App pixels retained1:1, opaque neutral padding only; no generated UI or exact-build claim.'} | ConvertTo-Json -Depth 6 | Set-Content -LiteralPath (Join-Path $captureOutput 'manifest.json') -Encoding utf8
Write-Output 'Five exact crops and five Apple-sized opaque PNGs prepared; originals unchanged.'
