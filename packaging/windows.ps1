param([string]$WebViewSDK = (Join-Path $HOME '.nuget\packages\microsoft.web.webview2\1.0.3719.77'))
$ErrorActionPreference='Stop'
$project=Split-Path -Path $PSScriptRoot -Parent
$dist=Join-Path $project 'dist'
$root=Join-Path $dist 'Windows-x64'
$runtime=Join-Path $root 'Runtime'
$game=Join-Path $root 'Game'
$licenses=Join-Path $runtime 'Licenses'
$compiler=Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
$assets=Join-Path $WebViewSDK 'lib\net462'
$icon=Join-Path $dist 'Hall04.ico'
if (!(Test-Path -LiteralPath $compiler)) { throw "Missing .NET Framework compiler" }
if (!(Test-Path -LiteralPath $assets)) { throw "Pass the Microsoft.Web.WebView2 1.0.3719.77 SDK directory to -WebViewSDK" }
New-Item -ItemType Directory -Path $game,$licenses -Force | Out-Null
Copy-Item -LiteralPath (Join-Path $dist 'Hall04.html') -Destination $game
Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'Hall04.exe.config') -Destination $root
Copy-Item -LiteralPath (Join-Path $project 'THREE-LICENSE.txt') -Destination $licenses
Copy-Item -LiteralPath (Join-Path $project 'LICENSE') -Destination $root
Copy-Item -LiteralPath (Join-Path $project 'NOTICE.txt') -Destination $root
Copy-Item -LiteralPath (Join-Path $WebViewSDK 'LICENSE.txt') -Destination (Join-Path $licenses 'WebView2-LICENSE.txt')
Copy-Item -LiteralPath (Join-Path $WebViewSDK 'NOTICE.txt') -Destination (Join-Path $licenses 'WebView2-NOTICE.txt')
Copy-Item -LiteralPath (Join-Path $WebViewSDK 'runtimes\win-x64\native\WebView2Loader.dll') -Destination $runtime
$refs=@()
foreach ($part in @('Core','WinForms')) {
    $dll=Join-Path $assets "Microsoft.Web.WebView2.$part.dll"
    Copy-Item -LiteralPath $dll -Destination $runtime
    $refs+="/reference:$dll"
}
$instructions=Get-Content -LiteralPath (Join-Path $PSScriptRoot 'Play.txt') -Encoding UTF8 -Raw
[IO.File]::WriteAllText((Join-Path $root 'README.txt'),($instructions -replace "`r?`n","`r`n"),[Text.UTF8Encoding]::new($true))
node.exe (Join-Path $PSScriptRoot 'icon.cjs') $icon
if ($LASTEXITCODE -ne 0) { throw 'Icon build failed' }
& $compiler '/nologo' '/target:winexe' '/optimize+' '/platform:x64' '/codepage:65001' "/out:$root\Hall04.exe" "/win32icon:$icon" "/win32manifest:$PSScriptRoot\app.manifest" '/reference:System.dll' '/reference:System.Drawing.dll' '/reference:System.Windows.Forms.dll' @refs (Join-Path $PSScriptRoot 'Hall04.cs')
if ($LASTEXITCODE -ne 0) { throw 'Windows build failed' }
Get-ChildItem -LiteralPath $root -Recurse -File | Select-Object Name,Length
