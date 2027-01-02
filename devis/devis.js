/* ============================================================
   MES DEVIS (02/01/2027) : des cartes lisibles, la durée de validité, et trois réponses possibles à un devis reçu :
   l'ajuster (quantités, total souhaité), demander sa mise à jour quand il a expiré, ou dire pourquoi on ne le retient pas.
   Le client ne peut pas modifier un devis (règles Firestore). Sa réponse est donc un nouveau document portal_devis :
   { kind:"revision", of:id du devis, ofNum, act:"ajuster"|"prix"|"refus", items:[{ n:rang, name, qty }], wish, motif, note, status:"new" }.
   Gestion la traite (devis/devis.js) : status "traitee" quand le devis est renvoyé, "cancelled" avec reply s'il reste inchangé.
   ============================================================ */
const DVP=(function(){
"use strict";
/* [français, anglais, chinois, espagnol] */
const T={
  new:["Demande envoyée","Request sent","请求已发送","Solicitud enviada"], new_s:["Réponse habituelle sous 24 à 48 h.","We usually reply within 24 to 48 h.","通常在 24 至 48 小时内回复。","Solemos responder en 24 a 48 h."],
  processing:["En préparation","In progress","处理中","En preparación"], countered:["Contre-proposition","Counter-offer","还价","Contraoferta"],
  processed:["Devis prêt","Quote ready","报价已备好","Presupuesto listo"], accepted:["Commandé","Ordered","已下单","Pedido"], cancelled:["Clos","Closed","已关闭","Cerrado"], expire:["Expiré","Expired","已过期","Caducado"],
  v0:["Dernier jour pour profiter de ces prix","Last day for these prices","此价格今日截止","Último día para estos precios"], v1:["Prix garantis jusqu'à demain","Prices guaranteed until tomorrow","价格保证至明天","Precios garantizados hasta mañana"],
  v:["Prix garantis encore {n} jours, jusqu'au {d}","Prices guaranteed for {n} more days, until {d}","价格保证还有 {n} 天，至 {d}","Precios garantizados {n} días más, hasta el {d}"],
  vx:["Les prix de ce devis ne sont plus garantis depuis le {d}.","The prices in this quote are no longer guaranteed since {d}.","自 {d} 起，此报价不再保证价格。","Los precios de este presupuesto ya no están garantizados desde el {d}."],
  du:["Demandé le {d}","Requested on {d}","请求日期 {d}","Solicitado el {d}"], tot:["Total du devis","Quote total","报价总额","Total del presupuesto"], est:["Total estimé","Estimated total","预估总额","Total estimado"],
  plus:["Et {n} autres produits","And {n} more products","另有 {n} 种产品","Y {n} productos más"], plus1:["Et 1 autre produit","And 1 more product","另有 1 种产品","Y 1 producto más"],
  aj:["Ajuster","Adjust","调整","Ajustar"], maj:["Demander la mise à jour","Ask for an update","请求更新","Pedir actualización"], non:["Je ne retiens pas ce devis","I won't take this quote","我不采用此报价","No acepto este presupuesto"],
  cmd:["Voir mes commandes","See my orders","查看我的订单","Ver mis pedidos"],
  att:["Votre demande d'ajustement est envoyée. Nous vous renvoyons le devis corrigé.","Your change request has been sent. We will send you the revised quote.","您的调整请求已发送，我们将发回修改后的报价。","Su solicitud de cambio se ha enviado. Le enviaremos el presupuesto corregido."],
  att_p:["Votre demande de mise à jour est envoyée. Nous vous confirmons les prix.","Your update request has been sent. We will confirm the prices.","您的更新请求已发送，我们将确认价格。","Su solicitud de actualización se ha enviado. Le confirmaremos los precios."],
  att_r:["Vous nous avez dit ne pas retenir ce devis. Merci de votre réponse.","You told us you won't take this quote. Thank you for your reply.","您已告知不采用此报价，感谢您的答复。","Nos indicó que no acepta este presupuesto. Gracias por su respuesta."],
  rep:["Réponse de DISTRIVIA","Reply from DISTRIVIA","DISTRIVIA 的回复","Respuesta de DISTRIVIA"], corr:["Devis mis à jour","Updated quote","报价已更新","Presupuesto actualizado"],
  aj_h:["Ajuster le devis {r}","Adjust quote {r}","调整报价 {r}","Ajustar el presupuesto {r}"], aj_p:["Changez les quantités. Mettez 0 pour retirer un produit.","Change the quantities. Enter 0 to remove a product.","更改数量，输入 0 即可移除产品。","Cambie las cantidades. Ponga 0 para quitar un producto."],
  qte:["Quantité : {p}","Quantity: {p}","数量：{p}","Cantidad: {p}"], moins:["Diminuer : {p}","Decrease: {p}","减少：{p}","Reducir: {p}"], mais:["Augmenter : {p}","Increase: {p}","增加：{p}","Aumentar: {p}"],
  nt:["Nouveau total, aux mêmes prix","New total, at the same prices","新总额（价格不变）","Nuevo total, a los mismos precios"], wish:["Total que vous souhaitez, en FCFA (facultatif)","Total you would like, in FCFA (optional)","期望总额，FCFA（可选）","Total que desea, en FCFA (opcional)"],
  note:["Un mot pour notre équipe (facultatif)","A note for our team (optional)","给我们团队的留言（可选）","Un mensaje para nuestro equipo (opcional)"], ok:["Envoyer ma demande","Send my request","发送请求","Enviar mi solicitud"],
  vide:["Changez une quantité, indiquez un total ou écrivez un mot.","Change a quantity, enter a total or write a note.","请更改数量、填写总额或留言。","Cambie una cantidad, indique un total o escriba un mensaje."], zero:["Gardez au moins un produit, ou indiquez que vous ne retenez pas ce devis.","Keep at least one product, or tell us you won't take this quote.","请至少保留一种产品，或告知不采用此报价。","Conserve al menos un producto, o indique que no acepta este presupuesto."],
  haut:["Le total souhaité dépasse le total du devis.","The total you would like is higher than the quote total.","期望总额高于报价总额。","El total deseado supera el total del presupuesto."],
  non_h:["Pourquoi ne pas retenir ce devis ?","Why won't you take this quote?","为什么不采用此报价？","¿Por qué no acepta este presupuesto?"], non_p:["Votre réponse nous aide à mieux vous proposer la prochaine fois.","Your answer helps us make a better offer next time.","您的回答有助于我们下次提供更好的报价。","Su respuesta nos ayuda a hacerle una mejor oferta la próxima vez."], non_ok:["Envoyer ma réponse","Send my reply","发送答复","Enviar mi respuesta"], choix:["Choisissez une raison.","Choose a reason.","请选择原因。","Elija un motivo."],
  fait:["Demande envoyée","Request sent","请求已发送","Solicitud enviada"], fait_r:["Réponse envoyée","Reply sent","答复已发送","Respuesta enviada"], ko:["L'envoi n'a pas abouti. Vous pouvez réessayer sans risque de doublon.","Sending failed. You can try again without creating a duplicate.","发送失败，您可以重试，不会重复。","No se pudo enviar. Puede reintentarlo sin riesgo de duplicado."],
  lire:["Vos devis ne peuvent pas être affichés pour le moment.","Your quotes cannot be shown right now.","暂时无法显示您的报价。","No se pueden mostrar sus presupuestos en este momento."], again:["Réessayer","Try again","重试","Reintentar"], change:["Ce devis a changé entre-temps. Relisez-le avant de répondre.","This quote has changed in the meantime. Please read it again before replying.","此报价已更改，请重新查看后再答复。","Este presupuesto ha cambiado. Léalo de nuevo antes de responder."]
};
/* La valeur envoyée à Gestion reste en français, quelle que soit la langue du client. */
const M=[["Prix trop élevé","Price too high","价格太高","Precio demasiado alto"],["Délai trop long","Delivery too slow","交货时间太长","Plazo demasiado largo"],["Acheté ailleurs","Bought elsewhere","已在别处购买","Comprado en otro lugar"],["Plus besoin","No longer needed","不再需要","Ya no lo necesito"],["Produit non adapté","Product not suitable","产品不合适","Producto no adecuado"],["Autre","Other","其他","Otro"]];
const I={ fr:0, en:1, zh:2, es:3 }, li=()=>I[lang]||0;
const L=(k,v)=>Object.keys(v||{}).reduce((s,x)=>s.split("{"+x+"}").join(v[x]), T[k][li()]);
const jour=()=>{ const d=new Date(); return new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10); };
const cle=d=>d._docId||d.id||"", lignes=d=>Array.isArray(d.quoteLines)?d.quoteLines:[], chiffre=d=>lignes(d).length>0;
const reste=d=>/^\d{4}-\d\d-\d\d/.test(d.quoteValidity||"")?Math.round((Date.parse(String(d.quoteValidity).slice(0,10))-Date.parse(jour()))/864e5):null;
const expire=d=>d.status==="processed"&&chiffre(d)&&reste(d)!==null&&reste(d)<0;
const total=d=>typeof d.quoteTotal==="number"&&d.quoteTotal>0?d.quoteTotal:lignes(d).reduce((a,l)=>a+(+l.qty||0)*(+l.price||0),0);
let tous=[], F=null;                       // F : réponse en cours { d, act, q:[quantités], wish, note, motif, id, err, envoi }
const revs=d=>tous.filter(r=>r.kind==="revision"&&r.of===cle(d)).sort((a,b)=>a.created<b.created?1:-1);
const trouve=k=>tous.find(d=>cle(d)===k&&d.kind!=="revision");

function carte(d){
  const pro=chiffre(d)&&(d.status==="processed"||d.status==="accepted"||d.status==="cancelled"), exp=expire(d), r=revs(d)[0], att=r&&r.status==="new"&&d.status==="processed"?r:null, n=reste(d), k=esc(cle(d)), ouvert=d.status==="processed"&&chiffre(d);
  const st=exp?"expire":T[d.status]?d.status:"new", ton={ processed:"delivered", accepted:"delivered", cancelled:"cancelled", expire:"pending", countered:"pending" }[st]||"new", A=pro?lignes(d):(d.items||[]), V=A.slice(0,5), s=pro?total(d):typeof d.estTotal==="number"&&isFinite(d.estTotal)?d.estTotal:0;
  const rep=r&&r.status==="cancelled"&&r.reply&&String(r.decidedAt||"")>(d.processedAt?new Date(+d.processedAt).toISOString():"")?r.reply:"";
  return `<article class="es-card dq" aria-label="${esc(d.localQuoteNum||d.ref||"")}"><div class="dq-hd"><div><h3>${esc(d.localQuoteNum||d.ref||"")}</h3><small>${L("du",{ d:frD(d.created) })}${d.localQuoteNum&&d.ref?" · "+esc(d.ref):""}</small></div><span class="badge ${ton}">${d.rev>1&&st==="processed"?L("corr"):L(st)}</span></div>
    ${ouvert&&n!==null?`<p class="dq-v ${n<0?"ko":n<=3?"bientot":""}">${n<0?L("vx",{ d:frD(d.quoteValidity) }):n===0?L("v0"):n===1?L("v1"):L("v",{ n, d:frD(d.quoteValidity) })}</p>`:d.status==="new"?`<p class="dq-v">${L("new_s")}</p>`:""}
    <ul>${V.map(l=>`<li><span>${esc(l.name||"")}</span><span>${nb(+l.qty||1)}${pro?` × ${money(+l.price||0)}`:""}</span></li>`).join("")}${A.length>5?`<li class="dq-plus">${A.length===6?L("plus1"):L("plus",{ n:A.length-5 })}</li>`:""}</ul>
    ${s>0?`<p class="dq-t"><span>${L(pro?"tot":"est")}</span><b>${money(s)}</b></p>`:""}
    ${att?`<p class="dq-i">${L(att.act==="prix"?"att_p":att.act==="refus"?"att_r":"att")}</p>`:""}${rep?`<div class="dq-i"><b>${L("rep")}</b><p>${esc(rep)}</p></div>`:""}
    ${pro?`<div class="es-act">${!ouvert?"":exp?(att?"":`<button class="btn" data-dq="prix|${k}">${L("maj")}</button>`):`<button class="btn" data-convert-devis data-dq="commander|${k}">${t("devis_convert")}</button>`}${ouvert&&!exp&&!att?`<button class="btn outline" data-dq="ajuster|${k}">${L("aj")}</button>`:""}<button class="btn outline" data-dq="pdf|${k}">PDF</button>${d.status==="accepted"?`<button class="btn outline" data-dq="commandes">${L("cmd")}</button>`:""}${ouvert&&!att?`<button class="more" data-dq="refus|${k}">${L("non")}</button>`:""}</div>`:""}</article>`;
}
async function page(){
  try{
    if(CONFIGURED){ await fbReady(); const s=await fdb.collection("portal_devis").where("client_id","==",session.id).get(); tous=s.docs.map(d=>({ ...d.data(), _docId:d.id })); }
    else tous=await dbList("portal_devis","client_id",session.id);
  }catch(e){ tous=[]; window.__devisCache=[]; return `<div class="es-card dq-0"><p>${L("lire")}</p><button class="btn" data-dq="relire">${L("again")}</button></div>`; }
  const D=tous.filter(d=>d.kind!=="revision").sort((a,b)=>a.created<b.created?1:-1); window.__devisCache=D;
  if(!D.length) return `<div class="es-card dq-0"><p>${t("devis_none")}</p><p class="es-note">${t("devis_intro")}</p><button class="btn" data-dq="panier">${t("tab_new")}</button></div>`;
  return `<div class="dq-l">${D.map(carte).join("")}</div>`;
}

/* ----- Répondre ----- */
const somme=()=>lignes(F.d).reduce((a,l,i)=>a+Math.round(F.q[i]*(+l.price||0)),0), change=()=>lignes(F.d).some((l,i)=>F.q[i]!==(+l.qty||1));
function lit(){ const w=el("dq-wish"), n=el("dq-note"); if(w) F.wish=w.value; if(n) F.note=n.value; }
function fenetre(){
  const r=esc(F.d.localQuoteNum||F.d.ref||""), fin=ok=>`<label for="dq-note">${L("note")}</label><textarea id="dq-note" rows="2" maxlength="600">${esc(F.note)}</textarea><p class="dq-e" role="alert">${F.err?esc(F.err):""}</p>
    <div class="dq-p"><button class="btn outline" data-dq="fermer">${t("cancel_btn")}</button><button class="btn" data-dq="envoyer" ${F.envoi?"disabled":""}>${ok}</button></div>`;
  openModal(F.act==="refus"?`<div class="dq-m" role="dialog" aria-modal="true" aria-labelledby="dq-h"><h3 id="dq-h" tabindex="-1">${L("non_h")}</h3><p class="es-note">${L("non_p")}</p><div class="dq-r" role="radiogroup" aria-labelledby="dq-h">${M.map((m,i)=>`<label><input type="radio" name="dq-motif" value="${i}" ${F.motif===i?"checked":""}>${m[li()]}</label>`).join("")}</div>${fin(L("non_ok"))}</div>`
  :`<div class="dq-m" role="dialog" aria-modal="true" aria-labelledby="dq-h"><h3 id="dq-h" tabindex="-1">${L("aj_h",{ r })}</h3><p class="es-note">${L("aj_p")}</p>
    <ul>${lignes(F.d).map((l,i)=>{ const p=esc(l.name||""); return `<li><div><b>${p}</b><small>${money(+l.price||0)}</small></div><div class="dq-q"><button data-dq="moins|${i}" aria-label="${L("moins",{ p })}">−</button><input data-dqq="${i}" type="number" inputmode="numeric" min="0" max="1000000" value="${F.q[i]}" aria-label="${L("qte",{ p })}"><button data-dq="mais|${i}" aria-label="${L("mais",{ p })}">+</button></div></li>`; }).join("")}</ul>
    <p class="dq-t"><span>${L("nt")}</span><b id="dq-s" aria-live="polite">${money(somme())}</b></p><label for="dq-wish">${L("wish")}</label><input id="dq-wish" type="text" inputmode="numeric" maxlength="15" value="${esc(F.wish)}">${fin(L("ok"))}</div>`);
}
function ouvre(act, k){ if(!requireVerified()) return; const d=trouve(k); if(!d) return; F={ d, act, q:lignes(d).map(l=>+l.qty||1), wish:"", note:"", motif:null, id:uid(), err:"" }; fenetre(); el("dq-h").focus(); }
const erreur=x=>{ F.err=x; const e=document.querySelector(".dq-e"); if(e) e.textContent=x; };
const pose=(i,v)=>{ F.q[i]=Math.min(1e6,Math.max(0,Math.floor(+v)||0)); const s=el("dq-s"); if(s) s.textContent=money(somme()); erreur(""); };
async function envoyer(){
  if(!F||F.envoi) return; lit(); const d=F.d, w=F.wish.trim()?Math.round(+F.wish.replace(/[^\d]/g,"")):0, n=F.note.trim();
  if(F.act==="refus"&&F.motif===null) return erreur(L("choix"));
  if(F.act==="ajuster"){ if(!F.q.some(x=>x>0)) return erreur(L("zero")); if(w>somme()) return erreur(L("haut")); if(!change()&&!w&&!n) return erreur(L("vide")); }
  const f=F; f.envoi=true; const b=document.querySelector('[data-dq="envoyer"]'); if(b) b.disabled=true;
  try{
    if(CONFIGURED){ await fbReady(); const s=await fdb.collection("portal_devis").doc(cle(d)).get(); const x=s.exists?s.data():null;      // Gestion a pu le corriger ou le clore pendant la lecture
      if(!x||x.status!=="processed"||(x.rev||0)!==(d.rev||0)){ F=null; closeModal(); toast(L("change")); return setTab("devis"); } }
    await ckInsertOnce("portal_devis",{ id:f.id, ref:"REV-"+new Date().getFullYear()+"-"+refCode(), kind:"revision", of:cle(d), ofNum:d.localQuoteNum||d.ref||"", act:f.act, client_id:session.id||"", client_name:session.name||"", client_email:session.email||"", client_phone:session.phone||"",
      items:f.act==="ajuster"?lignes(d).map((l,i)=>({ n:i, name:l.name||"", qty:f.q[i] })):[], wish:w||null, motif:f.act==="refus"?M[f.motif][0]:"", note:n, status:"new", created:nowISO() });
    F=null; closeModal(); toast(L(f.act==="refus"?"fait_r":"fait")+" ✓"); setTab("devis");
  }catch(e){ PANNES.noter(e,"envoi","Réponse à un devis"); f.envoi=false; if(F===f){ if(document.querySelector(".dq-m")){ erreur(L("ko")); const b=document.querySelector('[data-dq="envoyer"]'); if(b) b.disabled=false; } else toast(L("ko")); } }
}
const G={ commander:k=>convertDevisToOrder(k), pdf:k=>downloadDevisPDF(k), commandes:()=>setTab("orders"), panier:()=>setTab("new"), relire:()=>setTab("devis"), ajuster:k=>ouvre("ajuster",k), refus:k=>ouvre("refus",k), fermer:()=>{ F=null; closeModal(); }, envoyer,
  prix:k=>{ if(!requireVerified()) return; const d=trouve(k); if(!d||F&&F.envoi) return; F={ d, act:"prix", q:[], wish:"", note:"", motif:null, id:F&&F.d===d&&F.act==="prix"?F.id:uid() }; envoyer(); },
  moins:i=>{ pose(i,F.q[i]-1); champ(i); }, mais:i=>{ pose(i,F.q[i]+1); champ(i); } };
const champ=i=>{ const x=document.querySelector(`[data-dqq="${i}"]`); if(x) x.value=F.q[i]; };
document.addEventListener("click",e=>{ const b=e.target.closest&&e.target.closest("[data-dq]"); if(!b||b.disabled) return; const [a,x]=b.dataset.dq.split("|"); if(G[a]){ e.preventDefault(); G[a](x); } });
document.addEventListener("input",e=>{ const x=e.target; if(!F) return; if(x.dataset&&x.dataset.dqq!=null) pose(+x.dataset.dqq,x.value); if(x.id==="dq-wish"||x.id==="dq-note") erreur(""); if(x.name==="dq-motif"){ F.motif=+x.value; erreur(""); } });
document.addEventListener("keydown",e=>{ if(e.key==="Escape"&&document.querySelector(".dq-m")) G.fermer(); });

/* Notifications : null = pas de notification propre, le Portail applique la sienne */
function notif(d, devis){
  if(d.kind==="revision") return d.status==="cancelled"&&d.reply?{ id:"d:"+(d.ref||d.id)+":rep", titre:L("rep"), texte:(d.ofNum||"")+" · "+String(d.reply).slice(0,160), date:d.decidedAt||d.created }:{ rien:true };
  if(d.status==="cancelled"&&chiffre(d)) return (devis||[]).some(r=>r.kind==="revision"&&r.act==="refus"&&(r.of===d.id||r.of===d._docId))?{ rien:true }:{ id:"d:"+(d.ref||d.id)+":cancelled", titre:L("cancelled"), texte:d.localQuoteNum||d.ref||"", date:d.decidedAt||d.created };
  if(d.status==="processed"&&d.rev>1) return { id:"d:"+(d.ref||d.id)+":processed:"+d.rev, titre:L("corr"), texte:(d.localQuoteNum||d.ref||"")+" · "+money(total(d)), date:d.processedAt?new Date(+d.processedAt).toISOString():d.created };
  return null;
}
return { page, notif, expire, change:()=>L("change") };
})();
