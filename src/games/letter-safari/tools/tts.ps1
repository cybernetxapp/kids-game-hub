# Letter Safari speech recorder (Windows only). Called by generate-audio.mjs; not used by the game.
#
# Reads a JSON list of jobs ({ id, text, spell, rate }), speaks each one with the chosen Windows
# voice into <OutDir>\<id>.wav (22.05 kHz mono), and writes <OutDir>\phones.json with the exact
# phonemes the engine said and when. Those timings are how individual letter sounds are cut out
# of real words, and how every word is checked to start with the right sound.
param(
  [Parameter(Mandatory = $true)][string]$Jobs,
  [Parameter(Mandatory = $true)][string]$OutDir,
  [string]$Voice = ''
)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Speech
Add-Type -ReferencedAssemblies System.Speech -TypeDefinition @"
using System;
using System.Collections.Generic;
using System.Text;
using System.Speech.Synthesis;
using System.Speech.AudioFormat;

public static class SafariTts {
  // SAPI 5 English phone ids (index = id) -> symbol.
  static readonly string[] Sym = {
    "", "-", "!", "&", ",", ".", "?", "_", "1", "2",
    "aa", "ae", "ah", "ao", "aw", "ax", "ay", "b", "ch", "d",
    "dh", "eh", "er", "ey", "f", "g", "h", "ih", "iy", "jh",
    "k", "l", "m", "n", "ng", "ow", "oy", "p", "r", "s",
    "sh", "t", "th", "uh", "uw", "v", "w", "y", "z", "zh"
  };

  public static string PickVoice(SpeechSynthesizer s, string wanted) {
    if (wanted.Length > 0) { s.SelectVoice(wanted); return wanted; }
    // Prefer New Zealand, then British, Australian, then any English voice.
    string[] cultures = { "en-NZ", "en-GB", "en-AU", "en-IE", "en-US" };
    foreach (var c in cultures) {
      foreach (var v in s.GetInstalledVoices()) {
        if (v.Enabled && v.VoiceInfo.Culture.Name == c && v.VoiceInfo.Gender == VoiceGender.Female) { s.SelectVoice(v.VoiceInfo.Name); return v.VoiceInfo.Name; }
      }
      foreach (var v in s.GetInstalledVoices()) {
        if (v.Enabled && v.VoiceInfo.Culture.Name == c) { s.SelectVoice(v.VoiceInfo.Name); return v.VoiceInfo.Name; }
      }
    }
    return s.Voice.Name;
  }

  public static string Say(SpeechSynthesizer s, string text, bool spell, int rate, string path) {
    var sb = new StringBuilder();
    EventHandler<PhonemeReachedEventArgs> h = (o, e) => {
      int id = e.Phoneme.Length > 0 ? (int)e.Phoneme[0] : 0;
      string sym = id < Sym.Length ? Sym[id] : ("#" + id);
      if (sb.Length > 0) sb.Append(",");
      sb.AppendFormat(System.Globalization.CultureInfo.InvariantCulture,
        "{{\"p\":\"{0}\",\"t\":{1:0.0},\"d\":{2:0.0}}}", sym, e.AudioPosition.TotalMilliseconds, e.Duration.TotalMilliseconds);
    };
    s.PhonemeReached += h;
    s.Rate = rate;
    s.SetOutputToWaveFile(path, new SpeechAudioFormatInfo(22050, AudioBitsPerSample.Sixteen, AudioChannel.Mono));
    var pb = new PromptBuilder();
    if (spell) pb.AppendTextWithHint(text, SayAs.SpellOut); else pb.AppendText(text);
    s.Speak(pb);
    s.SetOutputToNull();
    s.PhonemeReached -= h;
    return "[" + sb.ToString() + "]";
  }
}
"@

$list = Get-Content -Raw -Encoding UTF8 $Jobs | ConvertFrom-Json
$synth = New-Object System.Speech.Synthesis.SpeechSynthesizer
$used = [SafariTts]::PickVoice($synth, $Voice)
$parts = New-Object System.Collections.Generic.List[string]
foreach ($job in $list) {
  $wav = Join-Path $OutDir ($job.id + '.wav')
  $phones = [SafariTts]::Say($synth, [string]$job.text, [bool]$job.spell, [int]$job.rate, $wav)
  $parts.Add(('"{0}":{1}' -f $job.id, $phones))
}
$synth.Dispose()
$json = '{"voice":"' + $used + '","clips":{' + ($parts -join ',') + '}}'
[System.IO.File]::WriteAllText((Join-Path $OutDir 'phones.json'), $json, (New-Object System.Text.UTF8Encoding($false)))
Write-Output "Recorded $($list.Count) clips with $used"
