/* ============================================================
   STOCK DU CLIENT — calculs (01/01/2027). Aucun affichage, aucune lecture du réseau.
   Principe : ce que DISTRIVIA a livré entre tout seul dans le stock du client. Le client ne fait que compter,
   quand il le veut ; chaque comptage corrige le stock et apprend son vrai rythme.
   Quantités en unités de base (pièces quand le produit a des formats), dates en millisecondes.
   Données du client : { v, ev:[mouvements], it:{ produit:{réglages, at} }, bk:{ id:{panier, at} }, set:{réglages, at} }
   Mouvement : { id, k:produit, t:"n" compté | "+" ajouté | "-" retiré, q, at, x:1 si annulé }
   ============================================================ */
(function(root){
"use strict";
const J=864e5, DEF={ j:7, lead:2 }, GARDE=8;     // alerte 7 jours avant la fin ; délai de livraison de départ ; comptages gardés par produit
const num=x=>isFinite(+x)?+x:0;
const vide=()=>({ v:1, ev:[], it:{}, bk:{}, set:{} });

/* Jours de consommation entre deux dates ; une période plus chargée (act : +50 %, jusqu'au…) compte davantage */
function jours(a, b, act){
  if(b<=a) return 0; let d=(b-a)/J;
  if(act && act.pct){ const x=Math.max(a,act.from||0), y=Math.min(b,act.until||Infinity); if(y>x) d+=(y-x)/J*act.pct/100; }
  return Math.max(0,d);
}
/* Date à laquelle q est consommé à partir de t, au rythme r par jour ; null si rien n'est consommé */
function finDe(q, r, t, act){
  if(q<=0) return t; if(!(r>0)) return null;
  const f=act&&act.pct&&act.until>t ? 1+act.pct/100 : 1, a=f!==1?Math.max(t,act.from||0):t;
  if(f===1) return t+q/r*J;
  let c=(a-t)/J*r; if(q<=c) return t+q/r*J; q-=c;
  c=(act.until-a)/J*r*f; if(q<=c) return f>0?a+q/(r*f)*J:null;
  return act.until+(q-c)/r*J;
}
const actifs=E=>(E||[]).filter(e=>e&&!e.x).sort((a,b)=>a.at-b.at||String(a.id).localeCompare(String(b.id)));

/* Rythme : d'abord les comptages du client, puis l'espacement de ses livraisons, puis son activité (secours).
   Un comptage plus haut que possible (achat ailleurs non noté) n'apprend rien : la période est écartée. */
function rythme(D, E, act, now, secours){
  const C=E.filter(e=>e.t==="n"), P=[], flux=(a,b)=>D.filter(x=>x.at>a&&x.at<=b).reduce((s,x)=>s+x.q,0)+E.filter(e=>e.t!=="n"&&e.at>a&&e.at<=b).reduce((s,e)=>s+(e.t==="+"?e.q:-e.q),0);
  const debut=Math.min(...D.map(x=>x.at),...E.map(e=>e.at));
  C.forEach((c,i)=>{ const a=i?C[i-1].at:debut, q0=i?C[i-1].q:(debut<c.at?flux(debut-1,debut):0); if(!i && !(debut<c.at)) return;
    const used=q0+flux(a,c.at)-c.q, d=jours(a,c.at,act); if(d>0) P.push({ a, b:c.at, d, used, r:used>0?used/d:0, ok:used>=0, first:!i }); });
  const sum=L=>{ let u=0,d=0; L.forEach(p=>{ const w=Math.pow(.5,(now-p.b)/(45*J)); u+=p.used*w; d+=p.d*w; }); return { r:d>0?u/d:0, d:L.reduce((s,p)=>s+p.d,0), n:L.length }; };
  const bons=P.filter(p=>p.ok), sur=bons.filter(p=>!p.first);
  for(const L of [sur,bons]){ const s=sum(L); if(s.d>=3 && s.r>0) return { r:s.r, src:"compte", n:s.n, d:s.d, P }; }
  const dates=[...new Set(D.map(x=>x.at))].sort((a,b)=>a-b);
  if(dates.length>1 && dates[dates.length-1]-dates[0]>=5*J){ const a=dates[0], b=dates[dates.length-1], q=D.filter(x=>x.at<b).reduce((s,x)=>s+x.q,0), d=jours(a,b,act); if(q>0) return { r:q/d, src:"livre", n:dates.length, d, P }; }
  if(sur.some(p=>p.used===0) && sum(sur).d>=3) return { r:0, src:"compte", n:sur.length, d:sum(sur).d, P };
  return secours>0 ? { r:secours, src:"activite", n:0, d:0, P } : { r:0, src:"", n:0, d:0, P };
}

/* Situation d'un produit. D : livré {at,q,ref} ; I : commandé, pas encore livré {at|null,q,ref} */
function calc(o){
  const now=o.now, set=o.set||{}, it=o.it||{}, act=set.act&&set.act.until>now-400*J?set.act:null, E=actifs(o.E).filter(e=>e.at<=now), D=(o.D||[]).filter(d=>d.q>0&&d.at<=now).sort((a,b)=>a.at-b.at), I=(o.I||[]).filter(i=>i.q>0);
  const R=rythme(D,E,act,now,o.secours||0), r=R.r, C=E.filter(e=>e.t==="n"), last=C[C.length-1]||null, pts=[];
  const M=D.map(d=>({ at:d.at, k:0, f:x=>x+d.q })).concat(E.map(e=>({ at:e.at, k:e.t==="n"?2:1, f:x=>e.t==="n"?e.q:e.t==="+"?x+e.q:Math.max(0,x-e.q) }))).sort((a,b)=>a.at-b.at||a.k-b.k);
  let q=0, t=M.length?M[0].at:now, zero=null;
  const avance=(to,rr)=>{ const fin=finDe(q,rr,t,act); if(rr>0 && q>0 && fin<to){ pts.push([fin,0]); q=0; zero=fin; } else { q=Math.max(0,q-rr*jours(t,to,act)); } t=to; pts.push([to,q]); };
  M.forEach(m=>{ const p=R.P.find(p=>m.at>p.a&&m.at<=p.b); avance(m.at, p?p.r:r); q=m.f(q); if(q>0) zero=null; pts.push([m.at,q]); });
  avance(now,r);
  // l'avenir : ce qui est là, puis les livraisons attendues dont la date est connue
  const fin=finDe(q,r,now,act), F=[[now,q]], dates=I.filter(i=>i.at!=null).map(i=>({ at:Math.max(now,i.at), q:i.q })).sort((a,b)=>a.at-b.at); let u=q, s=now, trou=null;
  dates.forEach(i=>{ const z=finDe(u,r,s,act); if(r>0 && z!=null && z<i.at){ if(!trou) trou={ a:z, b:i.at }; F.push([z,0]); u=0; } else u=Math.max(0,u-r*jours(s,i.at,act)); F.push([i.at,u]); u+=i.q; F.push([i.at,u]); s=i.at; });
  const fin2=finDe(u,r,s,act); if(fin2!=null) F.push([fin2,0]);
  const enRoute=I.reduce((a,i)=>a+i.q,0), seuil=it.j!=null?+it.j:set.j!=null?+set.j:DEF.j, lead=o.lead||DEF.lead;
  const jrs=fin==null?null:(fin-now)/J, age=last?(now-last.at)/J:null, connu=!!last||r>0;
  const suite=dates.length>0&&!trou&&fin2!=null&&(fin2-now)/J>seuil;      // une livraison datée arrive avant la fin et couvre la suite
  const bas=!suite&&((jrs!=null&&jrs<=seuil)||(it.min!=null&&q<=it.min));
  const et=!connu?"inconnu":q<=0?"vide":bas?"bas":"ok";
  // dernier tour de stock nettement plus rapide que les précédents (au moins 3 jours de chaque côté)
  const S=R.P.filter(p=>p.ok&&!p.first&&p.d>=3), d=S[S.length-1], av=S.slice(0,-1), ra=av.reduce((a,p)=>a+p.used,0)/(av.reduce((a,p)=>a+p.d,0)||1);
  const hausse=d&&av.length&&ra>0&&now-d.b<15*J&&Math.abs(d.r/ra-1)>=.4?{ pct:Math.round((d.r/ra-1)*100), at:d.b }:null;
  return { q, r, src:R.src, n:R.n, per:R.P, last, age, fin, fin2, jrs, trou, enRoute, I, seuil, lead, et, connu, hausse, zero, pts, F,
    avertir:fin==null?null:fin-seuil*J, avant:fin==null?null:fin-lead*J, averif:connu && (age==null?q<=0:age>30||q<=0) };
}
/* Ce qu'il manque pour tenir « h » jours, livraison comprise, une fois reçu ce qui est déjà commandé */
function besoin(c, h, now, act){ return Math.max(0, c.r*jours(now, now+h*J, act)-c.q-c.enRoute); }

/* Consommé entre deux dates ; les pertes notées par le client comptent à part */
function conso(c, a, b, act){
  let u=0; const fin=c.last?c.last.at:-Infinity;             // entre deux comptages : ce qui a vraiment disparu ; ensuite : la courbe estimée
  c.per.forEach(p=>{ const x=Math.max(a,p.a), y=Math.min(b,p.b), d=jours(p.a,p.b,act); if(p.ok&&y>x&&d>0) u+=p.used*jours(x,y,act)/d; });
  for(let i=1;i<c.pts.length;i++){ const [t1,q1]=c.pts[i-1], [t2,q2]=c.pts[i]; if(t1<fin||t2<=t1||q2>=q1) continue; const x=Math.max(a,t1), y=Math.min(b,t2), d=jours(t1,t2,act); if(y>x&&d>0) u+=(q1-q2)*jours(x,y,act)/d; }
  return u;
}
/* La plus longue durée qui tient dans un budget : cout(h) est le prix du panier pour h jours */
function tenir(h, budget, cout){ for(let n=Math.floor(h);n>=1;n--) if(cout(n)<=budget) return n; return 0; }

/* Deux appareils : mouvements réunis, réglages les plus récents. Le résultat ne dépend pas de l'ordre. */
function fusion(a, b){
  a=a||vide(); b=b||vide(); const o=vide(), m=new Map();
  [...(a.ev||[]),...(b.ev||[])].forEach(e=>{ if(!e||!e.id) return; const p=m.get(e.id); if(!p) m.set(e.id,e); else if(e.x&&!p.x) m.set(e.id,e); });
  const neuf=(x,y)=>!x?y:!y?x:(num(x.at)!==num(y.at)?(num(x.at)>num(y.at)?x:y):(JSON.stringify(x)>JSON.stringify(y)?x:y));
  ["it","bk"].forEach(c=>{ new Set([...Object.keys(a[c]||{}),...Object.keys(b[c]||{})]).forEach(k=>{ o[c][k]=neuf((a[c]||{})[k],(b[c]||{})[k]); }); });
  o.set=neuf(a.set,b.set)||{}; o.ev=[...m.values()]; return alleger(o);
}
/* Les 8 derniers comptages par produit suffisent ; ce qui précède ne sert plus au calcul */
function alleger(s){
  const K={}; s.ev.forEach(e=>(K[e.k]=K[e.k]||[]).push(e)); const out=[];
  Object.values(K).forEach(L=>{ L.sort((a,b)=>a.at-b.at||String(a.id).localeCompare(String(b.id))); const C=L.filter(e=>e.t==="n"&&!e.x), de=C.length>=GARDE?C[C.length-GARDE].at:-Infinity; out.push(...L.filter(e=>e.at>=de).slice(-60)); });
  s.ev=out.sort((a,b)=>a.at-b.at||String(a.id).localeCompare(String(b.id))); return s;
}
/* Prochaine date d'un panier régulier, à partir de sa date de départ : toutes les n semaines, ou chaque mois */
function echeance(b, now){
  if(!b.freq||!b.start) return null; const d=new Date(b.start+"T09:00:00"), vu=num(b.done), lim=Math.max(vu,now-3*J); if(isNaN(d)) return null; let n=0; const j0=d.getDate();
  while(+d<=lim && n++<2000){ if(b.freq==="m"){ d.setDate(1); d.setMonth(d.getMonth()+1); d.setDate(Math.min(j0,new Date(d.getFullYear(),d.getMonth()+1,0).getDate())); } else d.setDate(d.getDate()+7*(+b.freq||1)); }
  return +d;
}
root.SK={ J, DEF, vide, jours, finDe, rythme, calc, besoin, conso, tenir, fusion, alleger, echeance };
})(typeof window!=="undefined"?window:globalThis);
