# Letter Safari

An alphabet, phonics and early-spelling adventure for ages 4 to 7, in the **Learning** section of the
Kids Game Hub. The child explores four places (Sunny Savannah, Jungle Adventure, Ocean Explorer and
Woodland Discovery), meets each letter, and discovers an animal for every letter of the alphabet to
fill their Safari Animal Book.

It runs fully offline. There are no accounts, links, ads, purchases, timers or lives. Progress is
saved per child through the hub (`sdk.progress`) after every answer.

## How it plays

| Place | What happens |
| --- | --- |
| Title | Play / Continue, Letters, Animal Book, Camp, Progress, and the explorer (tap to change). |
| Safari Map | The four places (each opens after 4 missions in the one before), the camp, the **Sound Trail** (opens at 6 animals) and **Ranger Patrol** (practice, once 2 letters are known). |
| A place | One hiding bush per letter. Tapping a bush starts that letter's mission; found animals wander about and can be replayed. |
| Mission | About 5 varied steps: meet the letter, then a mix of finding, matching case, listening, first sounds, spotting objects and tracing, plus one gentle review step for a letter that needs it. Ends with the animal discovery and 1 to 3 stars, plus whatever opened up or how many stars the next camp treasure needs. A half-finished mission carries on where it stopped, from Continue or from its bush. |
| Sound Trail | The phonics progression: listen and match sounds, blend CVC words, build words, rhymes and middle sounds. |
| Ranger Patrol | A short trip that brings back the letters the child finds hardest. |
| Animal Book | 26 stickers; undiscovered animals are silhouettes. Each page has the name, letter, sound, home and two facts, all read aloud. |
| Camp | Treasures unlocked by stars (and a golden statue for each completed place) to arrange freely. |
| Progress | A letter garden for the child; behind a grown-ups question, an overview, per-skill table, difficulty and settings, a Sound check of every letter sound, and reset. |

### Phonics rules the content follows

* A letter's **name** and its **sound** are always taught separately: "This is B. It says /b/."
* Sounds are **pure**: no added "uh" (/b/ not "buh", /m/ not "muh"). Each sound is cut out of a recorded
  real word at its acoustic boundaries (see "Audio" below). Continuous sounds (/m/, /s/, /f/, vowels)
  are stretched so they can be heard clearly; stop sounds (/b/, /t/, /k/) are short bursts.
* Z is **zed**. Vowels teach their short sound first (/æ/ as in ant); the name is mentioned as "also says
  its name".
* C teaches /k/ first and /s/ (city) as "also says"; G teaches /g/ first and /dʒ/ (giraffe) as "also
  says". X is /ks/ **at the end** of words (fox, box). Q is taught with its friend u, /kw/.
* Sound questions never offer two letters that make the same sound (c/k, x/s, q/k). Picture questions
  never offer a decoy that starts with the target sound.
* Look-alike letters (b/d/p/q, m/w, n/u...) are kept out on Beginner, appear on Standard once the letter
  is going well, and always on Challenge. Letters a child has actually muddled are preferred as decoys.

### How it adapts

Every answer updates a per-letter, per-skill record (capital, small, name, sound, sound in words,
writing). Skills move through Leitner boxes 0 to 5 with spaced review intervals (now, 4 minutes,
16 hours, 2 days, 5 days, 12 days). Boxes above 2 only rise when the skill was actually due, so a burst
of right answers in one sitting cannot make a letter "confident". Needing a hint steps a skill back one
box. A weakness score (recent misses, low box, overdue) ranks the letters; missions slip in one review
step and Ranger Patrol is built from the neediest letters, so a child who knows A, B and C but struggles
with D and G sees D and G much more often, as part of the adventure rather than as a test.

States shown to grown-ups: **Not started** (never practised), **Learning** (box 0 to 1),
**Practising** (2 to 3), **Confident** (4 to 5, which needs success over several days).

## Files

```
game.config.ts        registration (Learning section)
index.ts              entry point: defineReactGame(LetterSafari)
LetterSafari.tsx      the shell: save, audio, screens and hub lifecycle
game.css              all styles, scoped under .letter-safari
data/                 everything you would edit to change content (plain TypeScript data)
  phonemes.ts         the sounds: IPA, which recorded word each is cut from, SAPI phones to check
  letters.ts          A to Z: names, sounds, examples, animal, look-alikes, tracing strokes
  words.ts            every word with a picture: first/last sound, graphemes for blending, rhyme
  animals.ts          the 26 animals with habitat and two facts
  environments.ts     the four places, their letters and unlock rules
  sequence.ts         the phonics stages (s a t p i n, m d g o, ...) and teaching order
  missions.ts         the activity types and the mission recipes
  rewards.ts          camp treasures, explorer options
engine/               rules, no React: mastery, review planner, questions, progress, save repair, tracing
art/                  SVG art
  animalKit.tsx       shared fur shading, eyes, legs and shadows
  animals*.tsx        the 26 animals, one file per place; animals.tsx puts them together
  sceneKit.tsx        shared trees, plants, clouds and the hiding bush
  scenes.tsx          the four places, the map and the camp (keep the main features near x = 400)
  explorer, camp, pictures.tsx
ui/                   React screens and activities
audio/clips.ts        the list of every clip (lines, names, sounds, words, facts)
audio/clips/*.mp3     the bundled recordings (generated, see below)
audio/report.json     what the voice actually said in each clip, and where each sound was cut
audio/voice.ts        playback (Web Audio), sound effects and the music loop
tools/                the audio generator (Windows only)
LetterSafari.test.tsx tests: content, rules, saves and screens
LetterSafari.flow.test.tsx tests: what the child hears, leaving and pausing, help, damaged saves, finger tracing
```

## Adding and changing content

### Add or change a word

Add it to `data/words.ts`. Use `cvc('mug', ['m', 'u', 'g'])` for words that can be blended (each letter
paired with its sound id), or `w({...})` for others, giving `starts` (the first sound id), `ends` if it
ends with a taught sound, `rhyme` if it rhymes with other words, and `picture`. Add a picture for it in
`art/pictures.tsx` (a 100 x 100 SVG) unless it is an animal. Then regenerate the audio so it has a
`word-<id>` clip. Check the word in a normal NZ/UK accent: the tests check the recorded voice's first
sound, but only you can judge regional pronunciation.

### Add an example to a letter

Add the word's id to that letter's `examples` in `data/letters.ts` (the first example after the animal
is used first in "find something that starts with..."). The tests fail if the word does not start with
the letter's main sound.

### Add or swap an animal

Change the animal in `data/animals.ts` (name, letter, environment, habitat, two short facts that are
true), set `animal` on the letter in `data/letters.ts`, add the word to `data/words.ts`, and draw it in
the `art/animals*.tsx` file for its place (a 200 x 200 SVG using `animalKit.tsx` and the `lsa-*` group
classes so it can animate). Then regenerate the audio (the name, the "You discovered..." line and both facts are clips).

### Add a phonics stage or a digraph

Add a stage to `PHONICS_STAGES` in `data/sequence.ts` with its new `sounds` (phoneme ids), the
`graphemes` that show them, and `words` that use only sounds from this stage and earlier (the tests
enforce this). New sounds need a phoneme in `data/phonemes.ts`: choose a source word where the sound is
easy to cut out cleanly (ideally followed by a voiceless stop), give the indices of the phones to keep
and the SAPI phones expected. Letter teams such as `sh` work in blending and building as long as the
word's `parts` use the team as one grapheme, e.g. `['sh', 'sh']`. The vowel-teams stage (oo, ee, ai)
already has its sounds defined and is marked `future` until it has words.

### Add an activity type

1. Add the type to `ActivityType` in `data/missions.ts` and use it in a recipe or the trail builder.
2. Add its question shape to `Question` and a case to `buildQuestion` in `engine/questions.ts`, and say
   which skill it practises in `skillsFor`.
3. Write the component in `ui/` (use `useChoiceFlow` for anything with choices, so hints, the gentle
   wrong-answer handling and the answer reveal stay consistent), and add it to the switch in `ui/Run.tsx`.
4. Any new spoken instruction goes in `LINES` in `audio/clips.ts`, then regenerate the audio.

### Add a place

Add it to `ENVIRONMENTS` in `data/environments.ts` with its letters (move them from another place), an
`unlockAfter` count and a map position, add a scene to `art/scenes.tsx` and `SCENES`, hiding spots in
`SPOTS` in `ui/Screens.tsx`, a theme in `game.css` (`.ls-theme--<id>`) and, optionally, a statue in
`data/rewards.ts`.

## Audio

All speech and letter sounds are bundled mp3 files, so the game works offline and sounds the same on
every device. Device speech is used only as a fallback for a spoken line that fails to load, and never
for letter sounds. Sound effects and music are synthesised. Everything respects the hub's Sound and
Music settings, and every instruction has a replay button. While the game is paused, `say()` waits and then
repeats the clip that was cut off, so awaiting it also keeps an activity from running on behind the pause screen.
After any wait, an activity must check `useAlive()` before it speaks or moves on, because the child may have left.

The narrator is **Ryan**, a voice of the local AI speech model Qwen3-TTS (12Hz 1.7B CustomVoice),
used for every clip so the game always sounds like one friendly guide. The clips are generated on
Windows:

```powershell
$env:QWEN_TTS_PYTHON = "C:\path\to\qwen-tts-venv\Scripts\python.exe"
node src/games/letter-safari/tools/generate-audio.mjs
```

The Python environment needs `qwen-tts` (with PyTorch and a CUDA GPU) and `faster-whisper`; set
`HF_HOME` if the models live outside the default Hugging Face cache. `ffmpeg` must be on the PATH.
Options: `--only <id,id>` to regenerate a few clips, `--speaker <name>` for another Qwen voice,
`--keep` to keep the intermediate recordings, `--reuse <folder>` to re-cut and re-encode from a kept
folder without recording again, and `--engine sapi` to record with the Windows voice instead (with
`--voice "<voice name>"`). Generating everything takes about half an hour on an RTX 3080.

How speech is checked: Qwen sometimes babbles or laughs, especially on a single word, so every take
is transcribed by Whisper and kept only if it says the right words; otherwise another take is made
(up to 6, or `QWEN_MAX_TAKES`). Single letters and words are said as a second sentence after a
carrier ("Here is the next word. Bat."), cut at the pause, and checked again on their own. A clip
that never passes keeps its previous recording, and the generator lists it. Whisper's transcript is
stored as `heard` in `audio/report.json`. Whisper writes "zed" as "z", so listen to the Z name by ear.

How letter sounds are made: the Windows speech engine still runs, but only as a pronunciation
dictionary. It reports the phonemes of every word (checked against the expected ones, stored as
`phones` in the report, and audited by the tests) and roughly where they fall. The sound itself is cut
from Ryan saying the source word (for example "bat"), at boundaries found acoustically (energy and
zero-crossing rate in 5 ms frames). A stop such as /b/ is cut from its burst to the moment the vowel
starts, so no "uh" is kept; hissing sounds end where the hiss stops; continuous sounds are cut from
their steady part and stretched without changing pitch. Every cut is recorded in `audio/report.json`,
and the tests check it. **Listen to the result** in Progress, Grown-ups, Sound check: the cuts are
measured, but only an ear can confirm a sound is pure.

Ryan is an American voice, so a few vowels follow US speech; the clearest example is the short o in
"octopus" and "dog". The recordings made with the Windows voice before the switch are in git history.

## Tests

`npx vitest run src/games/letter-safari` covers the registration, the A to Z data and phonics rules
(including an audit of what the recorded voice actually says), the phonics progression, distractor
rules, mastery and spaced review (including "knows A, B, C, struggles with D and G"), progression and
unlocks, save repair, tracing every letter, and the game itself against the mock SDK (first run,
saving after every answer, resuming, separate children, pause and calm motion, the grown-ups gate).
