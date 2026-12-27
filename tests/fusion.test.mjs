// Lancer : node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fusion, versTexte, depuisTexte, enBase64, deBase64 } from '../fusion.js';

test('la fiche la plus récente gagne, des deux côtés', () => {
  const r = fusion({ 'seances/a': { d: 1, t: 5 }, 'temps/x': { d: 1, t: 1 } }, { 'seances/a': { d: 2, t: 3 }, 'temps/x': { d: 9, t: 2 } });
  assert.deepEqual(r.docs, { 'seances/a': { d: 1, t: 5 }, 'temps/x': { d: 9, t: 2 } });
  assert.deepEqual([...r.changees], ['temps']);
  assert.equal(r.envoyer, true);
});
test('rien à faire quand les deux sont identiques', () => {
  const e = { 'a/b': { d: { x: 1 }, t: 1 } };
  const r = fusion(e, structuredClone(e));
  assert.equal(r.envoyer, false); assert.equal(r.changees.size, 0);
});
test('un appareil neuf reçoit tout sans rien écraser', () => {
  const r = fusion({}, { 'a/b': { d: 1, t: 1 } });
  assert.equal(r.envoyer, false); assert.deepEqual([...r.changees], ['a']);
});
test('une suppression ne revient pas', () => {
  const r = fusion({ 'ia/1': { d: null, t: 9 } }, { 'ia/1': { d: { outil: 'x' }, t: 2 } });
  assert.equal(r.docs['ia/1'].d, null); assert.equal(r.envoyer, true);
});
test('même heure : les deux appareils choisissent la même fiche', () => {
  const a = { k: { d: 'a', t: 1 } }, b = { k: { d: 'b', t: 1 } };
  assert.deepEqual(fusion(a, b).docs, fusion(b, a).docs);
});
test('accents et gros fichiers survivent au base64 et au texte', () => {
  const docs = { 'z/1': { d: 'é — 漢 😀 ' + 'à'.repeat(90000), t: 1 }, 'a/1': { d: null, t: 2 } };
  const t = versTexte(docs);
  assert.deepEqual(depuisTexte(deBase64(enBase64(t).replace(/(.{60})/g, '$1\n'))), docs);
  assert.ok(t.indexOf('a/1') < t.indexOf('z/1'));
});
test('un fichier abîmé est refusé, jamais pris pour un état vide', () => {
  assert.throws(() => depuisTexte('{}')); assert.throws(() => depuisTexte('<html>'));
});
