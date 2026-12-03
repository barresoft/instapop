$env:ANDROID_HOME = 'C:\Users\usuario\AppData\Local\Android\Sdk'
$env:JAVA_HOME = 'C:\Program Files\Android\Android Studio\jbr'
$env:PATH = $env:PATH + ';C:\Users\usuario\AppData\Local\Android\Sdk\cmdline-tools\latest\bin;C:\Users\usuario\AppData\Local\Android\Sdk\platform-tools'

Write-Host "Accepting licenses with yes..."
# Use a heredoc approach with cmd
$input = @"
y
y
y
y
y
y
y
y
"@
$input | cmd /c "`"$env:ANDROID_HOME\cmdline-tools\latest\bin\sdkmanager.bat`" --licenses"

Write-Host "Installing platform-tools, build-tools, platform..."
cmd /c "`"$env:ANDROID_HOME\cmdline-tools\latest\bin\sdkmanager.bat`" `"platform-tools`" `"build-tools;34.0.0`" `"platforms;android-34`""

Write-Host "Done!"