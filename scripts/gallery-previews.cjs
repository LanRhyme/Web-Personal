// Build from the files actually referenced by the gallery. The checked-in
// manifest also works on hosts without ImageMagick.
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { execFileSync } = require('node:child_process');

module.exports = function galleryPreviews(publicDir, dataDir, magick) {
  const read = name => JSON.parse(fs.readFileSync(path.join(dataDir, name), 'utf8'));
  const sources = new Set([
    ...read('works.json').map(work => work.image),
    ...read('works_section.json').map(section => section.thumbnail)
  ]);
  const out = path.join(publicDir, 'img-thumbs');
  const manifest = path.join(dataDir, '../assets/gallery.json');
  fs.mkdirSync(out, { recursive: true });
  const entries = {};
  for (const src of sources) {
    if (!src || !/^\/?(?:img-works|works)\/[^/\\]+\.webp$/i.test(src)) continue;
    const file = path.join(publicDir, src);
    if (!fs.existsSync(file)) continue;
    const hash = createHash('sha256').update(fs.readFileSync(file)).digest('hex').slice(0, 16);
    const name = hash + '.webp';
    const target = path.join(out, name);
    try {
      if (!fs.existsSync(target)) {
        execFileSync(magick, [file, '-thumbnail', '640x>', '-strip', '-quality', '84', target]);
      }
      const ratio = execFileSync(magick, [target, '-format', '%w / %h', 'info:'], {encoding:'utf8'});
      entries[src] = { url: '/img-thumbs/' + name, ratio };
    } catch (err) {
      console.warn('[gallery] Using full image:', src, err.message);
    }
  }
  const result = JSON.stringify(entries, null, 2) + '\n';
  if (!fs.existsSync(manifest) || fs.readFileSync(manifest, 'utf8') !== result) {
    fs.writeFileSync(manifest, result);
  }
};
