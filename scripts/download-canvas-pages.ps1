<#!
	Downloads HTML from urls.txt for offline layout work (Cursor, static restructure).

	Canvas requires login: without cookies you only get the SSO / login HTML, not course pages.
	After logging into Canvas in Chrome/Edge:
	  1. Install extension "Get cookies.txt LOCALLY" (or similar).
	  2. Export cookies for silverfallsschools.instructure.com as cookies.txt
	  3. Run: .\scripts\download-canvas-pages.ps1 -CookieFile "C:\path\to\cookies.txt"

	Usage (from repo root):
	  pwsh -File .\scripts\download-canvas-pages.ps1
	  pwsh -File .\scripts\download-canvas-pages.ps1 -CookieFile .\cookies.txt -DelayMs 800
#>

param(
	[string] $UrlsFile = (Join-Path $PSScriptRoot "..\urls.txt"),
	[string] $OutDir = (Join-Path $PSScriptRoot "..\downloaded-pages"),
	[string] $CookieFile = "",
	[int] $DelayMs = 650
)

$ErrorActionPreference = "Stop"

function ConvertTo-SafeFileName {
	param([string] $Url)
	$u = $Url -replace "^https://", "" -replace "^[^/]+", ""  # drop host
	if ([string]::IsNullOrWhiteSpace($u)) { $u = "/_root" }
	$u = $u.Trim("/")
	if ([string]::IsNullOrWhiteSpace($u)) { $u = "root" }
	$u = $u -replace "[^a-zA-Z0-9._-]+", "_"
	if ($u.Length -gt 160) { $u = $u.Substring(0, 160) }
	return "$u.html"
}

if (-not (Test-Path -LiteralPath $UrlsFile)) {
	Write-Error "Missing urls file: $UrlsFile"
}

$rawLines = Get-Content -LiteralPath $UrlsFile | ForEach-Object { $_.Trim() } | Where-Object { $_ -match "^https://" }
$urls = New-Object System.Collections.ArrayList
$seen = @{}
foreach ($u in $rawLines) {
	if (-not $seen.ContainsKey($u)) {
		$seen[$u] = $true
		[void]$urls.Add($u)
	}
}

New-Item -ItemType Directory -Force -Path $OutDir | Out-Null

$dedupedPath = Join-Path (Split-Path -Parent $UrlsFile) "urls-deduped.txt"
$urls | Set-Content -LiteralPath $dedupedPath -Encoding UTF8
Write-Host "Deduped URL list: $dedupedPath ($($urls.Count) lines)"

$cookieArg = @()
if ($CookieFile -and (Test-Path -LiteralPath $CookieFile)) {
	$cookieArg = @("-b", $CookieFile)
	Write-Host "Using cookie jar: $CookieFile"
} else {
	Write-Warning "No -CookieFile (or file missing). Downloads will be login/public shells only, not real course HTML."
}

$manifest = New-Object System.Collections.ArrayList
$i = 0
foreach ($url in $urls) {
	$i++
	$name = ConvertTo-SafeFileName $url
	$outPath = Join-Path $OutDir $name

	Write-Host "[$i/$($urls.Count)] $url"
	Write-Host "         -> $name"

	$headers = @()
	if ($cookieArg.Count -eq 0) {
		# still send a browser UA; some endpoints are picky
	}

	$curlArgs = @(
		"-sS", "-L",
		"-A", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/123.0.0.0 Safari/537.36",
		"-o", $outPath,
		"-w", "%{http_code}`t%{url_effective}"
	) + $cookieArg + @($url)

	try {
		# Body -> -o file; write-out format -> stdout
		$metaLine = & curl.exe @curlArgs 2>&1
		$code = ""
		$final = ""
		if ($metaLine -match "^(\d+)\s+(.+)$") {
			$code = $Matches[1]
			$final = $Matches[2].Trim()
		}
		[void]$manifest.Add([ordered]@{
			url = $url
			file = $name
			http_code = $code
			final_url = $final
		})
	} catch {
		Write-Warning "curl failed for $url : $_"
		[void]$manifest.Add([ordered]@{
			url = $url
			file = $name
			error = "$_"
		})
	}

	if ($DelayMs -gt 0 -and $i -lt $urls.Count) {
		Start-Sleep -Milliseconds $DelayMs
	}
}

$manifestPath = Join-Path $OutDir "manifest.json"
$manifest | ConvertTo-Json -Depth 5 | Set-Content -LiteralPath $manifestPath -Encoding UTF8
Write-Host ""
Write-Host "Wrote $($urls.Count) files under: $OutDir"
Write-Host "Manifest: $manifestPath"
