import { createAudioManager } from '../audio.mjs';
import { loadResourceEntry } from '../resource.mjs';
import { drawScreen, getImageCanvas, getPaletteColor } from '../graphics.mjs';
import { PALETTE } from '../../scrantic/palette.mjs';

const fps = 1000 / 60;

let tick = null;
let prevTick = Date.now();
let elapsed = null;

let state = null;
let currentScene = 0;

let scenesRes = [];
let scenes = [];
let scenesRandom = [];
let addScenes = [];
let removeScenes = [];

let bkgScreen = null;
let bkgRes = null;
let bkgOcean = [];
let bkgRaft = null;
let cloudIdx = Math.floor((Math.random() * 3) + 15);
let cloudX = Math.floor((Math.random() * 640));
let cloudY = Math.floor((Math.random() * 80));
let cloudElapsed = 0;

// ── helpers ──────────────────────────────────────────────────────────────────

const clearContext = (context) => context.clearRect(0, 0, 640, 480);

// Cloud speed: move 1 pixel every CLOUD_SPEED_MS milliseconds
const CLOUD_SPEED_MS = 80;

const blitImage = (image, context, x, y) => {
    if (!image) return;
    context.drawImage(getImageCanvas(image), x, y);
};

const drawBackground = (state, context) => {
    if (bkgScreen) {
        drawScreen(bkgScreen, context);
    }

    if (state.island) {
        const posX = (state.island === 1) ? 288 : 16;

        // Cloud movement: advance one pixel per CLOUD_SPEED_MS ms
        if (!cloudElapsed) cloudElapsed = Date.now();
        const now = Date.now();
        if (now - cloudElapsed >= CLOUD_SPEED_MS) {
            const steps = Math.floor((now - cloudElapsed) / CLOUD_SPEED_MS);
            cloudX -= steps;
            cloudElapsed = now - ((now - cloudElapsed) % CLOUD_SPEED_MS);
        }
        // Wrap cloud when it drifts off the left edge
        if (bkgRes) {
            const cloudImg = bkgRes.images[cloudIdx];
            if (cloudImg && cloudX + cloudImg.width < 0) {
                cloudX = 640;
                cloudY = Math.floor(Math.random() * 80);
                cloudIdx = Math.floor(Math.random() * 3) + 15;
            }
        }

        if (bkgRes) {
            // Cloud
            const cloudImg = bkgRes.images[cloudIdx];
            blitImage(cloudImg, context, cloudX, cloudY);

            // Raft
            if (bkgRaft && bkgRaft.images[3]) {
                blitImage(bkgRaft.images[3], context, posX + 222, 268);
            }

            // Isle
            blitImage(bkgRes.images[0],  context, posX,       280);
            // Palm trunk
            blitImage(bkgRes.images[14], context, posX + 108, 280);
            // Palm fronds
            blitImage(bkgRes.images[13], context, posX + 154, 148);
            blitImage(bkgRes.images[12], context, posX + 77,  122);

            // Shore wave frames
            blitImage(bkgRes.images[3],  context, posX - 13,  305);
            blitImage(bkgRes.images[6],  context, posX + 76,  320);
            blitImage(bkgRes.images[10], context, posX + 230, 303);
        }
    }
};

// ── TTM command implementations ───────────────────────────────────────────────

const SAVE_BACKGROUND   = () => {};
const DRAW_BACKGROUND   = (s) => drawBackground(s, s.mainContext);
const PURGE             = () => {};

const UPDATE = (s) => {
    if (s.continue) {
        if (!s.delay) return;
        // Flip: copy completed back-buffer frame to front buffer so compositing
        // always shows a fully-drawn frame — never a blank mid-draw canvas.
        if (s.tmpContext) {
            clearContext(s.context);
            s.context.drawImage(s.tmpContext.canvas, 0, 0);
        }
        s.continue = false;
        s.elapsed = s.delay + Date.now();
    }
    if (Date.now() > s.elapsed) {
        s.elapsed = 0;
        s.continue = true;
        if (s.lastCommand) {
            s.lastCommand = false;
            s.played = true;
        }
    }
};

const SET_DELAY    = (s, delay)  => { s.delay = ((delay === 0 ? 1 : delay) * 20); };
const SLOT_IMAGE   = (s, slot)   => { s.slot = slot; };
const SLOT_PALETTE = () => {};
const TTM_UNK_0    = () => {};
const SET_SCENE    = () => {};
const SET_BACKGROUND = (s, index) => { s.saveIndex = index; };
const GOTO         = (s) => { s.reentry = 0; };

const SET_COLORS = (s, fc, bc) => {
    if (fc < PALETTE.length) s.foregroundColor = PALETTE[fc];
    if (bc < PALETTE.length) s.backgroundColor = PALETTE[bc];
};

const SET_FRAME1 = () => {};
const SET_TIMER  = (s, delay, timer) => {
    s.timer = timer * 20 + ((delay === 0 ? 1 : delay) * 20);
};

const SET_CLIP_REGION = (s, x1, y1, x2, y2) => {
    s.clip = { x: x1, y: y1, width: x2 - x1, height: y2 - y1 };
};

const FADE_OUT = () => {};
const FADE_IN  = () => {};

const DRAW_BACKGROUND_REGION = (s, x, y, width, height) => {
    const save = s.saveBkg[0];
    save.canDraw = true;
    save.x = x; save.y = y; save.width = width; save.height = height;
    save.context.drawImage(s.context.canvas, x, y, width, height, x, y, width, height);
};

const SAVE_IMAGE_REGION  = () => {};
const TTM_UNK_4          = () => {};
const SAVE_REGION        = () => {};

const RESTORE_REGION = (s) => {
    const save = s.saveBkg[0];
    save.canDraw = false;
    save.x = save.y = save.width = save.height = 0;
    clearContext(save.context);
};

const DRAW_LINE = (s, x1, y1, x2, y2) => {
    const ctx = s.tmpContext || s.context;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.closePath();
    ctx.strokeStyle = 'white';
    ctx.stroke();
};

const DRAW_RECT = (s, x, y, width, height) => {
    const ctx = s.tmpContext || s.context;
    ctx.fillStyle = getPaletteColor(s.foregroundColor);
    ctx.fillRect(x, y, width, height);
};

const DRAW_BUBBLE = (s, x, y, width, height) => {
    const ctx = s.tmpContext || s.context;
    const cx = width / 2, cy = height / 2, r = width / 2;
    ctx.beginPath();
    ctx.arc(x + cx, y + cy, r, 0, 2 * Math.PI, false);
    ctx.closePath();
    ctx.fillStyle = 'white';
    ctx.fill();
    ctx.strokeStyle = 'white';
    ctx.stroke();
};

const drawSprite = (s, offsetX, offsetY, index, slot, flip) => {
    if (!s.res[slot]) return;
    const image = s.res[slot].images[index];
    if (!image) return;

    const imgCanvas = getImageCanvas(image);
    // Draw to back buffer (tmpContext) so the front buffer (context) only
    // ever holds a fully-composed frame — flipped by UPDATE, not mid-draw.
    const ctx = s.tmpContext || s.context;

    ctx.save();
    ctx.beginPath();
    ctx.rect(s.clip.x, s.clip.y, s.clip.width, s.clip.height);
    ctx.clip();

    if (flip) {
        ctx.save();
        ctx.translate(offsetX + image.width, offsetY);
        ctx.scale(-1, 1);
        ctx.drawImage(imgCanvas, 0, 0);
        ctx.restore();
    } else {
        ctx.drawImage(imgCanvas, offsetX, offsetY);
    }
    ctx.restore();
};

const DRAW_SPRITE      = (s, x, y, i, slot) => drawSprite(s, x, y, i, slot, false);
const DRAW_SPRITE_FLIP = (s, x, y, i, slot) => drawSprite(s, x, y, i, slot, true);
const DRAW_SPRITE1     = () => {};
const DRAW_SPRITE3     = () => {};

const CLEAR_SCREEN = (s) => {
    // Clear only the back buffer — the front buffer (s.context) stays stable
    // so compositing never shows a blank frame between clear and redraw.
    clearContext(s.tmpContext || s.context);
};

const DRAW_SCREEN = () => {};

const LOAD_SAMPLE    = () => {};
const SELECT_SAMPLE  = () => {};
const DESELECT_SAMPLE = () => {};

const PLAY_SAMPLE = (s, index) => {
    if (!s.audioManager || !s.audioManager.hasAudio) return;
    const src = s.audioManager.getSoundFxSource();
    src.load(index, () => src.play());
};

const STOP_SAMPLE = () => {};

const SCREEN_TYPE = {
    'ISLETEMP.SCR': 1,
    'ISLAND2.SCR':  2,
    'SUZBEACH.SCR': 0,
    'JOFFICE.SCR':  0,
    'THEEND.SCR':   0,
    'INTRO.SCR':    0,
};

const loadBackground = (s) => {
    if (bkgRes) return;
    const entry = s.entries.find(e => e.name === 'BACKGRND.BMP');
    if (entry) bkgRes = loadResourceEntry(entry);
};

const loadRaft = (s) => {
    if (bkgRaft) return;
    const entry = s.entries.find(e => e.name === 'MRAFT.BMP');
    if (entry) bkgRaft = loadResourceEntry(entry);
};

const loadOcean = (s) => {
    if (bkgOcean.length > 0) return;
    for (const name of ['OCEAN00.SCR', 'OCEAN01.SCR', 'OCEAN02.SCR', 'NIGHT.SCR']) {
        const entry = s.entries.find(e => e.name === name);
        if (entry) bkgOcean.push(loadResourceEntry(entry));
    }
    const hour = new Date().getHours();
    const isNight = hour < 6 || hour >= 21;
    const nightIdx = bkgOcean.length - 1; // NIGHT.SCR is last
    const dayCount = bkgOcean.length - 1;
    bkgScreen = isNight && nightIdx >= 0
        ? bkgOcean[nightIdx]
        : bkgOcean[Math.floor(Math.random() * dayCount)];
};

const LOAD_SCREEN = (s, name) => {
    s.island = SCREEN_TYPE[name] !== undefined ? SCREEN_TYPE[name] : 0;
    if (!bkgScreen) {
        const entry = s.entries.find(e => e.name === name);
        if (entry) bkgScreen = loadResourceEntry(entry);
    }
    if (s.island) {
        loadBackground(s);
        loadRaft(s);
        loadOcean(s);
    }
};

const LOAD_IMAGE = (s, name) => {
    // Alias some names that vary across versions
    if (name === 'FLAME.BMP' || name === 'FLURRY.BMP') name = 'FIRE1.BMP';
    const entry = s.entries.find(e => e.name === name);
    if (entry) s.res[s.slot] = loadResourceEntry(entry);
};

const LOAD_PALETTE = () => {};

// ── ADS command implementations ───────────────────────────────────────────────

const ADS_UNK_0 = () => {};

const IF_NOT_PLAYED = () => {};

const IF_PLAYED = (s, sceneIdx, tagId) => {
    if (s.continue) s.continue = false;
    let scene = scenes.find(sc =>
        sc.sceneIdx === sceneIdx && sc.tagId === tagId && sc.state.played);
    if (scene !== undefined) {
        if (scene.state.timer === 0) {
            removeScenes.push({ sceneIdx, tagId });
        }
        s.continue = true;
        return;
    }
    scene = scenes.find(sc => sc.sceneIdx === sceneIdx && sc.tagId === tagId);
    if (!scene) s.continue = true;
};

const IF_NOT_RUNNING = () => {};
const IF_RUNNING     = () => {};
const AND            = () => {};
const OR             = () => {};

const PLAY_SCENE = (s) => {
    if (s.continue) {
        s.continue = false;
        if (removeScenes.length > 0) {
            removeScenes.forEach(rs => {
                const idx = scenes.findIndex(sc =>
                    sc.sceneIdx === rs.sceneIdx && sc.tagId === rs.tagId);
                if (idx !== -1) scenes.splice(idx, 1);
            });
            removeScenes = [];
        }
        if (addScenes.length > 0) {
            addScenes.forEach(as => {
                const sc = getSceneState(s, as.sceneIdx, as.tagId, as.retriesDelay, as.unk);
                if (sc) scenes.push(sc);
            });
            addScenes = [];
        }
    }
    let canContinue = scenes.length === 0;
    if (!canContinue) {
        canContinue = scenes.some(sc => sc.state.runs > 0);
    }
    s.continue = canContinue;
};

const PLAY_SCENE_2 = () => {};

const initialState = {
    reentry: 0,
    lastCommand: false,
    runs: 0,
    played: false,
    continue: true,
    skip: false,
    island: 1,
    elapsed: 0,
    elapsedTimer: 0,
    timer: 0,
    delay: 0,
};

const ADD_SCENE = (s, sceneIdx, tagId, retriesDelay, unk) => {
    if (s.randomize) {
        scenesRandom.push({ sceneIdx, tagId, retriesDelay, unk });
        return;
    }
    addScenes.push({ sceneIdx, tagId, retriesDelay, unk });
};

const getSceneState = (s, sceneIdx, tagId, retriesDelay) => {
    const ttm = scenesRes[sceneIdx - 1];
    if (!ttm || !ttm.scenes) return null;
    const scene = ttm.scenes.find(sc => sc.tagId === tagId);
    if (!scene || !scene.script) return null;

    // Each TTM sub-scene gets its own front buffer (context), back buffer
    // (tmpContext), and resource slots (res) so concurrent scenes can't
    // stomp each other's loaded images or draw operations.
    const canvas = document.createElement('canvas');
    canvas.width = 640; canvas.height = 480;
    const tmpCanvas = document.createElement('canvas');
    tmpCanvas.width = 640; tmpCanvas.height = 480;
    const stateInit = {
        ...initialState,
        context: canvas.getContext('2d'),
        tmpContext: tmpCanvas.getContext('2d'),
        res: [],   // isolated resource slots — never shared between scenes
    };
    const ss = Object.assign({ sceneIdx }, scene);

    if (!scenes.length) {
        ss.script = [...(ttm.scenes[0].script || []), ...ss.script];
        ss.state = Object.assign({}, s, stateInit);
    } else {
        ss.state = Object.assign({}, scenes[0].state, stateInit);
    }
    return ss;
};

const STOP_SCENE = (s, sceneIdx, tagId) => {
    removeScenes.push({ sceneIdx, tagId });
};

const RANDOM_START = (s) => {
    s.randomize = true;
    scenesRandom = [];
};

const RANDOM_UNK_0 = () => {};

const RANDOM_END = (s) => {
    s.randomize = false;
    const idx = Math.floor(Math.random() * scenesRandom.length);
    const scene = scenesRandom[idx];
    if (scene) ADD_SCENE(s, scene.sceneIdx, scene.tagId, scene.retriesDelay, scene.unk);
};

const ADS_UNK_6  = () => {};
const ADS_FADE_OUT = () => {};
const RUN_SCRIPT = () => {};

const END = (s) => {
    if (!s.continue) {
        s.continue = true;
    } else {
        s.continue = false;
    }
    const scene = scenes.find(sc => sc.state.played);
    if (s.lastCommand && scene !== undefined) {
        scenes = [];
        s.continue = true;
    }
};

const END_IF = () => {};

// ── command dispatch table ────────────────────────────────────────────────────

const CommandType = [
    { opcode: 0x0020, cb: SAVE_BACKGROUND },
    { opcode: 0x0080, cb: DRAW_BACKGROUND },
    { opcode: 0x0110, cb: PURGE },
    { opcode: 0x0FF0, cb: UPDATE },
    { opcode: 0x1020, cb: SET_DELAY },
    { opcode: 0x1050, cb: SLOT_IMAGE },
    { opcode: 0x1060, cb: SLOT_PALETTE },
    { opcode: 0x1100, cb: TTM_UNK_0 },
    { opcode: 0x1110, cb: SET_SCENE },
    { opcode: 0x1120, cb: SET_BACKGROUND },
    { opcode: 0x1200, cb: GOTO },
    { opcode: 0x2000, cb: SET_COLORS },
    { opcode: 0x2010, cb: SET_FRAME1 },
    { opcode: 0x2020, cb: SET_TIMER },
    { opcode: 0x4000, cb: SET_CLIP_REGION },
    { opcode: 0x4110, cb: FADE_OUT },
    { opcode: 0x4120, cb: FADE_IN },
    { opcode: 0x4200, cb: DRAW_BACKGROUND_REGION },
    { opcode: 0x4210, cb: SAVE_IMAGE_REGION },
    { opcode: 0xA000, cb: TTM_UNK_4 },
    { opcode: 0xA050, cb: SAVE_REGION },
    { opcode: 0xA060, cb: RESTORE_REGION },
    { opcode: 0xA0A0, cb: DRAW_LINE },
    { opcode: 0xA100, cb: DRAW_RECT },
    { opcode: 0xA400, cb: DRAW_BUBBLE },
    { opcode: 0xA500, cb: DRAW_SPRITE },
    { opcode: 0xA510, cb: DRAW_SPRITE1 },
    { opcode: 0xA520, cb: DRAW_SPRITE_FLIP },
    { opcode: 0xA530, cb: DRAW_SPRITE3 },
    { opcode: 0xA600, cb: CLEAR_SCREEN },
    { opcode: 0xB600, cb: DRAW_SCREEN },
    { opcode: 0xC020, cb: LOAD_SAMPLE },
    { opcode: 0xC030, cb: SELECT_SAMPLE },
    { opcode: 0xC040, cb: DESELECT_SAMPLE },
    { opcode: 0xC050, cb: PLAY_SAMPLE },
    { opcode: 0xC060, cb: STOP_SAMPLE },
    { opcode: 0xF010, cb: LOAD_SCREEN },
    { opcode: 0xF020, cb: LOAD_IMAGE },
    { opcode: 0xF050, cb: LOAD_PALETTE },
    // ADS
    { opcode: 0x1070, cb: ADS_UNK_0 },
    { opcode: 0x1330, cb: IF_NOT_PLAYED },
    { opcode: 0x1350, cb: IF_PLAYED },
    { opcode: 0x1360, cb: IF_NOT_RUNNING },
    { opcode: 0x1370, cb: IF_RUNNING },
    { opcode: 0x1420, cb: AND },
    { opcode: 0x1430, cb: OR },
    { opcode: 0x1510, cb: PLAY_SCENE },
    { opcode: 0x1520, cb: PLAY_SCENE_2 },
    { opcode: 0x2005, cb: ADD_SCENE },
    { opcode: 0x2010, cb: STOP_SCENE },
    { opcode: 0x3010, cb: RANDOM_START },
    { opcode: 0x3020, cb: RANDOM_UNK_0 },
    { opcode: 0x30ff, cb: RANDOM_END },
    { opcode: 0x4000, cb: ADS_UNK_6 },
    { opcode: 0xf010, cb: ADS_FADE_OUT },
    { opcode: 0xf200, cb: RUN_SCRIPT },
    { opcode: 0xffff, cb: END },
    { opcode: 0xfff0, cb: END_IF },
];

// ── script runner ─────────────────────────────────────────────────────────────

const runScript = (s, script, main = false) => {
    if (!script || s.reentry === -1) return true;
    for (let i = s.reentry; i < script.length; i++) {
        const c = script[i];
        const type = CommandType.find(ct => ct.opcode === c.opcode);
        if (!type) continue;
        if (i === script.length - 1) s.lastCommand = true;
        type.cb(s, ...c.params);
        s.reentry = i;
        if (!s.continue) break;
    }
    if (s.reentry === script.length - 1) {
        s.lastCommand = true;
        s.reentry = 0;
        s.runs++;
        if (!s.continue) s.continue = true;
        s.played = true;
        if (main) currentScene++;
        if (s.type === 'TTM') return true;
    }
    return false;
};

const runScripts = () => {
    if (!state) return true;

    if (state.type === 'ADS') {
        // ── 1. Background layer (mainCanvas) — always redrawn ──────────────
        if (state.island) {
            drawBackground(state, state.mainContext);
        }

        // ── 2. Advance ADS orchestration script ─────────────────────────────
        const scene = state.data.scenes[currentScene];
        const exitFrame = scene ? runScript(state, scene.script, true) : true;

        // ── 3. Advance TTM sub-scenes — only when ADS is paused/waiting ─────
        //    (while ADS is still running through setup commands we skip this
        //     so TTMs don't race ahead)
        if (!state.continue) {
            scenes.forEach(sc => {
                if (sc) runScript(sc.state, sc.script);
            });
        }

        // ── 4. Sprite layer (canvas) — clear then composite every frame ──────
        //    TTM canvases hold their last-drawn frame stably between updates,
        //    so compositing them every frame gives a smooth, flicker-free result
        //    regardless of whether the ADS or TTMs advanced this tick.
        clearContext(state.context);
        const saveBkg = state.saveBkg[0];
        if (saveBkg.canDraw) {
            state.context.drawImage(saveBkg.context.canvas, 0, 0);
        }
        scenes.forEach(sc => {
            if (sc) state.context.drawImage(sc.state.context.canvas, 0, 0);
        });

        return exitFrame;
    } else {
        // Pure TTM — CLEAR_SCREEN opcode inside the script handles its own
        // canvas clearing before each new frame draw; nothing to do here.
        if (state.island) drawBackground(state, state.mainContext);
        return runScript(state, state.data.scripts);
    }
};

// ── public API ────────────────────────────────────────────────────────────────

export const startProcess = (init) => {
    stopProcess();

    state = {
        data: null,
        context: null,
        tmpContext: null,
        mainContext: null,
        save: [],
        saveIndex: 0,
        saveBkg: [],
        audioManager: null,
        slot: 0,
        res: [],
        reentry: 0,
        elapsed: 0,
        elapsedTimer: 0,
        delay: 0,
        timer: 0,
        continue: true,
        frameId: null,
        island: 1,
        foregroundColor: PALETTE[0],
        backgroundColor: PALETTE[0],
        clip: { x: 0, y: 0, width: 640, height: 480 },
        type: null,
        skip: false,
        randomize: false,
        purge: false,
        played: false,
        runs: 0,
        lastCommand: false,
        scranticBuffer: null,
        onComplete: null,
        ...init,
    };

    bkgScreen = null;
    bkgRes = null;
    bkgOcean = [];
    bkgRaft = null;
    currentScene = 0;
    scenesRes = [];
    scenes = [];
    addScenes = [];
    removeScenes = [];

    // Temp canvas for sprite blitting
    const tmp = document.createElement('canvas');
    tmp.width = 640; tmp.height = 480;
    state.tmpContext = tmp.getContext('2d');

    // Save slots
    for (let i = 0; i < 3; i++) {
        const c = document.createElement('canvas');
        c.width = 640; c.height = 480;
        state.save.push({ context: c.getContext('2d'), x: 0, y: 0, width: 0, height: 0, canDraw: false });
    }
    const bc = document.createElement('canvas');
    bc.width = 640; bc.height = 480;
    state.saveBkg.push({ context: bc.getContext('2d'), x: 0, y: 0, width: 0, height: 0, canDraw: false });

    state.audioManager = createAudioManager({ soundFxVolume: 0.5 }, state.scranticBuffer);

    if (state.type === 'ADS') {
        state.data.resources.forEach(r => {
            const entry = state.entries.find(e => e.name === r.name);
            if (entry) scenesRes.push(loadResourceEntry(entry));
        });
    }

    mainloop();
    return state;
};

export const stopProcess = () => {
    if (state && state.frameId) {
        cancelAnimationFrame(state.frameId);
    }
    state = null;
    currentScene = 0;
    scenesRes = [];
    scenes = [];
    addScenes = [];
    removeScenes = [];
    bkgScreen = null;
    bkgRes = null;
    bkgOcean = [];
    bkgRaft = null;
};

window.requestAnimationFrame = window.requestAnimationFrame
    || window.mozRequestAnimationFrame
    || window.webkitRequestAnimationFrame
    || window.msRequestAnimationFrame
    || ((f) => setTimeout(f, fps));

const mainloop = () => {
    if (!state) return;
    state.frameId = requestAnimationFrame(mainloop);

    tick = Date.now();
    elapsed = tick - prevTick;

    // Run script logic and UPDATE timer checks on every rAF tick — the UPDATE
    // command uses Date.now() internally so it always fires at wall-clock time.
    // We still track prevTick so elapsed is available if needed.
    prevTick = tick;

    const done = runScripts();
    if (done) {
        cancelAnimationFrame(state.frameId);
        const cb = state.onComplete;
        state = null;
        if (cb) cb();
    }
};
