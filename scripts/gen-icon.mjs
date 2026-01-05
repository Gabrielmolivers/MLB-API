import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const projectRoot = path.join(__dirname, '..');
const outDir = path.join(projectRoot, 'build');
const icoPath = path.join(outDir, 'icon.ico');

if (!fs.existsSync(outDir)) {
  fs.mkdirSync(outDir, { recursive: true });
}

// ICO válido 16x16 - Mercado Livre azul-roxo (simples e sem dependências)
const icoHeader = Buffer.from([0x00, 0x00, 0x01, 0x00, 0x01, 0x00]);
const imageDir = Buffer.from([
  0x10, 0x10, 0x00, 0x00, 0x01, 0x00, 0x20, 0x00,
  0x00, 0x10, 0x00, 0x00, 0x16, 0x00, 0x00, 0x00
]);
const bmpHeader = Buffer.from([
  0x28, 0x00, 0x00, 0x00, 0x10, 0x00, 0x00, 0x00,
  0x20, 0x00, 0x00, 0x00, 0x01, 0x00, 0x20, 0x00,
  0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
  0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
  0x00, 0x00, 0x00, 0x00
]);

// Pixel data: 256 pixels de azul-roxo (BGRA)
const pixelData = Buffer.alloc(256 * 4);
for (let i = 0; i < 256; i++) {
  pixelData[i * 4] = 0x99;     // B
  pixelData[i * 4 + 1] = 0x00; // G
  pixelData[i * 4 + 2] = 0xFF; // R
  pixelData[i * 4 + 3] = 0xFF; // A
}

const icoData = Buffer.concat([icoHeader, imageDir, bmpHeader, pixelData]);

try {
  fs.writeFileSync(icoPath, icoData);
  console.log(`Icon generated successfully at: ${icoPath}`);
} catch (err) {
  console.error('Error writing icon:', err.message);
  process.exit(1);
}




