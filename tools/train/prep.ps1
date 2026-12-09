# Gom ảnh tiền Việt + tiền đô thành thư mục theo lớp, thu nhỏ về cạnh dài 320px (JPEG)
param([string]$Out = "$PSScriptRoot\data")
Add-Type -AssemblyName System.Drawing
Add-Type -AssemblyName System.IO.Compression.FileSystem
$dl = "$env:USERPROFILE\Downloads"
if (Test-Path $Out) { Remove-Item $Out -Recurse -Force }
New-Item -ItemType Directory -Force $Out | Out-Null
$enc = [Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq 'image/jpeg' }
$ep = New-Object Drawing.Imaging.EncoderParameters 1
$ep.Param[0] = New-Object Drawing.Imaging.EncoderParameter ([Drawing.Imaging.Encoder]::Quality), 88L
$count = @{}

function Save-Img([byte[]]$bytes, [string]$cls, [int]$rot = 0) {
  try {
    $ms = New-Object IO.MemoryStream (,$bytes)
    $src = [Drawing.Image]::FromStream($ms)
    # Ảnh điện thoại: xoay theo EXIF
    if ($src.PropertyIdList -contains 0x0112) {
      $o = $src.GetPropertyItem(0x0112).Value[0]
      switch ($o) { 3 { $src.RotateFlip('Rotate180FlipNone') } 6 { $src.RotateFlip('Rotate90FlipNone') } 8 { $src.RotateFlip('Rotate270FlipNone') } }
    }
    if ($rot -eq 180) { $src.RotateFlip('Rotate180FlipNone') }
    $k = [Math]::Min(1.0, 320.0 / [Math]::Max($src.Width, $src.Height))
    $w = [int]($src.Width * $k); $h = [int]($src.Height * $k)
    $bmp = New-Object Drawing.Bitmap $w, $h
    $g = [Drawing.Graphics]::FromImage($bmp); $g.InterpolationMode = 'HighQualityBicubic'
    $g.DrawImage($src, 0, 0, $w, $h); $g.Dispose()
    $dir = Join-Path $Out $cls; if (-not (Test-Path $dir)) { New-Item -ItemType Directory $dir | Out-Null }
    $count[$cls] = 1 + [int]$count[$cls]
    $bmp.Save((Join-Path $dir ("{0:D4}.jpg" -f $count[$cls])), $enc, $ep)
    $bmp.Dispose(); $src.Dispose(); $ms.Dispose()
  } catch { Write-Warning "bỏ qua 1 ảnh lỗi ($cls): $_" }
}
function Read-Entry($e) { $s = $e.Open(); $m = New-Object IO.MemoryStream; $s.CopyTo($m); $s.Close(); $m.ToArray() }
function Is-Img($n) { $n -match '\.(jpe?g|png|webp|bmp)$' }

# 1) Bộ tiền Việt tải về (archive.zip) — tối đa 150 ảnh/lớp để cân bằng
$map = @{ '000000'='Vat_la'; '001000'='1k'; '002000'='2k'; '005000'='5k'; '010000'='10k'; '020000'='20k'; '050000'='50k'; '100000'='100k'; '200000'='200k'; '500000'='500k' }
$z = [IO.Compression.ZipFile]::OpenRead("$dl\archive.zip")
foreach ($k in $map.Keys) {
  $z.Entries | Where-Object { $_.FullName -like "dataset/$k/*" -and (Is-Img $_.Name) } | Get-Random -Count 150 -SetSeed 7 | ForEach-Object { Save-Img (Read-Entry $_) $map[$k] }
}
$z.Dispose()

# 2) Ảnh nhóm tự chụp (ảnh thật, quan trọng nhất)
foreach ($p in @(@("$dl\Data_tien (2)\Data_tien\1000", '1k'), @("$dl\Data_tien (2)\Data_tien\2000", '2k'), @("$dl\Data_tien (2)\Data_tien\5000", '5k'))) {
  Get-ChildItem $p[0] -File | Where-Object { Is-Img $_.Name } | ForEach-Object { Save-Img ([IO.File]::ReadAllBytes($_.FullName)) $p[1] }
}
foreach ($p in @(@('1000_mat_sau.zip','1k'), @('10k-20261208T152216Z-1-001.zip','10k'), @('20k-20261208T152218Z-1-001.zip','20k'), @('50k-20261208T152221Z-1-001.zip','50k'), @('100k-20261208T152222Z-1-001.zip','100k'), @('200k-20261208T152248Z-1-001.zip','200k'), @('500k-20261208T152248Z-1-001.zip','500k'))) {
  $z = [IO.Compression.ZipFile]::OpenRead("$dl\$($p[0])")
  $z.Entries | Where-Object { Is-Img $_.Name } | ForEach-Object { Save-Img (Read-Entry $_) $p[1] }
  $z.Dispose()
}

# 3) Tiền đô (dataset.zip): tên file "100_usd_..." → lớp USD_100. Thêm bản xoay 180° (cầm ngược tờ tiền)
$z = [IO.Compression.ZipFile]::OpenRead("$dl\dataset.zip")
$z.Entries | Where-Object { $_.FullName -like 'dataset/*/images/*' -and (Is-Img $_.Name) } | ForEach-Object {
  $v = ($_.Name -split '_')[0]; $b = Read-Entry $_
  Save-Img $b "USD_$v"; Save-Img $b "USD_$v" 180
}
$z.Dispose()

$count.GetEnumerator() | Sort-Object Name | ForEach-Object { "{0,-8} {1}" -f $_.Name, $_.Value }
