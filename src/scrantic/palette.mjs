// Default EGA/VGA-compatible 16-colour palette used as fallback.
// The actual game palette is loaded at runtime from the PAL resource.
// Index 0 is transparent (alpha = 0).
export const PALETTE = [
    { a: 0,   r: 168, g: 0,   b: 168 }, // 0  transparent / magenta key
    { a: 255, r: 0,   g: 0,   b: 168 }, // 1
    { a: 255, r: 0,   g: 168, b: 0   }, // 2
    { a: 255, r: 0,   g: 168, b: 168 }, // 3
    { a: 255, r: 168, g: 0,   b: 0   }, // 4
    { a: 255, r: 0,   g: 0,   b: 0   }, // 5
    { a: 255, r: 168, g: 168, b: 0   }, // 6
    { a: 255, r: 212, g: 212, b: 212 }, // 7
    { a: 255, r: 128, g: 128, b: 128 }, // 8
    { a: 255, r: 0,   g: 0,   b: 255 }, // 9
    { a: 255, r: 0,   g: 255, b: 0   }, // 10
    { a: 255, r: 0,   g: 255, b: 255 }, // 11
    { a: 255, r: 255, g: 0,   b: 0   }, // 12
    { a: 255, r: 255, g: 0,   b: 255 }, // 13
    { a: 255, r: 255, g: 255, b: 0   }, // 14
    { a: 255, r: 255, g: 255, b: 255 }, // 15
];
