# Sound

Every sound is made in code while the game runs (Web Audio). There are **no audio files**, no
samples and no third-party music, so there is nothing to license. The theme in `music.ts` was
written for this site.

| File | What it is |
|---|---|
| `index.ts` | What the rest of the game calls: `startAudio()`, `playSound(id)`, the mute choice |
| `switch.ts` | Mute, the remembered choice, and unlocking audio on the visitor's gesture |
| `live.ts` | Watches the story position and `world/events.ts`, and plays what they call for |
| `areas/*.ts` | One file per area: footsteps, echo, ambience, music, and moments along the path |
| `scenes.ts` | The sounds of each scene change and when they start |
| `sounds.ts` | Every one-shot sound by name, with loudness corrections in `TRIM` |
| `music.ts` | The theme and its instruments; `mixer.ts` holds the overall balance in `LEVELS` |

`index.ts` and `switch.ts` load with the page. The rest loads after "Start the journey", and
not at all while muted.

## Changing things

- **One layer too loud:** `LEVELS` in `mixer.ts` (effects, ambience, music).
- **One sound too loud:** `TRIM` in `sounds.ts`.
- **One area's mood:** its file in `areas/`. Music is a chord list and pattern strings.
- **A new moment on a path:** add `{ x, play }` to the area's `cues`; `x` is the same as in the
  area's path in `timeline.ts`. When a prop moves, move its cue.
- **A new action button moment:** add its id to the area's `actions`.
- **A new moment in a scene change:** add it to `scenes.ts`, or give the choreography a cue with
  a sound's name. Not both, or it plays twice.

All tuned sounds use the notes of D major, which all the music shares. Keep to them (or to the
pitch steps 1, 1.122, 1.26, 1.498, 1.682, 2) and nothing will clash.
