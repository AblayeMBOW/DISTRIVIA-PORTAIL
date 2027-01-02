/* ============================================================
   MES POINTS (02/01/2027) : solde, valeur, historique, et utilisation sur une commande.
   Gestion calcule et publie data.fid = { solde, val, min, part, per, rate, h:[{ d, k:g|u|a|r, num, pts }] } ; rien n'est publié quand le programme est arrêté.
   Le Portail ne fait que demander : la commande web porte fidPts. Gestion vérifie le solde et pose la remise quand elle accepte la commande.
   ============================================================ */
const FIP=(function(){
"use strict";
/* [français, anglais, chinois, espagnol] */
const T={
  h:["Mes points","My points","我的积分","Mis puntos"], pts:["{n} points","{n} points","{n} 积分","{n} puntos"], pt:["{n} point","{n} point","{n} 积分","{n} punto"],
  vaut:["Soit {x} de remise sur une prochaine commande.","Worth {x} off an upcoming order.","可在下次订单抵扣 {x}。","Equivale a {x} de descuento en un próximo pedido."],
  enc:["Encore {n} et vous pourrez les utiliser.","{n} more and you can use them.","再获得 {n} 即可使用。","Con {n} más podrá usarlos."],
  att:["Dont {n} déjà demandés sur une commande en attente.","Including {n} already requested on a pending order.","其中 {n} 已在待确认订单中申请使用。","Incluye {n} ya solicitados en un pedido pendiente."],
  voir:["Voir le détail","See details","查看详情","Ver detalle"], cmd:["Commander","Order","下单","Hacer un pedido"], fermer:["Fermer","Close","关闭","Cerrar"],
  reg:["Vous gagnez {p} par {m} d'achats livrés. Chaque point vaut {v}. Vous pouvez les utiliser à partir de {s}, jusqu'à {q} % du montant d'une commande.","You earn {p} for every {m} of delivered purchases. Each point is worth {v}. You can use them from {s}, up to {q}% of an order.","每 {m} 已送达的采购可获得 {p}，每积分价值 {v}。满 {s} 即可使用，最多抵扣订单金额的 {q}%。","Gana {p} por cada {m} de compras entregadas. Cada punto vale {v}. Puede usarlos a partir de {s}, hasta el {q} % de un pedido."],
  g:["Gagnés","Earned","获得","Ganados"], u:["Utilisés","Used","使用","Usados"], a:["Offerts ou corrigés par DISTRIVIA","Given or corrected by DISTRIVIA","DISTRIVIA 赠送或调整","Ofrecidos o corregidos por DISTRIVIA"], r:["Points précédents","Earlier points","此前积分","Puntos anteriores"],
  vide:["Vos premiers points arriveront avec votre prochaine livraison.","Your first points will come with your next delivery.","首批积分将在下次送货后到账。","Sus primeros puntos llegarán con su próxima entrega."],
  use:["Utiliser {p}","Use {p}","使用 {p}","Usar {p}"], use_s:["Remise déduite quand DISTRIVIA confirme la commande","Discount applied when DISTRIVIA confirms the order","DISTRIVIA 确认订单时抵扣","Descuento aplicado cuando DISTRIVIA confirme el pedido"],
  apres:["Total après remise","Total after discount","抵扣后总额","Total con descuento"],
  dem:["Vous avez demandé à utiliser {p} sur cette commande.","You asked to use {p} on this order.","您已申请在此订单使用 {p}。","Ha pedido usar {p} en este pedido."],
  ded:["Remise fidélité déjà déduite ({p})","Loyalty discount already applied ({p})","已抵扣积分优惠（{p}）","Descuento de fidelidad ya aplicado ({p})"]
};
const I={ fr:0, en:1, zh:2, es:3 }, L=(k,v)=>Object.keys(v||{}).reduce((s,x)=>s.split("{"+x+"}").join(v[x]), T[k][I[lang]||0]);
const n0=v=>+v||0, P=n=>L(Math.abs(n)>1?"pts":"pt",{ n:nb(n) });
const D=()=>{ const f=((_csCache&&_csCache.data)||{}).fid; return session&&_csCache&&_csCache.sid===session.id&&f&&typeof f.solde==="number" ? f : null; };
const attente=()=>((_csCache&&_csCache.web)||[]).filter(w=>w.status==="new").reduce((a,w)=>a+n0(w.fidPts),0);
const dispo=()=>{ const f=D(); return f?Math.max(0,f.solde-attente()):0; };
/* points utilisables sur un total : mêmes règles que Gestion */
function max(total){ const f=D(), d=dispo(); if(!f || d<f.min || !(total>0)) return 0; const p=Math.floor(Math.min(d, total*f.part/100/f.val)+1e-9); return p>=f.min?p:0; }
function carte(){
  const f=D(); if(!f) return ""; const d=dispo(), a=attente(), pret=d>=f.min;
  return `<div class="es-card fp"><h3>${L("h")}</h3><p class="es-big ck-num">${P(f.solde)}</p>${pret?`<p class="es-note">${L("vaut",{ x:money(Math.round(d*f.val)) })}</p>`:f.solde||f.h.length?`<div class="es-bar" aria-hidden="true"><i style="width:${Math.min(100,Math.round(d/f.min*100))}%"></i></div><p class="es-note">${L("enc",{ n:P(f.min-d) })}</p>`:`<p class="es-note">${L("vide")}</p>`}
    ${a?`<p class="es-note">${L("att",{ n:nb(a) })}</p>`:""}<div class="es-act"><button class="btn outline" data-fp="voir">${L("voir")}</button></div></div>`;
}
function choix(total, oui, ou){ const m=max(total), f=D(); return m ? `<label class="fp-c"><input type="checkbox" data-fpc="${ou}" ${oui?"checked":""}><span>${L("use",{ p:P(m) })}<small>${L("use_s")}</small></span><b>−${money(Math.round(m*f.val))}</b></label>${oui?`<p class="fp-t"><span>${L("apres")}</span><b>${money(total-Math.round(m*f.val))}</b></p>`:""}` : ""; }
/* sur la fiche d'une commande */
function surCommande(o){ const w=o.raw||{}; return o.fid&&o.fid.amt ? `<p class="es-line"><span>${L("ded",{ p:P(o.fid.pts) })}</span><span class="ck-num">${money(o.fid.amt)}</span></p>` : w.status==="new"&&n0(w.fidPts) ? `<p class="es-note">${L("dem",{ p:P(w.fidPts) })}</p>` : ""; }
document.addEventListener("click",e=>{ const b=e.target.closest&&e.target.closest("[data-fp]"); if(!b) return; const f=D(); if(!f) return;
  openModal(`<button class="x" onclick="closeModal()" aria-label="${L("fermer")}">×</button><div class="fp-m"><h3>${L("h")}</h3><p class="es-big ck-num">${P(f.solde)}</p><p class="es-note">${L("reg",{ p:P(f.rate), m:money(f.per), v:money(f.val), s:P(f.min), q:f.part })}</p>
    ${f.h.length?`<ul>${f.h.map(x=>`<li><span>${L(T[x.k]?x.k:"a")}<small>${[x.num&&esc(x.num),esc(frD(x.d))].filter(Boolean).join(" · ")}</small></span><b class="ck-num ${x.pts<0?"":"pos"}">${x.pts<0?"− ":"+ "}${nb(Math.abs(x.pts))}</b></li>`).join("")}</ul>`:`<p class="es-note">${L("vide")}</p>`}</div>`); });
document.addEventListener("change",e=>{ const k=e.target.dataset&&e.target.dataset.fpc; if(!k) return; if(k==="rn"){ if(!rn) return; rn.form.fid=e.target.checked; rnFoot(); } else { ckForm.fid=e.target.checked; ckRefresh(); } const n=document.querySelector(`[data-fpc="${k}"]`); if(n) n.focus({ preventScroll:true }); });
return { carte, choix, max, remise:x=>{ const f=D(); return f?Math.round(max(x)*f.val):0; }, surCommande, dispo };
})();
