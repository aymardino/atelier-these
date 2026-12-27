/* Atelier de thèse : l'affichage et les actions. Les données viennent de stockage.js (app) ou de Claude (artifact). */
{
const $=i=>document.getElementById(i),vue=$("vue");
const {tr,traduis}=window.Langue;
const esc=t=>String(t??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const lien=u=>/^https:\/\//.test(u||"")?esc(u):"";
const jour=(d=new Date())=>d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
const plus=(n,b=new Date())=>{const d=new Date(b.getFullYear(),b.getMonth(),b.getDate()+n);return jour(d)};
const deJour=s=>{const[a,m,j]=String(s).split("-").map(Number);return new Date(a,m-1,j)};
const beau=s=>/^\d{4}-\d\d-\d\d$/.test(s||"")?deJour(s).toLocaleDateString(window.Langue.pays,{day:"numeric",month:"long",year:"numeric"}):"";
const hm=m=>{m=Math.round(m);return m<60?m+" min":Math.floor(m/60)+" h"+(m%60?" "+String(m%60).padStart(2,"0"):"")};
const lundi=(d=new Date())=>new Date(d.getFullYear(),d.getMonth(),d.getDate()-(d.getDay()+6)%7);
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);

/* ---------- données ---------- */
const COLS=["seances","cartes","temps","ressources","suivi","certificats","ia","formations","reglages","lectures","veille"];
const S={};COLS.forEach(c=>S[c]={});
let db=null,pret=false,sansBase=false;const file={};
/* Le français est l'original. L'anglais le recouvre champ par champ ; les identifiants ne changent pas, donc la progression non plus. */
let sources=[],courant=null;
function contenu(){const cle=[window.MODULES,window.LECTURES,window.ANGLAIS,window.Langue.code];if(courant&&cle.every((x,i)=>x===sources[i]))return courant;sources=cle;
  const fr={modules:window.MODULES,ressources:window.RESSOURCES,idees:window.IDEES,livres:window.LECTURES?.livres||[],articles:window.LECTURES?.articles||[]},A=window.ANGLAIS;
  if(window.Langue.code!=="en"||!A)return courant=fr;
  const mots=x=>{const y={...x};for(const k of["certif","quand","format","volet"])if(A.mots[y[k]])y[k]=A.mots[y[k]];
    for(const k of["auteurs","par"])if(y[k])y[k]=y[k].replace(/ et (?=[A-ZÀ-Ý])/g," and ").replace(/, sur (FUN|Coursera)$/,", on $1");
    y.titre=y.titre.replace(/, (\d)e édition/,(_,n)=>", "+n+(n==="2"?"nd":n==="3"?"rd":"th")+" edition").replace(/, édition (\d+)/,", $1 edition");return y};
  return courant={modules:fr.modules.map(m=>({...m,...A.modules[m.id],seances:m.seances.map(s=>{const a=A.seances[s.id];return a?{...s,...a,quiz:a.quiz.length===s.quiz.length?a.quiz:s.quiz,table:s.table&&{...s.table,titre:a.tableTitre||s.table.titre,lignes:a.tableLignes||s.table.lignes},cours:s.cours.map((c,i)=>Array.isArray(c)?[c[0],a.cours[i]||c[1],...c.slice(2)]:c)}:s})})),
    ressources:fr.ressources.map(x=>mots({...x,...A.ressources[x.id]})),idees:fr.idees.map((x,i)=>A.idees[i]||x),
    livres:fr.livres.map(x=>mots({...x,...A.lectures[x.id]})),articles:fr.articles.map(x=>mots({...x,...A.lectures[x.id]}))}}
const formations=()=>[...contenu().modules,...Object.entries(S.formations).map(([id,f])=>({...f,id,perso:true,court:f.court||f.nom,seances:Array.isArray(f.seances)?f.seances:[]})).sort((a,b)=>(a.cree||"").localeCompare(b.cree||""))];
const toutes=()=>formations().flatMap(m=>m.seances.map(s=>({...s,m})));
const trouve=id=>toutes().find(s=>s.id===id);
const duree=s=>s.minExo?(s.bref?10:45)+(s.cours||[]).reduce((a,c)=>a+(Number(c[2])||0),0)+s.minExo:Number(s.min)||0;
const reg=()=>S.reglages.general||{};
const objectif=()=>Number(reg().objectif)||210;
const fini=id=>!!S.seances[id]?.fini;
const prochaine=()=>{const p=reg().prochaine;const l=toutes();return l.find(s=>s.id===p&&!fini(p))||l.find(s=>!fini(s.id)&&!s.m.parallele)};
const prochainOral=()=>toutes().find(s=>s.m.parallele&&!fini(s.id));
/* Livres et articles : ceux du programme, plus ceux ajoutés à la main ou gardés parmi les trouvailles. */
const lectures=genre=>[...contenu()[genre==="livre"?"livres":"articles"],...Object.entries(S.lectures).filter(([,x])=>x.genre===genre).map(([id,x])=>({...x,id,perso:true}))];
const etatLu=id=>S.suivi[id]?.etat||"";
const ressources=()=>[...contenu().ressources,...Object.entries(S.ressources).map(([id,r])=>({...r,id,perso:true}))];

function etat(t){$("etat").textContent=tr(t)}
function avis(t){$("avis").textContent=tr(t||"");$("avis").style.display=t?"block":"none"}
async function ecrire(col,id,data){           // data null = supprimer. Une écriture à la fois par document.
  if(!pret)return false;
  if(data)S[col][id]=data;else delete S[col][id];
  if(!db){etat("Non enregistré");return false}
  const k=col+"/"+id,f=file[k]||(file[k]={});f.att={data};
  if(f.go)return f.go;
  etat("Enregistrement…");
  f.go=(async()=>{let ok=true;
    while(f.att){const{data}=f.att;f.att=null;
      const op=()=>data?db.doc(k).set(JSON.parse(JSON.stringify(data))):db.doc(k).delete();
      try{await op()}catch(e){if(e.code==="unavailable"){await new Promise(r=>setTimeout(r,800+Math.random()*900));try{await op();continue}catch(_){}}
        ok=false;avis("L'enregistrement a échoué. Garde cette page ouverte, copie ton texte et réessaie dans un instant.")}}
    f.go=null;if(ok){etat("Enregistré");avis("")}else etat("Non enregistré");return ok})();
  return f.go}
const maj=(col,id,ch)=>ecrire(col,id,{...(S[col][id]||{}),...ch});

/* ---------- page Cette semaine ---------- */
const ouVas=(id,cur)=>fini(id)?"fini":id===cur?"ici":"";
function chaines(){const cur=prochaine()?.id;
  return `<div class="pylone"><div class="chaines" role="group" aria-label="Progression : un isolateur par séance">${formations().filter(m=>m.seances.length).map(m=>`<div class="chaine"><span class="tige"></span>${m.seances.map(s=>`<a class="disque ${ouVas(s.id,cur)}" href="#s-${esc(s.id)}" title="${esc(s.titre)}" aria-label="${esc(s.titre)}${fini(s.id)?", terminée":""}"></a>`).join("")}<span class="nomch">${esc(m.court)}</span></div>`).join("")}</div></div>`}
function tempsSemaine(l=lundi()){let t=0;for(let i=0;i<7;i++)t+=Number(S.temps[plus(i,l)]?.min)||0;return t}
const dues=()=>{const j=jour(),o=[];for(const s of toutes())(s.quiz||[]).forEach((q,i)=>{const c=S.cartes[s.id+"-"+i];if(c&&c.due<=j)o.push({s,q,i,due:c.due})});return o.sort((a,b)=>a.due.localeCompare(b.due))};
function pSemaine(){const s=prochaine(),n=toutes().filter(x=>fini(x.id)).length,tot=toutes().length,t=tempsSemaine(),d=dues().length,te=S.reglages.test;
  const com=s&&(S.seances[s.id]?.tentative||S.seances[s.id]?.note||S.seances[s.id]?.etape),tc=Object.keys(testEnCours()||{}).length;
  return `<section class="bande champ"><div class="accueil"><div class="pile">
  ${s?`<h1>${esc(s.titre)}</h1><p>${esc(s.m.nom)}${duree(s)?", environ "+hm(duree(s)):""}. ${n} séance${n>1?"s":""} terminée${n>1?"s":""} sur ${tot}.</p>
  ${s.objectifs?.length?`<ul class="objectifs">${s.objectifs.map(o=>`<li>${esc(o)}</li>`).join("")}</ul>`:""}
  <div class="rang"><a class="bouton fort" href="#s-${esc(s.id)}">${com?"Reprendre la séance":"Commencer la séance"}</a><a class="bouton" href="#programme">Choisir une autre séance</a></div>`
  :`<h1>Toutes les séances sont terminées</h1><p>Ajoute une formation, ou reprends tes révisions.</p><div class="rang"><a class="bouton fort" href="#programme">Créer une formation</a></div>`}
  </div>${chaines()}</div></section>
  <section class="bande"><div class="trio">
  <div><h3>Temps cette semaine</h3><span class="gros">${hm(t)}</span><div class="jauge" role="img" aria-label="${hm(t)} sur ${hm(objectif())}"><i style="width:${Math.min(100,100*t/objectif())}%"></i></div><p class="petit">Objectif ${hm(objectif())}. Une semaine manquée ne décale rien : la séance t'attend.</p></div>
  <div><h3>Questions à revoir</h3><span class="gros">${d}</span><p class="petit">${d?"Compte une minute par question.":"Les questions de tes quiz reviennent ici au bon moment."}</p><div><a class="bouton" href="#revision">${d?"Réviser maintenant":"Voir la révision"}</a></div></div>
  <div><h3>Test de départ</h3>${tc?`<span class="gros">${tc} sur ${questionsTest().length}</span><p class="petit">Tes réponses sont gardées.</p><div><a class="bouton" href="#test">Reprendre le test</a></div>`:te?`<span class="gros">${Object.values(te.res||{}).filter(Boolean).length} sur ${Object.keys(te.res||{}).length}</span><p class="petit">Fait le ${esc(beau(te.date))}.</p><div><a class="bouton" href="#test">Voir le détail</a></div>`:`<p>26 questions pour savoir ce qui est resté et ce qui est à reprendre. Aucune note à atteindre.</p><div><a class="bouton" href="#test">Faire le test</a></div>`}</div>
  </div></section>
  ${(o=>o&&o.id!==s?.id?`<section class="bande bas"><div class="pile"><h2>À l'oral, un peu chaque semaine</h2><p><b>${esc(o.titre)}</b><br>${esc(o.m.nom)}, environ ${hm(duree(o))}. ${esc(o.m.but)}</p><div class="rang"><a class="bouton" href="#s-${esc(o.id)}">Ouvrir la séance d'oral</a></div></div></section>`:"")(prochainOral())}
  ${blocLire(s)}
  <section class="bande bas"><div class="pile"><h2>Pendant une séance, tu travailles sans IA</h2><ul class="regles">
  <li><b>Page blanche d'abord</b>Écris ta tentative avant de voir la correction. Le site la garde cachée jusque-là.</li>
  <li><b>Vingt minutes seul</b>Puis la documentation, puis un cours ou un collègue.</li>
  <li><b>Retape le code</b>Aucun bouton pour copier, c'est voulu. Taper oblige à lire.</li>
  <li><b>Note tes usages</b>Hors séance, chaque usage de l'IA pour la thèse va dans le registre du Journal.</li></ul></div></section>`}

function blocLire(s){const a=lectures("article"),n=a.find(x=>etatLu(x.id)==="cours")||a.find(x=>!etatLu(x.id)&&x.module===s?.m.id)||a.find(x=>!etatLu(x.id));
  const rendre=lectures("livre").filter(x=>etatLu(x.id)==="emprunte"&&S.suivi[x.id].retour).sort((x,y)=>S.suivi[x.id].retour.localeCompare(S.suivi[y.id].retour));
  if(!n&&!rendre.length)return "";
  return `<section class="bande bas"><div class="pile"><h2>À lire ensuite</h2>${n?`<p><a href="${lien(n.url)}" target="_blank" rel="noopener"><b>${esc(n.titre)}</b></a><br>${esc([n.auteurs,n.annee].filter(Boolean).join(", "))}. ${esc(n.pourquoi)}</p>`:""}
  ${rendre.map(x=>{const j=S.suivi[x.id].retour,t=j<jour();return `<p><b>${t?"En retard":"À rendre le "+esc(beau(j))} :</b> ${esc(x.titre)}</p>`}).join("")}<div class="rang"><a class="bouton" href="#lectures">Voir toutes les lectures</a></div></div></section>`}

/* ---------- page Mes formations ---------- */
function pProgramme(){const cur=prochaine()?.id,te=S.reglages.test?.res||{};
  return `<section class="bande champ"><div class="pile"><h1>Mes formations</h1><p>Des formations écrites pour ta thèse, à suivre dans l'ordre ou non : rien n'est verrouillé. Elles ne donnent pas de certificat. Pour cela, passe par la page <a href="#cours">Cours</a>.</p><div class="rang"><a class="bouton" href="#test">Test de départ</a><button type="button" data-a="aller" data-v="nouvelle">Créer une formation</button></div></div></section>
  <section class="bande"><div>${formations().map(m=>{const f=m.seances.filter(s=>fini(s.id)).length;return `<div class="formation"><div class="pile" style="align-content:start;gap:6px"><h2>${esc(m.nom)}</h2><p>${esc(m.but)}</p><p class="petit">${f} sur ${m.seances.length} terminée${f>1?"s":""}${m.seances.some(duree)?", "+hm(m.seances.reduce((a,s)=>a+duree(s),0))+" au total":""}</p>${m.parallele?"<p class=\"petit\">À suivre en parallèle des autres, une séance courte à la fois.</p>":""}${m.perso?`<div class="rang"><button class="lien" type="button" data-a="supForm" data-v="${esc(m.id)}">Supprimer cette formation</button></div>`:""}</div>
  <div><ul class="liste">${m.seances.map(s=>`<li><span class="puce ${ouVas(s.id,cur)}" aria-hidden="true"></span><a href="#s-${esc(s.id)}">${esc(s.titre)}</a><span class="petit">${fini(s.id)?"terminée":s.id===cur?"prochaine":s.id in te?(te[s.id]?"à survoler d'après le test":"à reprendre d'après le test"):duree(s)?hm(duree(s)):""}</span></li>`).join("")}</ul>
  ${m.perso?`<form class="rang" data-f="ajSeance" data-v="${esc(m.id)}" style="margin-top:12px"><input id="aj-${esc(m.id)}" aria-label="Titre de la nouvelle séance" placeholder="Titre d'une nouvelle séance" style="flex:1 1 220px;width:auto" required><button>Ajouter la séance</button></form>`:""}</div></div>`}).join("")}</div></section>
  <section class="bande bas" id="nouvelle"><div class="pile"><h2>Créer une formation</h2><p>Donne-lui un nom et une séance par ligne. Tu pourras écrire tes notes dans chacune. Pour une formation complète, avec fiches, exercices et quiz, demande-la à Claude dans ton projet : il l'ajoutera ici.</p>
  <form class="form" data-f="formation"><label>Nom<input id="f-nom" required maxlength="80"></label><label>But<input id="f-but" maxlength="160"></label><label class="plein">Séances, une par ligne<textarea id="f-seances" required></textarea></label><div class="plein"><button class="fort">Créer la formation</button></div></form>
  <h3>Des idées pour la suite de la thèse</h3><div class="rang">${contenu().idees.map((x,i)=>`<button type="button" data-a="idee" data-v="${i}">${esc(x.nom)}</button>`).join("")}</div></div></section>`}

/* ---------- questions : toujours une à la fois ---------- */
const vus={};  // correction affichée, réponses, position : le temps de la visite
const ordre=(q,cle)=>{let h=7;for(const c of cle)h=(h*31+c.charCodeAt(0))>>>0;const a=q.c.map((_,i)=>i);for(let i=a.length-1;i>0;i--){h=(h*1103515245+12345)>>>0;const j=(h>>>8)%(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
const laQuestion=cle=>{const j=cle.lastIndexOf("-"),s=trouve(cle.slice(0,j));return{s,q:s?.quiz?.[+cle.slice(j+1)]}};
const avance=(n,t,mot)=>`<div class="avance"><p class="petit">${mot}</p><div class="jauge" role="img" aria-label="${n} sur ${t}"><i style="width:${100*n/t}%"></i></div></div>`;
/* Une série de questions avec réponse immédiate : quiz de séance ou révision. */
function serie(nom,cles,fin){const n=cles.filter(k=>vus["q:"+k]!=null).length,k=cles[vus["i:"+nom]??Math.min(cles.findIndex(k=>vus["q:"+k]==null)<0?cles.length:cles.findIndex(k=>vus["q:"+k]==null),cles.length)];
  if(!k){const ok=cles.filter(k=>vus["q:"+k]===0).length,rates=cles.filter(k=>vus["q:"+k]);return `${avance(cles.length,cles.length,"Terminé")}<h2>${ok} juste${ok>1?"s":""} sur ${cles.length}</h2>${rates.length?`<p>${rates.length>1?"Ces questions reviennent":"Cette question revient"} demain :</p><ul class="liste">${rates.map(k=>{const{q}=laQuestion(k);return `<li><span><b>${esc(q.q)}</b><br>${esc(q.c[0])}</span></li>`}).join("")}</ul>`:"<p>Ces questions reviendront dans quelques jours, au moment où on commence à oublier.</p>"}${fin}`}
  const{s,q}=laQuestion(k),r=vus["q:"+k],i=cles.indexOf(k);
  return `${avance(n,cles.length,`Question ${i+1} sur ${cles.length}${nom==="revision"?", "+esc(s.titre):""}`)}<fieldset class="q"><legend>${esc(q.q)}</legend><div class="choix">${ordre(q,k).map((o,z)=>`<button type="button" data-a="rep" data-v="${esc(k)}" data-n="${esc(nom)}" data-i="${o}" ${r!=null?"disabled":""} class="${r!=null?(o===0?"bon":o===r?"faux":""):""}"><span class="touche" aria-hidden="true">${z+1}</span>${esc(q.c[o])}</button>`).join("")}</div></fieldset>
  ${r!=null?`<div class="verdict ${r===0?"oui":"non"}" role="status"><b>${r===0?"C'est juste":"Pas encore"}</b><p>${esc(q.e)}</p></div><div><button type="button" class="fort" id="b-suite" data-a="questionSuivante" data-v="${esc(nom)}" data-i="${i+1}">${i+1<cles.length?"Question suivante":"Voir le bilan"}</button></div>`:""}`}

/* Couleurs du code : commentaires, textes, mots de Python. Tout est échappé morceau par morceau. */
const MOTS=/^(def|return|for|in|if|else|import|from|as|with|lambda|assert|print|not|and|or|None|True|False)$/;
const colore=c=>c.split(/("""[\s\S]*?"""|"[^"\n]*"|'[^'\n]*'|#[^\n]*|\b[A-Za-z_]\w*\b)/).map((m,i)=>i%2===0?esc(m):m[0]==="#"?`<i>${esc(m)}</i>`:/["']/.test(m[0])?`<s>${esc(m)}</s>`:MOTS.test(m)?`<b>${m}</b>`:esc(m)).join("");

/* ---------- séance ---------- */
function pCoursLigne(c){if(c&&!Array.isArray(c))c=[null,c.titre,c.min,c.url,c.note];const[r,quoi,min,url]=c;if(r==="#test")return `<li><a href="#test">${esc(quoi)}</a><span class="petit">${hm(min)}</span></li>`;
  const R=ressources().find(x=>x.id===r),u=lien(url||R?.url);
  return `<li><span style="flex:1 1 300px">${u?`<a href="${u}" target="_blank" rel="noopener"><b>${esc(R?.titre||quoi)}</b></a>`:`<b>${esc(R?.titre||quoi)}</b>`}${R?`<br>${esc(quoi)}`:c[4]?`<br>${esc(c[4])}`:""}</span><span class="petit">${min?"environ "+hm(min):""}${R&&R.langue==="en"?(min?", ":"")+"en anglais":""}</span></li>`}
/* S'enregistrer et se réécouter. Le son reste dans la page : il n'est ni gardé, ni envoyé. */
let prise=null;                                      // enregistrement en cours : {id,rec,debut}
const mots=t=>t.trim().split(/\s+/).length,mmss=s=>Math.floor(s/60)+":"+String(Math.round(s%60)).padStart(2,"0");
function micro(s){const a=vus["a:"+s.id],n=s.lire?mots(s.lire):0;
  return `${s.lire?`<div class="pan"><p class="alire" lang="${s.lireLangue||"fr"}" data-perso>${esc(s.lire)}</p></div>`:""}<div class="micro"><div class="rang"><button type="button" id="b-micro" data-a="micro" data-v="${esc(s.id)}" class="${prise?.id===s.id?"fort":""}">${prise?.id===s.id?"Arrêter":a?"Recommencer l'enregistrement":"M'enregistrer"}</button><span class="petit" id="t-micro">${prise?.id===s.id?"":`Durée visée : ${s.oral} min`}</span></div>
  ${a?`<audio controls src="${a.url}"></audio><p>${s.lire?`Tu as lu ${n} mots en ${mmss(a.sec)}, soit ${Math.round(n*60/a.sec)} mots par minute.`:`Durée : ${mmss(a.sec)}. Compte les mots d'une minute pour connaître ton débit.`}</p>`:""}<p class="petit">L'enregistrement reste sur cette page et disparaît quand tu la fermes.</p></div>`}
function lacher(){if(!prise)return;const p=prise;prise=null;clearInterval(p.h);p.rec.ondataavailable=p.rec.onstop=null;try{p.rec.stop()}catch(_){}p.flux.getTracks().forEach(t=>t.stop())}

function etapes(s){const id=s.id,e=S.seances[id]||{},ok=(e.tentative||"").trim().length>=40,vu=vus["c:"+id],d=dues().length;
  const cles=(s.quiz||[]).map((_,i)=>id+"-"+i),min=s.cours?.reduce((a,c)=>a+(Number(Array.isArray(c)?c[2]:c.min)||0),0);
  return [
  s.minExo&&!s.bref&&{n:"Rappel",m:20,h:d?`<p>Commence par ce que tu as déjà appris : ${d} question${d>1?"s":""} t'attend${d>1?"ent":""}.</p><div><a class="bouton" href="#revision">Réviser d'abord</a></div>`:"<p>Rien à réviser aujourd'hui. Prends cinq minutes pour redire à voix haute ce que tu as retenu de la dernière séance.</p>"},
  s.fiche?.length&&{n:"L'essentiel",m:0,h:`<div class="fiche">${s.fiche.map(p=>`<p>${esc(p)}</p>`).join("")}</div>${s.code?`<h3>L'exemple</h3><pre tabindex="0" aria-label="Exemple de code">${colore(s.code)}</pre><p class="petit">Lis-le, cache-le, puis retape-le de mémoire.</p>`:""}${s.table?`<table><thead><tr>${s.table.titre.map(t=>`<th scope="col">${esc(t)}</th>`).join("")}</tr></thead><tbody data-perso>${s.table.lignes.map(l=>`<tr>${l.map(t=>`<td>${esc(t)}</td>`).join("")}</tr>`).join("")}</tbody></table>`:""}`},
  s.cours?.length&&{n:"Cours",m:min,h:`<ul class="liste">${s.cours.map(pCoursLigne).join("")}</ul>`},
  s.exo&&{n:"Exercice",m:s.minExo,h:`<p style="font-size:18px">${esc(s.exo)}</p>${s.oral?micro(s):""}<label>${s.oral?"Ce que tu as entendu":"Ta tentative, sans IA"}<textarea id="tentative" data-s="${esc(id)}" ${pret?"":"disabled"} style="${s.bref?"min-height:180px":"min-height:240px;font-family:ui-monospace,Consolas,monospace;font-size:15px"}" spellcheck="false">${esc(e.tentative)}</textarea></label>
   <div class="rang"><button type="button" id="b-cor" data-a="corriger" data-v="${esc(id)}" ${ok?"":"disabled"}>${vu?"Cacher la correction":"Voir la correction"}</button><span class="petit" id="aide-cor">${ok?"":"Écris d'abord ta tentative, même incomplète."}</span></div>${vu&&ok?`<div class="pan"><p>${esc(s.attendu)}</p></div>`:""}`},
  cles.length&&{n:"Quiz",m:s.bref?5:10,h:serie(id,cles,"")},
  {n:"Ta trace",m:s.bref?5:s.minExo?15:0,h:`${s.these?`<div class="pan"><p><b>Pour ta thèse.</b> ${esc(s.these)}</p></div>`:""}<label>Ce que tu retiens, avec tes mots et sans regarder<textarea id="note" data-s="${esc(id)}" ${pret?"":"disabled"} style="min-height:180px">${esc(e.note)}</textarea></label><div class="rang"><button type="button" data-a="obsidian" data-v="${esc(id)}">Copier ma note pour Obsidian</button></div>
   ${e.fini?`<p><b>Séance terminée le ${esc(beau(e.fini))}${e.sansIA?", sans IA":""}.</b></p><div><button type="button" data-a="rouvrir" data-v="${esc(id)}">Rouvrir la séance</button></div>`:`<label class="coche"><input type="checkbox" id="sansia" ${e.sansIA?"checked":""}> J'ai fait cette séance sans IA</label>`}`}].filter(Boolean)}
function pSeance(id){const s=trouve(id);if(!s)return `<section class="bande champ"><div class="pile"><h1>Séance introuvable</h1><div><a class="bouton" href="#programme">Voir mes formations</a></div></div></section>`;
  const e=S.seances[id]||{},E=etapes(s),i=Math.max(0,Math.min(E.length-1,vus["e:"+id]??(e.fini?0:Number(e.etape)||0))),x=E[i];
  return `<section class="bande champ etroit${i?" court":""}"><div class="pile"><p class="petit"><a href="#programme">${esc(s.m.nom)}</a>${duree(s)?", environ "+hm(duree(s)):""}</p><h1>${esc(s.titre)}</h1>${i===0&&s.objectifs?.length?`<p>À la fin, tu sauras :</p><ul class="objectifs">${s.objectifs.map(o=>`<li>${esc(o)}</li>`).join("")}</ul>`:""}
  ${E.length>1?`<ol class="pas" aria-label="Étapes de la séance">${E.map((y,k)=>`<li><button type="button" data-a="etape" data-v="${esc(id)}" data-i="${k}" class="${k<i?"passe":""}" ${k===i?'aria-current="step"':""}>${y.n}</button></li>`).join("")}</ol>`:""}</div></section>
  <section class="bande etroit"><div class="corps"><div class="rang entre"><h2>${x.n}</h2>${x.m?`<span class="petit">environ ${hm(x.m)}</span>`:""}</div>${x.h}
  <div class="suite">${i>0?`<button type="button" data-a="etape" data-v="${esc(id)}" data-i="${i-1}">Retour</button>`:id===prochaine()?.id||e.fini?"<span></span>":`<button type="button" class="lien" data-a="choisir" data-v="${esc(id)}">En faire ma prochaine séance</button>`}
  ${i<E.length-1?`<button type="button" class="fort" data-a="etape" data-v="${esc(id)}" data-i="${i+1}">Continuer : ${E[i+1].n}</button>`:e.fini?`<a class="bouton fort" href="#semaine">Revenir à l'accueil</a>`:`<button type="button" class="fort" data-a="terminer" data-v="${esc(id)}" ${pret?"":"disabled"}>Terminer la séance</button>`}</div></div></section>`}

/* ---------- révision et test ---------- */
const PAS=[0,1,3,7,21,60];
function noter(cle,juste){const c=S.cartes[cle]||{b:0,ok:0,ko:0};if(juste&&c.vu===jour())return;const b=juste?Math.min(5,(c.b||0)+1):1;
  return ecrire("cartes",cle,{b,due:plus(juste?PAS[b]:1),ok:(c.ok||0)+(juste?1:0),ko:(c.ko||0)+(juste?0:1),vu:jour()})}
let paquet=null;
function pRevision(){if(!paquet&&pret)paquet=dues().slice(0,20).map(x=>x.s.id+"-"+x.i);
  const p=(paquet||[]).filter(k=>laQuestion(k).q),tot=Object.keys(S.cartes).length,forts=Object.values(S.cartes).filter(c=>c.b>=4).length;
  const demain=Object.values(S.cartes).map(c=>c.due).filter(x=>x>jour()).sort()[0];
  const bilan=`<p>${tot?`${tot} question${tot>1?"s":""} dans ton paquet, dont ${forts} bien ancrée${forts>1?"s":""}.${demain?` Prochain passage le ${esc(beau(demain))}.`:""}`:"Ton paquet est vide. Il se remplit quand tu réponds au quiz d'une séance."}</p>
   <div class="rang">${dues().length&&p.length?`<button type="button" class="fort" data-a="encore">Continuer avec ${dues().length} autre${dues().length>1?"s":""}</button>`:""}<a class="bouton ${dues().length&&p.length?"":"fort"}" href="${prochaine()?"#s-"+esc(prochaine().id):"#programme"}">Ouvrir ma prochaine séance</a></div>`;
  return p.length?`<section class="bande etroit"><div class="corps"><h1>Révision</h1>${serie("revision",p,bilan)}</div></section>`:`<section class="bande champ etroit"><div class="pile"><h1>Rien à revoir aujourd'hui</h1>${bilan}</div></section>`}
let test=null;
const questionsTest=()=>contenu().modules.filter(m=>m.id!=="rm"&&!m.parallele).flatMap(m=>m.seances.map(s=>({m,s,q:s.quiz[0]})));
const testEnCours=()=>test||S.reglages.testEnCours?.rep||null;
function pTest(){const T=questionsTest(),te=S.reglages.test,rep=testEnCours();
  if(!rep&&te){const base=contenu().modules.filter(m=>m.id!=="rm"&&!m.parallele),ok=Object.values(te.res||{}).filter(Boolean).length;return `<section class="bande champ"><div class="pile"><h1>${ok} sur ${Object.keys(te.res||{}).length} : voilà d'où tu pars</h1><p>Test du ${esc(beau(te.date))}. Une seule question par séance : c'est une boussole, pas une note. Même « à survoler », garde l'exercice.</p><div><button type="button" data-a="refaire">Refaire le test</button></div></div></section>
   <section class="bande"><div>${base.map(m=>{const o=m.seances.filter(s=>te.res?.[s.id]).length;return `<div class="formation"><div class="pile" style="gap:8px;align-content:start"><h2>${esc(m.nom)}</h2><div class="jauge" role="img" aria-label="${o} sur ${m.seances.length}"><i style="width:${100*o/m.seances.length}%"></i></div><p class="petit">${o} sur ${m.seances.length}</p></div><ul class="liste">${m.seances.map(s=>`<li><a href="#s-${esc(s.id)}">${esc(s.titre)}</a><span class="petit">${te.res?.[s.id]?"à survoler":"à reprendre"}</span></li>`).join("")}</ul></div>`}).join("")}</div></section>`}
  const R=rep||{},n=Object.keys(R).length,libre=T.findIndex(x=>R[x.s.id]==null),i=vus["i:test"]??(libre<0?T.length:libre),x=T[i];
  if(!n&&vus["i:test"]==null)return `<section class="bande champ etroit"><div class="pile"><h1>Test de départ</h1><p>${T.length} questions, une à la fois, sans rien chercher. Compte vingt minutes. Tu peux t'arrêter et reprendre plus tard.</p><p>« Je ne sais plus » est une bonne réponse : elle dit au programme où t'aider. Les corrigés viendront avec les séances.</p><div><button type="button" class="fort" data-a="allerTest" data-i="0" ${pret?"":"disabled"}>Commencer</button></div></div></section>`;
  if(!x)return `<section class="bande etroit"><div class="corps">${avance(n,T.length,`${n} réponses sur ${T.length}`)}<h1>${n<T.length?"Il manque des réponses":"C'est fini"}</h1><p>${n<T.length?"Reviens aux questions sans réponse avant de voir ton résultat.":"Regarde maintenant ce qui est resté, formation par formation."}</p><div class="suite"><button type="button" data-a="allerTest" data-i="${T.length-1}">Retour</button>${n<T.length?`<button type="button" class="fort" data-a="allerTest" data-i="${libre}">Répondre à la question ${libre+1}</button>`:`<button type="button" class="fort" data-a="fintest" ${pret?"":"disabled"}>Voir mon résultat</button>`}</div></div></section>`;
  const r=R[x.s.id];
  return `<section class="bande etroit"><div class="corps"><h1 class="cache">Test de départ</h1>${avance(n,T.length,`Question ${i+1} sur ${T.length}, ${esc(x.m.nom)}`)}<fieldset class="q"><legend>${esc(x.q.q)}</legend><div class="choix">${[...ordre(x.q,"t"+x.s.id),-1].map((o,z)=>`<button type="button" data-a="reptest" data-v="${esc(x.s.id)}" data-i="${o}" aria-pressed="${r===o}"><span class="touche" aria-hidden="true">${z+1}</span>${o<0?"Je ne sais plus":esc(x.q.c[o])}</button>`).join("")}</div></fieldset>
  <div class="suite">${i>0?`<button type="button" data-a="allerTest" data-i="${i-1}">Retour</button>`:te&&!n?`<button type="button" data-a="garderTest">Garder mon ancien résultat</button>`:"<span></span>"}${r!=null?`<button type="button" class="fort" data-a="allerTest" data-i="${i+1}">Suivante</button>`:`<span class="petit" style="align-self:center">Choisis une réponse pour continuer.</span>`}</div></div></section>`}

/* ---------- bibliothèque ---------- */
const F={t:"",m:"",c:""};let sample=null,web=false,trouvailles=null,cherche="";
const FORM=()=>[...formations().map(m=>[m.id,m.nom])];
function livres(){const t=F.t.toLowerCase();const l=ressources().filter(r=>(!F.m||r.module===F.m)&&(!F.c||(F.c==="oui"?!!r.certif&&!/^Non/.test(r.certif):S.suivi[r.id]?.etat===F.c))&&(!t||[r.titre,r.par,r.note,r.format].join(" ").toLowerCase().includes(t)));
  return l.length?l.map(r=>{const e=S.suivi[r.id]?.etat||"";return `<article class="livre"><div class="pile" style="gap:5px;align-content:start"><h3>${lien(r.url)?`<a href="${lien(r.url)}" target="_blank" rel="noopener">${esc(r.titre)}</a>`:esc(r.titre)}</h3><p class="petit">${[r.par,r.format,r.langue==="fr"?"en français":r.langue==="en"?"en anglais":r.langue==="en et fr"?"en anglais et en français":r.langue].filter(Boolean).map(esc).join(", ")}</p><p>${esc(r.note)}</p></div>
  <div class="pile" style="gap:6px;align-content:start"><p><b>${r.certif?"Certificat":"Pas de certificat"}</b>${r.certif?"<br>"+esc(r.certif):""}</p>${r.quand?`<p class="petit">${esc(r.quand)}</p>`:""}<label>Où j'en suis<select data-c="suivi" data-v="${esc(r.id)}" id="su-${esc(r.id)}">${[["","Pas commencé"],["cours","En cours"],["fini","Terminé"]].map(([v,n])=>`<option value="${v}" ${v===e?"selected":""}>${n}</option>`).join("")}</select></label>${r.perso?`<div><button class="lien" type="button" data-a="sup" data-c="ressources" data-v="${esc(r.id)}">Retirer de la liste</button></div>`:""}</div></article>`}).join(""):`<p>Aucun cours ne correspond. Efface un filtre, ou ajoute le cours plus bas.</p>`}
function pCours(){const ce=Object.entries(S.certificats).sort((a,b)=>(b[1].date||"").localeCompare(a[1].date||""));
  return `<section class="bande champ"><div class="pile"><h1>Cours</h1><p>Des cours existants, choisis pour ton sujet. Ceux qui délivrent un certificat le disent, avec la condition à remplir.</p>
  <div class="filtres"><label>Chercher<input id="fi-t" data-c="filtre" data-v="t" value="${esc(F.t)}"></label><label>Formation<select id="fi-m" data-c="filtre" data-v="m"><option value="">Toutes</option>${FORM().map(([v,n])=>`<option value="${esc(v)}" ${F.m===v?"selected":""}>${esc(n)}</option>`).join("")}</select></label><label>Afficher<select id="fi-c" data-c="filtre" data-v="c">${[["","Tout"],["oui","Avec certificat"],["cours","En cours"],["fini","Terminés"]].map(([v,n])=>`<option value="${v}" ${F.c===v?"selected":""}>${n}</option>`).join("")}</select></label></div></div></section>
  <section class="bande"><div id="livres">${livres()}</div></section>
  <section class="bande bas"><div class="pile"><h2>Mes certificats</h2>${ce.length?`<ul class="liste">${ce.map(([id,c])=>`<li><span style="flex:1 1 300px"><b>${lien(c.url)?`<a href="${lien(c.url)}" target="_blank" rel="noopener">${esc(c.titre)}</a>`:esc(c.titre)}</b><br>${esc(c.par)}</span><span class="petit">${esc(beau(c.date))}</span><button class="lien" type="button" data-a="sup" data-c="certificats" data-v="${esc(id)}">Retirer</button></li>`).join("")}</ul>`:"<p>Aucun certificat enregistré.</p>"}
  <details><summary>Ajouter un certificat</summary><form class="form" data-f="certificat"><label>Titre<input id="ce-t" required></label><label>Délivré par<input id="ce-p"></label><label>Date<input id="ce-d" type="date" required></label><label>Lien<input id="ce-u" type="url" placeholder="https://"></label><div class="plein"><button>Enregistrer le certificat</button></div></form></details></div></section>
  <section class="bande bas"><div class="pile"><h2>Ajouter un cours</h2>
  <details ${web?"open":""} id="d-web" ${sample&&web?"":"hidden"}><summary>Faire chercher des cours sur le web</summary><div class="pile"><p>Claude cherche des cours sur ton thème et les propose ici. Tu ouvres chaque lien avant de l'ajouter. C'est la seule fonction du site qui utilise l'IA.</p><form class="rang" data-f="chercher"><input id="ch-t" aria-label="Thème" placeholder="Par exemple : apprentissage par renforcement" value="${esc(cherche)}" style="flex:1 1 260px;width:auto" required><button id="b-ch">Chercher des cours</button></form><div id="trouv">${pTrouv()}</div></div></details>
  <details><summary>Ajouter un cours à la main</summary><form class="form" data-f="ressource"><label>Titre<input id="r-t" required></label><label>Organisme ou auteur<input id="r-p"></label><label>Lien<input id="r-u" type="url" required placeholder="https://"></label><label>Formation<select id="r-m">${FORM().map(([v,n])=>`<option value="${esc(v)}">${esc(n)}</option>`).join("")}</select></label><label>Langue<select id="r-l"><option value="fr">Français</option><option value="en">Anglais</option></select></label><label>Certificat, si le cours en donne un<input id="r-c"></label><label class="plein">Pourquoi ce cours<textarea id="r-n" style="min-height:80px"></textarea></label><div class="plein"><button>Ajouter le cours</button></div></form></details></div></section>`}
function pTrouv(){if(!trouvailles)return "";if(typeof trouvailles==="string")return `<p>${esc(trouvailles)}</p>`;
  return trouvailles.map((r,i)=>`<div class="livre"><div><h3><a href="${lien(r.url)}" target="_blank" rel="noopener">${esc(r.titre)}</a></h3><p class="petit">${esc([r.par,r.format,r.langue==="fr"?"en français":"en anglais"].filter(Boolean).join(", "))}</p><p>${esc(r.note)}</p></div><div class="pile" style="gap:8px;align-content:start"><p>${r.certif?"<b>Certificat</b><br>"+esc(r.certif):"Pas de certificat annoncé"}</p><button type="button" data-a="garder" data-v="${i}" ${r.garde?"disabled":""}>${r.garde?"Ajouté":"Ajouter le cours"}</button></div></div>`).join("")}

/* ---------- lectures ---------- */
const nouvelles=()=>(window.VEILLE?.trouvailles||[]).filter(t=>!S.veille[t.id]&&!S.lectures[t.id]);
const champs=(id,opts)=>{const e=S.suivi[id]||{};return `<label>Où j'en suis<select id="su-${esc(id)}" data-c="suivi" data-v="${esc(id)}">${opts.map(([v,n])=>`<option value="${v}" ${v===(e.etat||"")?"selected":""}>${n}</option>`).join("")}</select></label>`};
const maNote=(id,titre)=>`<details ${S.suivi[id]?.note?"open":""}><summary>Mes notes de lecture</summary><div class="pile"><label>Ce que j'en retiens, avec mes mots<textarea id="no-${esc(id)}" data-n="${esc(id)}" ${pret?"":"disabled"}>${esc(S.suivi[id]?.note)}</textarea></label><div><button type="button" data-a="ficheLecture" data-v="${esc(id)}">Copier la fiche pour Obsidian</button></div></div></details>`;
const LANGUES={fr:"en français",en:"en anglais"};
function ouTrouver(b){const v=window.BIBLIOTHEQUES?.livres?.[b.isbn],pres=v?v.proches.map(x=>x.nom+(x.km!=null?` (${x.km} km)`:"")):b.ou||[],tot=v?v.total:b.total;
  return `${b.gratuit?`<p><a href="${lien(b.gratuit)}" target="_blank" rel="noopener"><b>Version gratuite en ligne</b></a></p>`:""}${pres.length?`<p><b>À emprunter près de toi</b><br>${pres.map(esc).join("<br>")}</p>`:tot?`<p><b>Pas à proximité</b><br>${tot} bibliothèque${tot>1?"s l'ont":" l'a"} en France. Demande un prêt entre bibliothèques.</p>`:""}${lien(v?.url||b.sudoc)?`<p class="petit"><a href="${lien(v?.url||b.sudoc)}" target="_blank" rel="noopener">Voir la notice du Sudoc</a></p>`:""}`}
function pLectures(){const g=F.l||"livre",n=nouvelles(),ok=x=>!F.lm||x.module===F.lm;
  const onglet=(v,t)=>`<button type="button" data-a="onglet" data-v="${v}" aria-pressed="${g===v}">${t}</button>`;
  const L=lectures(g).filter(ok),nom=m=>formations().find(x=>x.id===m)?.nom||"";
  const corps=g==="veille"?(n.length?n.filter(ok).map(t=>`<article class="livre"><div class="pile" style="gap:6px;align-content:start"><h3><a href="${lien(t.url)}" target="_blank" rel="noopener">${esc(t.titre)}</a></h3><p class="petit">${esc([t.genre==="livre"?"Livre":"",t.auteurs,t.revue,beau(t.date)].filter(Boolean).join(", "))}</p><p class="petit">Proposé pour : ${esc((window.Langue.code==="en"?(t.raisons||[]).map(x=>x.replace("(titre)","(title)")):t.raisons||[]).join(", "))}</p>${t.resume?`<details><summary>Résumé</summary><p>${esc(t.resume)}</p></details>`:""}</div><div class="pile" style="gap:8px;align-content:start"><p><b>${esc(t.theme)}</b></p>${lien(t.libre)?`<p><a href="${lien(t.libre)}" target="_blank" rel="noopener">Texte en accès libre</a></p>`:""}<button type="button" data-a="garderLecture" data-v="${esc(t.id)}">Garder</button><button type="button" class="lien" data-a="ecarter" data-v="${esc(t.id)}">Écarter</button></div></article>`).join(""):`<p>Aucune nouvelle proposition. L'agent passe chaque lundi matin.</p>`)
  :g==="livre"?L.map(b=>`<article class="livre"><div class="pile" style="gap:6px;align-content:start"><h3>${esc(b.titre)}</h3><p class="petit">${esc([b.auteurs,b.annee,LANGUES[b.langue]].filter(Boolean).join(", "))}</p><p>${esc(b.pourquoi)}</p>${maNote(b.id)}</div><div class="pile" style="gap:8px;align-content:start">${ouTrouver(b)}<p class="petit">${esc(b.quand||nom(b.module))}</p>${champs(b.id,[["","À lire"],["emprunte","Emprunté"],["cours","En cours"],["fini","Lu"]])}${etatLu(b.id)==="emprunte"?`<label>À rendre le<input type="date" id="re-${esc(b.id)}" data-c="retour" data-v="${esc(b.id)}" value="${esc(S.suivi[b.id].retour)}"></label>`:""}${b.perso?`<div><button class="lien" type="button" data-a="sup" data-c="lectures" data-v="${esc(b.id)}">Retirer</button></div>`:""}</div></article>`).join("")
  :L.map(a=>`<article class="livre"><div class="pile" style="gap:6px;align-content:start"><h3>${lien(a.url)?`<a href="${lien(a.url)}" target="_blank" rel="noopener">${esc(a.titre)}</a>`:esc(a.titre)}</h3><p class="petit">${esc([a.auteurs,a.annee,a.revue].filter(Boolean).join(", "))}</p><p>${esc(a.pourquoi)}</p>${maNote(a.id)}</div><div class="pile" style="gap:8px;align-content:start"><p><b>${esc(a.volet)}</b>${a.corpus?`<br><span class="petit">Déjà dans le corpus de ton article</span>`:""}</p>${champs(a.id,[["","À lire"],["cours","En cours"],["fini","Lu"]])}${a.perso?`<div><button class="lien" type="button" data-a="sup" data-c="lectures" data-v="${esc(a.id)}">Retirer</button></div>`:""}</div></article>`).join("");
  const lus=lectures("article").filter(x=>etatLu(x.id)==="fini").length+lectures("livre").filter(x=>etatLu(x.id)==="fini").length;
  return `<section class="bande champ"><div class="pile"><h1>Lectures</h1><p>${lus?`${lus} lecture${lus>1?"s":""} terminée${lus>1?"s":""}. `:""}Un article par semaine suffit, lu en entier et résumé avec tes mots.</p><div class="rang">${onglet("livre","Livres")}${onglet("article","Articles")}${window.VEILLE?onglet("veille",`Trouvailles de l'agent${n.length?" ("+n.length+")":""}`):""}</div>
  <label style="max-width:340px">Formation<select id="fi-lm" data-c="filtreL"><option value="">Toutes</option>${FORM().map(([v,t])=>`<option value="${esc(v)}" ${F.lm===v?"selected":""}>${esc(t)}</option>`).join("")}</select></label></div></section>
  <section class="bande"><div>${g==="livre"?`<p class="petit" style="padding-bottom:16px">${window.BIBLIOTHEQUES?.date?`Bibliothèques relevées dans le Sudoc le ${esc(beau(window.BIBLIOTHEQUES.date))}.`:`Bibliothèques relevées dans le Sudoc le ${esc(beau(window.LECTURES?.verifie))}.`} Le catalogue dit qui possède le livre, pas s'il est disponible ni prêté à l'extérieur : appelle avant de te déplacer.</p>`:g==="article"?`<p style="padding-bottom:16px"><b>Lire en trois passages.</b> D'abord le titre, le résumé, les figures et la conclusion, en dix minutes. Ensuite le texte sans les preuves, en notant ce que tu ne comprends pas. Enfin, si l'article compte pour toi, refais le raisonnement sur papier.</p>`:`<div class="pile" style="padding-bottom:18px"><p>L'agent cherche dans OpenAlex et arXiv, sans IA : il additionne des points selon tes mots clés et te montre lesquels. ${window.VEILLE.dernier?`Dernier passage le ${esc(beau(window.VEILLE.dernier))}.`:"Il n'est pas encore passé."}</p>${window.Atelier?`<div><button type="button" data-a="lancerAgent">Lancer l'agent maintenant</button></div>`:""}<p class="petit">Cette veille ne fait pas partie de ta revue systématique. Un article ajouté au corpus depuis cette page se déclare comme « autre source ».</p></div>`}${corps||"<p>Rien pour cette formation.</p>"}</div></section>
  <section class="bande bas"><div class="pile"><h2>Ajouter une lecture</h2><form class="form" data-f="lecture"><label>Type<select id="le-g"><option value="article">Article</option><option value="livre">Livre</option></select></label><label>Titre<input id="le-t" required></label><label>Auteurs<input id="le-a"></label><label>Année<input id="le-y" inputmode="numeric" maxlength="4"></label><label>Lien<input id="le-u" type="url" placeholder="https://"></label><label>Formation<select id="le-m">${FORM().map(([v,t])=>`<option value="${esc(v)}">${esc(t)}</option>`).join("")}</select></label><label class="plein">Pourquoi le lire<textarea id="le-p" style="min-height:80px"></textarea></label><div class="plein"><button>Ajouter la lecture</button></div></form></div></section>`}

/* ---------- journal ---------- */
function pJournal(){const sem=[];for(let i=7;i>=0;i--){const l=deJour(plus(-7*i,lundi()));sem.push([l,tempsSemaine(l)])}const mx=Math.max(objectif(),...sem.map(x=>x[1]));
  const ia=Object.entries(S.ia).sort((a,b)=>(b[1].date||"").localeCompare(a[1].date||"")),notes=toutes().filter(s=>S.seances[s.id]?.note||S.seances[s.id]?.fini).sort((a,b)=>(S.seances[b.id].fini||"9").localeCompare(S.seances[a.id].fini||"9"));
  return `<section class="bande champ"><div class="pile"><h1>Journal</h1><p>Tes huit dernières semaines, avec l'objectif de ${hm(objectif())}.</p><div class="pile" style="gap:7px">${sem.map(([l,t])=>`<div class="sem"><span>${l.toLocaleDateString(window.Langue.pays,{day:"numeric",month:"short"})}</span><div class="jauge"><i style="width:${100*t/mx}%"></i></div><b>${t?hm(t):"0"}</b></div>`).join("")}</div>
  <form class="rang" data-f="temps"><label style="flex:0 1 170px">Minutes à ajouter<input id="t-min" type="number" min="1" max="600" step="1" required></label><label style="flex:0 1 190px">Jour<input id="t-jour" type="date" value="${jour()}" max="${jour()}" required></label><button style="align-self:end">Ajouter ce temps</button></form>
  <label style="max-width:260px">Objectif par semaine<select id="r-obj" data-c="objectif">${[120,180,210,240,300].map(v=>`<option value="${v}" ${v===objectif()?"selected":""}>${hm(v)}</option>`).join("")}</select></label></div></section>
  <section class="bande"><div class="pile"><h2>Registre d'usage de l'IA</h2><p>Pour tout ce qui touche à la thèse, hors séances. Quatre informations suffisent, et ta déclaration de fin de thèse sera presque écrite.</p>
  <form class="form" data-f="ia"><label>Date<input id="ia-d" type="date" value="${jour()}" required></label><label>Outil<input id="ia-o" placeholder="Claude, ChatGPT, Copilot…" required></label><label class="plein">Ce que je lui ai demandé<textarea id="ia-t" style="min-height:80px" required></textarea></label><label class="plein">Ce que j'ai vérifié ou refait moi-même<textarea id="ia-v" style="min-height:80px"></textarea></label><label class="coche plein"><input type="checkbox" id="ia-e"> Je sais expliquer le résultat sans l'outil</label><div class="plein rang"><button class="fort">Ajouter au registre</button>${ia.length?`<button type="button" data-a="copieIA">Copier tout le registre</button>`:""}</div></form>
  ${ia.length?`<ul class="liste">${ia.map(([id,x])=>`<li><span style="flex:1 1 320px"><b>${esc(x.outil)}</b>, ${esc(x.tache)}${x.verif?`<br><span class="petit">Vérifié : ${esc(x.verif)}</span>`:""}</span><span class="petit">${esc(beau(x.date))}${x.explique?"":", à réexpliquer"}</span><button class="lien" type="button" data-a="sup" data-c="ia" data-v="${esc(id)}">Supprimer</button></li>`).join("")}</ul>`:"<p class=\"petit\">Le registre est vide. Commence par les usages dont tu te souviens.</p>"}</div></section>
  ${window.Atelier?`<section class="bande bas"><div class="pile"><h2>Cet appareil</h2><p>Relié à <b>${esc(window.Atelier.depot())}</b>. ${esc(window.Atelier.resume())}</p><div class="rang"><button type="button" data-a="synchroniser">Synchroniser maintenant</button><button type="button" data-a="jeton">Changer le jeton</button><button type="button" class="lien" data-a="deconnecter">Déconnecter et effacer cet appareil</button></div></div></section>`:""}
  <section class="bande bas"><div class="pile"><h2>Séances et notes</h2>${notes.length?`<ul class="liste">${notes.map(s=>{const e=S.seances[s.id];return `<li><a href="#s-${esc(s.id)}">${esc(s.titre)}</a><span class="petit">${e.fini?esc(beau(e.fini))+(e.sansIA?", sans IA":""):"en cours"}</span>${e.note?`<span data-perso style="flex:1 1 100%;white-space:pre-wrap;overflow-wrap:anywhere">${esc(e.note)}</span>`:""}</li>`}).join("")}</ul>`:"<p>Tes notes de séance s'afficheront ici.</p>"}</div></section>`}

/* ---------- affichage ---------- */
const PAGES={semaine:pSemaine,programme:pProgramme,revision:pRevision,lectures:pLectures,cours:pCours,journal:pJournal,test:pTest};
let page="";
const route=()=>{const h=decodeURIComponent(location.hash.slice(1));return PAGES[h]||h.startsWith("s-")?h:"semaine"};
function rendre(){const h=route();vue.innerHTML=h.startsWith("s-")?pSeance(h.slice(2)):PAGES[h]();traduis(vue);
  const o=h.startsWith("s-")||h==="test"?"programme":h;document.querySelectorAll(".tete nav a").forEach(a=>a.getAttribute("href")==="#"+o?a.setAttribute("aria-current","page"):a.removeAttribute("aria-current"));
  if(!pret&&!sansBase)etat("Chargement…");
  if(h!==page){page=h;scrollTo(0,0)}}
const remonte=()=>{scrollTo(0,0);vue.focus({preventScroll:true})};
const champActif=()=>/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName||"")&&vue.contains(document.activeElement);
let arendre=false;const redessine=()=>{if(champActif())arendre=true;else rendre()};
vue.addEventListener("focusout",()=>setTimeout(()=>{if(arendre&&!champActif()){arendre=false;rendre()}},250));
addEventListener("hashchange",()=>{vider();lacher();if(route()!=="revision")paquet=null;rendre();vue.focus({preventScroll:true})});

/* ---------- saisie ---------- */
const minuteries={};
function vider(){for(const k in minuteries){clearTimeout(minuteries[k].t);const f=minuteries[k].f;delete minuteries[k];f()}}
addEventListener("pagehide",vider);document.addEventListener("visibilitychange",()=>{if(document.hidden)vider()});
vue.addEventListener("input",e=>{const x=e.target;
  if(x.id==="tentative"||x.id==="note"){const id=x.dataset.s,ch=x.id,v=x.value;etat("…");
    if(ch==="tentative"){const ok=v.trim().length>=40;$("b-cor").disabled=!ok;$("aide-cor").textContent=ok?"":tr("Écris d'abord ta tentative, même incomplète.")}
    clearTimeout(minuteries[id+ch]?.t);const f=()=>maj("seances",id,{[ch]:v});minuteries[id+ch]={f,t:setTimeout(()=>{delete minuteries[id+ch];f()},900)}}
  if(x.dataset.n){const id=x.dataset.n,v=x.value;etat("…");clearTimeout(minuteries["n:"+id]?.t);const f=()=>maj("suivi",id,{note:v});minuteries["n:"+id]={f,t:setTimeout(()=>{delete minuteries["n:"+id];f()},900)}}
  if(x.id==="fi-t"){F.t=x.value;filtre()}});
vue.addEventListener("change",e=>{const x=e.target,c=x.dataset.c;
  if(c==="filtre"&&x.tagName==="SELECT"){F[x.dataset.v]=x.value;filtre()}
  if(c==="suivi"){vider();const id=x.dataset.v;maj("suivi",id,{etat:x.value,date:jour()});if(route()==="lectures"){x.blur();rendre()}}
  if(c==="retour")maj("suivi",x.dataset.v,{retour:x.value});
  if(c==="filtreL"){F.lm=x.value;x.blur();rendre()}
  if(c==="objectif"){maj("reglages","general",{objectif:+x.value});x.blur();rendre()}});
const filtre=()=>{$("livres").innerHTML=livres();traduis($("livres"))};
async function copier(t,b,mot){try{await navigator.clipboard.writeText(t);const a=b.textContent;b.textContent=tr(mot);setTimeout(()=>b.textContent=a,1800)}catch(_){avis("La copie a été refusée par le navigateur. Sélectionne le texte à la main.")}}
const A={
  aller:v=>$(v)?.scrollIntoView(),
  choisir:v=>{maj("reglages","general",{prochaine:v});rendre()},
  corriger:v=>{vus["c:"+v]=!vus["c:"+v];vider();rendre()},
  micro:async(v,b)=>{if(prise){prise.rec.stop();return}
    vider();b.disabled=true;let flux;
    try{flux=await navigator.mediaDevices.getUserMedia({audio:true})}catch(_){b.disabled=false;avis("Le micro n'est pas accessible ici. Autorise-le dans le navigateur, ou utilise le dictaphone de ton téléphone.");return}
    if(route()!=="s-"+v){flux.getTracks().forEach(t=>t.stop());return}
    const rec=new MediaRecorder(flux),bouts=[],debut=Date.now();avis("");
    rec.ondataavailable=e=>bouts.push(e.data);
    rec.onstop=()=>{clearInterval(prise?.h);prise=null;flux.getTracks().forEach(t=>t.stop());const k="a:"+v;if(vus[k])URL.revokeObjectURL(vus[k].url);vus[k]={url:URL.createObjectURL(new Blob(bouts,{type:rec.mimeType})),sec:Math.max(1,(Date.now()-debut)/1000)};vider();rendre();$("b-micro")?.focus({preventScroll:true})};
    prise={id:v,rec,flux,h:setInterval(()=>{const t=$("t-micro");if(t)t.textContent=mmss((Date.now()-debut)/1000)},500)};rec.start();rendre();$("b-micro")?.focus({preventScroll:true})},
  terminer:v=>{vider();const s=$("sansia").checked;maj("seances",v,{fini:jour(),sansIA:s,etape:0});delete vus["e:"+v];location.hash="#semaine"},
  rouvrir:v=>{maj("seances",v,{fini:null});rendre()},
  obsidian:(v,b)=>{vider();const s=trouve(v),e=S.seances[v]||{};copier(`# ${s.titre}\n\n${e.note||""}\n${e.tentative?`\n## ${tr("Ma tentative")}\n\n\`\`\`\n${e.tentative}\n\`\`\`\n`:""}`,b,"Note copiée")},
  rep:(v,b)=>{if(!pret&&!sansBase)return;const i=+b.dataset.i,n=b.dataset.n;vus["q:"+v]=i;vus["i:"+n]=[...(n==="revision"?paquet:trouve(n).quiz.map((_,k)=>n+"-"+k))].indexOf(v);noter(v,i===0);rendre();$("b-suite")?.focus({preventScroll:true});$("b-suite")?.scrollIntoView({block:"nearest"})},
  questionSuivante:(v,b)=>{vus["i:"+v]=+b.dataset.i;rendre();remonte()},
  encore:()=>{paquet.forEach(k=>delete vus["q:"+k]);paquet=null;delete vus["i:revision"];rendre();remonte()},
  etape:(v,b)=>{vider();lacher();const i=+b.dataset.i;vus["e:"+v]=i;if(pret&&!fini(v)&&(S.seances[v]?.etape||0)!==i)maj("seances",v,{etape:i});rendre();remonte()},
  allerTest:(_,b)=>{vus["i:test"]=+b.dataset.i;rendre();remonte()},
  reptest:(v,b)=>{test={...(testEnCours()||{}),[v]:+b.dataset.i};if(pret)ecrire("reglages","testEnCours",{rep:test});const T=questionsTest(),i=T.findIndex(x=>x.s.id===v);vus["i:test"]=i;rendre();
    setTimeout(()=>{if(route()==="test"&&vus["i:test"]===i){vus["i:test"]=i+1;rendre();remonte()}},260)},
  fintest:()=>{const res={},R=testEnCours();for(const k in R)res[k]=R[k]===0;ecrire("reglages","test",{date:jour(),res});ecrire("reglages","testEnCours",null);test=null;delete vus["i:test"];rendre();remonte()},
  garderTest:()=>{test=null;delete vus["i:test"];if(S.reglages.testEnCours)ecrire("reglages","testEnCours",null);rendre();remonte()},
  refaire:()=>{test={};vus["i:test"]=0;rendre();remonte()},
  idee:v=>{const x=contenu().idees[v];$("f-nom").value=x.nom;$("f-but").value=x.but;$("f-seances").focus()},
  sup:(v,b)=>sur(b,()=>{ecrire(b.dataset.c,v,null);rendre()}),
  supForm:(v,b)=>sur(b,()=>{ecrire("formations",v,null);rendre()}),
  garder:(v,b)=>{const r=trouvailles[v];r.garde=true;const{garde,...x}=r;ecrire("ressources","r"+uid(),{...x,module:F.m||"",quand:"Ajouté le "+beau(jour())});b.disabled=true;b.textContent=tr("Ajouté");filtre()},
  onglet:v=>{vider();F.l=v;rendre()},
  garderLecture:v=>{const t=window.VEILLE.trouvailles.find(x=>x.id===v);ecrire("lectures",v,{genre:t.genre,titre:t.titre,auteurs:t.auteurs,annee:(t.date||"").slice(0,4),revue:t.revue,url:t.url,gratuit:t.genre==="livre"?t.libre:"",module:t.module,volet:t.theme,pourquoi:"Trouvé par l'agent le "+beau(t.trouve)+"."});rendre()},
  ecarter:v=>{ecrire("veille",v,{ecarte:jour()});rendre()},
  lancerAgent:async(_,b)=>{b.disabled=true;b.textContent=tr("Demande envoyée…");const m=await window.Atelier.lancerAgent();b.textContent=tr(m)},
  synchroniser:async(_,b)=>{vider();b.disabled=true;await window.Atelier.synchroniser();rendre()},
  jeton:()=>window.Atelier.changerJeton(),
  deconnecter:(_,b)=>sur(b,()=>window.Atelier.deconnecter()),
  ficheLecture:(v,b)=>{vider();const x=[...lectures("livre"),...lectures("article")].find(y=>y.id===v),q=t=>JSON.stringify(String(t||"")),e=S.suivi[v]||{},doi=(x.url||"").match(/10\.\d{4,9}\/\S+/)?.[0]||"";
    copier(`---\ntype: lecture\ncitekey: \ntitre: ${q(x.titre)}\nauteurs: [${q(x.auteurs)}]\nannee: ${x.annee||""}\nsource: ${q(x.revue||"")}\ndoi: ${q(doi)}\nstatut: ${{fini:"lue",cours:"en cours",emprunte:"à lire"}[e.etat]||"à lire"}\nvolet: ${q(x.volet||"")}\n---\n\n${e.note||""}\n`,b,"Fiche copiée")},
  copieIA:(_,b)=>copier(Object.values(S.ia).sort((a,b)=>(a.date||"").localeCompare(b.date||"")).map(x=>`${x.date} | ${x.outil} | ${x.tache} | vérifié : ${x.verif||"non précisé"} | explicable sans l'outil : ${x.explique?"oui":"non"}`).join("\n"),b,"Registre copié")
};
function sur(b,f){if(b.dataset.ok)return f();const a=b.textContent;b.dataset.ok=1;b.textContent=tr("Confirmer la suppression");setTimeout(()=>{if(b.isConnected){delete b.dataset.ok;b.textContent=a}},4000)}
vue.addEventListener("click",e=>{const b=e.target.closest("[data-a]");if(b&&!b.disabled)A[b.dataset.a](b.dataset.v,b)});
const val=i=>$(i).value.trim();
const FO={
  temps:()=>{const j=$("t-jour").value,m=Math.round(+$("t-min").value);if(m>0)ajTemps(m,j)},
  ia:()=>ecrire("ia",uid(),{date:$("ia-d").value,outil:val("ia-o"),tache:val("ia-t"),verif:val("ia-v"),explique:$("ia-e").checked}),
  certificat:()=>ecrire("certificats",uid(),{titre:val("ce-t"),par:val("ce-p"),date:$("ce-d").value,url:val("ce-u")}),
  ressource:()=>ecrire("ressources","r"+uid(),{titre:val("r-t"),par:val("r-p"),url:val("r-u"),module:$("r-m").value,langue:$("r-l").value,certif:val("r-c"),note:val("r-n"),format:"",quand:""}),
  lecture:()=>{const g=$("le-g").value;F.l=g;ecrire("lectures","p"+uid(),{genre:g,titre:val("le-t"),auteurs:val("le-a"),annee:val("le-y"),url:val("le-u"),gratuit:g==="livre"?val("le-u"):"",module:$("le-m").value,volet:"",pourquoi:val("le-p")})},
  formation:()=>{const id="f"+uid();ecrire("formations",id,{nom:val("f-nom"),but:val("f-but"),cree:new Date().toISOString(),seances:val("f-seances").split("\n").map(t=>t.trim()).filter(Boolean).map((t,i)=>({id:id+"x"+i,titre:t}))})},
  ajSeance:v=>{const f=S.formations[v],t=val("aj-"+v);if(t)ecrire("formations",v,{...f,seances:[...(f.seances||[]),{id:v+"x"+uid(),titre:t}]})},
  chercher:async()=>{const t=val("ch-t");cherche=t;const z=()=>$("trouv"),b=$("b-ch");b.disabled=true;trouvailles="Recherche en cours, compte une minute…";z().innerHTML=pTrouv();traduis(z());
    try{const r=await sample.json(`Cherche sur le web des cours en ligne de bon niveau (master ou doctorat) sur : "${t.slice(0,200)}". Public : un doctorant en modélisation énergétique et apprentissage profond, à l'aise en français et en anglais. Privilégie les universités, organismes de recherche et cours gratuits, et des pages que tes recherches ont réellement trouvées. N'invente aucun lien. Réponds seulement avec un tableau JSON de 3 à 6 objets : {"titre":"","par":"organisme","url":"https://...","langue":"fr ou en","format":"MOOC, notes, vidéos...","certif":"condition et prix du certificat, ou chaîne vide si aucun ou inconnu","note":"une phrase en ${window.Langue.code==="en"?"anglais":"français"} : ce que ce cours apporte"}.`,{webSearch:true});
      trouvailles=(Array.isArray(r)?r:[]).filter(x=>x&&lien(x.url)&&x.titre).slice(0,6).map(x=>({titre:String(x.titre),par:String(x.par||""),url:String(x.url),langue:x.langue==="fr"?"fr":"en",format:String(x.format||""),certif:String(x.certif||""),note:String(x.note||"")}));
      if(!trouvailles.length)trouvailles="Rien de solide sur ce thème. Essaie avec d'autres mots."}
    catch(e){trouvailles=e.code==="rate_limited"?"Limite d'utilisation atteinte. Réessaie plus tard.":/not_granted|sampling_disabled|web_search/.test(e.code)?"La recherche n'est pas autorisée. Ajoute le cours à la main.":"La recherche n'a pas abouti. Réessaie dans un instant."}
    if(z()){z().innerHTML=pTrouv();traduis(z());$("b-ch").disabled=false}}
};
vue.addEventListener("submit",e=>{e.preventDefault();const f=e.target;if(!pret)return avis("Ta progression n'est pas encore chargée. Attends quelques secondes.");FO[f.dataset.f](f.dataset.v);if(f.dataset.f!=="chercher"){document.activeElement?.blur();rendre()}});

/* ---------- clavier : 1 à 5 pour répondre, Entrée pour la question suivante ---------- */
document.addEventListener("keydown",e=>{if(e.ctrlKey||e.metaKey||e.altKey||e.repeat||champActif())return;
  const b=/^[1-9]$/.test(e.key)?vue.querySelectorAll(".choix button:not(:disabled)")[+e.key-1]
    :e.key==="Enter"&&!/^(BUTTON|A|SUMMARY|SELECT)$/.test(document.activeElement?.tagName||"")?$("b-suite")||vue.querySelector("[data-a=allerTest].fort"):null;
  if(b){e.preventDefault();b.click()}});

/* ---------- apparence ---------- */
const teinte=()=>document.querySelector("meta[name=theme-color]")?.setAttribute("content",getComputedStyle(document.documentElement).getPropertyValue("--fond").trim());
$("look").value=document.documentElement.dataset.look;if(!$("look").value)$("look").value=document.documentElement.dataset.look="clair";teinte();
$("look").onchange=e=>{document.documentElement.dataset.look=e.target.value;teinte();try{localStorage.setItem("atelier-look",e.target.value)}catch(_){}};

/* ---------- langue : l'en-tête garde son texte français d'origine pour pouvoir revenir ---------- */
function entete(){document.querySelectorAll(".tete nav a,#look option").forEach(e=>{e.dataset.fr??=e.textContent;e.textContent=tr(e.dataset.fr)});$("look").setAttribute("aria-label",tr("Apparence"));chrono()}
$("langue").value=window.Langue.code;
$("langue").onchange=e=>{vider();window.Langue.choisir(e.target.value);etat("");entete();rendre()};

/* ---------- chronomètre ---------- */
function ajTemps(m,j=jour()){const t=S.temps[j]||{min:0};return ecrire("temps",j,{min:(Number(t.min)||0)+m})}
function chrono(){const d=Number(reg().chrono)||0,b=$("chrono");b.classList.toggle("actif",!!d);b.textContent=tr(d?"Arrêter, "+hm(Math.max(0,Date.now()-d)/60000):"Lancer le chrono");b.disabled=!pret}
$("chrono").onclick=()=>{const d=Number(reg().chrono)||0;if(!d)maj("reglages","general",{chrono:Date.now()});
  else{let m=Math.round((Date.now()-d)/60000);if(m>300){avis("Le chrono tournait depuis "+hm(m)+". J'ai compté 5 h au plus ; corrige dans le Journal si besoin.");m=300}maj("reglages","general",{chrono:0});if(m>0)ajTemps(m,jour(new Date(d)))}
  chrono();redessine()};
setInterval(chrono,20000);

/* ---------- démarrage ---------- */
function demarrer(garde){if(garde?.F)Object.assign(F,garde.F);if(garde?.test)test=garde.test;let br=garde?.br||null;
  const remet=()=>{if(!br)return;const x=br;br=null;if(x.h!==route())return;for(const[i,v,c]of x.l){const e=$(i);if(!e)continue;if(e.type==="checkbox"){e.checked=c}else if(e.value!==v){e.value=v;e.dispatchEvent(new Event("input",{bubbles:true}))}}};
  entete();rendre();
  (async()=>{
    db=await(window.Atelier?.db??window.claude?.use?.("db")??null);
    if(!db){sansBase=true;pret=true;avis("L'enregistrement n'est pas disponible dans cette vue. Tu peux lire et t'entraîner, mais rien ne sera gardé. Ouvre le site depuis claude.ai, connecté à ton compte.");etat("Non enregistré");rendre();chrono();return}
    window.Atelier?.surEtat(etat,avis,()=>{if(pret)redessine()});
    const recu=new Set();let minut=setTimeout(()=>avis("Ta progression met du temps à arriver. Vérifie ta connexion ; la page se mettra à jour toute seule."),10000);
    for(const c of COLS)db.collection(c).limit(1000).onSnapshot(sn=>{
      const n={};sn.docs.forEach(d=>n[d.id]=d.data());
      for(const id of new Set([...Object.keys(n),...Object.keys(S[c])])){const f=file[c+"/"+id];if(f?.go||f?.att){if(S[c][id])n[id]=S[c][id];else delete n[id]}}
      for(const k in minuteries){if(c==="seances")for(const id in S.seances)if(k.startsWith(id)&&S.seances[id])n[id]=S.seances[id];if(c==="suivi"&&k.startsWith("n:")&&S.suivi[k.slice(2)])n[k.slice(2)]=S.suivi[k.slice(2)]}
      const change=JSON.stringify(n)!==JSON.stringify(S[c]);S[c]=n;
      if(!sn.metadata.fromCache)recu.add(c);
      if(!pret&&recu.size===COLS.length){pret=true;clearTimeout(minut);avis("");etat("");rendre();chrono();remet()}
      else if(change&&pret){redessine();chrono()}
    },()=>{clearTimeout(minut);avis("La connexion à ta progression est coupée. Recharge la page pour continuer.")});
  })();
  (async()=>{sample=await(window.claude?.use?.("sample")??null);if(!sample)return;const l=await sample.limits().catch(()=>null);web=!!l?.webSearch;if(web&&$("d-web"))$("d-web").hidden=false})();
}
const hot=window.claude?.hot;
hot?.snapshot?.(()=>({F,test,br:{h:route(),l:[...vue.querySelectorAll("input[id],textarea[id]")].filter(e=>!e.id.startsWith("fi-")).map(e=>[e.id,e.value,e.checked])}}));
if(window.Atelier)window.Atelier.pret.then(()=>demarrer({}));
else hot?.ready?hot.ready(demarrer):demarrer(hot?.data||{});
}
