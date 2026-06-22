Param(
    [string]$Root = '.',
    [string]$Outdir = 'reports\file_reports',
    [int]$MaxFiles = 0
)

Set-StrictMode -Version Latest
Add-Type -AssemblyName System.IO.Compression.FileSystem

$TextExts = '.md','.txt','.js','.json','.yaml','.yml','.dart','.py','.ts','.html','.css'
$Exclude = '.git','node_modules','build','dist','__pycache__','.venv','venv'

function Normalize-RelPath($root, $path){
    $r = (Resolve-Path $root).ProviderPath
    $p = (Resolve-Path $path).ProviderPath
    return $p.Substring($r.Length).TrimStart('\') -replace '\\','/'
}

function Extract-DocxText($path){
    try{
        $zip = [System.IO.Compression.ZipFile]::OpenRead($path)
        $entry = $zip.Entries | Where-Object { $_.FullName -ieq 'word/document.xml' }
        if(-not $entry){ $zip.Dispose(); return $null }
        $sr = $entry.Open()
        $reader = New-Object System.IO.StreamReader($sr)
        $xml = $reader.ReadToEnd()
        $reader.Close(); $sr.Close(); $zip.Dispose()
        # crude tag removal
        $text = [System.Text.RegularExpressions.Regex]::Replace($xml,'<[^>]+>',' ') -replace '\s+',' '
        return $text
    } catch { return $null }
}

function Should-Exclude($fullPath,$root){
    $relParts = (Normalize-RelPath $root $fullPath).Split('/')
    foreach($part in $relParts){ if($Exclude -contains $part){ return $true } }
    return $false
}

# prepare outdir
$rootPath = Resolve-Path $Root
$outDirPath = New-Item -ItemType Directory -Path $Outdir -Force

$records = @()
$count = 0

Get-ChildItem -Path $Root -Recurse -File | ForEach-Object {
    if($MaxFiles -gt 0 -and $count -ge $MaxFiles){ return }
    $file = $_
    if(Should-Exclude $file.FullName $Root){ return }
    $ext = $file.Extension.ToLower()
    $rec = [ordered]@{
        path = Normalize-RelPath $Root $file.FullName
        abs_path = $file.FullName
        size = $file.Length
        mtime = $file.LastWriteTimeUtc.ToString('o')
        ext = if($ext -ne ''){ $ext } else { $null }
        sha256 = $null
        text_snippet = $null
        word_count = $null
    }

    try{
        $hash = Get-FileHash -Path $file.FullName -Algorithm SHA256
        $rec.sha256 = $hash.Hash
    } catch { $rec.sha256 = $null }

    if($TextExts -contains $ext){
        try{
            $content = Get-Content -Raw -Encoding UTF8 -Path $file.FullName -ErrorAction Stop
            $rec.text_snippet = if($content.Length -gt 1000){ $content.Substring(0,1000) } else { $content }
            $rec.word_count = ($content -split '\s+').Count
        } catch { }
    } elseif($ext -eq '.docx'){
        $txt = Extract-DocxText $file.FullName
        if($txt){
            $rec.text_snippet = if($txt.Length -gt 1000){ $txt.Substring(0,1000) } else { $txt }
            $rec.word_count = ($txt -split '\s+').Count
        }
    }

    $records += (ConvertTo-Json $rec -Depth 5)
    # write per-file json
    $safeName = ($rec.path -replace '/','__')
    $jsonPath = Join-Path $outDirPath $safeName + '.json'
    $rec | ConvertTo-Json -Depth 5 | Out-File -FilePath $jsonPath -Encoding UTF8

    $count++
}

# write inventory.json as array
$inv = $records | ForEach-Object { $_ | ConvertFrom-Json }
$inv | ConvertTo-Json -Depth 5 | Out-File -FilePath (Join-Path $outDirPath 'inventory.json') -Encoding UTF8

# write CSV
try{
    $csvPath = Join-Path $outDirPath 'inventory.csv'
    $inv | Select-Object path,ext,size,mtime,word_count | Export-Csv -Path $csvPath -NoTypeInformation -Encoding UTF8
} catch { }

Write-Host "scanned $($inv.Count) files, outputs in $outDirPath"
