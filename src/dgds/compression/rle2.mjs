export const decompressRLE2 = (data, offset, length) => {
    // RLE2 is uncompressed — raw byte copy
    const pdata = [];
    while (offset < length) {
        pdata.push(data.getUint8(offset, true));
        offset += 1;
    }
    return pdata;
};
