// Prépare une version du jeu pour l'artefact privé « Barricard : versions de test » (v475, demande d'Amine :
// tester le jeu en privé, avec le choix de la version). Le dépôt peut ainsi rester privé (GitHub Pages coupé).
//
// Contenu de l'artefact :
//   index.html            menu des versions (refait à chaque fois depuis tools/artefact/versions.json)
//   assets/               images et sons communs (ceux de la dernière version de main envoyée avec --images)
//   vNNN.html + vNNN/src/ version « légère » : son code seulement, elle lit les images communes
//   <dossier>/            version « complète » (--complet) : copie entière avec ses propres images (ex. pixel art)
//
// Usage :
//   node tools/artefact.js ajouter <dossier> <commit ou branche> [--images] [--complet] [--note "texte"]
//     --images  : met à jour les images communes avec celles de ce commit (pour une nouvelle version de main)
//     --complet : copie entière, à prendre quand la version change des images existantes (branche d'essai)
//   node tools/artefact.js retirer <dossier>
// Le script écrit la copie dans /tmp/artefact et la liste des fichiers à envoyer dans /tmp/artefact/lots.json
// (lots de 250 fichiers et moins de 60 Mo, à passer tels quels à publish_files). Méthode : docs/CODE.md, « Artefact ».
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { execSync } = require('child_process');

const DEPOT = path.join(__dirname, '..');
const DOSSIER_OUTIL = path.join(__dirname, 'artefact');
const FICHIER_VERSIONS = path.join(DOSSIER_OUTIL, 'versions.json');
const FICHIER_EMPREINTES = path.join(DOSSIER_OUTIL, 'images-envoyees.json');
const SORTIE = process.env.ARTEFACT_SORTIE || '/tmp/artefact';
const FICHIERS_DU_JEU = ['index.html', 'sw.js', 'version.txt', 'manifest.webmanifest', 'src', 'assets'];

const lireJson = (f, defaut) => (fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : defaut);
const ecrireJson = (f, v) => fs.writeFileSync(f, JSON.stringify(v, null, 1) + '\n');
const empreinte = f => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex').slice(0, 16);
const sh = cmd => execSync(cmd, { cwd: DEPOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] }).trim();

function tousLesFichiers(dossier) {
  const liste = [];
  for (const nom of fs.readdirSync(dossier, { withFileTypes: true })) {
    const chemin = path.join(dossier, nom.name);
    if (nom.isDirectory()) liste.push(...tousLesFichiers(chemin));
    else liste.push(chemin);
  }
  return liste;
}

// copie du jeu tel qu'il est dans <ref>, allégée comme pour itch.io (sons en 2 paquets, sans extras ni .md)
function extraireJeu(ref, cible) {
  fs.rmSync(cible, { recursive: true, force: true });
  fs.mkdirSync(cible, { recursive: true });
  sh(`git archive ${ref} ${FICHIERS_DU_JEU.join(' ')} | tar -x -C ${cible}`);
  for (const inutile of ['assets/extras', 'assets/maquette-accueil'])
    fs.rmSync(path.join(cible, inutile), { recursive: true, force: true });
  tousLesFichiers(cible)
    .filter(f => f.endsWith('.md') || path.basename(f) === '.gitkeep')
    .forEach(f => fs.unlinkSync(f));
  // l'outil de paquets de ce commit s'il existe, sinon celui du dépôt
  const outil = path.join(cible, '..', 'paquet-sons.js');
  try {
    fs.writeFileSync(outil, sh(`git show ${ref}:tools/paquet-sons.js`));
  } catch (e) {
    fs.copyFileSync(path.join(__dirname, 'paquet-sons.js'), outil);
  }
  execSync(`node ${outil} ${cible}`, { stdio: 'ignore' });
  fs.unlinkSync(outil);
}

// version légère : la page vNNN.html à la racine, son code dans vNNN/src, les images communes dans assets/
function rendreLegere(copie, dossier) {
  const pageJeu = fs
    .readFileSync(path.join(copie, 'index.html'), 'utf8')
    .replace(/(src|href)="src\//g, `$1="${dossier}/src/`);
  fs.writeFileSync(path.join(SORTIE, dossier + '.html'), pageJeu);
  const src = path.join(SORTIE, dossier, 'src');
  fs.mkdirSync(path.dirname(src), { recursive: true });
  fs.renameSync(path.join(copie, 'src'), src);
  for (const f of fs.readdirSync(src)) {
    const chemin = path.join(src, f);
    let texte = fs.readFileSync(chemin, 'utf8');
    // le CSS est lu depuis vNNN/src/ : ses images sont deux dossiers plus haut
    if (f.endsWith('.css')) texte = texte.replace(/\.\.\/assets\//g, '../../assets/');
    // scripts chargés après coup (3D) : même chemin que dans la page
    if (f.endsWith('.js')) texte = texte.replace(/(['"`])src\//g, `$1${dossier}/src/`);
    fs.writeFileSync(chemin, texte);
  }
}

// images communes : seules les nouvelles ou modifiées partent ; une image modifiée sans --images est refusée
function imagesAEnvoyer(copie, majImages) {
  const envoyees = lireJson(FICHIER_EMPREINTES, {});
  const aEnvoyer = [];
  const modifiees = [];
  for (const f of tousLesFichiers(path.join(copie, 'assets'))) {
    const chemin = path.relative(copie, f);
    const h = empreinte(f);
    if (envoyees[chemin] === h) continue;
    if (envoyees[chemin] && !majImages) modifiees.push(chemin);
    else {
      aEnvoyer.push(chemin);
      envoyees[chemin] = h;
    }
  }
  if (modifiees.length) {
    console.error(`${modifiees.length} images diffèrent des images communes (ex. ${modifiees[0]}).`);
    console.error('Relance avec --images (nouvelle version de main) ou --complet (branche d’essai).');
    process.exit(1);
  }
  fs.renameSync(path.join(copie, 'assets'), path.join(SORTIE, 'assets'));
  ecrireJson(FICHIER_EMPREINTES, envoyees);
  return aEnvoyer;
}

const echapper = t => String(t).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');

// menu de l'artefact : la plus récente en haut, chaque ligne ouvre sa version
function ecrireMenu(versions) {
  const lignes = versions
    .slice()
    .reverse()
    .map(
      (v, i) => `<li><a href="${echapper(v.page)}"${i === 0 ? ' class="haut"' : ''}>
<b>${echapper(v.titre)}</b><span>${echapper(v.note || '')}</span><small>${echapper(v.date)} · ${echapper(v.ref)}</small></a></li>`,
    )
    .join('\n');
  const modele = fs.readFileSync(path.join(DOSSIER_OUTIL, 'menu.html'), 'utf8');
  fs.writeFileSync(path.join(SORTIE, 'index.html'), modele.replace('<!--VERSIONS-->', lignes));
}

// lots pour publish_files : 250 fichiers et 60 Mo au plus par appel
function ecrireLots(chemins) {
  const lots = [[]];
  let taille = 0;
  for (const as of chemins) {
    const octets = fs.statSync(path.join(SORTIE, as)).size;
    if (lots.at(-1).length >= 250 || taille + octets > 60e6) {
      lots.push([]);
      taille = 0;
    }
    lots.at(-1).push({ as, path: path.join(SORTIE, as) });
    taille += octets;
  }
  ecrireJson(path.join(SORTIE, 'lots.json'), lots);
  console.log(`${chemins.length} fichiers en ${lots.length} envoi(s) : ${SORTIE}/lots.json`);
}

function ajouter(dossier, ref, options) {
  if (!/^[a-z0-9-]+$/.test(dossier)) throw new Error('Dossier : lettres minuscules, chiffres et tirets (ex. v475)');
  fs.rmSync(SORTIE, { recursive: true, force: true });
  fs.mkdirSync(SORTIE, { recursive: true });
  const copie = path.join(SORTIE, '.copie');
  extraireJeu(ref, copie);
  const numero = fs.readFileSync(path.join(copie, 'version.txt'), 'utf8').trim();
  let chemins;
  let page;
  if (options.complet) {
    fs.renameSync(copie, path.join(SORTIE, dossier));
    chemins = tousLesFichiers(path.join(SORTIE, dossier)).map(f => path.relative(SORTIE, f));
    page = dossier + '/index.html';
  } else {
    // pas de version.txt à la racine : le jeu ne cherche pas à se recharger vers une autre version
    rendreLegere(copie, dossier);
    const images = imagesAEnvoyer(copie, options.images);
    chemins = [dossier + '.html', ...tousLesFichiers(path.join(SORTIE, dossier)).map(f => path.relative(SORTIE, f))];
    chemins.push(...images);
    page = dossier + '.html';
  }
  fs.rmSync(copie, { recursive: true, force: true });
  const versions = lireJson(FICHIER_VERSIONS, []).filter(v => v.dossier !== dossier);
  versions.push({
    dossier,
    page,
    titre: options.titre || numero,
    note: options.note || '',
    ref: sh(`git rev-parse --short ${ref}`),
    date: new Date().toLocaleDateString('fr-FR'),
    complet: !!options.complet,
  });
  ecrireJson(FICHIER_VERSIONS, versions);
  ecrireMenu(versions);
  ecrireLots(['index.html', ...chemins]);
}

function retirer(dossier) {
  const versions = lireJson(FICHIER_VERSIONS, []);
  const v = versions.find(x => x.dossier === dossier);
  if (!v) throw new Error('Version inconnue : ' + dossier);
  ecrireJson(
    FICHIER_VERSIONS,
    versions.filter(x => x !== v),
  );
  fs.rmSync(SORTIE, { recursive: true, force: true });
  fs.mkdirSync(SORTIE, { recursive: true });
  ecrireMenu(versions.filter(x => x !== v));
  console.log(
    'Republier index.html et retirer (remove) : ' +
      (v.complet ? dossier + '/…' : `${dossier}.html et ${dossier}/src/…`),
  );
}

const [action, dossier, ref, ...reste] = process.argv.slice(2);
const options = {
  images: reste.includes('--images'),
  complet: reste.includes('--complet'),
  note: reste.includes('--note') ? reste[reste.indexOf('--note') + 1] : '',
  titre: reste.includes('--titre') ? reste[reste.indexOf('--titre') + 1] : '',
};
if (action === 'ajouter' && dossier && ref) ajouter(dossier, ref, options);
else if (action === 'retirer' && dossier) retirer(dossier);
else
  console.log(
    'Usage : node tools/artefact.js ajouter <dossier> <commit> [--images] [--complet] [--note "…"] | retirer <dossier>',
  );
