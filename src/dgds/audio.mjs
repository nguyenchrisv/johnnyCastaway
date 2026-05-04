/**
 * Audio manager for Johnny Castaway.
 *
 * Sound effects are stored inside SCRANTIC.SCR at known byte offsets.
 * The manager accepts an optional pre-loaded ArrayBuffer for that file;
 * if not supplied, audio is silently disabled so the rest of the engine
 * continues to work without it.
 */

const samplesSourceCache = [];

export const sampleOffsets = [
    -1,                          // 0: no sound
    0x1D800, 0x20400, 0x25400,   // 1-3
    0x26A00, 0x29800, 0x2A400,   // 4-6
    0x2C200, 0x2D400, 0x30C00,   // 7-9
    0x31A00,                     // 10
    -1,                          // 11: no sound
    0x32000, 0x33E00, 0x35200,   // 12-14
    0x35800, 0x36000, 0x38600,   // 15-17
    0x3B000, 0x3CE00, 0x3E200,   // 18-20
    0x3EE00, 0x42C00, 0x46800,   // 21-23
    0x47200,                     // 24
];

const createAudioContext = () => {
    window.AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!window.AudioContext) return null;
    return new AudioContext();
};

const getSoundFxSource = (config, context, scranticBuffer) => {
    const source = {
        volume: config.soundFxVolume,
        isPlaying: false,
        currentIndex: -1,
        bufferSource: null,
        gainNode: context ? context.createGain() : null,
        lowPassFilter: context ? context.createBiquadFilter() : null,
    };

    if (source.lowPassFilter) {
        source.lowPassFilter.type = 'allpass';
    }

    source.play = () => {
        if (!source.bufferSource) return;
        source.isPlaying = true;
        source.bufferSource.start();
    };

    source.stop = () => {
        try {
            if (source.bufferSource) source.bufferSource.stop();
        } catch (_) { /* already stopped */ }
        source.isPlaying = false;
    };

    source.resume = () => {
        if (context) context.resume();
    };

    source.load = (index, callback) => {
        if (!context || !scranticBuffer) return; // audio not available
        if (index <= -1 || sampleOffsets[index] === -1) return;
        if (source.currentIndex === index && source.isPlaying) return;

        if (source.isPlaying) source.stop();
        source.currentIndex = index;
        source.bufferSource = context.createBufferSource();
        source.bufferSource.onended = () => { source.isPlaying = false; };

        if (samplesSourceCache[index]) {
            source.bufferSource.buffer = samplesSourceCache[index];
            source.connect();
            callback.call();
            return;
        }

        // Read from the pre-loaded buffer
        try {
            const data = new DataView(scranticBuffer);
            const off = sampleOffsets[index];
            const size = data.getInt32(off + 4, true) + 8;
            const chunk = scranticBuffer.slice(off, off + size);

            context.decodeAudioData(chunk, (decoded) => {
                if (!samplesSourceCache[index]) {
                    samplesSourceCache[index] = decoded;
                }
                if (!source.bufferSource.buffer) {
                    source.bufferSource.buffer = decoded;
                    source.connect();
                    callback.call();
                }
            }, (err) => console.warn('Audio decode error:', err));
        } catch (err) {
            console.warn('Audio load error:', err);
        }
    };

    source.connect = () => {
        if (!context) return;
        source.bufferSource.connect(source.gainNode);
        source.gainNode.gain.setValueAtTime(source.volume, context.currentTime + 1);
        source.gainNode.connect(source.lowPassFilter);
        source.lowPassFilter.connect(context.destination);
    };

    return source;
};

export const createAudioManager = (config, scranticBuffer = null) => {
    const context = createAudioContext();
    const sfxSource = getSoundFxSource(config, context, scranticBuffer);
    return {
        context,
        getSoundFxSource: () => sfxSource,
        hasAudio: !!(context && scranticBuffer),
    };
};
