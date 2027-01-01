/* ============================================================
   MA LISTE — lecture d'une liste écrite, collée ou dictée (01/01/2027). Aucun affichage, aucun appel réseau, aucune IA.
   1. lire(texte) découpe en demandes : quantité, unité, contenu, budget, mots du produit, ou consigne (« enlève… », « non, 5 »).
   2. trouver(demande) rapproche les mots du catalogue avec la recherche du Portail (fautes, pluriels, synonymes).
   3. chiffrer(demande, produit) choisit le format et la quantité.
   Règle : un doute reste un doute. Une ligne « choix » ou « non » n'entre jamais seule dans le panier.
   Chargé avant le script principal : ses fonctions (srTerms, fmts, unitPriceFor…) ne sont lues qu'à l'usage.
   ============================================================ */
const LI=(function(){
"use strict";
const M=(s,v)=>s.split(" ").map(w=>[w,v]);
/* Nombres écrits en lettres : français, anglais, espagnol ; le wolof a sa propre composition (juróom-ñaar = 5 + 2) */
const PETIT=new Map([].concat(M("un une one una uno",1),M("deux two dos",2),M("trois three tres",3),M("quatre four cuatro",4),M("cinq five cinco",5),M("six seis",6),M("sept seven siete",7),M("huit eight ocho",8),M("neuf nine nueve",9),M("dix ten diez",10),
  M("onze eleven once",11),M("douze twelve doce",12),M("treize thirteen trece",13),M("quatorze fourteen catorce",14),M("quinze fifteen quince",15),M("seize sixteen",16),M("vingt vingts twenty veinte",20),M("trente thirty treinta",30),M("quarante forty cuarenta",40),M("cinquante fifty cincuenta",50),M("soixante sixty sesenta",60),M("ninety noventa",90),M("eighty ochenta",80),M("seventy setenta",70)));
const CENT=/^(cents?|hundred|cien|ciento)$/, MILLE=/^(mille?|milles|thousand|mil)$/;
const WO=new Map([].concat(M("benn ben",1),M("naar naari gnaar gnaari niaar gnar niar niari",2),M("nett netti gnett gnetti niett gnet niet",3),M("neent neenti gneent nieent gnent nient",4),M("juroom juroomi jurom diouroom dieuroom djouroom",5),M("fukk fukki fuk fouk",10),M("fanweer fanwer",30),M("teemeer temeer temer",100),M("junni junne diouni",1000)));
const PAQUET={ douzaine:12, douzaines:12, dozen:12, docena:12, docenas:12, dizaine:10, dizaines:10, quinzaine:15, vingtaine:20, trentaine:30, cinquantaine:50, centaine:100, centaines:100, millier:1000, milliers:1000 };
/* Unités de vente. « flou » : aussi un nom de produit (boîte kraft, sac poubelle) */
const UNITE=new Map([].concat(M("carton cartons ctn ctns crt crts cart kart karton kartong caisse caisses case cases caja cajas 箱","carton"),M("colis coli","colis"),M("paquet paquets pqt pqts pkt pkts paq paqs pack packs paket paquete paquetes 包","paquet"),M("sachet sachets","paquet"),M("lot lots","lot"),
  M("boite boites bte btes box boxes 盒","boite"),M("piece pieces pc pcs pce pces unite unites unit units unidad unidades pieza piezas 个 件","piece"),M("rouleau rouleaux rlx roll rolls rollo rollos 卷","rouleau"),M("bobine bobines","bobine"),
  M("bidon bidons bidones can cans 桶","bidon"),M("flacon flacons bouteille bouteilles bottle bottles botella botellas 瓶","flacon"),M("rame rames ramette ramettes ream reams resma resmas","rame"),M("sac sacs bag bags bolsa bolsas 袋","sac"),M("palette palettes pallet pallets","palette"),M("kit kits","kit")));
const FLOU=new Set(["boite","sac","rouleau","bobine","flacon","bidon","rame","kit","lot"]);
const FAMILLE={ carton:"gros", colis:"gros", paquet:"moyen", lot:"moyen", boite:"moyen" };      // mots employés l'un pour l'autre
const MESURE=/^(cl|ml|l|litres?|lt|cm|mm|m|metres?|g|gr|grammes?|kg|kilos?|go|gb|oz|plis?|ply|tiroirs?|pers|personnes?|pouces?|°|degres?|feuilles?|w|mah)$/;
const ARGENT=/^(f|fr|frs|franc|francs|fcfa|cfa|xof)$/;
const DE=/^(de|d|of|x|du|des)$/, OTE=/^(enleve|enlever|enlevez|retire|retirer|retirez|supprime|supprimer|supprimez|annule|annuler|annulez|remove|delete|quita|quitar|elimina)$/;
const NON=/^(non|no|plutot|finalement|correction|pardon|rather|actually|mejor)$/;
const HAB=/\b(comme d ?habitude|comme (?:la|ma) derniere (?:fois|commande)|(?:la )?meme (?:chose|commande)(?: que d ?habitude| que la derniere fois)?|comme toujours|same as (?:last time|usual|before)|the usual|lo mismo(?: de siempre| que la ultima vez)?|como siempre)\b|照旧|老样子/;
/* Politesses et tournures : retirées avant la recherche, jamais montrées comme « non comprises » */
const VIDE=new Set(("bonjour bonsoir salut salam salaam aleykoum alaykoum aleikoum assalamou malekoum maalekum hello hi hey hola buenos buenas dias tardes coucou svp stp merci beaucoup please thanks thank you gracias por favor plait te vous nous on je j tu il elle ils me m moi mon ma mes notre nos votre vos voudrais voudrait voudrions veux veut voulons aimerais aimerait aimerions faut faudrait donne donnez donner mets mettez mettre ajoute ajoutez ajouter commande commandez commander prends prenez prendre envoie envoyez envoyer livre livrez livrer besoin ai as a avons avez est c ce cet cette ca y i need want would like us my our quiero quisiera necesito necesitamos dame deme nos dama begg bugg soxla jox may ma nu la ak et and puis ensuite apres aussi encore plus egalement alors euh heu hum ben bah ok oui voila liste courses course suivant suivante suivants chez patron chef madame monsieur mr mme environ quantite quantites qte qty cantidad designation article articles produit produits prix total montant unitaire pu n no ref reference si possible vite urgent urgence cher chere chers 我 要 我要 我想要 请 谢谢 你好 和 还有 pour que qu quelques peu s est ce sera tout").split(" "));
const norm=s=>srNorm(s).trim();

/* ----- 1. Découpage ----- */
function nettoie(t){
  t=String(t||"").slice(0,12000).replace(/\r\n?/g,"\n").replace(/[\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g,"").replace(/[’‘`´]/g,"'");
  t=t.replace(/^\s*\[?\d{1,2}[\/.]\d{1,2}[\/.]\d{2,4},?(?: à)?\s+\d{1,2}[:h]\d{2}(?::\d{2})?(?:\s?[ap]\.?m\.?)?\]?\s*(?:-\s*)?(?:[^:\n]{1,40}:\s)?/gmi,"");      // en-têtes d'une conversation WhatsApp copiée
  t=t.replace(/^.*<[^>\n]{3,40}(?:omis|omitted|omitido|oculto)[^>\n]*>.*$/gmi,"").replace(/https?:\/\/\S+/g," ");
  t=t.replace(/(?:\+|00)?(?:221[\s.-]?)?\b7[05678](?:[\s.-]?\d{3})(?:[\s.-]?\d{2}){2}\b/g," ");                                                        // numéro de téléphone sénégalais
  t=t.replace(/([一二两三四五六七八九十百]+)(?=\s*[箱盒包个件卷瓶桶袋])/g,(_,z)=>zh(z)).replace(/(\d+)\s*([箱盒包个件卷瓶桶袋])/g," $1 $2 ").replace(/[，、；。]/g,"\n");
  return t.replace(/\p{Extended_Pictographic}|\ufe0f/gu," ");
}
function zh(s){ const D="零一二三四五六七八九"; let t=0, c=0; for(const x of s.replace(/两/g,"二")){ if(x==="百"){ t+=(c||1)*100; c=0; } else if(x==="十"){ t+=(c||1)*10; c=0; } else c=D.indexOf(x); } return t+c; }
/* Numéros de ligne « 1. », « 2) » : retirés seulement s'ils se suivent */
function puces(L){
  const m=L.map(l=>l.match(/^\s*(\d{1,2})\s*[.)\-]\s+(?=\S)/)), k=m.filter(Boolean);
  const suite=k.length>1 && k.every((x,i)=>+x[1]===i+1);
  return L.map((l,i)=>(suite&&m[i]?l.slice(m[i][0].length):l).replace(/^\s*[-–—*•●▪◦·>✓✔☐☑]+\s*/,""));
}
/* Ligne copiée d'un tableur : la première cellule « nombre » est la quantité, les autres nombres (prix, totaux) sont écartés */
function tableur(l){
  if(!l.includes("\t")) return l; const C=l.split("\t").map(c=>c.trim()).filter(Boolean), entier=c=>/^\d[\d\s\u00a0\u202f]*$/.test(c)&&c.replace(/\D/g,"").length<6, nombre=c=>/^[\d\s\u00a0\u202f.,]+\s*(?:f|fcfa|cfa|xof)?$/i.test(c);
  const q=C.findIndex(entier); return C.filter((c,i)=>!nombre(c)||c.replace(/\D/g,"").length>7).join(" ")+(q<0?"":" "+C[q].replace(/\D/g,"")+" ").replace(/ $/,"");
}
function coupe(l){                       // virgules, points-virgules, points : hors parenthèses et hors nombres décimaux
  const out=[]; let p=0, a=0;
  for(let i=0;i<l.length;i++){ const c=l[i];
    if(c==="(") p++; else if(c===")") p=Math.max(0,p-1);
    else if(!p && (c===";" || c==="•" || c==="|" || (c===","&&!(/\d/.test(l[i-1]||"")&&/\d/.test(l[i+1]||""))) || (/[.!?]/.test(c)&&/^\s+[\p{L}\d]/u.test(l.slice(i+1))&&!/\b(pers|ref|réf|no|env|art|qte|qté)$/i.test(l.slice(0,i))))){ out.push(l.slice(a,i)); a=i+1; } }
  out.push(l.slice(a)); return out;
}
function jetons(s){
  const out=[], rx=/\d{1,3}(?:[ \u00a0\u202f.]\d{3})+(?!\d)|\d+(?:[.,]\d+)?|[a-zA-Z]{1,3}\d+(?![\d\p{L}])|°|[\p{L}]+/gu; let m, p=0, d=0;
  while((m=rx.exec(s))){ for(;d<m.index;d++){ if(s[d]==="(") p++; else if(s[d]===")") p=Math.max(0,p-1); }
    let w=m[0]; const xn=w.match(/^[xX](\d+)$/);
    if(xn){ out.push({ w:"x", i:m.index, j:m.index+1, p },{ w:xn[1], n:+xn[1], i:m.index+1, j:m.index+w.length, p }); continue; }
    if(/^\d/.test(w)){ const g=/^\d{1,3}([ \u00a0\u202f.]\d{3})+$/.test(w), v=g?w.replace(/\D/g,""):w.replace(",","."); out.push({ w:v, n:+v, i:m.index, j:m.index+w.length, p }); }
    else out.push({ w:norm(w).replace(/ /g,""), i:m.index, j:m.index+w.length, p }); }
  return out;
}
/* Nombre à partir du jeton i : { v, n } (n jetons lus) ou null */
function nombre(T, i){
  const t=T[i]; if(!t) return null; const w=k=>(T[k]||{}).w;
  const fin=(v,n)=>{ if(PAQUET[w(i+n)]) return { v:v*PAQUET[w(i+n)], n:n+1 }; if(/^demi/.test(w(i+n)||"")&&PAQUET[w(i+n+1)]) return { v:PAQUET[w(i+n+1)]/2, n:n+2 }; return { v, n }; };
  if(t.n!=null){ if((MILLE.test(w(i+1)||"")||w(i+1)==="k") && t.n<1000) return { v:t.n*1000, n:2 }; return fin(t.n,1); }
  if(WO.has(t.w)){ let k=i, tot=0, c=0; for(;k<T.length;k++){ if(w(k)==="ak" && WO.has(w(k+1)) && (tot||c>=10)) continue; const v=WO.get(w(k)); if(v===undefined) break;
      if(v<5){ if(c===0||c===5) c+=v; else break; } else if(v===5){ if(c) break; c=5; } else if(v===10){ tot+=(c||1)*10; c=0; } else if(v===30){ if(c) break; tot+=30; } else { tot=(tot+c||1)*v; c=0; } }
    return { v:tot+c, n:k-i }; }
  if(!PETIT.has(t.w) && !CENT.test(t.w) && !(MILLE.test(t.w)&&t.w!=="mil")){ return PAQUET[t.w]?{ v:PAQUET[t.w], n:1 }:/^demi/.test(t.w)&&PAQUET[w(i+1)]?{ v:PAQUET[w(i+1)]/2, n:2 }:null; }
  let tot=0, c=0, k=i;
  for(;k<T.length;k++){ const x=w(k), r=c%100;
    if(T[k].n!=null) break;
    if(/^(et|and|y)$/.test(x)){ if(k>i && ((r>=20&&r%10===0&&x!=="and"&&(PETIT.get(w(k+1))===1||PETIT.get(w(k+1))===11||(x==="y"&&PETIT.get(w(k+1))<10))) || (x==="and"&&c>=100&&PETIT.has(w(k+1))))) continue; break; }
    if(CENT.test(x)){ if(r>9||c>=100) break; c=(c||1)*100; continue; }
    if(MILLE.test(x)){ if(tot) break; tot=(c||1)*1000; c=0; continue; }
    const v=PETIT.get(x); if(v===undefined) break;
    if(v===20&&r===4&&/^vingts?$/.test(x)){ c+=76; continue; }
    if(r===0 || (r>=20&&r%10===0&&v<10) || ((r===60||r===80)&&v>=10&&v<20) || (r===10&&v>=7&&v<=9) || (r===70&&v>=7&&v<=9) || (r===90&&v>=7&&v<=9)) { c+=v; continue; }
    break; }
  return fin(tot+c, k-i);
}
/* Nombres suivis d'une mesure dans les noms du catalogue : « gobelet 25 » veut dire 25 cl, pas 25 gobelets */
let _sp=null, _spL=null;
function precise(n, mots){
  const L=pdList(); if(_spL!==L){ _spL=L; _sp=new Map(); L.forEach(p=>{ const T=jetons(p.name); T.forEach((t,i)=>{ if(t.n!=null&&T[i+1]&&MESURE.test(T[i+1].w)){ if(!_sp.has(t.n)) _sp.set(t.n,[]); _sp.get(t.n).push(srTokens(p.name)); } }); }); }
  const N=_sp.get(n), m=mots.map(w=>srTokens(w)[0]).filter(w=>w&&w.length>2); return !!(N && m.length && N.some(x=>m.some(w=>x.some(y=>srSim(w,y)>=.5))));
}
const utile=w=>!VIDE.has(w)&&!SR_STOP.has(w)&&w!=="x";
function demandes(s){                    // une portion de texte → une ou plusieurs demandes
  const T=jetons(s); if(!T.length) return [];
  const marks=[]; let mots=[];
  for(let i=0;i<T.length;i++){ const t=T[i], N=t.p||(/^(ref|no|numero|taille|modele)$/.test((T[i-1]||{}).w||""))?null:nombre(T,i);
    if(!N){ if(t.n==null) mots.push(t.w); else t.s=1; continue; }
    const f=i+N.n, suiv=(T[f]||{}).w||"", av=(T[i-1]||{}).w||"", av2=(T[i-2]||{}).w||"";
    if(t.n!=null && String(t.w).replace(/\D/g,"").length>=8){ t.s=1; continue; }                           // code-barres
    if(MESURE.test(suiv)){ t.w=String(N.v); t.n=N.v; t.s=1; for(let k=i+1;k<f;k++) T[k].x=1; i=f; T[f].s=1; continue; }   // 25 cl, trois plis
    if(ARGENT.test(suiv)){ if(/^(a|at)$/.test(av)){ for(let k=i-1;k<=f;k++) T[k].x=1; } else marks.push({ i, f:f+1, b:N.v }); i=f; continue; }
    if(/^(de|d|of)$/.test(av) && UNITE.has(av2)){ const k=marks.length&&marks[marks.length-1]; if(k&&k.f===i-1) k.c=N.v; for(let z=i;z<f;z++) T[z].x=1; T[i-1].x=1; i=f-1; continue; }  // carton de 1000
    if(t.n!=null && av!=="x" && N.n===1 && !UNITE.has(suiv) && (marks.length||f<T.length||av) && N.v>=10 && !/[-:=x×]\s*$/i.test(s.slice(0,t.i)) && precise(N.v,mots)){ t.s=1; continue; }
    const u=UNITE.get(suiv); marks.push({ i, f:u?f+1:f, q:N.v, u:u||"", ut:u?suiv:"", ud:u?/^(de|d|of)$/.test((T[f+1]||{}).w||""):false }); i=(u?f+1:f)-1; }
  const mot=(a,b)=>{ const o=[]; for(let k=a;k<b;k++) if(!T[k].x && T[k].w!=="x") o.push({ w:T[k].w, s:T[k].s||T[k].n!=null, k }); return o; };
  const fait=(a,b,m)=>{ const W=mot(a,b).filter(o=>!m||o.k<m.i||o.k>=m.f); while(W.length&&!utile(W[0].w)&&!W[0].s) W.shift(); while(W.length&&!utile(W[W.length-1].w)&&!W[W.length-1].s) W.pop();
    let x=Math.min(...W.map(o=>o.k),m?m.i:b-1), y=Math.max(...W.map(o=>o.k),m?m.f-1:a); if(!isFinite(x)){ x=a; y=b-1; }
    return { raw:(s.slice(T[x].i,T[y].j)+(/^\s*\)/.test(s.slice(T[y].j))?")":"")).trim(), W:W.map(o=>o.w), sp:W.filter(o=>o.s&&/^\d/.test(o.w)).map(o=>o.w), q:m&&m.q!=null?m.q:null, u:m?m.u||"":"", ut:m?m.ut||"":"", ud:!!(m&&m.ud), c:m&&m.c||0, b:m&&m.b||0 }; };
  const plein=(a,b)=>mot(a,b).some(o=>utile(o.w));
  if(!marks.length){ const d=fait(0,T.length,null), x=T.findIndex(t=>utile(t.w)), u=x>=0&&UNITE.get(T[x].w);
    if(u && /^(de|d|of)$/.test((T[x+1]||{}).w||"")){ d.u=u; d.ut=T[x].w; d.ud=true; d.W=d.W.slice(d.W.indexOf(T[x].w)+1).filter((w,i)=>i||utile(w)); } return [d]; }
  if(marks.length===1) return [fait(0,T.length,marks[0])];
  const out=[], der=marks[marks.length-1], fin=plein(0,marks[0].i) && !plein(der.f,T.length) && marks.every((m,i)=>!i||plein(marks[i-1].f,m.i));
  if(fin) marks.forEach((m,i)=>out.push(fait(i?marks[i-1].f:0, i===marks.length-1?T.length:m.f, m)));
  else { if(plein(0,marks[0].i)) out.push(fait(0,marks[0].i,null));
    marks.forEach((m,i)=>{ const b=i<marks.length-1?marks[i+1].i:T.length, p=out[out.length-1];
      if(!plein(m.f,b) && p && p.q!=null && m.q!=null && !m.u && !NON.test((T[m.i-1]||{}).w||"")){ p.W.push(String(m.q)); p.sp.push(String(m.q)); p.raw=s.slice(s.indexOf(p.raw),T[b-1].j).trim(); }      // « 3 cartons gobelets 50 » : une précision, pas une autre ligne
      else out.push(fait(!i&&!plein(0,m.i)?0:m.i,b,m)); }); }
  return out;
}
/* Référence ou code-barres écrits en entier : le produit est certain */
let _rf=null, _rfL=null;
function reference(s){
  const L=pdList(); if(_rfL!==L){ _rfL=L; _rf=new Map(); L.forEach(p=>{ const x=srIndex(p); if(x.ref.length>=4&&/[\d-]/.test(String(p.sku))) _rf.set(x.ref,p); if(x.ean.length>=8) _rf.set(x.ean,p); }); }
  if(!_rf.size) return null;
  for(const w of s.split(/[\s,;:()"']+/)){ const p=_rf.get(srCompact(w)); if(p) return { k:pdKey(p), reste:s.replace(w," ") }; } return null;
}
/* → [{ raw, W, sp, q, u, c, b } | { hab:1, raw } | { ote:1, … } | { corr:1, … }] */
function lire(texte){
  const out=[];
  puces(nettoie(texte).split("\n")).forEach(l0=>coupe(tableur(l0)).forEach(s=>{ if(!s.trim()) return;
    const n=norm(s).replace(/'/g," "), h=n.match(HAB); if(h){ out.push({ hab:1, raw:h[0], W:[] }); s=s.slice(0,0)+n.replace(HAB,"\u0000").split("\u0000").filter(x=>jetons(x).some(t=>utile(t.w))).join(" "); if(!s.trim()) return; }
    const T=jetons(s), d=T.findIndex(t=>!VIDE.has(t.w)||NON.test(t.w)), k=d<0?"":T[d].w;
    if(OTE.test(k) || (/^(pas|sans)$/.test(k)&&d===0)){ demandes(s.slice(T[d].j)).forEach(x=>out.push(Object.assign(x,{ ote:1, raw:s.trim() }))); return; }
    const R=reference(s); if(R){ const x=demandes(R.reste).find(x=>x.q!=null)||{}; out.push({ raw:s.trim(), W:[], sp:[], q:x.q==null?null:x.q, u:x.u||"", ut:x.ut||"", c:0, b:0, ref:R.k }); return; }
    const L=demandes(s).filter(x=>x.W.length||x.q!=null||x.b);
    L.forEach((x,i)=>{ const u=x.W.filter(w=>utile(w)&&!NON.test(w)); if(!u.length && (x.q!=null||x.b)){ if(out.length) out.push(Object.assign(x,{ corr:1 })); else if(x.u) out.push(x); return; } if(u.length) { x.W=x.W.filter((w,i)=>i||!NON.test(w)); out.push(x); } });
  }));
  return out.slice(0,150);
}

/* ----- 2. Rapprochement avec le catalogue ----- */
const cleMots=W=>[...new Set(srTokens(W.filter(utile).join(" ")))].sort().join(" ");
const _nomsC=new WeakMap();
const noms=p=>{ let x=_nomsC.get(p); if(!x){ x=srTokens(shortName(p)); _nomsC.set(p,x); } return x; };
/* Ressemblance de chaque mot demandé avec ceux du catalogue : calculée une fois pour toute la liste */
const _sim=new Map(); let _simN=0;
function pareil(w){ let S=_sim.get(w); if(!S){ if(++_simN>400){ _sim.clear(); _simN=1; } _sim.set(w,S=new Map()); } return S; }
function sim(w,v){ const S=pareil(w); let r=S.get(v); if(r===undefined) S.set(v,r=srSim(w,v)); return r; }
const rang=r=>r.c+r.r*.12+r.h*.08;      // h : le premier mot du nom est dit (« gobelet » avant « couvercle gobelet »)
function note(W, sp, liste){             // tous les produits, du plus au moins ressemblant : { p, c (part comprise), r (part du nom dite) }
  const q=W.filter(w=>utile(w)||/^\d/.test(w)).join(" "); if(!q) return [];
  const terms=srTerms(q), n=liste.length, rows=liste.map(p=>{ const x=srIndex(p); return { p, x, t:terms.map(tm=>{ const ev=ws=>{ let s=0, m=1; for(const w of ws){ let b=0; const S=pareil(w); x.f.forEach(([g,V])=>V.forEach(v=>{ let r=S.get(v); if(r===undefined){ r=srSim(w,v); S.set(v,r); } if(!r) return; const y=r*(g===10?1:g>=4?.8:.6); if(y>b) b=y; })); if(!b) return 0; s+=b; m=Math.min(m,b); } return Math.min(s/ws.length,m+.2); };
      let b=ev(tm.w); tm.alt.forEach(a=>{ const r=ev(a); if(r>=.5&&r*.85>b) b=r*.85; }); return b; }) }; });
  terms.forEach((_,k)=>{ if(rows.some(r=>r.t[k]>=.6)) rows.forEach(r=>{ if(r.t[k]<.48) r.t[k]=0; }); });      // une faute n'est supposée que si le mot, tel quel, ne donne rien
  const poids=terms.map((tm,k)=>{ const d=rows.filter(r=>r.t[k]>=.5).length, num=tm.w.some(w=>/^\d/.test(w)); return num?1.1:MESURE.test(tm.w[0])?.15:d?Math.max(.5,Math.min(1.4,.4+Math.log2(1+n/d)/4)):.8; }), W0=poids.reduce((a,b)=>a+b,0)||1;
  return rows.map(r=>{ const c=r.t.reduce((a,b,k)=>a+b*poids[k],0)/W0; if(c<=.3) return null; const N=noms(r.p), dit=N.filter(v=>terms.some(tm=>[tm.w,...tm.alt].some(a=>a.some(w=>sim(w,v)>=.5)))).length;
    return { p:r.p, c, r:N.length?dit/N.length:0, h:N.length&&terms.some(tm=>[tm.w,...tm.alt].some(a=>sim(a[0],N[0])>=.5))?1:0, sp:sp.every(s=>terms.every((tm,k)=>!tm.w.includes(s)||r.t[k]>=.3)) }; }).filter(Boolean).sort((a,b)=>rang(b)-rang(a)||a.p.name.length-b.p.name.length);
}
/* o : { mots (choix appris), achats:Set d'identifiants déjà commandés } → { k:"ok"|"choix"|"non", p, L:[candidats], appris } */
function trouver(d, o){
  o=o||{}; const liste=pdList(), cle=cleMots(d.W), ref=d.ref&&pdFind(d.ref); if(ref) return { k:"ok", p:ref, L:[ref] };
  const ap=o.mots&&cle&&o.mots[cle], pa=ap&&pdFind(ap.id); if(pa) return { k:"ok", p:pa, L:[pa], appris:1, pack:ap.p };
  let R=note(d.W,d.sp,liste), W=d.W;
  if(d.ut && (!d.ud||!R.length) && (FLOU.has(d.u)||!d.W.length)){ const R2=note([d.ut,...d.W],d.sp,liste); if(R2.length && (!R.length || R2[0].c+R2[0].r*.3>=R[0].c+R[0].r*.3)){ R=R2; W=[d.ut,...d.W]; d.nom=1; } }   // « 3 boîtes kraft » : la boîte est le produit
  if(!R.length || R[0].c<.46) return { k:"non", L:R.filter(r=>r.c>=.4).slice(0,3).map(r=>r.p) };
  const s=rang, a=R[0], pres=R.filter(r=>r.c>=a.c-.07), entier=pres.filter(r=>r.r>=.999), vus=o.achats?pres.filter(r=>o.achats.has(pdKey(r.p))):[];
  const L=R.filter(r=>r.c>=a.c-.3&&r.c>.4).slice(0,5).map(r=>r.p);
  if(a.sp && a.c>=.7){
    if(pres.length===1) return { k:"ok", p:a.p, L };
    if(entier.length===1 && a.c>=.9) return { k:"ok", p:entier[0].p, L };
    if(vus.length===1) return { k:"ok", p:vus[0].p, L, vu:1 };
    if(s(a)-s(R[1])>=.06 && a.c>=.9 && a.r>=.75) return { k:"ok", p:a.p, L };
  }
  const v=vus[0]&&vus[0].p; return { k:"choix", p:v||a.p, L:v?[v,...L.filter(p=>p!==v)].slice(0,5):L };
}

/* ----- 3. Format et quantité ----- */
const motU=s=>UNITE.get(norm(fmtWord(s)).replace(/ /g,""))||"";
/* → { v (produit dans son format), q, n:[remarques], t (taille d'un colis) } ; remarques : [code, valeurs] */
function chiffrer(d, p, pack){
  const F=fmts(p), n=[]; let v=null, doute=0, q=d.q, u=d.nom&&!/^(rouleau|rame|sac|kit|bobine)$/.test(d.u)?"":d.u;
  const T=x=>x.packId!=null?x.size:pdPack(x)||1;
  if(F.length){
    const V=F.map(k=>fv(p,k.id)), def=cur(p)||fv(p), base=V.find(x=>x.size===1);
    if(pack!=null) v=fv(p,pack);
    if(!v && d.c) v=V.find(x=>x.size===d.c);
    if(!v && u){ v=V.find(x=>motU(x.unit)===u)||(FAMILLE[u]&&V.filter(x=>FAMILLE[motU(x.unit)]===FAMILLE[u]).sort((a,b)=>b.size-a.size)[0]); if(!v && u==="piece") v=base; if(!v){ n.push(["fmt",{ u:d.ut }]); doute=1; } }
    if(!v && !u && q>=20 && !d.b){       // « 2 000 gobelets » : des pièces ; en colis entiers quand le compte tombe juste
      const g=V.filter(x=>x.size>1&&q%x.size===0&&!fmtOut(x)).sort((a,b)=>b.size-a.size)[0];
      if(g){ n.push(["pieces",{ n:q }]); q=q/g.size; v=g; } else v=base; }
    if(!v) v=def; if(!v) v=fv(p);
  } else {
    v=p; const t=T(v), lab=norm(packLabel(v)).split(/[^a-z]+/).map(w=>UNITE.get(w)).filter(Boolean), w=lab[0]||"", petit=/^(piece|rouleau|rame|sac|kit|bobine|flacon|bidon)$/.test(u), gros=lab.some(x=>FAMILLE[x]);
    if(u && lab.length && !lab.includes(u) && !(FAMILLE[u]&&lab.some(x=>FAMILLE[x]===FAMILLE[u])) || (u==="piece"&&t>1)){
      if(q!=null && petit && gros && t>1){ n.push(["pieces",{ n:q }]); if(q%t) n.push(["arrondi",{}]); q=Math.ceil(q/t); if(u!=="piece") doute=1; }      // « 12 rouleaux » d'un colis de 96 : un colis, à confirmer
      else { n.push(["fmt",{ u:d.ut }]); doute=1; } }
    else if(!u && q>=20 && gros){ if(t>=20){ n.push(["pieces",{ n:q }]); if(q%t) n.push(["arrondi",{}]); q=Math.ceil(q/t); } else { n.push(["beaucoup",{}]); doute=1; } }
  }
  if(d.c && T(v)>1 && T(v)!==d.c) { n.push(["contenu",{ n:d.c }]); doute=1; }
  if(d.b){ const pu=unitPriceFor(v,1); if(!(pu>0)){ q=1; n.push(["sansprix",{}]); }
    else { q=Math.floor(d.b/pu); while(unitPriceFor(v,q+1)*(q+1)<=d.b) q++; if(q<1){ q=1; n.push(["budget0",{ b:d.b }]); doute=1; } else n.push(["budget",{ b:d.b }]); } }
  if(q==null){ q=1; n.push(["qte",{}]); }
  if(q%1){ q=Math.ceil(q); n.push(["arrondi",{}]); }
  return { v, q:Math.max(1,Math.min(CK_MAX,q)), n, doute };
}
/* Lignes prêtes à afficher. ctx : { mots, achats, derniere:()=>[{p,packId,q}]|null } */
const _mem=new Map(); let _memL=null;
function analyser(texte, ctx){
  ctx=ctx||{}; if(_memL!==catalogProducts||_mem.size>600){ _mem.clear(); _memL=catalogProducts; }
  const out=[], vu=new Map(), chaud=(d)=>{ const k=JSON.stringify([d.raw,d.W,d.u,d.ud,ctx.v||0]); let r=_mem.get(k); if(!r){ r=trouver(d,ctx); r.nom=d.nom; _mem.set(k,r); } if(r.nom) d.nom=1; return r; };
  const pose=(d,r)=>{ const b=d.raw.toLowerCase(), i=vu.get(b)||0; vu.set(b,i+1); out.push({ id:b+"#"+i, d, r, cle:d.ref?"":cleMots(d.W) }); };
  lire(texte).forEach(d=>{
    if(d.hab){ const L=ctx.derniere&&ctx.derniere(); if(!L){ out.push({ id:"hab", d, r:{ k:"hab", L:[] } }); return; } L.forEach(x=>{ const n=x.p.name; pose({ raw:d.raw+" · "+n, W:[], sp:[], q:x.q, u:"", c:0, b:0, hab:1 },{ k:"ok", p:x.p, L:[x.p], pack:x.packId }); }); return; }
    if(d.corr){ const x=out[out.length-1]; if(x&&x.d.W){ x.d=Object.assign({},x.d,{ raw:x.d.raw+", non, "+d.raw, q:d.q, b:d.b, u:d.u||x.d.u, ut:d.ut||x.d.ut, c:d.c||(d.u?0:x.d.c) }); x.id+="→"+(d.q||d.b); } return; }
    if(d.ote){ const c=cleMots(d.W); if(!c&&out.length){ out.pop(); return; } const r=chaud(d), C=new Set((r.L||[]).map(pdKey));
      for(let i=out.length-1;i>=0;i--){ const x=out[i]; if((c&&x.cle===c) || (x.r.p&&C.has(pdKey(x.r.p)))){ out.splice(i,1); return; } } return; }
    let r=chaud(d);
    if(r.k!=="ok" && d.W.some(w=>/^(et|and|y)$/.test(w))){      // « serviettes et savon » : deux produits
      const P=[[]]; d.W.forEach(w=>/^(et|and|y)$/.test(w)?P.push([]):P[P.length-1].push(w)); const D=P.filter(w=>w.some(utile)).map((W,i)=>Object.assign({},d,{ W, raw:W.join(" "), sp:d.sp.filter(s=>W.includes(s)), q:i?null:d.q, b:i?0:d.b, u:i?"":d.u, ut:i?"":d.ut, c:i?0:d.c })), R=D.map(chaud);
      if(D.length>1 && R.every(x=>x.k!=="non")){ D.forEach((x,i)=>pose(x,R[i])); return; } }
    pose(d,r);
  });
  return out;
}
return { lire, trouver, chiffrer, analyser, cleMots, jetons, nombre };
})();
