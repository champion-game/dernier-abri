/* Convertit des animations Mixamo (FBX du X Bot, « Without Skin ») au format des clips du jeu
   (assets/3d/survivants-clips.json ou zombies-clips.json) et les ajoute au fichier.
   Usage : node tools/3d/convertir-mixamo.js assets/3d/survivants-clips.json nom=chemin.fbx [nom=chemin.fbx …]
   Garde les 23 os utilisés par le jeu, met le personnage sur place (bassin sans déplacement horizontal),
   arrondit à 3 décimales. Le FBX est lu par three.js (FBXLoader corrigé du dépôt) dans Chromium. */
const fs = require('fs'),
  path = require('path');
const { chromium } = require('playwright');

const RACINE = path.join(__dirname, '../..');
const [sortie, ...paires] = process.argv.slice(2);
if (!sortie || !paires.length) {
  console.log('Usage : node tools/3d/convertir-mixamo.js fichier-clips.json nom=animation.fbx …');
  process.exit(1);
}
// os animés gardés (comme les clips existants)
const OS =
  'Hips Spine Spine1 Spine2 Neck Head RightShoulder RightArm RightForeArm RightHand LeftShoulder LeftArm LeftForeArm LeftHand RightUpLeg RightLeg RightFoot RightToeBase LeftUpLeg LeftLeg LeftFoot LeftToeBase'.split(
    ' ',
  );

(async () => {
  const navigateur = await chromium.launch();
  const page = await navigateur.newPage();
  await page.setContent('<!doctype html><meta charset="utf-8"><body></body>');
  for (const f of ['three.min.js', 'fflate.min.js', 'FBXLoader.js'])
    await page.addScriptTag({ path: path.join(RACINE, 'assets/lib', f) });
  const clips = fs.existsSync(sortie) ? JSON.parse(fs.readFileSync(sortie, 'utf8')) : {};
  for (const paire of paires) {
    const i = paire.indexOf('='),
      nom = paire.slice(0, i),
      fichier = paire.slice(i + 1);
    const base64 = fs.readFileSync(fichier).toString('base64');
    const clip = await page.evaluate(
      ([b64, nom, os]) => {
        const bin = Uint8Array.from(atob(b64), c => c.charCodeAt(0)).buffer;
        const obj = new THREE.FBXLoader().parse(bin, '');
        const anim = obj.animations[0];
        if (!anim) throw new Error('aucune animation dans ' + nom);
        const arrondi = v => Math.round(v * 1000) / 1000;
        const pistes = [];
        for (const o of os) {
          for (const prop of o === 'Hips' ? ['position', 'quaternion'] : ['quaternion']) {
            const t = anim.tracks.find(x => x.name === 'mixamorig' + o + '.' + prop);
            if (!t) continue;
            const valeurs = Array.from(t.values);
            if (prop === 'position') for (let k = 0; k < valeurs.length; k += 3) (valeurs[k] = 0), (valeurs[k + 2] = 0); // sur place
            pistes.push({
              name: t.name,
              type: prop === 'position' ? 'vector' : 'quaternion',
              times: Array.from(t.times, arrondi),
              values: valeurs.map(arrondi),
            });
          }
        }
        return { name: nom, duration: arrondi(anim.duration), tracks: pistes, pistes: anim.tracks.length };
      },
      [base64, nom, OS],
    );
    console.log(
      nom.padEnd(16),
      clip.duration + ' s',
      clip.tracks.length + ' os gardés sur ' + clip.pistes + ' pistes',
      path.basename(fichier),
    );
    delete clip.pistes;
    clips[nom] = clip;
  }
  fs.writeFileSync(sortie, JSON.stringify(clips));
  console.log(
    'Écrit',
    sortie,
    Math.round(fs.statSync(sortie).size / 1024) + ' Ko,',
    Object.keys(clips).length,
    'animations',
  );
  await navigateur.close();
})();
