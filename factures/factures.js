/* ============================================================
   MES FACTURES (02/01/2027) : les vraies factures et factures d'avoir émises par Gestion, à télécharger.
   Gestion publie data.factures, data.avoirs et data.soc (identité de l'entreprise au moment de la facture, citée par son rang s), numéros définitifs seulement.
   Le PDF vient de partage/distrivia-factures.js, le même fichier que dans Gestion ; il reste en français, comme l'original.
   ============================================================ */
const FAP=(function(){
"use strict";
const T={
  h:["Factures","Invoices","发票","Facturas"], f:["Facture","Invoice","发票","Factura"], a:["Facture d'avoir","Credit note","红字发票","Factura de abono"], cor:["Corrige {n}","Corrects {n}","更正 {n}","Corrige {n}"], rem:["Corrigée par {n}","Corrected by {n}","已由 {n} 更正","Corregida por {n}"],
  cmd:["Commande {n}","Order {n}","订单 {n}","Pedido {n}"], pdf:["Télécharger","Download","下载","Descargar"], pdf_l:["Télécharger {n} en PDF","Download {n} as PDF","下载 {n} PDF","Descargar {n} en PDF"],
  mois:["Tout un mois, pour votre comptable","A full month, for your accountant","整月下载（供会计使用）","Un mes completo, para su contable"], mois_b:["Télécharger le mois","Download the month","下载该月","Descargar el mes"],
  vide:["Vos factures apparaîtront ici dès la première livraison.","Your invoices will appear here from your first delivery.","首次送货后，发票将显示在此处。","Sus facturas aparecerán aquí desde la primera entrega."],
  nt:["Facture disponible","Invoice available","发票已开具","Factura disponible"], nta:["Facture d'avoir disponible","Credit note available","红字发票已开具","Factura de abono disponible"], exo:["dont TVA {x}","including VAT {x}","含增值税 {x}","IVA incluido {x}"]
};
const I={ fr:0, en:1, zh:2, es:3 }, L=(k,v)=>Object.keys(v||{}).reduce((s,x)=>s.split("{"+x+"}").join(v[x]), T[k][I[lang]||0]);
const F=d=>(d&&d.factures)||[], A=d=>(d&&d.avoirs)||[], tous=d=>[...F(d).map(x=>({ x, t:"f" })),...A(d).map(x=>({ x, t:"a" }))].sort((a,b)=>String(b.x.date).localeCompare(String(a.x.date))||(a.t!==b.t?(a.t==="a"?-1:1):0)||String(b.x.num).localeCompare(String(a.x.num)));
const n=d=>F(d).length+A(d).length;
function liste(d){
  const X=tous(d); if(!X.length) return `<p class="muted">${L("vide")}</p>`;
  const M=[...new Set(X.map(y=>String(y.x.date).slice(0,7)))], nom=m=>new Date(m+"-15T12:00:00Z").toLocaleDateString(ES_LOC[lang]||"fr-FR",{ month:"long", year:"numeric" });
  return `<div class="es-card fa fa-mois"><div><label for="fa-m">${L("mois")}</label><select id="fa-m">${M.map(m=>`<option value="${m}">${esc(nom(m))} (${X.filter(y=>String(y.x.date).startsWith(m)).length})</option>`).join("")}</select></div><button class="btn outline" data-fa-mois>${L("mois_b")}</button></div><div class="es-rows fa-l">${X.map(({ x, t })=>{ const av=A(d).filter(a=>(a.sur||[]).some(s=>s.num===x.num)).map(a=>a.num);
    return `<article class="es-card fa"><div><b>${L(t)} ${esc(x.num)}</b><small>${esc(frD(x.date))} · ${L("cmd",{ n:esc(x.cmd) })}</small>${t==="a"?`<small>${L("cor",{ n:(x.sur||[]).map(s=>esc(s.num)).join(", ") })}${x.motif?" · "+esc(x.motif):""}</small>`:av.length?`<small>${L("rem",{ n:av.map(esc).join(", ") })}</small>`:""}</div>
      <div class="fa-m"><b class="ck-num">${t==="a"?"− ":""}${money(x.ttc)}</b>${x.tva>0?`<small>${L("exo",{ x:money(x.tva) })}</small>`:""}</div><button class="btn outline" data-fa="${esc(x.num)}" aria-label="${L("pdf_l",{ n:esc(x.num) })}">${L("pdf")}</button></article>`; }).join("")}</div>`;
}
/* boutons dans les documents d'une commande */
const boutons=(d,cmd)=>tous(d).filter(y=>y.x.cmd===cmd).map(({ x, t })=>`<button data-fa="${esc(x.num)}">${ckI("file",18)}<span>${L(t)} ${esc(x.num)} (PDF)</span></button>`).join("");
const notifs=d=>{ const lim=new Date(Date.now()-60*864e5).toISOString().slice(0,10); return tous(d).filter(y=>y.x.date>=lim).map(({ x, t })=>({ id:"f:"+x.num, cat:"finance", title:L(t==="a"?"nta":"nt"), text:x.num+" · "+money(x.ttc), date:x.date, go:"invoices", vue:"factures" })); };
function telecharger(num){
  const d=_csCache&&_csCache.data, y=tous(d).find(z=>z.x.num===num); if(!y) return; if(!pdfPret()||typeof FACTPDF==="undefined") return toast(t("es_pdf_ko"));
  const x={ ...y.x, soc:(d.soc||[])[y.x.s]||undefined }; FACTPDF[y.t==="a"?"avoir":"facture"](x).save(DOC.nom(y.t==="a"?"Avoir":"Facture", x.num)+".pdf");
}
function leMois(m){
  const d=_csCache&&_csCache.data, X=tous(d).filter(y=>String(y.x.date).startsWith(m)).sort((a,b)=>String(a.x.date).localeCompare(String(b.x.date))||(a.t!==b.t?(a.t==="f"?-1:1):0)||String(a.x.num).localeCompare(String(b.x.num))).map(y=>({ x:{ ...y.x, soc:(d.soc||[])[y.x.s]||undefined }, a:y.t==="a" }));
  if(!X.length) return; if(!pdfPret()||typeof FACTPDF==="undefined") return toast(t("es_pdf_ko")); const nom=m.slice(5)+"/"+m.slice(0,4); FACTPDF.mois(nom, X[X.length-1].x.client, X).save(DOC.nom("Factures", m)+".pdf");
}
document.addEventListener("click",e=>{ if(e.target.closest&&e.target.closest("[data-fa-mois]")) return leMois(el("fa-m").value); const b=e.target.closest&&e.target.closest("[data-fa]"); if(b) telecharger(b.dataset.fa); });
return { titre:()=>L("h"), n, liste, boutons, notifs, telecharger };
})();
