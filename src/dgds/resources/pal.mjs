import { getString } from '../utils/string.mjs';
import { PALETTE } from '../../scrantic/palette.mjs';

/**
 * Load a VGA PAL resource entry (256 × 3-byte RGB, values 0–63 → scaled to 0–255).
 * After loading, mutates the shared PALETTE array so all subsequent BMP/SCR
 * decodes use the correct game colours.
 */
export const loadPALResourceEntry = (entry) => {
    let offset = 0;
    const type = getString(entry.data, offset, 3);
    if (type !== 'PAL') {
        throw `Invalid Type ${type}: expecting header type PAL`;
    }
    offset += 8; // skip "PAL:" (4) + block size (4)

    // Skip "VGA:" subsection header if present
    const subType = getString(entry.data, offset, 3);
    if (subType === 'VGA') {
        offset += 4; // skip "VGA:"
        const vgaSize = entry.data.getUint32(offset, true);
        offset += 4; // skip VGA block size — RGB data follows
    }

    const palette = [];
    const numColors = 256;
    for (let i = 0; i < numColors; i += 1) {
        const r = Math.round((entry.data.getUint8(offset, true) / 63) * 255);
        const g = Math.round((entry.data.getUint8(offset + 1, true) / 63) * 255);
        const b = Math.round((entry.data.getUint8(offset + 2, true) / 63) * 255);
        offset += 3;
        palette.push({ a: i === 0 ? 0 : 255, r, g, b });
    }

    // Update the shared palette so pixel decoders use correct colours
    for (let i = 0; i < palette.length && i < PALETTE.length; i += 1) {
        PALETTE[i] = palette[i];
    }

    return {
        name: entry.name,
        type: 'PAL',
        palette,
    };
};
