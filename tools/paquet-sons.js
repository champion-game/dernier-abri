// Regroupe les sons d'une copie du jeu en deux paquets, pour itch.io qui refuse les zip de plus de 1000 fichiers (v456).
// Usage (dans .github/workflows/itch.yml, sur la copie envoyée, jamais sur le dépôt) : node tools/paquet-sons.js build
// - assets/sounds/*.mp3 (sauf music-*, lues en continu par un lecteur audio) → assets/sounds/paquet-sons.bin
// - assets/sounds/voix/*.mp3 → assets/sounds/paquet-voix.bin
// Chaque paquet a son index (nom → [début, longueur]) dans un .json du même nom ; les fichiers d'origine sont supprimés,
// et src/audio.js passe à SONS_PAQUET = true pour lire les sons dans les paquets.
const fs = require('fs');
const path = require('path');

const racine = process.argv[2];
if (!racine) throw new Error('Usage : node tools/paquet-sons.js <dossier de la copie>');
const dossierSons = path.join(racine, 'assets/sounds');

// colle les fichiers bout à bout ; un mp3 reste lisible seul une fois redécoupé à ses octets
function fairePaquet(nom, fichiers, prefixe) {
  const index = {};
  const morceaux = [];
  let debut = 0;
  for (const chemin of fichiers) {
    const octets = fs.readFileSync(chemin);
    index[prefixe + path.basename(chemin, '.mp3')] = [debut, octets.length];
    morceaux.push(octets);
    debut += octets.length;
  }
  fs.writeFileSync(path.join(dossierSons, nom + '.bin'), Buffer.concat(morceaux));
  fs.writeFileSync(path.join(dossierSons, nom + '.json'), JSON.stringify(index));
  fichiers.forEach(chemin => fs.unlinkSync(chemin));
  console.log(nom + ' : ' + fichiers.length + ' sons, ' + Math.round(debut / 1024) + ' Ko');
}

const mp3De = dossier =>
  fs
    .readdirSync(dossier)
    .filter(f => f.endsWith('.mp3'))
    .sort()
    .map(f => path.join(dossier, f));

fairePaquet(
  'paquet-sons',
  mp3De(dossierSons).filter(f => !path.basename(f).startsWith('music-')),
  '',
);
fairePaquet('paquet-voix', mp3De(path.join(dossierSons, 'voix')), 'voix/');
fs.rmdirSync(path.join(dossierSons, 'voix'));

// le jeu lit alors les sons dans les paquets
const audio = path.join(racine, 'src/audio.js');
const code = fs.readFileSync(audio, 'utf8');
if (!/var SONS_PAQUET *= *false;/.test(code)) throw new Error('SONS_PAQUET introuvable dans src/audio.js');
fs.writeFileSync(audio, code.replace(/var SONS_PAQUET *= *false;/, 'var SONS_PAQUET = true;'));
