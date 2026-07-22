const fs = require('fs');

const scale = 4; 
const frameW = 16 * scale; // 64
const frameH = 24 * scale; // 96
const totalW = frameW * 4;
const totalH = frameH;

const colors = {
  'H': '#654321', // Brown Hair
  'S': '#fcdfb6', // Light Skin
  'W': '#ffffff', // White Shirt
  'O': '#ff8c00', // Orange Pants
  'B': '#000000', // Black Shoes
  'G': '#444444', // Glasses
  '.': 'transparent'
};

const frames = [
  // Frame 1: Standing
  [
    "......HHHH......",
    ".....HHHHHH.....",
    ".....HSSSSH.....",
    ".....GSSGSH.....",
    ".....SSSSSH.....",
    "......WWW.......",
    ".....WWWWW......",
    ".....WWWWW......",
    "......OOO.......",
    "......O.O.......",
    "......O.O.......",
    "......B.B......."
  ],
  // Frame 2: Step right
  [
    "......HHHH......",
    ".....HHHHHH.....",
    ".....HSSSSH.....",
    ".....GSSGSH.....",
    ".....SSSSSH.....",
    "......WWW.......",
    ".....WWWWW......",
    ".....WWWWW......",
    "......OOO.......",
    ".......OO.......",
    "......O.........",
    "......B........."
  ],
  // Frame 3: Standing
  [
    "......HHHH......",
    ".....HHHHHH.....",
    ".....HSSSSH.....",
    ".....GSSGSH.....",
    ".....SSSSSH.....",
    "......WWW.......",
    ".....WWWWW......",
    ".....WWWWW......",
    "......OOO.......",
    "......O.O.......",
    "......O.O.......",
    "......B.B......."
  ],
  // Frame 4: Step left
  [
    "......HHHH......",
    ".....HHHHHH.....",
    ".....HSSSSH.....",
    ".....GSSGSH.....",
    ".....SSSSSH.....",
    "......WWW.......",
    ".....WWWWW......",
    ".....WWWWW......",
    "......OOO.......",
    "......OO........",
    ".......O........",
    ".......B........"
  ]
];

let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${totalW}" height="${totalH}" viewBox="0 0 ${totalW} ${totalH}">\n`;

frames.forEach((frame, fIndex) => {
  const offsetX = fIndex * frameW;
  frame.forEach((row, y) => {
    // offset vertically to ground
    const yOffset = 12; 
    for (let x = 0; x < row.length; x++) {
      const char = row[x];
      if (char !== '.') {
        const fill = colors[char];
        const rectX = offsetX + x * scale;
        const rectY = (y + yOffset) * scale;
        svg += `  <rect x="${rectX}" y="${rectY}" width="${scale}" height="${scale}" fill="${fill}" />\n`;
      }
    }
  });
});

svg += `</svg>`;

fs.writeFileSync('./public/player_v3.svg', svg);
console.log('Sprite generated successfully!');
