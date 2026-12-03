# Download Android command line tools
$url = 'https://dl.google.com/android/repository/commandlinetools-win-11076708_latest.zip'
$output = 'C:\Users\usuario\AppData\Local\Android\Sdk\cmdline-tools.zip'
$ProgressPreference = 'SilentlyContinue'
Invoke-WebRequest -Uri $url -OutFile $output

# Extract using Windows Shell
$shell = New-Object -ComObject Shell.Application
$zip = $shell.NameSpace($output)
$dest = $shell.NameSpace('C:\Users\usuario\AppData\Local\Android\Sdk\cmdline-tools')
$dest.CopyHere($zip.Items(), 0x10)

# Wait for extraction
Start-Sleep -Seconds 5

# Move to latest
if (Test-Path 'C:\Users\usuario\AppData\Local\Android\Sdk\cmdline-tools\cmdline-tools') {
    Move-Item -Path 'C:\Users\usuario\AppData\Local\Android\Sdk\cmdline-tools\cmdline-tools' -Destination 'C:\Users\usuario\AppData\Local\Android\Sdk\cmdline-tools\latest' -Force
}

Remove-Item $output -ErrorAction SilentlyContinue

Write-Host "Command line tools installed"