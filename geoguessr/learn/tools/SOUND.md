# Sound: how the maps should sound

The example is GeoGuessr: its style, never its audio. No file, sample or melody of the game may be copied, traced or rebuilt here, this repository is public. The sounds are made in `learn/sound.js`, the music is free music from its table `TRACKS`. Listen: `tools/sounds.html`.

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

1. **Music only where something is played or learned:** quiz, time rush, duel, lesson. Nothing begins on the start page, music that is already playing goes on there. Silent in the profile, in the lobby and at the result, so that the sound of the result stands alone. Looking around on a map can have music, but only if somebody chooses it.
2. **Quiz, time rush and duel climb** with the round, always at the start of a bar: another version of the same piece, fuller, only a little louder (1 to 3 dB).
3. **Lessons are calm:** one piece that does not climb.
4. **Loops of whole bars**, without a seam, 14 to 60 s.
5. **Effects win.** At the volumes of the start (sounds 60, music 35) music is 8 to 9 dB below the sound of a right answer. It steps back by another 8 to 9 dB for the countdown and for the end of a round.
6. **One loudness for all pieces.** `volume` in the table evens them out. The relation between the versions of one piece stays as it is in the files.
7. **Effects fit each other:** C major without half steps, short and rounded, little above 5 kHz. The last seconds build up, the end of a duel may ring longer than an answer.
8. **Music is on from the first visit**, at a moderate volume, and starts with the first click. So mute has to be one click or tap away, always: the speaker on the map, in a lesson between Back and Next, key M. Whoever has turned it off never hears it again by itself.

## What the owner decided (December 2026)

- Six pieces by Abstraction, "Music Loop Bundle", CC0. The generated music is gone, if a file cannot be loaded it is silent.

| Situation | At first | Can be |
| --- | --- | --- |
| Time rush | Never Miss | Never Miss, Pulse, Cloak of Darkness, Off |
| Quiz | Pulse | the same |
| Duel | Cloak of Darkness | the same |
| Lessons | Lost in Space | Lost in Space, Off |
| Looking around | Off | Layers, Drift, Off |

- The bell in `won`, the ticks from 5 seconds on and `rival` stay.

## The music

**Where:** files in `learn/music/`, one line for each piece in `TRACKS` in `learn/sound.js`, what can be chosen for which situation in `CHOICE`, the first choice in `FIRST`. The credits are in the same line (other pages read them as `Sound.tracks`) and in `learn/music/CREDITS.txt`.

**How it plays:** one file at a time. The step (0 to 3) follows the furthest of three things: what I have solved, what the other one has done, the time. With 3 files the steps are shared out. The next version comes in at the start of a bar, in step with the one before, and takes one bar. Pieces with `turns` do not climb: after so many times round the next version comes, there and back (Layers after 2 minutes, Drift after 1:40).

**What is loaded:** nothing with the page, nothing while muted or off. The first file when the quiz or lesson starts (0.2 to 0.8 MB), every other one when its step is reached. Only the piece that plays stays in memory, of `turns` only the version that plays: 1 minute takes about 21 MB once decoded. A file that cannot be had is tried again with the next round.

**A new piece**

| | |
| --- | --- |
| License | CC0. Name, title, author, license and source go into the line |
| Format | MP3, 44.1 kHz, stereo, 112 to 128 kbit/s: plays in every browser |
| Length | whole bars, 15 to 60 s |
| Tempo | the same from start to end, and known exactly. 0.1 bpm off is 25 ms too much or too little after 30 s at 120 bpm |
| Versions | 1 to 4 files of the same piece, same tempo, length and start, the quietest first. For quiz, time rush and duel at least 2 |
| Around the loop | half a second of the music before the loop and at least 0.1 s after it, `start:.5`. Measured in Chrome with MP3, Vorbis, Opus and AAC: no gap and no click. Without it Opus clicks, and other browsers cut the start of an MP3 differently |

From a loop of exactly 16 s (8 bars at 120 bpm) to such a file. 15.5 is its length minus half a second:

```bash
ffmpeg -i loop.wav -filter_complex "[0]asplit=3[a][b][c];[a]atrim=start=15.5,asetpts=N/SR/TB[p];[c]atrim=end=0.5,asetpts=N/SR/TB[q];[p][b][q]concat=n=3:v=0:a=1" -ar 44100 -b:a 128k name-1.mp3
```

Loudness (`I:` in LUFS, of the loudest version), for `volume`:

```bash
ffmpeg -i name-1.mp3 -af ebur128 -f null -
```

A page opened as a local file has no music: browsers load nothing for it. Listen over a local server or on the published page.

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
