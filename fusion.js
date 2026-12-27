/* Fonctions pures, sans réseau ni écran : c'est ce qui se teste (tests/fusion.test.mjs).

   L'état est un objet { "collection/identifiant": { d: données ou null, t: heure de modification } }.
   d vaut null quand la fiche a été supprimée : on garde la trace, sinon un autre appareil la ferait revenir. */

/** Réunit l'état de cet appareil et celui de GitHub : pour chaque fiche, la plus récente gagne. */
export function fusion(ici, labas) {
  const docs = {};
  const changees = new Set();          // collections à redessiner sur cet appareil
  let envoyer = false;                 // vrai si GitHub n'est pas à jour
  for (const cle of new Set([...Object.keys(ici), ...Object.keys(labas)])) {
    const a = ici[cle], b = labas[cle];
    const gagne = !a ? b : !b ? a : plusRecente(a, b);
    docs[cle] = gagne;
    if (!a || !memes(gagne, a)) changees.add(cle.split('/')[0]);
    if (!b || !memes(gagne, b)) envoyer = true;
  }
  return { docs, changees, envoyer };
}

function plusRecente(a, b) {
  if (a.t !== b.t) return a.t > b.t ? a : b;
  // même heure, contenu différent : règle fixe, pour que tous les appareils choisissent pareil
  return JSON.stringify(a.d) >= JSON.stringify(b.d) ? a : b;
}

const memes = (a, b) => a === b || (a.t === b.t && JSON.stringify(a.d) === JSON.stringify(b.d));

/** Texte du fichier enregistré : fiches triées, une forme stable, donc des commits lisibles. */
export function versTexte(docs) {
  const tri = Object.fromEntries(Object.keys(docs).sort().map((k) => [k, docs[k]]));
  return JSON.stringify({ version: 1, docs: tri }, null, 1) + '\n';
}

export function depuisTexte(texte) {
  const o = JSON.parse(texte);
  if (!o || typeof o.docs !== 'object' || !o.docs) throw new Error('Fichier de progression illisible');
  return o.docs;
}

/* L'API de GitHub échange des fichiers en base64. btoa ne connaît pas les accents, d'où le détour par les octets. */
export function enBase64(texte) {
  const octets = new TextEncoder().encode(texte);
  let s = '';
  for (let i = 0; i < octets.length; i += 32768) s += String.fromCharCode(...octets.subarray(i, i + 32768));
  return btoa(s);
}

export function deBase64(b64) {
  const s = atob(b64.replace(/\s/g, ''));
  return new TextDecoder().decode(Uint8Array.from(s, (c) => c.charCodeAt(0)));
}
