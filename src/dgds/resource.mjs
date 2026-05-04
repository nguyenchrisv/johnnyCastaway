import { getString } from './utils/string.mjs';

import { loadADSResourceEntry } from './resources/ads.mjs';
import { loadBMPResourceEntry } from './resources/bmp.mjs';
import { loadPALResourceEntry } from './resources/pal.mjs';
import { loadSCRResourceEntry } from './resources/scr.mjs';
import { loadTTMResourceEntry } from './resources/ttm.mjs';

const INDEX_STRING_SIZE = 12;
const INDEX_HEADER_SIZE = 6;

export const ResourceType = [
    { type: 'ADS', callback: loadADSResourceEntry },
    { type: 'BMP', callback: loadBMPResourceEntry },
    { type: 'PAL', callback: loadPALResourceEntry },
    { type: 'SCR', callback: loadSCRResourceEntry },
    { type: 'TTM', callback: loadTTMResourceEntry },
];

export const loadResources = (buffer, resbuffer) => {
    let offset = 0;
    const resources = [];
    const data = new DataView(buffer, offset, buffer.byteLength);

    const header = {
        unk0: data.getUint8(offset, true),
        unk1: data.getUint8(offset + 1, true),
        unk2: data.getUint8(offset + 2, true),
        unk3: data.getUint8(offset + 3, true),
        numResources: data.getUint8(offset + 4, true),
        unk5: data.getUint8(offset + 5, true),
    };
    offset += INDEX_HEADER_SIZE;

    for (let r = 0; r < header.numResources; r += 1) {
        let innerOffset = offset;
        const res = {
            name: getString(data, innerOffset, INDEX_STRING_SIZE),
            numEntries: data.getUint16(innerOffset + 13, true),
            size: 0,
            entries: [],
        };
        res.getEntry = (name) => res.entries.find(e => e.name === name);
        res.loadEntry = (name) => {
            const entry = res.getEntry(name);
            if (entry !== undefined) {
                return loadResourceEntry(entry);
            }
            return null;
        };
        resources.push(res);
        innerOffset += 15;

        res.size = resbuffer.byteLength;
        const resData = new DataView(resbuffer, 0, res.size);

        for (let e = 0; e < res.numEntries; e += 1) {
            const entrySize = data.getUint16(innerOffset, true);
            const entryOffset = data.getUint32(innerOffset + 4, true);
            const name = getString(resData, entryOffset, INDEX_STRING_SIZE);
            const entryCompressedSize = resData.getUint32(entryOffset + 13, true);
            const startOffset = entryOffset + 17;
            const endOffset = startOffset + entryCompressedSize;

            const entry = {
                name,
                type: name.split('.')[1],
                size: entrySize,
                offset: entryOffset,
                compressedSize: entryCompressedSize,
                buffer: resbuffer.slice(startOffset, endOffset),
                data: new DataView(resbuffer, startOffset, entryCompressedSize),
            };
            innerOffset += 8;
            res.entries.push(entry);
        }
    }

    return {
        header,
        resources,
        getResource: (name) => resources.find((r) => r.name === name),
    };
};

export const loadResourceEntry = (entry) => {
    const resType = ResourceType.find((r) => r.type === entry.type);
    if (!resType) {
        console.warn(`No loader for resource type: ${entry.type}`);
        return null;
    }
    return resType.callback(entry);
};
