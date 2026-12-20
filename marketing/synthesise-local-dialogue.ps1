param([string]$FilmFolder = 'marketing/local-3d-rize-talking-2026-12-17')
Add-Type -AssemblyName System.Speech
$voiceRoot = (Resolve-Path -LiteralPath $FilmFolder).Path
$dialogue = Get-Content -LiteralPath (Join-Path $voiceRoot 'dialogue.json') -Raw | ConvertFrom-Json
$voiceSynth = New-Object System.Speech.Synthesis.SpeechSynthesizer
try {
    $voiceSynth.Rate = 2
    for ($cue = 0; $cue -lt $dialogue.Count; $cue++) {
        $voiceSynth.SelectVoice($dialogue[$cue].voice)
        $voiceSynth.SetOutputToWaveFile((Join-Path $voiceRoot ('voice-' + $cue + '.wav')))
        $spoken = [System.Security.SecurityElement]::Escape($dialogue[$cue].text)
        $spoken = $spoken.Replace('Rize', '<sub alias="rise">Rize</sub>')
        $ssml = '<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="en-CA">' + $spoken + '</speak>'
        $voiceSynth.SpeakSsml($ssml)
        $voiceSynth.SetOutputToNull()
    }
} finally { $voiceSynth.Dispose() }
Write-Output 'Character speech synthesised locally with installed stock voices.'
