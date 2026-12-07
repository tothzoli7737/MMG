import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { topology } from 'topojson-server';
import { presimplify, simplify, quantile } from 'topojson-simplify';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const srcGeo = path.resolve(rootDir, '../MMGV2/modernmap_desktop/data/geography');
const srcContent = path.resolve(rootDir, '../MMGV2/modernmap_desktop/modernmap/content');
const outGeo = path.resolve(rootDir, 'public/data/geography');
const outContent = path.resolve(rootDir, 'public/data/content');

fs.mkdirSync(outGeo, { recursive: true });
fs.mkdirSync(outContent, { recursive: true });

function toTopo(srcFilename, outFilename, objectKey, simplifyKeepRatio = null) {
  const raw = JSON.parse(fs.readFileSync(path.join(srcGeo, srcFilename), 'utf8'));
  let topo = topology({ [objectKey]: raw }, 1e5);
  if (simplifyKeepRatio !== null) {
    const pre = presimplify(topo);
    const minWeight = quantile(pre, 1 - simplifyKeepRatio);
    topo = simplify(pre, minWeight);
  }
  const outPath = path.join(outGeo, outFilename);
  fs.writeFileSync(outPath, JSON.stringify(topo));
  const inMB = (fs.statSync(path.join(srcGeo, srcFilename)).size / 1048576).toFixed(2);
  const outMB = (fs.statSync(outPath).size / 1048576).toFixed(2);
  console.log(`${srcFilename} (${inMB} MB) -> ${outFilename} (${outMB} MB)`);
}

toTopo('land-base.geojson', 'land.topo.json', 'land', 0.65);
toTopo('lakes-water-1990-03-11.geojson', 'lakes.topo.json', 'lakes', 0.35);
toTopo('political-boundaries-1990-03-11.geojson', 'boundaries-1990.topo.json', 'boundaries', 0.75);
toTopo('territorial-overlays-1990-03-11.geojson', 'overlays-1990.topo.json', 'overlays', 0.85);
toTopo('successor-states.geojson', 'successors.topo.json', 'successors', 0.8);

const geoCopies = [
  'entity-registry-1990-03-11.json',
  'successor-entities.json',
  'entity-label-points.geojson',
  'capital-points.geojson',
  'data-source-manifest.json',
];

for (const file of geoCopies) {
  fs.copyFileSync(path.join(srcGeo, file), path.join(outGeo, file));
  console.log(`Copied ${file}`);
}

for (const file of ['organizations_1990.json', 'events_1990.json']) {
  fs.copyFileSync(path.join(srcContent, file), path.join(outContent, file));
  console.log(`Copied content/${file}`);
}
