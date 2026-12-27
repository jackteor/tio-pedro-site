import { mkdir, copyFile } from 'node:fs/promises';

// Assemble the deploy directories from the source files in this branch.
const files = {
  "functions": [
    "leads.mjs", "partida.mjs", "cleanup-chess.mjs",
    "site.mjs"
  ],
  "public": [
    "index.html",
    "admin.css",
    "style.css",
    "admin.js",
    "app.js",
    "privacy.html"
  ],
  "public/assets": [
    "hero.webp",
    "grinding.webp",
    "granite.webp",
    "restoration.webp",
    "mark.svg",
    "polishing.webp",
    "stone-interior.webp",
    "marble-interior.webp"
  ],
  "server": [
    "admin.html",
    "backend.mjs",
    "runtime.mjs",
    "pricing.mjs"
  ],
  "tests": [
    "site.test.mjs"
  ]
};

for (const [directory, names] of Object.entries(files)) {
  await mkdir(directory, { recursive: true });
  await Promise.all(names.map(name => copyFile(name, `${directory}/${name}`)));
}

await mkdir('public/ajedrez',{recursive:true})
for (const name of ['ajedrez.html','bot.mjs','chess.mjs','pieces.mjs','salon.mjs','salon.css','nero.webp','carrara.webp','mark.svg']) {
 await copyFile(name,'public/ajedrez/'+(name==='ajedrez.html'?'index.html':name))
}
