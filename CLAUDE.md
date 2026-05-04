# Johnny Castaway — Web Port

A browser-based reimplementation of the classic 1992 Sierra/Dynamix Johnny Castaway
Windows screensaver, running directly from the original game files.

## How to run

Serve the project root over HTTP (plain `file://` won't work due to ES module CORS):

```bash
npx serve .
# or
python3 -m http.server 8080
```

Open in browser, upload the three game files when prompted:
- `RESOURCE.MAP` — resource index (required)
- `RESOURCE.001` — all game assets (required)
- `SCRANTIC.SCR` — audio (optional; it's actually SCRANTIC.EXE with embedded WAVs)

Press **Escape** to stop and return to the file loader. Hard-refresh (**⌘⇧R**) after
code changes to bust the ES-module cache.

## Game file notes

The installer ships compressed files. The decompressed versions used here are:

| File | Format | Size | Notes |
|------|--------|------|-------|
| `RESOURCE.MAP` | DGDS index | 6-byte header, 179 entries | Points into RESOURCE.001 |
| `RESOURCE.001` | DGDS archive | ~1.175 MB | All sprites, scripts, palettes |
| `SCRANTIC.SCR` | Windows PE (MZ) | ~296 KB | SCRANTIC.EXE renamed; 23 RIFF/WAV chunks embedded |

Decompression was done via InstallShield Z / PKWare DCL "explode" at offset `0x2a`.

### Resource entry structure (DGDS)
12-byte name + 1 unknown byte + 4-byte compressed size + data

### Available scenes (in this copy of the game)
Tags 1, 4, 5, 6, 7, 8, 9, 10, 11, 12 inside `ACTIVITY.ADS`.

---

## Architecture

### File layout
```
src/
  index.mjs                        # Bootstrap: loads resources, runs Story
  scrantic/
    palette.mjs                    # Shared PALETTE[256] array (mutated by PAL loader)
    story.mjs                      # Scene sequencer — probes ADS for valid tag IDs
    metadata/
      scenes.mjs                   # StoryScenes catalogue (tags 1–40, all ACTIVITY.ADS)
      types.mjs                    # Resource type constants
  dgds/
    resource.mjs                   # DGDS archive parser / loadResources()
    compression.mjs                # Dispatcher → rle / rle2 / lzw
    graphics.mjs                   # Canvas rendering helpers + WeakMap image cache
    audio.mjs                      # Web Audio manager; sample offsets into SCRANTIC.SCR
    scripting/
      process.mjs                  # ← Most of the engine lives here
    resources/
      ads.mjs                      # ADS script loader
      ttm.mjs                      # TTM animation script loader
      bmp.mjs                      # BMP sprite loader (4-bit indexed, palette-mapped)
      scr.mjs                      # SCR background loader
      pal.mjs                      # PAL palette loader
    data/
      scripting.mjs                # TTM opcode name table
    utils/
      string.mjs                   # Null-terminated string reader
```

### Rendering layers
Two stacked `<canvas>` elements, both 640×480:

| Canvas | z-index | Purpose |
|--------|---------|---------|
| `#mainCanvas` | 0 | Ocean background + island + clouds (redrawn every frame) |
| `#canvas` | 1 | Sprite layer — cleared and composited from TTM front-buffers every frame |

### ADS / TTM pipeline
- **ADS** (`.ADS`) — orchestration script: picks scenes via `RANDOM_START/END`,
  calls `ADD_SCENE`, waits via `PLAY_SCENE`
- **TTM** (`.TTM`) — per-scene animation scripts; each runs on its own offscreen canvas
- `runScripts()` (in `process.mjs`) every rAF tick:
  1. Draw background to `mainContext`
  2. Advance ADS script
  3. When ADS is paused (`!state.continue`): advance all active TTM scripts
  4. Clear `#canvas`, composite all TTM front-buffers onto it

### Double-buffering (TTM rendering)
Each TTM sub-scene has two canvases:
- `tmpContext` — **back buffer**: `CLEAR_SCREEN` clears this; all draw commands target this
- `context` — **front buffer**: `UPDATE` flips `tmpContext → context`; compositing reads this

This prevents the one-frame blank flash that would otherwise appear between `CLEAR_SCREEN`
and the subsequent `DRAW_SPRITE` commands.

---

## Key fixes made (context for future work)

### PAL loader (`resources/pal.mjs`)
PAL structure is `PAL:` (4) + size (4) + `VGA:` (4) + VGA size (4) + RGB data.
The loader now skips the VGA subsection header before reading 256 × 3-byte RGB entries.
Raw values are 6-bit (0–63) and must be scaled: `Math.round((v / 63) * 255)`.

### Audio sample offsets (`audio.mjs`)
Original offsets were wrong. Actual RIFF chunk positions were found by scanning
SCRANTIC.SCR for the `52 49 46 46` signature. 23 valid chunks at offsets now in
`sampleOffsets[]`.

### graphics.mjs
- `drawScreen` no longer assigns `canvas.width/height` (that resets the entire GL
  context and forced a full re-allocation every frame — single biggest stutter source)
- WeakMap cache (`_imageCanvasCache`) converts pixel arrays to offscreen canvases on
  first use; subsequent draws are GPU canvas-to-canvas blits

### process.mjs — animation glitches
- **Root cause 1**: `clearContext(state.context)` was at the TOP of `runScripts`, so
  `#canvas` was blank during frames when TTMs hadn't yet composited. Fixed by moving
  the clear+composite step to the BOTTOM of every frame.
- **Root cause 2**: `CLEAR_SCREEN` wiped the visible canvas immediately, causing a
  one-frame blank before new sprites were drawn. Fixed with double-buffering (above).
- **Root cause 3**: All TTM sub-scenes shared the ADS state's `res[]` array. Concurrent
  `LOAD_IMAGE` calls would overwrite each other's slot assignments. Fixed by giving each
  TTM `res: []` in `getSceneState`.

---

## What's working
- File loading, decompression, palette, all 179 resource entries
- Background rendering: ocean, island, palm trees, clouds, raft
- ADS orchestration: random scene selection, ADD/STOP_SCENE, PLAY_SCENE gating
- TTM animation: CLEAR_SCREEN → DRAW_SPRITE(S) → UPDATE loop, double-buffered
- Sprite flipping (`DRAW_SPRITE_FLIP`)
- Clip regions (`SET_CLIP_REGION`)
- Audio plumbing (Web Audio, RIFF chunk parsing) — wired but not yet verified end-to-end
- 10 scenes available and selectable

## What's not yet implemented / known gaps

### Stubbed opcodes in process.mjs
| Opcode | Function | Notes |
|--------|----------|-------|
| `0x0020` | `SAVE_BACKGROUND` | no-op |
| `0x0110` | `PURGE` | no-op |
| `0x2010` | `SET_FRAME1` | no-op |
| `0x4210` | `SAVE_IMAGE_REGION` | no-op |
| `0xA000` | `TTM_UNK_4` | no-op |
| `0xA050` | `SAVE_REGION` | no-op; `RESTORE_REGION` partially implemented |
| `0xA510` | `DRAW_SPRITE1` | no-op |
| `0xA530` | `DRAW_SPRITE3` | no-op |
| `0xB600` | `DRAW_SCREEN` | no-op |
| `0xf010` | `ADS_FADE_OUT` | no-op |
| `0xf200` | `RUN_SCRIPT` | no-op |
| `0x1330` | `IF_NOT_PLAYED` | no-op |
| `0x1360` | `IF_NOT_RUNNING` | no-op |
| `0x1370` | `IF_RUNNING` | no-op |
| `0x1420` | `AND` | no-op |
| `0x1430` | `OR` | no-op |
| `0x1520` | `PLAY_SCENE_2` | no-op |

### Other gaps
- **Shore wave**: currently static (always draws `bkgRes.images[3/6/10]`). Should
  cycle through wave animation frames on a timer.
- **Holiday scenes**: date-based gating not implemented (Christmas, Halloween, etc.)
- **Audio**: end-to-end playback not verified with actual files
- **Sprite transparency**: palette index 0 is set to `a: 0` — should be correct but
  not explicitly tested
- **Timer-based scene retirement**: `sc.state.timer` is set by `SET_TIMER` but the
  countdown/expiry logic in `PLAY_SCENE` / `IF_PLAYED` may be incomplete
- **`DRAW_BACKGROUND_REGION`**: copies from TTM front-buffer into `saveBkg`; the
  intent (saving a bg region for restoration) may need revisiting once SAVE_REGION /
  RESTORE_REGION are implemented

---

## TTM script pattern (reference)
A typical TTM animation loop looks like:
```
SLOT_IMAGE    0              ; assign slot number
LOAD_IMAGE    JOHNNY.BMP     ; load sprites into slot
SET_CLIP_REGION x1 y1 x2 y2 ; constrain drawing area
SET_DELAY     N              ; N * 20 ms per frame
 -- scene tag --
CLEAR_SCREEN                 ; clear back buffer
DRAW_SPRITE   x y frame slot ; draw to back buffer
UPDATE                       ; flip back→front, wait delay
GOTO                         ; loop back to CLEAR_SCREEN
```

## ADS script pattern (reference)
```
RANDOM_START
  ADD_SCENE  sceneIdx tagId delay
  ADD_SCENE  ...
RANDOM_END
PLAY_SCENE       ; wait until chosen TTM finishes one run
IF_PLAYED  ...   ; check completion, remove finished scenes
GOTO             ; loop
```
