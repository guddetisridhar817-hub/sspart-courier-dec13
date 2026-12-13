import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const ROOT = process.cwd();
const DIST_DIR = path.resolve(ROOT, 'dist');
const OUT_DIR = path.resolve(ROOT, 'standalone');
const OUT_FILE = path.resolve(OUT_DIR, 'index.html');

function toDataUri(filePath, mime, resizeArgs = []) {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sspot-img-'));
  const ext = mime === 'image/png' ? '.png' : mime === 'image/jpeg' ? '.jpg' : path.extname(filePath);
  const outPath = path.join(tmpDir, `opt${ext}`);

  try {
    if (resizeArgs.length > 0) {
      execFileSync('convert', [filePath, ...resizeArgs, outPath], {stdio: 'pipe'});
      const buf = fs.readFileSync(outPath);
      return `data:${mime};base64,${buf.toString('base64')}`;
    }
    const buf = fs.readFileSync(filePath);
    return `data:${mime};base64,${buf.toString('base64')}`;
  } finally {
    fs.rmSync(tmpDir, {recursive: true, force: true});
  }
}

function main() {
  const distHtmlPath = path.resolve(DIST_DIR, 'index.html');
  if (!fs.existsSync(distHtmlPath)) {
    throw new Error('dist/index.html not found. Run "npm run build" first.');
  }

  let html = fs.readFileSync(distHtmlPath, 'utf-8');

  // 1. Collect and optimize all image assets referenced in HTML & src/
  const assetMap = new Map();

  const logoPath = path.resolve(ROOT, 'public', 'logo.png');
  const logoUri = toDataUri(logoPath, 'image/png', ['-strip', '-resize', '192x192']);
  assetMap.set('/logo.png', logoUri);

  const appleTouchPath = path.resolve(ROOT, 'public', 'apple-touch-icon.png');
  if (fs.existsSync(appleTouchPath)) {
    assetMap.set(
      '/apple-touch-icon.png',
      toDataUri(appleTouchPath, 'image/png', ['-strip', '-resize', '180x180'])
    );
  }

  const iconSvgPath = path.resolve(ROOT, 'public', 'icon.svg');
  if (fs.existsSync(iconSvgPath)) {
    assetMap.set('/icon.svg', toDataUri(iconSvgPath, 'image/svg+xml'));
  }

  const ridegoPublicPath = '/assets/aistudio/Screenshot_20261107_142118_Google_Play_Store_d6393c44.jpg';
  const ridegoAbsPath = path.resolve(ROOT, 'public', ridegoPublicPath.replace(/^\//, ''));
  if (fs.existsSync(ridegoAbsPath)) {
    assetMap.set(
      ridegoPublicPath,
      toDataUri(ridegoAbsPath, 'image/jpeg', ['-strip', '-quality', '82', '-resize', '320x320>'])
    );
  }

  const scootyPublicPath = '/assets/aistudio/5_9b0b7484-52f1-4405-9f81-a17c8ca02857_3c50f1ff.png';
  const scootyAbsPath = path.resolve(ROOT, 'public', scootyPublicPath.replace(/^\//, ''));
  if (fs.existsSync(scootyAbsPath)) {
    assetMap.set(
      scootyPublicPath,
      toDataUri(scootyAbsPath, 'image/png', ['-strip', '-resize', '640x640>'])
    );
  }

  const jonnaPublicPath = '/assets/aistudio/images__12__f82a427a.jpeg';
  const jonnaAbsPath = path.resolve(ROOT, 'public', jonnaPublicPath.replace(/^\//, ''));
  if (fs.existsSync(jonnaAbsPath)) {
    assetMap.set(
      jonnaPublicPath,
      toDataUri(jonnaAbsPath, 'image/jpeg', ['-strip', '-quality', '82', '-resize', '640x480>'])
    );
  }

  const imagesDir = path.resolve(ROOT, 'src', 'assets', 'images');
  const siteSrc = fs.readFileSync(path.resolve(ROOT, 'src', 'site.ts'), 'utf-8');
  const referencedImages = new Set(
    Array.from(siteSrc.matchAll(/\/src\/assets\/images\/([A-Za-z0-9_.-]+)/g), (m) => m[1])
  );

  for (const filename of referencedImages) {
    const absPath = path.resolve(imagesDir, filename);
    if (!fs.existsSync(absPath)) {
      throw new Error(`Missing referenced image: ${absPath}`);
    }
    const uri = toDataUri(absPath, 'image/jpeg', [
      '-strip',
      '-quality',
      '74',
      '-resize',
      '640x480>',
    ]);
    assetMap.set(`/src/assets/images/${filename}`, uri);
  }

  // 2. Inline built CSS files
  html = html.replace(
    /<link\b[^>]*rel=["']stylesheet["'][^>]*href=["']([^"']+)["'][^>]*>/gi,
    (_full, href) => {
      const relPath = href.replace(/^\//, '');
      const cssPath = path.resolve(DIST_DIR, relPath);
      if (!fs.existsSync(cssPath)) {
        throw new Error(`Missing CSS bundle: ${cssPath}`);
      }
      const css = fs.readFileSync(cssPath, 'utf-8').replace(/<\/style/gi, '<\\/style');
      return `<style>${css}</style>`;
    }
  );

  // 3. Remove external SW registration script so static single-file hosting has zero 404s
  html = html.replace(
    /<script\b[^>]*id=["']vite-plugin-pwa:register-sw["'][^>]*><\/script>\s*/gi,
    ''
  );

  // 4. Inline built JS module script(s) and replace image path literals inside JS
  html = html.replace(
    /<script\b[^>]*type=["']module["'][^>]*src=["']([^"']+)["'][^>]*><\/script>/gi,
    (_full, src) => {
      const relPath = src.replace(/^\//, '');
      const jsPath = path.resolve(DIST_DIR, relPath);
      if (!fs.existsSync(jsPath)) {
        throw new Error(`Missing JS bundle: ${jsPath}`);
      }
      let js = fs.readFileSync(jsPath, 'utf-8');
      for (const [assetPath, dataUri] of assetMap.entries()) {
        js = js.split(assetPath).join(dataUri);
      }
      js = js.replace(/<\/script/gi, '<\\/script');
      return `<script type="module">${js}</script>`;
    }
  );

  // 5. Replace image links in <head> & embed inline manifest.json data URI
  for (const [assetPath, dataUri] of assetMap.entries()) {
    html = html.split(assetPath).join(dataUri);
  }

  const inlineManifest = {
    name: 'Sspart Courier & Express Delivery',
    short_name: 'Sspart',
    start_url: './',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#FF6B00',
    icons: [
      {
        src: logoUri,
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
    ],
  };
  const manifestDataUri = `data:application/manifest+json;base64,${Buffer.from(
    JSON.stringify(inlineManifest)
  ).toString('base64')}`;

  html = html.replace(
    /<link\b[^>]*rel=["']manifest["'][^>]*>/gi,
    () => `<link rel="manifest" href="${manifestDataUri}" />`
  );

  fs.mkdirSync(OUT_DIR, {recursive: true});
  fs.writeFileSync(OUT_FILE, html, 'utf-8');

  const sizeMb = (fs.statSync(OUT_FILE).size / (1024 * 1024)).toFixed(2);
  console.log(`Generated single-file standalone HTML: ${OUT_FILE} (${sizeMb} MB, ${assetMap.size} embedded assets)`);
}

main();
