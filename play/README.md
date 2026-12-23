# play

The projects that run inside the site. Each folder is a finished web build, opened by `play.js`.
Nothing here loads until a visitor opens it.

| Folder | Source | Commit |
| --- | --- | --- |
| `puff-wire/` | [saringrey/puff.wire](https://github.com/saringrey/puff.wire), `peak-desktop/` | `d1b2e30` |
| `cheetah-peach/` | [saringrey/the-cheetah-and-the-peach](https://github.com/saringrey/the-cheetah-and-the-peach) | `11cf643` |

## Rebuild one

From the source repo at the commit above (for puff.wire, apply the patch at the repo root and build in `peak-desktop/`):

```sh
git apply <site>/play/patches/<folder>.patch
npm ci
npx vite build --base=./ --outDir <site>/play/<folder> --emptyOutDir
```

## What the patches change

- `puff-wire`: the "Skip setup" button sat under the opening screen and could not be clicked. It is now on top.
- `cheetah-peach`: asset paths are relative, so the game runs from a subfolder. The debug bar only renders when
  `VITE_ENABLE_DEBUG_TOOLS=true`. The portfolio uses the generated music and ambience, so the list of
  optional overrides under `audio/` stays empty. Before building, convert the separate `public/hollow/*.wav` cues
  with `ffmpeg -i in.wav -codec:a libmp3lame -q:a 4 out.mp3` and remove the originals.
  `public/memories/s1.png` to `s4.png` are not shown anywhere in the game, so delete them before building too.
