/* Où vont les données.

   1. Sur l'appareil (IndexedDB) : tout y est écrit d'abord, l'app marche donc hors ligne.
   2. Dans ton dépôt GitHub privé : progression/etat.json, relu et réécrit de temps en temps.

   Le jeton GitHub reste sur l'appareil. Il ne part que vers api.github.com (la règle CSP de index.html l'impose). */
import { fusion, versTexte, depuisTexte, enBase64, deBase64 } from './fusion.js';

const API = 'https://api.github.com/repos/';
const FICHIER = 'progression/etat.json';
const PAUSE = 20000;                    // on envoie 20 s après la dernière modification
const REGULIER = 5 * 60000;             // et on relit toutes les 5 minutes quand l'app est ouverte
const $ = (i) => document.getElementById(i);

/* ---------- IndexedDB, réduit à lire / écrire / vider ---------- */
const base = new Promise((ok, non) => {
  const r = indexedDB.open('atelier-these', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('boite');
  r.onsuccess = () => ok(r.result);
  r.onerror = () => non(r.error);
});
async function boite(mode, action) {
  const t = (await base).transaction('boite', mode);
  const demande = action(t.objectStore('boite'));
  return new Promise((ok, non) => {
    t.oncomplete = () => ok(demande.result);
    t.onerror = t.onabort = () => non(t.error);
  });
}
const lire = (cle) => boite('readonly', (b) => b.get(cle));
const garder = (cle, valeur) => boite('readwrite', (b) => b.put(valeur, cle));

/* ---------- GitHub ---------- */
let reglages = null;                    // { depot, jeton }
class Refus extends Error { constructor(code) { super('GitHub ' + code); this.code = code; } }

async function github(chemin, options = {}) {
  const rep = await fetch(API + reglages.depot + chemin, {
    cache: 'no-store', ...options,
    headers: { Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', Authorization: 'Bearer ' + reglages.jeton }
  });
  if (!rep.ok) throw new Refus(rep.status);
  return rep.status === 204 ? null : rep.json();
}
async function lireFichier(chemin) {
  let f;
  try { f = await github('/contents/' + chemin); } catch (e) { if (e.code === 404) return null; throw e; }
  // au-delà de 1 Mo, GitHub ne met plus le contenu dans la réponse : on le demande à part
  if (f.encoding !== 'base64') f = { ...(await github('/git/blobs/' + f.sha)), sha: f.sha };
  return { sha: f.sha, texte: deBase64(f.content) };
}

/* ---------- état local ---------- */
let docs = {}, aEnvoyer = false, numero = 0, dernier = null, probleme = '';
const abonnes = {};                     // collection -> fonctions à prévenir
let dire = () => {}, alerter = () => {}, redessiner = () => {};

const vue = (col) => ({
  docs: Object.keys(docs).filter((k) => k.startsWith(col + '/') && docs[k].d !== null)
    .map((k) => ({ id: k.slice(col.length + 1), exists: true, data: () => structuredClone(docs[k].d) })),
  metadata: { fromCache: false }
});
const prevenir = (col) => (abonnes[col] || []).forEach((f) => f(vue(col)));

async function poser(cle, d) {
  docs[cle] = { d, t: Date.now() };
  aEnvoyer = true; numero++;
  await garder('etat', { docs, aEnvoyer });
  prevenir(cle.split('/')[0]);
  programmer();
}

/* Même forme que la base de Claude : app.js ne voit pas la différence. */
const db = {
  doc: (cle) => ({ set: (d) => poser(cle, structuredClone(d)), delete: () => poser(cle, null) }),
  collection: (col) => ({
    limit: () => ({ onSnapshot(f) { (abonnes[col] ||= []).push(f); queueMicrotask(() => f(vue(col))); } })
  })
};

/* ---------- synchronisation ---------- */
let minuterie = null, enCours = null;
function programmer() { clearTimeout(minuterie); minuterie = setTimeout(synchroniser, PAUSE); }

export function synchroniser() {
  clearTimeout(minuterie);
  return enCours ||= tour().finally(() => { enCours = null; });
}
async function tour() {
  if (!navigator.onLine) { dire(aEnvoyer ? 'Hors ligne, gardé ici' : 'Hors ligne'); return false; }
  dire('Synchronisation…');
  try {
    for (let essai = 0; essai < 4; essai++) {
      const f = await lireFichier(FICHIER);
      const r = fusion(docs, f ? depuisTexte(f.texte) : {});
      docs = r.docs;
      if (r.changees.size) { await garder('etat', { docs, aEnvoyer }); r.changees.forEach(prevenir); }
      if (r.envoyer) {
        const envoye = numero;
        try {
          await github('/contents/' + FICHIER, {
            method: 'PUT',
            body: JSON.stringify({ message: 'Progression du ' + new Date().toLocaleString('fr-FR'), content: enBase64(versTexte(docs)), ...(f && { sha: f.sha }) })
          });
        } catch (e) {
          // un autre appareil ou l'agent a écrit au même moment : on relit et on recommence
          if (e.code === 409 || e.code === 422) { await new Promise((ok) => setTimeout(ok, 400 * (essai + 1))); continue; }
          throw e;
        }
        if (numero !== envoye) { programmer(); }       // tu as écrit pendant l'envoi : il reste quelque chose à envoyer
        else aEnvoyer = false;
      } else aEnvoyer = false;
      dernier = new Date(); probleme = '';
      await garder('etat', { docs, aEnvoyer });
      await chargerContenu().catch(() => {});
      dire('Synchronisé'); alerter('');
      return true;
    }
    throw new Error('conflit');
  } catch (e) {
    probleme = message(e);
    dire('Gardé sur cet appareil');
    if (e.code === 401 || e.code === 403 || e.code === 404 || /illisible|JSON/.test(e.message)) alerter(probleme + ' Rien n\'est perdu : tes données sont gardées sur cet appareil.');
    return false;
  }
}
function message(e) {
  if (e.code === 401) return 'GitHub refuse le jeton : il a expiré ou il est mal copié.';
  if (e.code === 403) return 'Le jeton n\'a pas le droit d\'écrire, ou GitHub demande de patienter.';
  if (e.code === 404) return 'Dépôt introuvable avec ce jeton. Vérifie le nom, et que le jeton a accès à ce dépôt.';
  if (/illisible|JSON/.test(e.message)) return 'Un fichier du dépôt est illisible. Reviens à sa version précédente sur GitHub.';
  return 'GitHub ne répond pas. Vérifie ta connexion.';
}

/* ---------- contenu : formations, lectures, trouvailles ---------- */
const CONTENU = { programme: 'contenu/programme.json', anglais: 'contenu/programme.en.json', lectures: 'contenu/lectures.json', veille: 'veille/trouvailles.json', bibliotheques: 'veille/bibliotheques.json' };
let empreintes = {};
function installer(c) {
  window.MODULES = c.programme.modules; window.RESSOURCES = c.programme.ressources; window.IDEES = c.programme.idees;
  window.LECTURES = c.lectures; window.ANGLAIS = c.anglais; window.VEILLE = c.veille; window.BIBLIOTHEQUES = c.bibliotheques;
}
async function chargerContenu() {
  const avant = (await lire('contenu')) || {};
  const c = { ...avant }; let neuf = false;
  await Promise.all(Object.entries(CONTENU).map(async ([nom, chemin]) => {
    const f = await lireFichier(chemin);
    if (!f || empreintes[nom] === f.sha) return;
    c[nom] = JSON.parse(f.texte); empreintes[nom] = f.sha; neuf = true;
  }));
  if (!c.programme) throw new Error('Le fichier contenu/programme.json manque dans le dépôt.');
  if (neuf) { await garder('contenu', c); installer(c); redessiner(); }
}

/* ---------- premier lancement ---------- */
function ecranConnexion(erreur = '') {
  document.body.classList.add('seul');
  $('vue').innerHTML = `<section class="bande champ"><div class="pile"><h1>Atelier de thèse</h1><p>L'app est vide tant qu'elle n'est pas reliée à ton dépôt privé. Tu le fais une fois par appareil.</p></div></section>
  <section class="bande"><div class="pile"><h2>Relier cet appareil</h2>
  <ol class="etapes"><li>Ouvre <a target="_blank" rel="noopener" href="https://github.com/settings/personal-access-tokens/new?name=atelier-these&description=App+Atelier+de+these&contents=write&actions=write">la page de création d'un jeton GitHub</a>.</li>
  <li>Dans « Repository access », choisis « Only select repositories », puis ton dépôt de données.</li>
  <li>Dans « Permissions », donne « Read and write » à <b>Contents</b>. Donne-le aussi à <b>Actions</b> si tu veux lancer l'agent depuis l'app.</li>
  <li>Crée le jeton, copie-le et colle-le ici.</li></ol>
  <form id="relier" class="form"><label>Dépôt<input id="c-depot" required placeholder="ton-pseudo/atelier-donnees" pattern="[\\w.\\-]+/[\\w.\\-]+" autocapitalize="off" spellcheck="false"></label>
  <label>Jeton<input id="c-jeton" type="password" required autocomplete="off" placeholder="github_pat_…"></label>
  <div class="plein rang"><button class="fort" id="c-ok">Relier</button><span id="c-err" role="alert"></span></div></form>
  <p class="petit">Le jeton reste sur cet appareil et n'est envoyé qu'à GitHub. Ne relie pas un ordinateur partagé.</p></div></section>`;
  $('c-depot').value = reglages?.depot || ''; $('c-err').textContent = erreur; window.Langue.traduis($('vue'));
  return new Promise((ok) => {
    $('relier').onsubmit = async (e) => {
      e.preventDefault();
      const essai = { depot: $('c-depot').value.trim(), jeton: $('c-jeton').value.trim() }, ancien = reglages;
      $('c-ok').disabled = true; $('c-err').textContent = window.Langue.tr('Vérification…');
      try {
        reglages = essai;
        const d = await github('');
        if (!d.private) throw new Error('public');
        if (ancien && ancien.depot !== essai.depot) { docs = {}; empreintes = {}; await garder('contenu', {}); }
        await chargerContenu();
        if (!(await synchroniser())) throw new Error(probleme);
        await garder('reglages', reglages);
        document.body.classList.remove('seul'); ok();
      } catch (err) {
        reglages = ancien; $('c-ok').disabled = false;
        $('c-err').textContent = window.Langue.tr(err.message === 'public' ? 'Ce dépôt est public : tes notes seraient visibles de tous. Rends-le privé sur GitHub, puis réessaie.'
          : err.code ? message(err) : err instanceof TypeError ? message(err) : err.message);
      }
    };
  });
}

async function ouvrir() {
  reglages = await lire('reglages');
  const e = await lire('etat'); if (e) { docs = e.docs; aEnvoyer = e.aEnvoyer; }
  const c = await lire('contenu');
  if (!reglages || !c?.programme) await ecranConnexion();
  else {
    installer(c);
    // on laisse 4 s à GitHub pour apporter les nouveautés d'un autre appareil, puis on ouvre quand même
    await Promise.race([synchroniser(), new Promise((ok) => setTimeout(ok, 4000))]);
  }
  addEventListener('online', synchroniser);
  document.addEventListener('visibilitychange', synchroniser);
  setInterval(() => { if (!document.hidden) synchroniser(); }, REGULIER);
}

window.Atelier = {
  db, synchroniser, pret: ouvrir(),
  depot: () => reglages?.depot || '',
  resume: () => probleme || (aEnvoyer ? 'Des modifications attendent d\'être envoyées.' : dernier ? 'Synchronisé à ' + dernier.toLocaleTimeString(window.Langue.pays, { hour: '2-digit', minute: '2-digit' }) + '.' : ''),
  surEtat(d, a, r) { dire = d; alerter = a; redessiner = r; },
  async lancerAgent() {
    try { await github('/actions/workflows/veille.yml/dispatches', { method: 'POST', body: JSON.stringify({ ref: 'main' }) }); return 'Agent lancé, reviens dans deux minutes'; }
    catch (e) { return e.code === 403 ? 'Le jeton n\'a pas le droit « Actions »' : 'Lancement impossible, essaie depuis GitHub'; }
  },
  async changerJeton() { await ecranConnexion(); location.hash = '#semaine'; location.reload(); },
  async deconnecter() {
    if (aEnvoyer && !(await synchroniser())) { alerter('Des modifications ne sont pas encore sur GitHub. Synchronise avant de déconnecter cet appareil.'); return; }
    await boite('readwrite', (b) => b.clear()); location.reload();
  }
};

if ('serviceWorker' in navigator && isSecureContext) navigator.serviceWorker.register('sw.js');
