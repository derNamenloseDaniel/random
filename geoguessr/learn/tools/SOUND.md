# Sound: how the maps should sound

The example is GeoGuessr: its style, never its audio. No file, sample or melody of the game may be copied, traced or rebuilt here, this repository is public. What plays is made in `learn/sound.js`, or a file from its table `TRACKS`. Listen: `tools/sounds.html`.

Research of December 2026. **Read** = a public source says so, in our words. **Measured** = a number from a public listing. **Unknown** = not found, so the rule is our own choice.
No audio of the game was heard or analyzed: the game's site, its changelog and the video servers could not be reached. So loudness, key, tempo, brightness and attack times are all unknown.

## What is known about GeoGuessr

| Topic | Fact | Kind |
| --- | --- | --- |
| Is there music? | Yes. Tracks for playing alone, in the lobby, between rounds and in duels [1][2][3]. A patch note of a 13 September adds "more music" [4]. A new set was uploaded in February 2026, with one track per topic and one for a menu [5] | read |
| Shape | Short loops: 36 s for each of 4 round tracks, 27 s for each of 4 battle royale rounds, 32 s between rounds, 36 s in the lobby [1] | measured |
| Layers | The rounds 1 to 4 have the same length each [1], a listener calls the solo tracks "layers of one track" [2]. So: one piece, more or fewer instruments | measured, read |
| Duel | The ranked music climbs in 4 steps with the rounds [6]. Listeners: suspense and focus at once, like a heist film [3]. Older duels had an own track for one kind of round [7] | read |
| Alone | Listeners: calm, nostalgic, early morning, far from home. Compared with Boards of Canada, Aphex Twin's ambient records and Petit Biscuit. Small dry clicks, like blocks in Minecraft [2][8] | read |
| Volumes | Separate sliders for effects and music, and all sound off [9] | read |
| Effects | About 0 to 6 s long: guess locked 1 s, my guess 3 s, opponent guessed 3 s, pin shown under 1 s, points gained 3 s, points lost 2 s, coins 3 s, won 4 s, lost 5 s, bullseye 6 s [1] | measured |
| Last seconds | One long effect of 18 s for the timer, 7 s for the start of a game with its 5 seconds [1]. A duel gives 15 s after the first guess [10] | measured, read |
| Duel end | Several sounds one after the other, a patch note aligned them [4]. Listeners of the old duel music wait for a bell [7] | read |

**Unknown:** who wrote the music (listeners ask, nobody answers), sounds of buttons and of a level up, where exactly it is silent, how loud music is next to effects. One review says the Steam version had no music at all at its start [11], other sources disagree.

## Rules

1. **A tune, not a carpet.** Each mood is a fixed loop of 8 bars, 15 to 30 s, with one short idea that comes back. No notes by chance, no chord that only stands there.
2. **Layers.** Every time round, other instruments play. A pass with very little belongs to it: the ear needs rest.
3. **Calm alone:** electric piano, soft plucks, small wooden clicks, a little wobble as from an old tape. No drum in lessons.
4. **Duel and time rush climb in 4 steps** with the progress of the round, always at the start of a bar. More instruments, not more volume.
5. **Every note ends.** Long tones swell and go. Nothing harsh: little above 5 kHz, no bare saw or square wave.
6. **Effects win.** At the volumes of the start music is about 10 dB below the sound of a right answer. It steps back for the countdown and for the end of a round.
7. **One key.** C major and A minor, as the effects, so that no effect sounds wrong over the music.
8. **Effects are short and rounded.** The last seconds build up, the end of a duel may ring longer than an answer.
9. **Our own choice:** all music is off at first, effects are on. A quiz can be open beside the game, which has its own sound.

## What the owner decided (December 2026)

- Generated music is not enough. Quizzes and duels get intense, motivating music that becomes more drastic with time, lessons something relaxed that helps to focus. Both as recorded tracks under a free license.
- Until then: a map, a quiz, a duel and the result play `WALKS` (the first music), a lesson and time rush play `TUNES`. The rules above are for what is written here.
- Music in quizzes and duels, and music while learning and looking around, are two switches. Both are off at first. The result belongs to the second one.
- The bell in `won`, the ticks from 5 seconds on and `rival` stay.

## Recorded tracks

**Where:** files in `learn/music/`, one line for each mood in `TRACKS` in `learn/sound.js`. The fields are explained there. The credits are in the same line, other pages read them as `Sound.tracks`.

**How it plays:** all files of a track start on the same sample. The step (0 to 3) follows the furthest of three things: what I have solved, what the other one has done, the time. It changes at the start of a bar and takes one bar. With 2 or 3 files the steps are shared out. Effects push the music back by 8 to 9 dB.

**What a file has to be like**

| | |
| --- | --- |
| Format | MP3, 44.1 kHz, stereo, 128 kbit/s: plays in every browser. Lessons can do with 96 kbit/s |
| Length | whole bars, 8 or 16 of them, 15 to 40 s. Longer costs memory: 1 minute of one file takes about 21 MB once decoded |
| Size | about 16 KB per second and file. 30 s are 0.5 MB, a duel with 4 files 2 MB |
| Tempo | the same from start to end, and known exactly. 0.1 bpm off is 25 ms too much or too little after 30 s at 120 bpm |
| Versions | 2 to 4 files of the same piece, same tempo, length and start, the quietest first. Best are stems (`"layers"`), then mixes of different strength (`"versions"`). Only one file: `"rise"` opens a filter |
| Around the loop | half a second of the music before the loop and half a second after it, `start:.5`. Measured in Chrome with MP3, Vorbis, Opus and AAC: no gap and no click. Without it Opus clicks, and other browsers cut the start of an MP3 differently |
| Loudness | any, but the same relation between the files. `volume` evens it out |

From a loop of exactly 16 s (8 bars at 120 bpm) to such a file. 15.5 is its length minus half a second:

```bash
ffmpeg -i loop.wav -filter_complex "[0]asplit=3[a][b][c];[a]atrim=start=15.5,asetpts=N/SR/TB[p];[c]atrim=end=0.5,asetpts=N/SR/TB[q];[p][b][q]concat=n=3:v=0:a=1" -ar 44100 -b:a 128k duel-1.mp3
```

Loudness (`I:` in LUFS, of the fullest step), for `volume`:

```bash
ffmpeg -i duel-1.mp3 -af ebur128 -f null -
```

**When it is not there:** not decoded within 1.5 s, the generated music starts and the track takes over later. A missing or too short file, or a page opened as a local file (browsers load nothing for it): the generated music stays. Nothing is loaded while the switch of that mood is off, and only the last two tracks stay in memory.

## Sources

1. Track names and lengths of a listing of the game's files, only the text was read: downloads.khinsider.com, "GeoGuessr (Online)", 110 files
2. YouTube playlist "GeoGuessr BGM" (13 tracks, 2023 and 2024), titles, lengths and comments
3. YouTube 20R4dgRCd8Y, "Multiplayer duel ranked" (April 2024), comments
4. geoguessr.canny.io, patch notes of a 13 September, as quoted by a search engine
5. YouTube q0ZWlAqTJ4w, "New Soundtrack" (February 2026), its chapters
6. YouTube pV2pC-mPUGU, "Ranked Soundtrack Extended" (March 2025), comments with the times of rounds 1 to 4
7. YouTube T6AzlVQOHjQ, "all duels music" (September 2022), comments
8. YouTube c4Z3S7FUatY, "Ambient", and zpkpRVjnxZ8, comments
9. community.aarp.org, FAQ about GeoGuessr, as quoted by a search engine
10. github.com/Rawblocky/geoguessr-ghost-duels, as quoted by a search engine
11. united-critics.com, review of the Steam Edition, as quoted by a search engine
