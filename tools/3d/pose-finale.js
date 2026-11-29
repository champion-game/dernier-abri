// Crée une animation à partir de la dernière image d'une autre (ex. la fin d'un « se mettre à genou »).
// Usage : node tools/3d/pose-finale.js assets/3d/survivants-clips.json nouveau=source [nouveau=source+haut] …
//   nouveau=source       : pose finale de source, tenue en boucle
//   nouveau=source+haut  : bassin et jambes figés sur la pose finale de source, reste du corps animé par « haut »
//                          (ex. à genou en visant : jambes de « Rifle Aim To Kneel », bras et buste du tir au fusil)
const fs = require('fs');
const [fichier, ...paires] = process.argv.slice(2);
const clips = JSON.parse(fs.readFileSync(fichier, 'utf8'));
const DUREE = 2; // durée de la boucle d'une pose seule (s) : sans importance, la pose ne bouge pas
const JAMBES = /Hips|UpLeg|Leg|Foot|Toe/;
const finale = t => {
  const n = t.values.length / t.times.length; // valeurs par image (3 pour une position, 4 pour une rotation)
  const fin = t.values.slice(-n);
  return d => ({ ...t, times: [0, d], values: [...fin, ...fin] });
};
for (const paire of paires) {
  const [nom, def] = paire.split('=');
  const [source, haut] = def.split('+');
  const src = clips[source],
    h = haut && clips[haut];
  if (!src || (haut && !h)) throw new Error('Animation introuvable : ' + def);
  const duree = h ? h.duration : DUREE;
  const tracks = h
    ? [
        ...src.tracks.filter(t => JAMBES.test(t.name)).map(t => finale(t)(duree)),
        ...h.tracks.filter(t => !JAMBES.test(t.name)),
      ]
    : src.tracks.map(t => finale(t)(duree));
  clips[nom] = { name: nom, duration: duree, tracks };
  console.log(nom, '←', source, h ? '(jambes) + ' + haut + ' (haut du corps)' : '(dernière image)');
}
fs.writeFileSync(fichier, JSON.stringify(clips));
