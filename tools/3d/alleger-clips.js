/* Allège un fichier de clips pour le jeu : garde une image sur deux (15 images/s au lieu de 30) et la dernière.
   Usage : node tools/3d/alleger-clips.js assets/3d/survivants-clips.json assets/3d/survivants-clips-jeu.json */
const fs = require('fs');
const [entree, sortie] = process.argv.slice(2);
if (!entree || !sortie) {
  console.log('Usage : node tools/3d/alleger-clips.js entree.json sortie.json');
  process.exit(1);
}
const clips = JSON.parse(fs.readFileSync(entree, 'utf8'));
for (const nom in clips)
  for (const piste of clips[nom].tracks) {
    const n = piste.times.length,
      taille = piste.type === 'vector' ? 3 : 4,
      garder = [];
    for (let i = 0; i < n; i++) if (i % 2 === 0 || i === n - 1) garder.push(i);
    piste.values = garder.flatMap(i => piste.values.slice(i * taille, (i + 1) * taille));
    piste.times = garder.map(i => piste.times[i]);
  }
fs.writeFileSync(sortie, JSON.stringify(clips));
console.log(
  sortie,
  Math.round(fs.statSync(sortie).size / 1024) + ' Ko (avant : ' + Math.round(fs.statSync(entree).size / 1024) + ' Ko)',
);
