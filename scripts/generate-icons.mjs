import sharp from "sharp";
import { mkdir } from "fs/promises";
import path from "path";

const OUT_DIR = path.join(process.cwd(), "public", "icons");

function svgIcon(size) {
  const radius = size * 0.22;
  const fontSize = size * 0.42;
  return `
<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg">
  <rect width="${size}" height="${size}" rx="${radius}" fill="#0f6f4f" />
  <text x="50%" y="54%" text-anchor="middle" dominant-baseline="middle"
    font-family="Arial, sans-serif" font-weight="700" font-size="${fontSize}" fill="#ffffff">FF</text>
</svg>`;
}

async function main() {
  await mkdir(OUT_DIR, { recursive: true });
  const sizes = [192, 512];
  for (const size of sizes) {
    const svg = Buffer.from(svgIcon(size));
    await sharp(svg).png().toFile(path.join(OUT_DIR, `icon-${size}.png`));
  }
  // Apple touch icon (sem transparência, cantos já arredondados pelo iOS)
  const appleSvg = Buffer.from(svgIcon(180));
  await sharp(appleSvg).png().toFile(path.join(OUT_DIR, "apple-touch-icon.png"));

  console.log("Ícones gerados em public/icons");
}

main();
