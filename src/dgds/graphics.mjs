// Cache each image as a pre-rendered offscreen canvas the first time it's drawn.
// Subsequent draws are a fast GPU canvas-to-canvas blit — no pixel iteration.
const _imageCanvasCache = new WeakMap();

export const getImageCanvas = (image) => {
    if (_imageCanvasCache.has(image)) return _imageCanvasCache.get(image);
    const c = document.createElement('canvas');
    c.width  = image.width;
    c.height = image.height;
    const ctx = c.getContext('2d');
    const img = ctx.createImageData(image.width, image.height);
    for (let p = 0; p < image.pixels.length; p++) {
        img.data[p * 4]     = image.pixels[p].r;
        img.data[p * 4 + 1] = image.pixels[p].g;
        img.data[p * 4 + 2] = image.pixels[p].b;
        img.data[p * 4 + 3] = image.pixels[p].a;
    }
    ctx.putImageData(img, 0, 0);
    _imageCanvasCache.set(image, c);
    return c;
};

export const drawImage = (image, context, posX, posY) => {
    context.drawImage(getImageCanvas(image), posX, posY);
};

export const drawImageDirty = (image, context, posX, posY, dX, dY, dW, dH) => {
    context.drawImage(getImageCanvas(image), dX, dY, dW, dH, posX + dX, posY + dY, dW, dH);
};

export const drawScreen = (data, context) => {
    // Note: do NOT assign canvas.width/height here — that resets the context
    // state and forces an expensive re-allocation on every call.
    context.drawImage(getImageCanvas(data.images[0]), 0, 0);
};

export const getPaletteColor = (c) => `rgb(${c.r},${c.g},${c.b})`;
