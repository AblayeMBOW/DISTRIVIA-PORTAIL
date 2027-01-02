/* ============================================================
   CAMION SUIVI EN DIRECT (02/01/2027), côté client. Gestion écrit portal_camion/{empreinte du jeton de la commande} pendant la tournée
   (suivi/suivi.js de Gestion) : { st:"route"|"ici"|"fini"|"arret", av:arrêts avant, eta, mg:marge en minutes, at, dest:{ la, lo, sur }, cam:{ la, lo }|null }.
   « cam » n'arrive que lorsque le camion approche de CE client : il ne voit jamais où sont livrés les autres.
   Le client connecté peut poser son point de livraison : portal_clients/{uid}.geo = { la, lo, at, ref }, lu par le téléphone du livreur.
   <suivi-camion> garde sa carte quand la page se redessine.
   ============================================================ */
const CAM=(function(){
"use strict";
/* [français, anglais, chinois, espagnol] */
const T={
  vers:["Arrivée vers {h}","Arriving around {h}","预计 {h} 左右到达","Llegada hacia las {h}"], entre:["Entre {a} et {b}","Between {a} and {b}","{a} 至 {b} 之间","Entre las {a} y las {b}"],
  ici:["Le camion est arrivé","The truck has arrived","货车已到达","El camión ha llegado"], ici_p:["Le livreur est chez vous.","The driver is at your place.","送货员已在您处。","El repartidor está en su dirección."],
  direct:["Le camion vient vers vous","The truck is on its way to you","货车正向您驶来","El camión va hacia usted"], km:["encore {d}","{d} to go","还有 {d}","faltan {d}"],
  av1:["1 arrêt avant vous","1 stop before you","您之前还有 1 站","1 parada antes de usted"], avn:["{n} arrêts avant vous","{n} stops before you","您之前还有 {n} 站","{n} paradas antes de usted"], tard:["La carte s'ouvre quand le camion approche.","The map opens when the truck gets close.","货车接近时将显示地图。","El mapa se abre cuando el camión se acerca."],
  vieux:["Dernière position reçue il y a {n} min","Last position received {n} min ago","最后位置更新于 {n} 分钟前","Última posición recibida hace {n} min"], perdu:["Livraison en cours. La position du camion n'arrive plus pour le moment.","Delivery in progress. The truck's position is not coming through right now.","配送进行中，暂时无法获取货车位置。","Entrega en curso. De momento no se recibe la posición del camión."],
  flou:["Point de livraison approximatif.","Approximate delivery point.","送货地点为大致位置。","Punto de entrega aproximado."], fini:["Livraison terminée","Delivery complete","配送已完成","Entrega terminada"],
  poser:["Placer mon point de livraison","Set my delivery point","标记我的送货地点","Marcar mi punto de entrega"], poser_p:["Le livreur vous trouve plus vite, et l'heure d'arrivée est plus juste.","The driver finds you faster, and the arrival time is more accurate.","送货员能更快找到您，到达时间也更准确。","El repartidor le encuentra antes y la hora de llegada es más exacta."],
  pose_p:["Déplacez la carte pour mettre le repère sur votre porte.","Move the map so the marker sits on your door.","移动地图，使标记对准您的门口。","Mueva el mapa hasta poner la marca en su puerta."], moi:["Utiliser ma position","Use my location","使用我的位置","Usar mi ubicación"], ok:["Enregistrer ce point","Save this point","保存此地点","Guardar este punto"],
  fait:["Point de livraison enregistré","Delivery point saved","送货地点已保存","Punto de entrega guardado"], mod:["Modifier mon point de livraison","Change my delivery point","修改我的送货地点","Cambiar mi punto de entrega"], e_pos:["Votre position n'est pas disponible. Placez le repère à la main.","Your location is unavailable. Place the marker by hand.","无法获取您的位置，请手动放置标记。","Su ubicación no está disponible. Coloque la marca a mano."], e_hors:["Ce point est hors de la région de Dakar.","This point is outside the Dakar region.","该地点不在达喀尔地区。","Este punto está fuera de la región de Dakar."], e_ko:["L'enregistrement n'a pas abouti. Réessayez.","Saving failed. Try again.","保存失败，请重试。","No se pudo guardar. Inténtelo de nuevo."], e_carte:["La carte n'a pas pu être chargée.","The map could not be loaded.","地图无法加载。","No se pudo cargar el mapa."],
  arrive:["Votre livraison arrive dans quelques minutes","Your delivery will be there in a few minutes","您的货物几分钟后送达","Su entrega llega en unos minutos"],
  c_plus:["Agrandir","Zoom in","放大","Acercar"], c_moins:["Réduire","Zoom out","缩小","Alejar"], c_centre:["Recentrer","Recentre","重新居中","Centrar"], c_plein:["Plein écran","Full screen","全屏","Pantalla completa"], c_reduire:["Quitter le plein écran","Exit full screen","退出全屏","Salir de pantalla completa"], c_label:["Carte de Dakar","Map of Dakar","达喀尔地图","Mapa de Dakar"], vous:["Votre livraison","Your delivery","您的送货地点","Su entrega"], camion:["Camion DISTRIVIA","DISTRIVIA truck","DISTRIVIA 货车","Camión DISTRIVIA"]
};
const L=(k,v)=>{ const s=T[k][Math.max(0,["fr","en","zh","es"].indexOf(lang))]; return Object.keys(v||{}).reduce((a,x)=>a.split("{"+x+"}").join(v[x]),s); };
const MIN=6e4, rond=(ms,f)=>(f||Math.round)(ms/(5*MIN))*5*MIN, loc=()=>({ fr:"fr-FR", en:"en-GB", zh:"zh-CN", es:"es-ES" })[lang]||"fr-FR", heure=ms=>{ const h=new Date(ms).toLocaleTimeString(loc(),{ hour:"2-digit", minute:"2-digit" }); return lang==="fr"?h.replace(":"," h "):h; };
const dist=m=>m<950?Math.max(50,Math.round(m/50)*50)+" m":(m/1000).toLocaleString(loc(),{ maximumFractionDigits:1 })+" km";
const SVG='<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 6h12v10H2zM14 9h4l4 4v3h-8"/><circle cx="7" cy="17.5" r="2"/><circle cx="17.5" cy="17.5" r="2"/></svg>';
const REPERE='<svg class="carte-dest" viewBox="0 0 34 42" aria-hidden="true"><path d="M17 1C8 1 1 8 1 17c0 11 16 24 16 24s16-13 16-24C33 8 26 1 17 1z" fill="#0F2A4A" stroke="#fff" stroke-width="2"/><circle cx="17" cy="17" r="6" fill="#fff"/></svg>';
const textes=()=>({ plus:L("c_plus"), moins:L("c_moins"), centre:L("c_centre"), plein:L("c_plein"), reduire:L("c_reduire"), label:L("c_label") });
let actif=false; const suivis=new Map(), prevenu=new Set();

/* ----- un suivi par commande, partagé par les endroits où elle s'affiche ----- */
function suivi(j){
  let s=suivis.get(j); if(s) return s; s={ j, d:null, el:null, carte:null, stop:null, tic:0, recu:0, sig:"", cadre:"" }; suivis.set(j,s);
  s.el=document.createElement("div"); s.el.className="cm"; s.el.hidden=true; s.el.innerHTML='<div class="cm-t" aria-live="polite"></div><div class="cm-c" hidden></div><p class="cm-n" hidden></p>'; s.lang=lang; return s;
}
async function ecoute(s){
  if(s.stop||s.att||!CONFIGURED) return; s.att=true;
  try{ await fbReady(); const k=await invoiceKey("t",s.j); if(!s.el.isConnected) return; s.stop=fdb.collection("portal_camion").doc(k).onSnapshot(x=>{ const neuf=!!s.recu; s.d=x.exists?x.data():null; s.recu=neuf?Date.now():(s.d&&+s.d.at)||Date.now(); peindre(s); },e=>{ console.warn("camion:",e&&e.code||e); s.stop=null; }); s.tic=setInterval(()=>peindre(s),20000); }
  catch(e){ console.warn("camion:",e); } finally{ s.att=false; }
}
function lache(s){ if(s.stop){ try{ s.stop(); }catch(e){} s.stop=null; } clearInterval(s.tic); if(s.carte){ s.carte.fin(); s.carte=null; s.cadre=""; s.el.querySelector(".cm-c").className="cm-c"; } s.recu=0; suivis.delete(s.j); }
function peindre(s){
  const d=s.d, E=s.el, tt=E.querySelector(".cm-t"), cc=E.querySelector(".cm-c"), nn=E.querySelector(".cm-n"), age=Math.max(0,Date.now()-s.recu), on=!!d&&["route","ici"].includes(d.st); E.hidden=!on; if(!on||age>12*60*MIN){ E.hidden=true; cc.hidden=true; return; }
  const perdu=age>20*MIN, vieux=age>5*MIN, ici=d.st==="ici"&&!vieux, eta=Math.max(+d.eta||0,Date.now()), mg=(+d.mg||5)*MIN, voit=!!d.cam&&CARTE.ok(d.cam)&&CARTE.ok(d.dest)&&!perdu, t=voit&&CARTE.prete()?trajet(s):null;
  const h=perdu?`<h3>${L("perdu")}</h3>`:`<h3>${ici?L("ici"):L("vers",{ h:heure(rond(eta)) })}</h3><p>${ici?L("ici_p"):L("entre",{ a:heure(Math.max(rond(Date.now(),Math.ceil),rond(eta-mg,Math.floor))), b:heure(rond(eta+mg,Math.ceil)) })}${ici?"":" · "+(d.av>0?L(d.av===1?"av1":"avn",{ n:d.av }):L("direct")+(t&&t.m>60?", "+L("km",{ d:dist(t.m) }):""))}</p>`;
  if(s.h!==h){ tt.innerHTML=h; s.h=h; } const n=vieux&&!perdu?L("vieux",{ n:Math.floor(age/MIN) }):!voit&&!perdu&&!ici?L("tard"):voit&&d.dest&&!d.dest.sur?L("flou"):""; nn.textContent=n; nn.hidden=!n;
  if(!perdu&&!vieux&&d.st==="route"&&d.av===0&&eta-Date.now()<8*MIN&&!prevenu.has(s.j)){ prevenu.add(s.j); toast(L("arrive")); }
  cc.hidden=!voit; if(!voit) return;
  if(!s.carte) s.carte=CARTE.creer(cc,{ textes:textes(), pret:()=>peindre(s), absente:()=>{ cc.hidden=true; nn.textContent=L("e_carte"); nn.hidden=false; } }); if(s.lang!==lang){ s.lang=lang; s.carte.textes(textes()); } if(!CARTE.prete()) return;
  s.carte.marque("dest",{ p:d.dest, html:REPERE, titre:L("vous") }); s.carte.marque("cam",{ p:d.cam, glisse:12000, html:`<span class="carte-cam ${vieux?"vieux":""}">${SVG}</span>`, titre:L("camion") }); s.carte.trait(t&&!ici?[{ pts:t.pts, pointille:!!t.direct }]:[]);
  const c=d.dest.la+","+d.dest.lo; if(c!==s.cadre||s.carte.suivi()){ s.cadre=c; s.carte.cadrer([d.cam,d.dest]); }
}
function trajet(s){ const d=s.d, k=[d.cam.la,d.cam.lo,d.dest.la,d.dest.lo].join(); if(s.tk!==k){ s.tk=k; s.t=CARTE.trajet(d.cam,d.dest); } return s.t; }
if(!customElements.get("suivi-camion")) customElements.define("suivi-camion",class extends HTMLElement{
  connectedCallback(){ const j=this.getAttribute("jeton"); if(!j) return; const s=suivi(j); clearTimeout(s.fin); this.appendChild(s.el); ecoute(s); peindre(s); if(s.carte) s.carte.taille(); }
  disconnectedCallback(){ const s=suivis.get(this.getAttribute("jeton")); if(!s) return; clearTimeout(s.fin); s.fin=setTimeout(()=>{ if(!s.el.isConnected) lache(s); },1500); }
});

/* ----- mon point de livraison ----- */
const ouverte=o=>o.delivery!=="pickup"&&!["delivered","paid","cancelled"].includes(o.stage);
const geo=()=>{ const g=_profDoc&&_profDoc.geo; return g&&CARTE.ok(g)?g:null; };
function bloc(o){ return (o.jeton?`<suivi-camion jeton="${esc(o.jeton)}"></suivi-camion>`:"")+(actif&&session&&session.kind==="client"&&ouverte(o)?`<div class="es-card cm-p"><p>${L("poser_p")}</p><button class="btn outline" data-cm="poser|${esc(o.ref)}">${ckI("truck",16)}${L(geo()&&geo().ref===o.ref?"mod":"poser")}</button></div>`:""); }
const carteAccueil=o=>o.jeton?`<suivi-camion jeton="${esc(o.jeton)}"></suivi-camion>`:"";
let F=null;
function poser(ref){
  const o=Object.values(_ordersCache).find(x=>x.ref===ref)||{}; openModal(`<div class="cm-f" role="dialog" aria-modal="true" aria-labelledby="cm-h"><h3 id="cm-h" tabindex="-1">${L("poser")}</h3><p class="es-note">${L("pose_p")}</p><div class="cm-m"><div class="cm-c libre"></div><span class="cm-r" aria-hidden="true">${REPERE}</span></div><p class="dq-e" role="alert"></p>
    <div class="dq-p"><button class="btn outline" data-cm="moi">${L("moi")}</button><button class="btn outline" data-cm="fermer">${t("cancel_btn")}</button><button class="btn" data-cm="garder">${L("ok")}</button></div></div>`);
  const f=F={ ref, err:m=>{ const e=document.querySelector(".cm-f .dq-e"); if(e) e.textContent=m; } }; f.carte=CARTE.creer(document.querySelector(".cm-f .cm-c"),{ textes:textes(), molette:true, plein:false, pret:()=>{ const d=o.jeton&&(suivis.get(o.jeton)||{}).d; f.carte.aller(geo()||(d&&d.dest)||CARTE.quartier(o.zone)||CARTE.quartier(myZone())||{ la:14.716, lo:-17.455 },geo()?.5:.2); }, absente:()=>f.err(L("e_carte")) }); el("cm-h").focus({ preventScroll:true });
}
function fermer(){ if(F&&F.carte) F.carte.fin(); F=null; closeModal(); }
function moi(){ const f=F; if(!f) return; f.err(""); if(!navigator.geolocation) return f.err(L("e_pos")); navigator.geolocation.getCurrentPosition(g=>{ if(F!==f) return; const p={ la:g.coords.latitude, lo:g.coords.longitude }; CARTE.dedans(p)?f.carte.aller(p,.6):f.err(L("e_hors")); },()=>{ if(F===f) f.err(L("e_pos")); },{ enableHighAccuracy:true, timeout:15000 }); }
async function garder(){
  const f=F; if(!f||f.envoi||!CARTE.prete()) return; const c=f.carte.centre(); if(!CARTE.dedans(c)) return f.err(L("e_hors")); f.envoi=true; const b=document.querySelector('[data-cm="garder"]'); b.disabled=true; const g={ la:+c.la.toFixed(5), lo:+c.lo.toFixed(5), at:nowISO(), ref:f.ref };
  try{ if(CONFIGURED){ if(navigator.onLine===false) throw new Error("hors connexion"); await fbReady(); await fdb.collection("portal_clients").doc(session.id).update({ geo:g }); } _profDoc=Object.assign({},_profDoc,{ geo:g }); fermer(); toast(L("fait")+" ✓"); if(view==="client") renderAcctBody(); }
  catch(e){ console.warn("point:",e); f.envoi=false; b.disabled=false; f.err(L("e_ko")); }
}
const ACT={ poser, fermer, moi, garder };
document.addEventListener("click",e=>{ const b=e.target.closest&&e.target.closest("[data-cm]"); if(!b||b.disabled) return; const [a,x]=b.dataset.cm.split("|"); if(Object.prototype.hasOwnProperty.call(ACT,a)){ e.preventDefault(); ACT[a](x); } });
document.addEventListener("keydown",e=>{ if(e.key==="Escape"&&F) fermer(); });
const jetonUrl=()=>{ try{ const c=new URLSearchParams(location.search).get("cmd")||""; return /^[a-z0-9]{8,40}$/.test(c)?c:""; }catch(e){ return ""; } };
return { bloc, carteAccueil, public:()=>{ const j=jetonUrl(); return j?`<suivi-camion jeton="${j}"></suivi-camion>`:""; }, regler:x=>{ actif=!!x; }, oublie:()=>{ fermer(); [...suivis.values()].forEach(lache); prevenu.clear(); } };
})();
