param([string]$Destination)
Add-Type -AssemblyName System.Drawing
$sizes = @(16,24,32,48,64,128,256)
$writer = [IO.BinaryWriter]::new([IO.File]::Create($Destination))
$writer.Write([uint16]0)
$writer.Write([uint16]1)
$writer.Write([uint16]$sizes.Count)
$offset = 6+16*$sizes.Count
$images = @()
foreach ($size in $sizes) {
    $image = [Drawing.Bitmap]::new($size,$size)
    $g = [Drawing.Graphics]::FromImage($image)
    $g.SmoothingMode = 'AntiAlias'
    $g.ScaleTransform($size/128,$size/128)
    function Paint-IconShape($color,$x,$y,$w,$h,[switch]$Circle) {
        $brush = [Drawing.SolidBrush]::new([Drawing.ColorTranslator]::FromHtml($color))
        if ($Circle) { $g.FillEllipse($brush,$x,$y,$w,$h) }
        else { $g.FillRectangle($brush,$x,$y,$w,$h) }
        $brush.Dispose()
    }
    $ink = '#162339'
    Paint-IconShape $ink 1 1 126 126 -Circle
    Paint-IconShape '#FFBC32' 6 6 116 116 -Circle
    $g.TranslateTransform(64,64)
    $g.RotateTransform(37)
    Paint-IconShape $ink -42 -27 84 75
    foreach ($x in @(-39,23)) {
        foreach ($y in @(-23,-11,1,13,25,37)) { Paint-IconShape '#48546B' $x $y 16 8 }
    }
    Paint-IconShape '#1C80CD' -27 -23 54 65
    Paint-IconShape '#62DEFF' -27 -23 54 7
    Paint-IconShape $ink -9 -57 18 55
    Paint-IconShape $ink -13 -60 26 17
    Paint-IconShape '#56D1FF' -7 -51 14 5
    Paint-IconShape $ink -26 -19 52 52 -Circle
    Paint-IconShape '#18ABF2' -21 -15 42 42 -Circle
    Paint-IconShape '#E0FBFF' -10 -8 20 8
    Paint-IconShape '#E0FBFF' -4 -8 8 21
    $stream = [IO.MemoryStream]::new()
    $image.Save($stream,[Drawing.Imaging.ImageFormat]::Png)
    $bytes = $stream.ToArray()
    $images += ,$bytes
    $stream.Dispose()
    $g.Dispose()
    $image.Dispose()
    $writer.Write([byte]($size%256))
    $writer.Write([byte]($size%256))
    $writer.Write([uint16]0)
    $writer.Write([uint16]1)
    $writer.Write([uint16]32)
    $writer.Write([uint32]$bytes.Length)
    $writer.Write([uint32]$offset)
    $offset += $bytes.Length
}
foreach ($bytes in $images) { $writer.Write([byte[]]$bytes) }
$writer.Dispose()
