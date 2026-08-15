import { jsx as _jsx } from "react/jsx-runtime";
import React from 'react';
import { Box, Text } from 'ink';
import { THEME } from '../brand.js';
export const PIXEL_MASCOT = [
    '    ▄████▄    ',
    '  ▄██████▄  ',
    '  █ ▀    ▀ █  ',
    ' █    ▄▄    █ ',
    ' █   ▀▄▄▀   █ ',
    '  ▀█▄▄▄▄█▀  ',
    '   █ ▀▀ █   ',
    '   ▀    ▀   ',
];
export const PIXEL_MASCOT_ASCII = [
    '    .----.    ',
    '  ./      \\.  ',
    '  | o    o |  ',
    ' |    __    | ',
    ' |   /__\\   | ',
    '  \\________/  ',
    '   |  ||  |   ',
    '   `  ``  `   ',
];
export function mascotLines(ascii = process.env.GAVIN_HARNESS_ASCII === '1') {
    return ascii ? PIXEL_MASCOT_ASCII : PIXEL_MASCOT;
}
export function PixelMascot() {
    return (_jsx(Box, { flexDirection: "column", alignItems: "center", children: mascotLines().map((line, index) => (_jsx(Text, { bold: true, color: index === 2 || index === 4 ? THEME.accentSoft : THEME.accent, children: line }, index))) }));
}
//# sourceMappingURL=PixelMascot.js.map