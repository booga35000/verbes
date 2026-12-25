const $=document.getElementById("app"),COUL=["--tomate","--soleil","--menthe","--lilas"];
const TOUS=FAMILLES.flatMap((f,fi)=>f.v.map(v=>Object.assign(v,{fi})));
const CLE="verbes-en-musique",JOURS=[0,1,2,4,8,16];
// Autres formes justes : jamais proposées comme erreur, acceptées à l'écrit.
const AUSSI={learn:["learned"],burn:["burned"],smell:["smelled"],spell:["spelled"],spill:["spilled"],dream:["dreamed"],light:["lighted"],hang:["hanged"],bet:["betted"],quit:["quitted"],get:["gotten"],show:["showed"],beat:["beat"],wake:["waked"],be:["was","were"]};
let etat={etoiles:{},boites:{},ambiance:0,lent:false,record:0,interro:[]};
try{etat=Object.assign(etat,JSON.parse(localStorage.getItem(CLE)))}catch(e){}
const sauver=()=>{try{localStorage.setItem(CLE,JSON.stringify(etat))}catch(e){}};
const jour=()=>{const d=new Date();return Math.floor((d-d.getTimezoneOffset()*6e4)/864e5)};
const melange=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const etoilesDe=i=>etat.etoiles[i]||[0,0,0],total=()=>Object.values(etat.etoiles).flat().filter(Boolean).length;
const formes=v=>v.f.join(", ");
// Met en valeur les lettres qui changent par rapport au verbe de base
function marque(v,i){
  const a=v.f[0],b=v.f[i]; if(!i||a===b||b.includes("/"))return b;
  let p=0;while(p<a.length&&p<b.length&&a[p]===b[p])p++;
  let s=0;while(s<a.length-p&&s<b.length-p&&a[a.length-1-s]===b[b.length-1-s])s++;
  const m=b.slice(p,b.length-s); return m?b.slice(0,p)+`<b class="ch">${m}</b>`+b.slice(b.length-s):b;
}
const accepte=(v,i)=>[...(v.f[i].includes("/")?v.f[i].split("/"):[v.f[i]]),...((v.f[0]==="get"||v.f[0]==="show"||v.f[0]==="beat")&&i!==2?[]:v.f[0]==="be"&&i!==1?[]:AUSSI[v.f[0]]||[])];
let arretChant=null,verrou=null,demarre=false;
const barre=(k,n)=>`<div class="barre" role="progressbar" aria-label="Avancement" aria-valuemin="0" aria-valuemax="${n}" aria-valuenow="${k}"><i style="width:${k/n*100}%"></i></div>`;
function ecran(html,coul="--ciel"){
  arretChant?.();arretChant=null;Son.stop();verrou?.release?.().catch(()=>{});verrou=null;
  document.documentElement.style.setProperty("--fond",`var(${coul})`);
  document.querySelector("meta[name=theme-color]").content=getComputedStyle(document.documentElement).getPropertyValue(coul).trim();
  $.innerHTML=html;scrollTo(0,0);
  const h=$.querySelector("h1");document.title=h&&h.textContent!=="Verbes en musique"?`${h.textContent} – Verbes en musique`:"Verbes en musique";
  if(h&&demarre){h.tabIndex=-1;h.focus({preventScroll:true})}demarre=true;
}
const clic=(s,f)=>$.querySelectorAll(s).forEach(b=>b.onclick=()=>f(b));
const dessin=n=>`<span class="etoiles" role="img" aria-label="${n} étoile${n>1?"s":""} sur 3">${"★".repeat(n)}<i>${"★".repeat(3-n)}</i></span>`;

function accueil(){
  const vus=TOUS.filter(v=>etat.boites[v.f[0]]),dus=vus.filter(v=>etat.boites[v.f[0]].j<=jour()).length,sus=vus.filter(v=>etat.boites[v.f[0]].n>=4).length;
  const suite=FAMILLES.findIndex((f,i)=>etoilesDe(i).includes(0));
  ecran(`<div class="haut"><h1>Verbes en musique</h1><button class="lien" id="carnet">Carnet</button></div>
  ${vus.length?`<button class="gros" id="mix">Lancer le mix</button><p class="note">${dus?`${dus} verbe${dus>1?"s":""} à revoir aujourd'hui.`:"Tout est à jour. Tu peux rejouer pour le plaisir."} ${sus} sur ${TOUS.length} bien ancrés.</p>`
  :`<button class="gros" id="debut">Écouter le premier titre</button><p class="note">Une minute par titre. Écoute, puis répète à voix haute.</p>`}
  <h2>Mon interro</h2>${maListe().length?`<button class="gros clair" id="interro">Réviser mes ${maListe().length} verbes</button>`:`<button class="gros clair" id="choisir">Choisir les verbes à réviser</button><p class="note">Coche ceux que le prof a donnés à apprendre.</p>`}
  <h2>Ambiance</h2><div class="ambiances">${AMBIANCES.map((a,i)=>`<button data-a="${i}" aria-pressed="${etat.ambiance===i}" ${total()<a.etoiles?"disabled":""}>${a.nom}${total()<a.etoiles?`, à ${a.etoiles} ★`:""}</button>`).join("")}</div>
  <h2>Titres</h2><div class="pochettes">${FAMILLES.map((f,i)=>`<button class="pochette" data-f="${i}" style="--c:var(${COUL[i%4]})"><span class="carre" style="${f.son.length>7?"font-size:1.75rem":""}">${f.son}</span><strong>${f.titre}</strong>${dessin(etoilesDe(i).filter(Boolean).length)}</button>`).join("")}</div>
  <p class="note" id="hl"></p>`);
  clic("#carnet",()=>carnet());clic("#mix",mix);clic("#interro",interro);clic("#choisir",choisir);clic("#debut",()=>chanson(suite<0?0:suite));
  clic("[data-f]",b=>famille(+b.dataset.f));
  clic("[data-a]",b=>{etat.ambiance=+b.dataset.a;sauver();$.querySelectorAll("[data-a]").forEach(x=>x.setAttribute("aria-pressed",x===b));apercu()});
  horsLigne();
}
async function apercu(){
  try{await Son.reveiller()}catch(e){return}
  if(!$.querySelector("[data-a]"))return;
  arretChant?.();arretChant=Son.chanter([{mode:"intro"},{mode:"intro"}],AMBIANCES[etat.ambiance],false,()=>{},()=>{arretChant=null});
}
async function horsLigne(){
  const p=document.getElementById("hl"); if(!p||!("caches" in window))return;
  const ok=navigator.serviceWorker?.controller&&await caches.match("voix.m4a");
  p.textContent=ok?"Prête à jouer sans internet.":"Garde l'appli ouverte un instant : elle s'enregistre pour marcher sans internet.";
}
function lignes(vs){return `<ul class="liste">${vs.map(v=>`<li><button data-v="${v.f[0]}"><b lang="en">${v.f.map((_,i)=>marque(v,i)).join(" &nbsp; ")}</b><span>${v.fr}</span></button></li>`).join("")}</ul>`}
const ecouterLignes=()=>clic("[data-v]",b=>Son.dire(TOUS.find(v=>v.f[0]===b.dataset.v).k));

function famille(i){
  const f=FAMILLES[i],e=etoilesDe(i);
  ecran(`<div class="haut"><button class="lien" id="r">Retour</button>${dessin(e.filter(Boolean).length)}</div>
  <h1>${f.titre}</h1><p class="astuce">${f.astuce}</p>
  <div class="etapes">${["Écouter et chanter","Trouver la forme","Écrire"].map((t,n)=>`<button class="gros ${n===Math.max(0,e.indexOf(0))?"":"clair"}" data-e="${n}">${t}${e[n]?" ★":""}</button>`).join("")}</div>
  ${lignes(f.v)}<p class="note">Touche un verbe pour l'entendre.</p>`,COUL[i%4]);
  clic("#r",accueil);ecouterLignes();
  clic("[data-e]",b=>[()=>chanson(i),()=>jeu(i,1),()=>jeu(i,2)][b.dataset.e]());
}
function gagner(i,n){const e=[...etoilesDe(i)],avant=total();e[n]=1;etat.etoiles[i]=e;sauver();
  const a=AMBIANCES.find(a=>a.etoiles>avant&&a.etoiles<=total());return a?`Nouvelle ambiance débloquée : ${a.nom} !`:""}

function chanson(i){
  const f=FAMILLES[i],c=COUL[i%4];
  chanter(f.v,c,()=>famille(i),()=>{const m=gagner(i,0);
    fin("Bien chanté !",m||"Maintenant, retrouve les formes que tu viens d'entendre.",[["Trouver la forme",()=>jeu(i,1)],["Réécouter",()=>chanson(i)],["Retour au titre",()=>famille(i)]],c)});
}
async function chanter(vs,c,quitter,finir){
  ecran(`<div class="haut"><button class="lien" id="r">Arrêter</button><button class="lien" id="l">${etat.lent?"Vitesse normale":"Plus lent"}</button></div>
  <div class="chant"><p class="quoi" aria-live="polite">Prépare-toi</p><div class="formes" lang="en"><div>&nbsp;</div><div>&nbsp;</div><div>&nbsp;</div></div><p class="fr"></p><div class="temps"><i></i><i></i><i></i><i></i></div></div>`,c);
  const racine=$.firstElementChild;
  clic("#r",quitter);clic("#l",()=>{etat.lent=!etat.lent;sauver();chanter(vs,c,quitter,finir)});
  try{await Son.reveiller()}catch(e){if(racine.isConnected)$.querySelector(".quoi").textContent="Les voix ne sont pas chargées. Connecte-toi à internet une fois, puis réessaie.";return}
  if(!racine.isConnected)return;
  navigator.wakeLock?.request("screen").then(w=>{racine.isConnected?verrou=w:w.release()}).catch(()=>{});
  // Au-delà de 12 verbes, on ne reprend pas toute la liste à la fin : ce serait trop long.
  const plan=[{mode:"intro"},...vs.flatMap(v=>[{v,mode:"ecoute"},{v,mode:"toi"}]),...(vs.length>12?[]:vs.map(v=>({v,mode:"tout"})))];
  const q=$.querySelector(".quoi"),fr=$.querySelector(".fr"),d=[...$.querySelectorAll(".formes div")],pt=[...$.querySelectorAll(".temps i")];
  arretChant=Son.chanter(plan,AMBIANCES[etat.ambiance],etat.lent,(p,t)=>{
    pt.forEach((x,n)=>x.classList.toggle("on",n===t));
    if(!p.v)return;
    if(t===0){q.textContent={ecoute:"Écoute",toi:"À toi, à voix haute !",tout:"Tous ensemble !"}[p.mode];fr.textContent=p.v.fr;d.forEach((x,n)=>{x.innerHTML=marque(p.v,n);x.className=""})}
    d.forEach((x,n)=>{x.classList.toggle("on",n===t);x.classList.toggle("fait",n<t)});
  },()=>{arretChant=null;vs.forEach(v=>etat.boites[v.f[0]]??={n:0,j:jour()});sauver();finir()});
}
document.addEventListener("visibilitychange",()=>{if(document.hidden&&arretChant){arretChant();arretChant=null;accueil()}});

function fin(t,m,bs,c){
  ecran(`<div class="fin"><div class="geant" aria-hidden="true">★</div><h1>${t}</h1><p class="astuce">${m}</p>${bs.map(([n],i)=>`<button class="gros ${i?"clair":""}" data-b="${i}">${n}</button>`).join("")}</div>`,c);
  clic("[data-b]",b=>bs[b.dataset.b][1]());
}
function pieges(v,i){
  const ok=accepte(v,i),b=v.f[0],mots=[],plus=w=>{if(!ok.includes(w)&&!mots.includes(w))mots.push(w)};
  if(b!=="be")plus(b.endsWith("e")?b+"d":b+"ed");
  v.f.forEach((w,n)=>{if(n!==i&&!w.includes("/"))plus(w)});
  const autres=melange(TOUS.filter(x=>x!==v&&x.f[i][0]===b[0]).concat(FAMILLES[v.fi].v.filter(x=>x!==v))).map(x=>x.f[i]).filter(w=>!w.includes("/"));
  const base=melange(mots).slice(0,2);mots.length=0;base.forEach(plus);
  for(const w of autres){if(mots.length>=2)break;plus(w)}
  return mots;
}
const mots=s=>s.toLowerCase().split(/[^a-zà-ÿ]+/).filter(w=>w.length>2);
function autresVerbes(v){return melange(TOUS).filter(x=>x!==v&&!mots(x.fr).some(m=>mots(v.fr).includes(m))).slice(0,2)}
const auHasard=(...a)=>a[Math.random()*a.length|0];

function jeu(i,n){
  const vs=melange(FAMILLES[i].v);
  const q=n===1?vs.flatMap((v,k)=>[{v,t:"trou",i:auHasard(1,2)},...(k<4?[{v,t:k%2?"oreille":"sens",i:0}]:[])])
              :vs.flatMap(v=>v.f[1]===v.f[2]?[{v,t:"tuiles",i:auHasard(1,2)}]:[{v,t:"tuiles",i:1},{v,t:"tuiles",i:2}]);
  partie(melange(q),COUL[i%4],()=>famille(i),()=>{const m=gagner(i,n);
    const suivant=FAMILLES.findIndex((f,k)=>k>i&&etoilesDe(k).includes(0));
    fin(n===1?"Tout trouvé !":"Tout est écrit !",m||(n===1?"Dernière étape : les écrire avec les lettres.":"Ces verbes reviendront dans le mix, au bon moment pour ne pas les oublier."),
     n===1?[["Écrire",()=>jeu(i,2)],["Retour au titre",()=>famille(i)]]:[...(suivant>=0?[["Titre suivant",()=>famille(suivant)]]:[]),["Accueil",accueil]],COUL[i%4])});
}
function mix(){
  const n=v=>etat.boites[v.f[0]],vus=melange(TOUS.filter(v=>n(v)));
  const pris=[...vus.filter(v=>n(v).j<=jour()),...vus.filter(v=>n(v).j>jour()).sort((a,b)=>n(a).n-n(b).n)].slice(0,8);
  partie(pris.map(v=>{const b=n(v).n;return b<1?{v,t:auHasard("trou","oreille"),i:auHasard(1,2)}:b<3?{v,t:auHasard("tuiles","trou"),i:auHasard(1,2)}:{v,t:auHasard("clavier","clavier","sens"),i:auHasard(1,2)}}),"--ciel",accueil,s=>{
    const rec=s.max>etat.record&&s.max>1;if(rec){etat.record=s.max;sauver()}
    fin("Mix terminé !",rec?`Nouveau record : ${s.max} bonnes réponses d'affilée.`:etat.record>1?`Ton record d'affilée : ${etat.record}.`:"Les verbes ratés reviendront demain, c'est comme ça qu'ils rentrent.",[["Accueil",accueil],["Encore un mix",mix]],"--ciel")},true);
}
function noter(v,ok){const b=etat.boites[v.f[0]]??={n:0,j:0};
  if(ok){if(b.j<=jour()){b.n=Math.min(5,b.n+1);b.j=jour()+JOURS[b.n]}}else{b.n=Math.max(0,b.n-1);b.j=jour()+1}sauver()}

function partie(file,c,quitter,finir,estMix){
  let faits=0,suite=0,max=0;const but=file.length;
  const suivante=()=>{
    if(!file.length)return finir({max});
    const q=file.shift(),{v,t}=q,i=t==="sens"||t==="oreille"?0:q.i,NOM=["","au passé","au participe passé"];
    let clos=false;
    const titre={trou:"Quelle forme manque ?",sens:`Comment dit-on « ${v.fr} » ?`,oreille:"Quel verbe entends-tu ?",tuiles:`Écris ce verbe ${NOM[i]}`,clavier:`Écris ce verbe ${NOM[i]}`}[t];
    const trois=t==="sens"||t==="oreille"?"":`<div><div class="trois" lang="en">${v.f.map((w,k)=>k===i?'<div class="vide">?</div>':`<div>${t!=="trou"&&k!==0?"…":w}</div>`).join("")}</div><p class="note">${v.fr}</p></div>`;
    let zone;
    if(t==="tuiles"||t==="clavier"){
      const mot=v.f[i].split("/")[0];
      zone=t==="tuiles"?`<div class="reponse" lang="en" aria-live="polite"></div><div class="tuiles" lang="en">${melange([...mot,...melange([..."aeioutn"].filter(l=>!mot.includes(l))).slice(0,2)]).map(l=>`<button data-l="${l}">${l}</button>`).join("")}</div><button class="lien" id="eff">Effacer une lettre</button>`
       :`<input class="reponse" lang="en" aria-label="Ta réponse" autocapitalize="none" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="done"><button class="gros" id="ok">Vérifier</button>`;
    }else{
      const ch=t==="trou"?[v.f[i],...pieges(v,i)]:t==="sens"?[v.f[0],...autresVerbes(v).map(x=>x.f[0])]:[formes(v),...melange(TOUS.filter(x=>x!==v&&x.f[1]!==v.f[1])).sort((a,b)=>(b.f[0][0]===v.f[0][0])-(a.f[0][0]===v.f[0][0])).slice(0,2).map(formes)];
      zone=`${t==="oreille"?'<button class="gros" id="re">Réécouter</button>':""}<div class="choix" lang="en">${melange(ch).map(w=>`<button data-c="${w}">${w}</button>`).join("")}</div>`;
    }
    ecran(`<div class="haut"><button class="lien" id="r">Quitter</button>${barre(faits,but)}</div><div class="question"><h1>${titre}</h1>${trois}${zone}</div>`,c);
    clic("#r",quitter);
    const juger=(rep)=>{
      if(clos)return;clos=true;
      const bon=t==="oreille"?rep===formes(v):accepte(v,i).includes(rep)||rep===v.f[i];
      if(!q.encore)noter(v,bon);
      if(bon){faits++;suite++;max=Math.max(max,suite);Son.bravo()}else{suite=0;file.splice(Math.min(2,file.length),0,{...q,encore:true})}
      $.querySelectorAll(".choix button,.tuiles button,input,#ok,#eff").forEach(b=>{b.disabled=true;if(b.dataset.c)b.className=b.dataset.c===(t==="oreille"?formes(v):v.f[i])?"juste":b.dataset.c===rep?"faux":""});
      $.querySelectorAll("#ok,#eff,.tuiles").forEach(b=>b.remove());
      const vide=$.querySelector(".vide");if(vide){vide.classList.remove("vide");vide.innerHTML=`<span>${marque(v,i)}</span>`}
      $.insertAdjacentHTML("beforeend",`<div class="retour ${bon?"":"non"}" role="status"><p>${bon?(estMix&&suite>2?`${suite} d'affilée !`:auHasard("Oui !","C'est ça !","Bien joué !")):"Presque. On la reverra dans un instant."}</p><p><span lang="en">${v.f.map((_,k)=>marque(v,k)).join(", ")}</span> : ${v.fr}</p><button class="gros" id="s">Continuer</button></div>`);
      clic("#s",suivante);$.querySelector("#s").focus({preventScroll:true});$.querySelector(".retour").scrollIntoView({block:"end"});
      setTimeout(()=>{if(clos&&$.contains(vide||$.querySelector(".retour"))&&$.querySelector("#s"))Son.dire(v.k)},bon?350:50);
    };
    clic("[data-c]",b=>juger(b.dataset.c));
    if(t==="oreille"){Son.dire(v.k);clic("#re",()=>Son.dire(v.k))}
    if(t==="tuiles"){
      const pile=[],z=$.querySelector(".reponse"),mot=v.f[i].split("/")[0],maj=()=>z.textContent=pile.map(b=>b.dataset.l).join("");
      clic("[data-l]",b=>{b.disabled=true;pile.push(b);maj();if(pile.length===mot.length)juger(z.textContent)});
      clic("#eff",()=>{const b=pile.pop();if(b){b.disabled=false;maj()}});
    }
    if(t==="clavier"){const e=$.querySelector("input"),go=()=>{const r=e.value.trim().toLowerCase();if(r){e.blur();juger(r)}};clic("#ok",go);e.onkeydown=x=>{if(x.key==="Enter"&&!x.isComposing){x.preventDefault();go()}}}
  };
  suivante();
}
function carnet(){
  ecran(`<div class="haut"><button class="lien" id="r">Retour</button></div><h1>Carnet</h1><p class="note" style="margin-bottom:14px">Les ${TOUS.length} verbes. Touche pour entendre.</p><search><input class="champ" type="search" placeholder="Chercher en anglais ou en français" aria-label="Chercher un verbe"></search><div id="l"></div>`);
  clic("#r",accueil);const l=$.querySelector("#l"),e=$.querySelector("input"),tri=[...TOUS].sort((a,b)=>a.f[0]<b.f[0]?-1:1);
  const sans=s=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
  const maj=()=>{const q=sans(e.value.trim()),r=tri.filter(v=>sans(v.f.join(" ")+" "+v.fr).includes(q));l.innerHTML=r.length?lignes(r):"<p>Aucun verbe trouvé. Essaie avec moins de lettres.</p>";ecouterLignes()};
  e.oninput=maj;maj();
}

// ---- Mon interro : une liste de verbes cochés, travaillée à part ----
const maListe=()=>TOUS.filter(v=>etat.interro.includes(v.f[0]));
const alpha=vs=>[...vs].sort((a,b)=>a.f[0]<b.f[0]?-1:1);
const sansAccent=s=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
const propre=s=>s.replace(/[&<>"]/g,c=>`&#${c.charCodeAt(0)};`);
function choisir(){
  ecran(`<div class="haut"><button class="lien" id="r">Retour</button><button class="lien" id="vider">Tout décocher</button></div>
  <h1>Verbes à réviser</h1><p class="note" style="margin-bottom:14px">Coche les verbes de l'interro.</p>
  <search><input class="champ" type="search" placeholder="Chercher en anglais ou en français" aria-label="Chercher un verbe"></search>
  <div class="cases">${alpha(TOUS).map(v=>`<label data-t="${sansAccent(formes(v)+" "+v.fr)}"><input type="checkbox" value="${v.f[0]}" ${etat.interro.includes(v.f[0])?"checked":""}><span><span lang="en"><b>${v.f[0]}</b> ${v.f[1]}, ${v.f[2]}</span><small>${v.fr}</small></span></label>`).join("")}</div>
  <p id="rien" hidden>Aucun verbe trouvé. Essaie avec moins de lettres.</p>
  <div class="bas"><button class="gros" id="ok"></button></div>`);
  const cases=[...$.querySelectorAll(".cases input")],ok=$.querySelector("#ok"),e=$.querySelector(".champ");
  const maj=()=>{etat.interro=cases.filter(c=>c.checked).map(c=>c.value);sauver();const n=etat.interro.length;ok.disabled=!n;ok.textContent=n?`Réviser ${n} verbe${n>1?"s":""}`:"Aucun verbe coché"};
  cases.forEach(c=>c.onchange=maj);maj();
  e.oninput=()=>{const q=sansAccent(e.value.trim());let n=0;$.querySelectorAll(".cases label").forEach(l=>{const oui=l.dataset.t.includes(q);l.hidden=!oui;n+=oui});$.querySelector("#rien").hidden=n>0};
  clic("#r",accueil);clic("#vider",()=>{cases.forEach(c=>c.checked=false);maj()});clic("#ok",interro);
}
function interro(){
  const vs=maListe();if(!vs.length)return choisir();
  ecran(`<div class="haut"><button class="lien" id="r">Retour</button><button class="lien" id="m">Modifier la liste</button></div>
  <h1>Mon interro</h1><p class="astuce">${vs.length} verbe${vs.length>1?"s":""} à réviser. Commence par chanter, finis par l'interro.</p>
  <div class="etapes"><button class="gros" id="c">Chanter ma liste</button><button class="gros clair" id="e">S'entraîner</button><button class="gros clair" id="i">Interro écrite</button><button class="gros clair" id="o">Interro orale</button></div>
  ${lignes(alpha(vs))}<p class="note">Touche un verbe pour l'entendre.</p>`,"--lilas");
  clic("#r",accueil);clic("#m",choisir);ecouterLignes();
  clic("#c",()=>chanterListe(vs));clic("#e",()=>entrainer(vs));clic("#i",()=>ecrite(melange(vs)));clic("#o",()=>orale(melange(vs)));
}
function chanterListe(vs){chanter(vs,"--lilas",interro,()=>fin("Bien chanté !","Entraîne-toi maintenant sur ces verbes.",[["S'entraîner",()=>entrainer(vs)],["Réécouter",()=>chanterListe(vs)],["Retour à la liste",interro]],"--lilas"))}
function entrainer(vs){
  const a=melange(vs).map(v=>({v,t:"trou",i:auHasard(1,2)})),b=melange(vs).map(v=>({v,t:"tuiles",i:auHasard(1,2)}));
  partie([...a,...b],"--lilas",interro,()=>fin("Entraînement terminé !","Tu peux tenter l'interro, comme en classe.",[["Interro écrite",()=>ecrite(melange(vs))],["Interro orale",()=>orale(melange(vs))],["Retour à la liste",interro]],"--lilas"));
}
// Comme en classe : le français est donné, elle écrit les 3 formes, la correction vient à la fin.
function ecrite(vs){
  const rep=[],NOMS=["Base verbale","Passé (prétérit)","Participe passé"];
  const suivante=()=>{
    const k=rep.length;if(k===vs.length)return corriger();const v=vs[k];
    ecran(`<div class="haut"><button class="lien" id="r">Quitter</button>${barre(k,vs.length)}</div>
    <form class="copie"><h1>${v.fr}</h1>${NOMS.map((n,i)=>`<label>${n}<input lang="en" autocapitalize="none" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="${i<2?"next":"done"}"></label>`).join("")}
    <button class="gros">${k+1<vs.length?"Verbe suivant":"Voir la correction"}</button><p class="note">Si tu ne sais plus, laisse vide et continue.</p></form>`,"--lilas");
    clic("#r",interro);const e=[...$.querySelectorAll("form input")];e[0].focus();
    e.forEach((x,i)=>x.onkeydown=t=>{if(t.key==="Enter"&&i<2&&!t.isComposing){t.preventDefault();e[i+1].focus()}});
    $.querySelector("form").onsubmit=t=>{t.preventDefault();rep.push(e.map(x=>x.value.trim().toLowerCase()));suivante()};
  };
  const juste=(v,i,x)=>i===0?x===v.f[0]:accepte(v,i).includes(x)||(v.f[i].includes("/")&&x.split(/[^a-z]+/).filter(Boolean).sort().join()===v.f[i].split("/").sort().join());
  const corriger=()=>{
    const res=vs.map((v,k)=>({v,ok:rep[k].map((x,i)=>juste(v,i,x)),x:rep[k]})),rates=res.filter(r=>r.ok.includes(false)).map(r=>r.v),bons=vs.length-rates.length;
    res.forEach(r=>noter(r.v,!r.ok.includes(false)));
    ecran(`<div class="haut"><button class="lien" id="r">Retour à la liste</button></div><h1>${rates.length?`${bons} sur ${vs.length} sans faute`:"Tout juste, bravo !"}</h1>
    <p class="astuce">${rates.length?"Les verbes à revoir sont en jaune. Quelques minutes dessus et ça rentre.":"Tu es prête pour l'interro."}</p>
    <div class="etapes">${rates.length?`<button class="gros" id="t">Travailler ${rates.length>1?`ces ${rates.length} verbes`:"ce verbe"}</button>`:""}<button class="gros clair" id="n">Refaire l'interro</button></div>
    <ul class="correction">${[...res].sort((a,b)=>b.ok.includes(false)-a.ok.includes(false)).map(r=>`<li class="${r.ok.includes(false)?"non":""}"><strong>${r.v.fr}${r.ok.includes(false)?" (à revoir)":""}</strong>${r.v.f.map((f,i)=>`<span>${r.ok[i]?"":`<s>${propre(r.x[i])||"vide"}</s> `}<b lang="en">${f}</b></span>`).join("")}</li>`).join("")}</ul>`,"--lilas");
    clic("#r",interro);clic("#t",()=>entrainer(rates));clic("#n",()=>ecrite(melange(vs)));
  };
  suivante();
}
// À deux ou seule : on dit les formes à voix haute, puis on vérifie.
function orale(vs){
  let k=0;const rates=[];
  const suivante=()=>{
    if(k===vs.length)return fin(rates.length?`${k-rates.length} sur ${k} sus`:"Tous sus, bravo !",rates.length?"Encore un petit tour sur les autres ?":"Tu es prête pour l'interro.",[...(rates.length?[["Revoir les autres",()=>orale(melange(rates))]]:[]),["Interro écrite",()=>ecrite(melange(vs))],["Retour à la liste",interro]],"--lilas");
    const v=vs[k];
    ecran(`<div class="haut"><button class="lien" id="r">Quitter</button>${barre(k,vs.length)}</div>
    <div class="question"><h1>${v.fr}</h1><p class="astuce">Dis les trois formes à voix haute.</p><div id="z"><button class="gros" id="voir">Voir la réponse</button></div></div>`,"--lilas");
    clic("#r",interro);
    clic("#voir",()=>{Son.dire(v.k);$.querySelector("#z").innerHTML=`<div class="formes" lang="en" style="text-align:center;margin-bottom:24px">${v.f.map((_,i)=>`<div class="fait" style="font-size:min(2.5rem,11vw)">${marque(v,i)}</div>`).join("")}</div><div class="etapes"><button class="gros" id="su">Je savais</button><button class="gros clair" id="re">À revoir</button></div>`;
      const note=ok=>{noter(v,ok);if(!ok)rates.push(v);k++;suivante()};clic("#su",()=>note(true));clic("#re",()=>note(false))});
  };
  suivante();
}
accueil();
navigator.storage?.persist?.().catch(()=>{});
if("serviceWorker" in navigator){navigator.serviceWorker.register("sw.js").catch(()=>{});navigator.serviceWorker.addEventListener("controllerchange",horsLigne)}
