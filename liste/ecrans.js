/* ============================================================
   MA LISTE — écran (01/01/2027) : dicter, coller ou écrire ses besoins ; le Portail remplit le panier. Lecture : liste/moteur.js.
   Adresse : ?liste=1, ou ?liste=<texte> (liste envoyée par un collègue, ou partagée vers l'application depuis WhatsApp).
   Rien n'entre dans le panier sans un appui, et jamais une ligne douteuse. Les choix du client sont retenus (« mes gobelets ») :
   sur l'appareil (« dv-liste-… ») et dans sa fiche portal_clients/{uid}, champ « mots ».
   La voix est transcrite par le navigateur (Chrome et Safari passent par leur propre service) ; DISTRIVIA ne reçoit aucun son.
   ============================================================ */
const LIV=(function(){
"use strict";
/* [français, anglais, chinois, espagnol] */
const T={
  nav:["Ma liste","My list","我的清单","Mi lista"],
  h:["Dites votre liste, le panier se remplit","Say your list, the cart fills itself","说出清单，自动装满购物车","Diga su lista y el carrito se llena"],
  p:["Dictez, collez un message WhatsApp ou des lignes d'Excel, ou écrivez comme vous parlez.","Dictate, paste a WhatsApp message or Excel rows, or write the way you speak.","可以口述、粘贴 WhatsApp 消息或 Excel 行，或随意书写。","Dicte, pegue un mensaje de WhatsApp o filas de Excel, o escriba como habla."],
  ph:["3 cartons de gobelets, 2 bidons de savon, pour 50 000 F de serviettes…","3 cartons of cups, 2 cans of soap, 50 000 F of napkins…","3箱杯子，2桶洗手液……","3 cajas de vasos, 2 bidones de jabón, 50 000 F de servilletas…"],
  lab:["Votre liste","Your list","您的清单","Su lista"],
  mic:["Dicter","Dictate","口述","Dictar"], stop:["Arrêter","Stop","停止","Parar"], ecoute:["Je vous écoute","Listening","正在聆听","Le escucho"],
  coller:["Coller","Paste","粘贴","Pegar"], vider:["Effacer","Clear","清空","Borrar"], ex:["Voir un exemple","See an example","查看示例","Ver un ejemplo"],
  voix:["Votre navigateur transcrit la voix. DISTRIVIA ne reçoit aucun enregistrement.","Your browser transcribes your voice. DISTRIVIA receives no recording.","语音由您的浏览器转写，DISTRIVIA 不会收到录音。","Su navegador transcribe la voz. DISTRIVIA no recibe ninguna grabación."],
  clavier:["Pour dicter ici, touchez le champ puis le micro de votre clavier.","To dictate here, tap the field, then the microphone on your keyboard.","如需口述，请点击输入框，再点键盘上的麦克风。","Para dictar aquí, toque el campo y luego el micrófono de su teclado."],
  e_droit:["Le micro est bloqué. Autorisez-le dans les réglages du navigateur, ou utilisez le micro du clavier.","The microphone is blocked. Allow it in your browser settings, or use the keyboard microphone.","麦克风已被禁用。请在浏览器设置中允许，或使用键盘麦克风。","El micrófono está bloqueado. Permítalo en los ajustes del navegador o use el del teclado."],
  e_net:["La dictée demande internet. Vous pouvez écrire votre liste en attendant.","Dictation needs internet. You can type your list in the meantime.","口述需要联网。您可以先手动输入清单。","El dictado necesita internet. Mientras tanto puede escribir su lista."],
  e_mic:["La dictée ne marche pas sur cet appareil. Utilisez le micro du clavier.","Dictation does not work on this device. Use the keyboard microphone.","此设备不支持口述，请使用键盘麦克风。","El dictado no funciona en este dispositivo. Use el micrófono del teclado."],
  e_coller:["Touchez le champ et choisissez Coller.","Tap the field and choose Paste.","请点击输入框并选择粘贴。","Toque el campo y elija Pegar."],
  compris:["Ce que nous avons compris","What we understood","识别结果","Lo que hemos entendido"],
  cote:["Laissé de côté","Left aside","未处理","Dejado de lado"], cote_p:["Ces lignes ne ressemblent pas à un produit. Si c'en est un, précisez-le.","These lines do not look like a product. If one is, tell us which.","这些行似乎不是产品。如果是，请指明。","Estas líneas no parecen un producto. Si lo es, indíquelo."],
  lequel:["Lequel voulez-vous ?","Which one do you want?","您要哪一个？","¿Cuál desea?"], autre:["Autre produit","Another product","其他产品","Otro producto"], changer:["Changer","Change","更改","Cambiar"],
  ch:["Chercher un produit","Search for a product","搜索产品","Buscar un producto"], rien:["Aucun produit trouvé.","No product found.","未找到产品。","Ningún producto encontrado."],
  non:["Pas trouvé au catalogue","Not found in the catalogue","目录中未找到","No está en el catálogo"], ote:["Retirer de la liste","Remove from the list","从清单中删除","Quitar de la lista"],
  bon:["C'est bon","That's right","正确","Está bien"], format:["Format","Format","规格","Formato"],
  n_pieces:["{n} demandés","{n} requested","需要 {n} 件","{n} pedidos"], n_arrondi:["Arrondi au colis entier","Rounded up to a full pack","已向上取整包","Redondeado al paquete entero"],
  n_fmt:["Vous avez dit « {u} ». Ce produit se vend ainsi : {f}.","You said “{u}”. This product is sold as: {f}.","您说的是“{u}”。该产品的销售规格：{f}。","Ha dicho «{u}». Este producto se vende así: {f}."],
  n_contenu:["Contenu différent des {n} demandés","Contents differ from the {n} requested","内装数量与所需的 {n} 不同","Contenido distinto de los {n} pedidos"],
  n_beaucoup:["Vendu en colis. Vérifiez la quantité.","Sold in packs. Check the quantity.","按包出售，请核对数量。","Se vende por paquetes. Compruebe la cantidad."],
  n_qte:["Quantité non précisée","Quantity not given","未注明数量","Cantidad no indicada"], n_budget:["Au plus près de {b}, sans dépasser","As close to {b} as possible, not over","不超过 {b} 的最大数量","Lo más cerca de {b}, sin pasarse"],
  n_budget0:["{b} ne suffisent pas pour un seul","{b} is not enough for one","{b} 不足以购买一件","{b} no alcanza para uno"], n_sansprix:["Prix sur demande : budget non calculé","Price on request: budget not applied","价格需询问，无法按预算计算","Precio a consultar: presupuesto no calculado"],
  n_appris:["Votre choix habituel pour « {m} »","Your usual choice for “{m}”","您对“{m}”的常用选择","Su elección habitual para «{m}»"], n_vu:["Vous l'avez déjà commandé","You have ordered it before","您曾订购过","Ya lo ha pedido"],
  n_hab:["Dernière commande","Last order","上次订单","Último pedido"], n_reste:["Il en reste {n}","{n} left","剩余 {n}","Quedan {n}"], n_panier:["Déjà {n} au panier","Already {n} in the cart","购物车已有 {n}","Ya hay {n} en el carrito"],
  hab_co:["Connectez-vous pour reprendre votre dernière commande.","Sign in to bring back your last order.","请登录以恢复上次订单。","Inicie sesión para recuperar su último pedido."], hab_ko:["Aucune commande passée à reprendre.","No past order to bring back.","没有可恢复的历史订单。","No hay pedidos anteriores."],
  tot:["Total estimé","Estimated total","预估总额","Total estimado"], pret0:["Aucune ligne prête","No line ready yet","暂无就绪的行","Ninguna línea lista"], pret1:["1 ligne prête","1 line ready","1 行已就绪","1 línea lista"], pret:["{n} lignes prêtes","{n} lines ready","{n} 行已就绪","{n} líneas listas"], reste1:["1 ligne à préciser","1 line to clarify","1 行待确认","1 línea por aclarar"], reste:["{n} lignes à préciser","{n} lines to clarify","{n} 行待确认","{n} líneas por aclarar"],
  sans:["Hors produits sans prix affiché","Excluding products with no listed price","不含未标价产品","Sin los productos sin precio"],
  mettre:["Mettre au panier","Add to cart","加入购物车","Añadir al carrito"], att1:["1 ligne à préciser : elle restera ici, hors du panier.","1 line to clarify: it will stay here, out of the cart.","1 行待确认：将保留在此，不加入购物车。","1 línea por aclarar: se quedará aquí, fuera del carrito."], att:["{n} lignes à préciser : elles resteront ici, hors du panier.","{n} lines to clarify: they will stay here, out of the cart.","{n} 行待确认：将保留在此，不加入购物车。","{n} líneas por aclarar: se quedarán aquí, fuera del carrito."],
  fait1:["1 produit ajouté au panier","1 product added to the cart","已将 1 件产品加入购物车","1 producto añadido al carrito"], fait:["{n} produits ajoutés au panier","{n} products added to the cart","已将 {n} 件产品加入购物车","{n} productos añadidos al carrito"], annuler:["Annuler","Undo","撤销","Deshacer"], annule:["Ajout annulé","Undone","已撤销","Deshecho"],
  dem:["Demander à DISTRIVIA","Ask DISTRIVIA","询问 DISTRIVIA","Preguntar a DISTRIVIA"], dem_p:["Absents du catalogue : {n}","Not in the catalogue: {n}","目录中未找到 {n} 项","Fuera del catálogo: {n}"], dem_ok:["Demande envoyée. La réponse arrivera dans vos messages.","Request sent. The reply will arrive in your messages.","请求已发送，回复将显示在您的消息中。","Solicitud enviada. La respuesta llegará a sus mensajes."], dem_ko:["La demande n'est pas partie. Réessayez.","The request was not sent. Try again.","请求未发送，请重试。","La solicitud no se envió. Inténtelo de nuevo."],
  lien:["Partager la liste","Share the list","分享清单","Compartir la lista"], lien_ok:["Lien copié","Link copied","链接已复制","Enlace copiado"], lien_l:["Liste trop longue pour un lien. Copiez le texte.","List too long for a link. Copy the text.","清单过长，请复制文本。","Lista demasiado larga para un enlace. Copie el texto."],
  pied:["Prix et stock du jour. Vous vérifiez tout dans le panier avant d'envoyer la commande.","Today's prices and stock. You check everything in the cart before sending the order.","当日价格与库存。发送订单前可在购物车中核对。","Precios y existencias de hoy. Lo revisa todo en el carrito antes de enviar el pedido."],
  entree:["Dicter ou coller ma liste","Dictate or paste my list","口述或粘贴清单","Dictar o pegar mi lista"]
};
const I={ fr:0, en:1, zh:2, es:3 }, MIC='<svg viewBox="0 0 24 24" width="{s}" height="{s}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4M8 22h8"/></svg>';
const L=(k,v)=>Object.keys(v||{}).reduce((s,x)=>s.split("{"+x+"}").join(v[x]), (T[k]||[k])[I[lang]||0]||T[k][0]);
const mic=s=>MIC.replace(/\{s\}/g,s), client=()=>session&&session.kind==="client", qui=()=>client()?session.id:"anon";
let E=null, retour=null;                  // E : { txt, ov:{ ligne:{ id, pack, q, ok, off } }, ouv, cher, fait } ; retour : page d'où l'on vient
let R=null, ecoute=false, dit="", err="", tours=0, mots=null, motsDe=null, ver=0, envoi=false;

/* ----- Mémoire ----- */
const lis=k=>{ try{ return JSON.parse(localStorage.getItem(k)||"null"); }catch(e){ return null; } }, ecris=(k,v)=>{ try{ localStorage.setItem(k,JSON.stringify(v)); }catch(e){} };
function charge(){
  const q=qui(); if(motsDe===q && E) return; const anon=q!=="anon"&&motsDe==="anon"?mots:lis("dv-liste-mots-anon");
  mots=Object.assign({}, q!=="anon"?anon:null, lis("dv-liste-mots-"+q)); motsDe=q; ver++;
  if(E&&q!=="anon"){ ecris("dv-liste-"+q,E.txt); try{ localStorage.removeItem("dv-liste-anon"); }catch(e){} }      // commencée avant la connexion : elle est à ce client
  if(!E){ const t=lis("dv-liste-"+q)||(q!=="anon"&&lis("dv-liste-anon")); if(q!=="anon") try{ localStorage.removeItem("dv-liste-anon"); }catch(e){} E={ txt:typeof t==="string"?t:"", ov:{}, ouv:null, cher:"", fait:null }; }
}
/* Les mots appris suivent le client d'un appareil à l'autre ; le choix le plus récent gagne */
function fusionne(){
  const d=client()&&_profDoc&&_profDoc.mots; if(!d||typeof d!=="object") return; let n=0;
  Object.keys(d).forEach(k=>{ const a=d[k], b=mots[k]; if(a&&a.id!=null&&(!b||(+a.at||0)>(+b.at||0))){ mots[k]=a; n++; } }); if(n){ ver++; ecris("dv-liste-mots-"+qui(),mots); }
}
let _sync=null;
function apprend(cle, p, pack){
  if(!cle) return; const m={ id:String(pdKey(p)), at:Date.now() }; if(pack!=null) m.p=pack; mots[cle]=m; ver++;
  const K=Object.keys(mots); if(K.length>200) K.sort((a,b)=>mots[a].at-mots[b].at).slice(0,K.length-200).forEach(k=>delete mots[k]);
  ecris("dv-liste-mots-"+qui(),mots);
  if(client()&&CONFIGURED){ clearTimeout(_sync); const u=session.id; _sync=setTimeout(async()=>{ try{ if(!client()||session.id!==u) return; await fbReady(); await fdb.collection("portal_clients").doc(u).update({ mots }); if(_profDoc) _profDoc.mots=mots; }catch(e){ console.warn("mots:",e); } },1500); }
}
function garde(){ ecris("dv-liste-"+qui(), E.txt); }

/* ----- Lignes ----- */
function contexte(){
  const A=new Set(); clientOrders().forEach(o=>{ if(o.stage!=="cancelled") (o.items||[]).forEach(i=>{ const r=i.name&&rnFind(i).r; if(r) A.add(pdKey(r)); }); });
  return { mots, achats:A, v:ver+"|"+A.size, derniere:()=>{ const o=lastOrder(); if(!o) return null; const l=o.items.map(i=>{ const v=i.name&&rnProd(i); return v&&{ p:rootOf(v), packId:v.packId, q:+i.qty||1 }; }).filter(Boolean); return l.length?l:null; } };
}
function lignes(){
  const c=contexte(), pris=new Map();
  return LI.analyser(E.txt, c).map(x=>{
    const o=E.ov[x.id]||{}; if(o.off) return null;
    const l={ id:x.id, d:x.d, cle:x.cle, L:x.r.L||[], k:x.r.k, n:[], appris:x.r.appris, vu:x.r.vu };
    if(l.k==="hab") return l;
    let p=x.r.p, pack=x.r.pack; if(o.id!=null){ const z=pdFind(o.id); if(z){ p=z; pack=undefined; l.k="ok"; l.mien=1; l.appris=l.vu=0; } }
    if(l.k==="non"||!p){ l.k=x.d.q==null&&!x.d.b&&!x.d.u?"cote":"non"; return l; }
    const ch=LI.chiffrer(x.d, p, o.pack!=null?o.pack:x.d.u&&!x.d.hab?null:pack); l.v=ch.v; l.q=o.q||ch.q; l.n=o.q||o.pack!=null?ch.n.filter(z=>o.pack!=null?false:z[0]!=="qte"&&z[0]!=="arrondi"&&z[0]!=="budget"):ch.n;
    if(l.k==="ok"&&ch.doute&&!o.ok&&!o.q&&o.pack==null) l.k="doute";
    const b=fmtBase(l.v), k=l.v.name, u=pris.get(k)||0;                     // deux lignes du même produit partagent son stock, comme au panier
    l.reste=b==null?null:Math.max(0,Math.floor((b-usedU(k)-u)/(l.v.size||1)));
    if(l.reste===0){ l.rupture=1; } else if(l.reste!=null&&l.q>l.reste){ l.court=1; l.q=l.reste; }
    if(!l.rupture&&l.k==="ok") pris.set(k,u+l.q*(l.v.size||1));
    l.pu=unitPriceFor(l.v,l.q); l.mt=l.pu>0?l.pu*l.q:null; return l;
  }).filter(Boolean);
}
const bonnes=A=>A.filter(l=>l.k==="ok"&&!l.rupture), floues=A=>A.filter(l=>l.k==="choix"||l.k==="doute"||l.k==="non");

/* ----- Affichage ----- */
const libelle=v=>v.packId!=null?fmtLabel(v):packLabel(v);
function carteP(l, p){ const v=cur(p)||p, pu=unitPriceFor(v), out=outP(p), lab=libelle(v); return `<button type="button" class="li-c" data-lip="${esc(l.id)}" data-lik="${esc(pdKey(p))}"><span class="ck-th ${artTint(p.family)}" aria-hidden="true">${thumbHTML(p)}</span><span><b>${esc(shortName(p))}</b><small>${esc([lab,out?t("cat_rupture"):pu>0?money(pu):t("cat_price_demand")].filter(Boolean).join(" · "))}</small></span></button>`; }
function choixHTML(l, tous){
  const c=E.ouv===l.id?E.cher.trim():"", S=c?srSearch(c).items.slice(0,6):l.L;
  return `<div class="li-ch">${S.map(p=>carteP(l,p)).join("")||(c?`<p class="li-rien">${L("rien")}</p>`:"")}</div>${E.ouv===l.id?`<input type="search" class="li-s" data-lis="${esc(l.id)}" value="${esc(E.cher)}" placeholder="${esc(L("ch"))}" aria-label="${esc(L("ch"))}" autocomplete="off">`:tous?`<button type="button" class="more" data-lio="${esc(l.id)}">${L("autre")}</button>`:""}`;
}
function notes(l){
  const N=l.n.map(([c,v])=>c==="fmt"?L("n_fmt",{ u:esc(v.u), f:esc(libelle(l.v)||l.v.unit||shortName(l.v)) }):L("n_"+c, v.b!=null?{ b:money(v.b) }:v.n!=null?{ n:nb(v.n) }:{}));
  if(l.d.hab) N.push(L("n_hab")); else if(l.appris) N.push(L("n_appris",{ m:esc(l.d.W.join(" ")) })); else if(l.vu) N.push(L("n_vu"));
  const c=pdInCart(l.v); if(c) N.push(L("n_panier",{ n:nb(c) })); return N;
}
function ligneHTML(l){
  const cite=`<q class="li-q">${esc(l.d.hab?"":l.d.raw)}</q>`, x=`<button type="button" class="li-x" data-lix="${esc(l.id)}" aria-label="${esc(L("ote")+" : "+l.d.raw)}" title="${esc(L("ote"))}">${ckI("trash",16)}</button>`;
  if(l.k==="hab") return `<div class="li-l inc"><div class="li-h"><div>${cite}<p>${client()?(Object.keys(_ordersCache).length||E.lu?L("hab_ko"):t("es_loading")):L("hab_co")}</p></div>${x}</div></div>`;
  if(l.k==="non") return `<div class="li-l inc" data-lil="${esc(l.id)}"><div class="li-h"><div>${cite}<b class="li-et">${L("non")}</b></div>${x}</div>${choixHTML(l,1)}</div>`;
  if(l.k==="choix") return `<div class="li-l inc" data-lil="${esc(l.id)}"><div class="li-h"><div>${cite}<b class="li-et">${L("lequel")}</b></div>${x}</div>${choixHTML(l,1)}</div>`;
  const v=l.v, lab=libelle(v), F=fmts(v), T=!l.rupture&&tierNext(v,l.q), N=notes(l), id=esc(l.id), nm=esc(shortName(v));
  return `<div class="li-l${l.k==="doute"?" inc":""}${l.rupture?" off":""}" data-lil="${id}"><div class="li-p"><a class="ck-th ${artTint(v.family)}" href="${pdHref(v)}" data-pd="${esc(pdKey(v))}" tabindex="-1" aria-hidden="true">${thumbHTML(v)}</a>
    <div class="li-n">${l.d.hab?"":cite}<b>${nm}</b>${F.length?`<select class="li-f" data-lif="${id}" aria-label="${esc(L("format"))} : ${nm}">${F.map(k=>{ const y=fv(v,k.id); return `<option value="${esc(k.id)}" ${k.id===v.packId?"selected":""} ${fmtOut(y)?"disabled":""}>${esc(cap1(fmtLabel(y)))}</option>`; }).join("")}</select>`:lab?`<span>${esc(cap1(lab))}</span>`:""}
      ${N.length?`<small>${N.join(" · ")}</small>`:""}${l.court?`<em>${L("n_reste",{ n:nb(l.reste) })}</em>`:""}${l.rupture?`<em>${t("cat_rupture")}</em>`:""}${T&&(l.reste==null||T.min<=l.reste)?`<small class="bon">${fmtFrom(T)}</small>`:""}</div>
    <div class="li-r">${l.rupture?"":`<div class="rn-q" role="group" aria-label="${t("pd_qty")}"><button type="button" data-liq="${id}|-1" ${l.q<=1?"disabled":""} aria-label="${t("pd_less")} : ${nm}">${ckI("minus",15)}</button><input data-lin="${id}" type="text" inputmode="numeric" maxlength="5" value="${l.q}" aria-label="${t("pd_qty")} : ${nm}"><button type="button" data-liq="${id}|1" ${l.reste!=null&&l.q>=l.reste?"disabled":""} aria-label="${t("pd_more")} : ${nm}">${ckI("plus",15)}</button></div><b class="li-m">${l.mt!=null?money(l.mt):t("cat_price_demand")}</b>`}
      <div class="li-a">${l.k==="doute"?`<button type="button" class="btn sm" data-liok="${id}">${ckI("check",15)}${L("bon")}</button>`:""}<button type="button" class="more" data-lio="${id}" aria-expanded="${E.ouv===l.id}">${L("changer")}</button>${x}</div></div></div>
    ${E.ouv===l.id?choixHTML(l,0):""}</div>`;
}
function resume(A){
  const B=bonnes(A), F=floues(A), tot=B.reduce((s,l)=>s+(l.mt||0),0), non=A.filter(l=>l.k==="non");
  const cta=`<button type="button" class="ck-cta" data-limettre="1" ${B.length?"":"disabled"}>${ckI("cart",18)}${L("mettre")}${B.length?` <span class="ck-num">(${B.length})</span>`:""}</button>`;
  return { cta, tot, B, F, html:`<div class="es-card cv-sum"><h3>${!B.length?L("pret0"):B.length===1?L("pret1"):L("pret",{ n:B.length })}</h3>${F.length?`<p class="li-att">${F.length===1?L("att1"):L("att",{ n:F.length })}</p>`:""}
    <div class="cv-tot"><span>${L("tot")}</span><b>${tot?money(tot):"—"}</b></div>${tot&&B.some(l=>l.mt==null)?`<p class="cv-note">${L("sans")}</p>`:""}<div class="cv-act">${cta}</div>
    <div class="cv-lk"><button type="button" class="more" data-lilien="1">${ckI("share",15)}${L("lien")}</button>${non.length?`<button type="button" class="more" data-lidem="1" ${envoi?"disabled":""}>${ckI("chat",15)}${L("dem")}</button>`:""}</div>${non.length?`<p class="cv-note">${L("dem_p",{ n:non.length })}</p>`:""}</div><p class="cv-foot">${L("pied")}</p>` };
}
const RECO=()=>window.SpeechRecognition||window.webkitSpeechRecognition;
function outilsHTML(){
  if(ecoute) return `<button type="button" class="btn li-mic on" data-limic="0"><i class="li-on" aria-hidden="true"><u></u><u></u><u></u><u></u></i>${L("stop")}</button><p class="li-dit" aria-live="polite">${dit?esc(dit):L("ecoute")+"…"}</p>`;
  return `${RECO()?`<button type="button" class="btn li-mic" data-limic="1">${mic(18)}${L("mic")}</button>`:""}${navigator.clipboard&&navigator.clipboard.readText?`<button type="button" class="btn outline" data-licol="1">${ckI("file",16)}${L("coller")}</button>`:""}${E.txt.trim()?`<button type="button" class="more" data-livider="1">${L("vider")}</button>`:pdList().length?`<button type="button" class="more" data-liex="1">${L("ex")}</button>`:""}`;
}
function vue(){
  charge(); return `<section class="cv li"><div class="wrap"><div class="cv-g"><div class="cv-main"><h1 class="cv-h" id="li-t" tabindex="-1">${L("h")}</h1><p class="lead">${L("p")}</p>
    <div class="li-box"><label for="li-txt" class="li-lab">${L("lab")}</label><textarea id="li-txt" rows="4" maxlength="12000" placeholder="${esc(L("ph"))}" spellcheck="false">${esc(E.txt)}</textarea><div class="li-o" id="li-o">${outilsHTML()}</div></div>
    <p class="li-voix" id="li-voix">${err?"":RECO()?L("voix"):L("clavier")}</p><p class="li-err" id="li-err" role="alert">${err}</p><div id="li-fait" role="status"></div><div id="li-l"></div></div><aside id="cv-side"></aside></div><div id="li-bar"></div></div></section>`;
}
function outils(){ const o=el("li-o"); if(o) o.innerHTML=outilsHTML(); const e=el("li-err"), v=el("li-voix"); if(e) e.textContent=err; if(v) v.textContent=err?"":RECO()?L("voix"):L("clavier"); }
function dessine(){
  const box=el("li-l"); if(!box||view!=="liste") return; const side=el("cv-side"), bar=el("li-bar"), st=ckCatalogState(), F=el("li-fait");
  F.innerHTML=E.fait?`<div class="li-ok">${ckI("check",18)}<b>${E.fait.n===1?L("fait1"):L("fait",{ n:E.fait.n })}</b><button type="button" class="btn sm" data-pdcart="1">${t("pd_see_cart")}</button><button type="button" class="more" data-liannule="1">${L("annuler")}</button></div>`:"";
  const vide=()=>{ side.innerHTML=bar.innerHTML=""; };
  if(!E.txt.trim()){ box.innerHTML=""; return vide(); }
  if(st==="loading"){ box.innerHTML=`<div class="es-sk" role="status" aria-label="${t("es_loading")}"><i></i><i></i><i></i></div>`; return vide(); }
  if(st==="error"){ box.innerHTML=`<div class="card empty"><h3>${t("pd_err")}</h3><p>${t("pd_err2")}</p><button class="btn" data-lirel="1">${t("pd_retry")}</button></div>`; return vide(); }
  const A=lignes(), V=A.filter(l=>l.k!=="cote"), C=A.filter(l=>l.k==="cote"), S=resume(A);
  box.innerHTML=(V.length?`<h2 class="es-h">${L("compris")}</h2><div class="es-card li-list">${V.map(ligneHTML).join("")}</div>`:"")+(C.length?`<h2 class="es-h li-h2">${L("cote")}</h2><p class="li-cp">${L("cote_p")}</p><div class="es-card li-list">${C.map(l=>`<div class="li-l" data-lil="${esc(l.id)}"><div class="li-h"><q class="li-q">${esc(l.d.raw)}</q><button type="button" class="more" data-lio="${esc(l.id)}">${L("ch")}</button></div>${E.ouv===l.id?choixHTML(l,0):""}</div>`).join("")}</div>`:"");
  if(!V.length) return vide();
  side.innerHTML=S.html; bar.innerHTML=`<div class="ck-bar"><div class="ck-bar-l"><span>${S.F.length?(S.F.length===1?L("reste1"):L("reste",{ n:S.F.length })):L("tot")}</span><b>${S.tot?money(S.tot):"—"}</b></div>${S.cta}</div>`;
}
let _dt=null; const bientot=()=>{ clearTimeout(_dt); _dt=setTimeout(dessine,160); };
function pose(txt){ E.txt=txt.slice(0,12000); const a=el("li-txt"); if(a){ a.value=E.txt; taille(a); a.scrollTop=a.scrollHeight; } garde(); outils(); dessine(); }
function taille(a){ a.style.height="auto"; a.style.height=Math.min(340,Math.max(112,a.scrollHeight+2))+"px"; }

/* ----- Voix : une phrase = une ligne. L'écoute reprend d'elle-même entre deux phrases, et s'arrête après un long silence. ----- */
function parle(){
  const C=RECO(); if(!C||ecoute) return; err=""; dit=""; tours=0; ecoute=true; E.fait=null; lance(C); outils(); dessine();
}
function lance(C){
  let eu=false; const r=R=new C(); r.lang={ fr:"fr-FR", en:"en-US", zh:"zh-CN", es:"es-ES" }[lang]||"fr-FR"; r.interimResults=true; r.continuous=false; r.maxAlternatives=1;
  r.onresult=e=>{ if(R!==r) return; let f="", i=""; for(let k=e.resultIndex;k<e.results.length;k++){ const x=e.results[k]; if(x.isFinal) f+=x[0].transcript; else i+=x[0].transcript; }
    dit=i.trim(); if(f.trim()){ eu=true; dit=""; const a=E.txt.replace(/\s+$/,""); pose((a?a+"\n":"")+f.trim()); } else { const d=document.querySelector(".li-dit"); if(d) d.textContent=dit||L("ecoute")+"…"; } };
  r.onerror=e=>{ if(R!==r) return; const c=e.error; if(c==="no-speech"||c==="aborted") return; err=L(c==="not-allowed"||c==="service-not-allowed"?"e_droit":c==="network"?"e_net":"e_mic"); tait(); };
  r.onend=()=>{ if(R!==r||!ecoute) return; tours=eu?0:tours+1; if(tours>=2||view!=="liste"||document.hidden) return tait(); setTimeout(()=>{ if(ecoute&&R===r) lance(C); },120); };
  try{ r.start(); }catch(x){ err=L("e_mic"); tait(); }
}
function tait(){ const r=R; ecoute=false; R=null; if(dit){ const d=dit; dit=""; const a=E.txt.replace(/\s+$/,""); pose((a?a+"\n":"")+d); } if(r) try{ r.abort(); }catch(e){} outils(); }

/* ----- Actions ----- */
function mettre(){
  const A=lignes(), B=bonnes(A); if(!B.length) return; if(client()) cartAdopt();
  const avant=JSON.parse(JSON.stringify(cart)), txt=E.txt, ov=E.ov; let court=false;
  B.forEach(l=>{ const a=pdInCart(l.v); cartPut(l.v,l.q); if(pdInCart(l.v)<a+l.q) court=true; if(l.mien) apprend(l.cle, rootOf(l.v), l.d.u?null:l.v.packId); });
  E.fait={ n:B.length, avant, apres:JSON.stringify(cart), txt, ov }; E.ov={}; E.ouv=null;
  pose(A.filter(l=>!B.includes(l)&&l.k!=="hab").map(l=>l.d.raw).join("\n")); if(court) toast(t("pd_maxed"));
  const f=el("li-fait"); if(f){ f.scrollIntoView({ block:"center" }); const b=f.querySelector("button"); if(b) b.focus({ preventScroll:true }); }
}
function annule(){ const f=E.fait; if(!f) return; if(JSON.stringify(cart)===f.apres){ cart=f.avant; cartSave(); } else return openCart();     // panier modifié depuis : on le montre, on n'efface rien
  E.fait=null; E.ov=f.ov; pose(f.txt); toast(L("annule")); }
function exemple(){
  const F=new Set(), O=[]; for(const p of pdList()){ if(O.length===3) break; if(outP(p)||F.has(p.family)) continue; F.add(p.family); const v=cur(p)||p, n=[3,2,5][O.length], u=fmtWord(libelle(v)).toLowerCase().replace(/[^\p{L}]/gu,""); O.push(n+" "+(/^(carton|colis|paquet|boîte|boite|bidon|flacon|rouleau|lot)$/.test(u)?plur(n,u)+" ":"")+shortName(p).toLowerCase()); }
  pose(O.join("\n"));
}
async function lien(){
  const u=DISTRIVIA_BASE.lien(location.origin+location.pathname+"?liste="+encodeURIComponent(E.txt.trim())); if(u.length>6000) return toast(L("lien_l"));
  if(navigator.share){ try{ await navigator.share({ title:L("nav"), url:u }); return; }catch(e){ if(e&&e.name==="AbortError") return; } }
  try{ await navigator.clipboard.writeText(u); toast(L("lien_ok")); }catch(e){ toast(L("lien_l")); }
}
async function demande(){
  const N=lignes().filter(l=>l.k==="non"); if(!N.length||envoi) return;
  const txt=["Produits de ma liste que je ne trouve pas au catalogue :",...N.map(l=>"• "+l.d.raw)].join("\n");      // lu par l'équipe : en français
  if(!client()){ const w=String(COMPANY.whatsapp||"").replace(/\D/g,""); if(w) window.open("https://wa.me/"+w+"?text="+encodeURIComponent(txt),"_blank","noopener"); else go("contact"); return; }
  envoi=true; dessine();
  try{ await threadPush({ from:"client", text:txt, date:nowISO() }); N.forEach(l=>{ E.ov[l.id]=Object.assign({},E.ov[l.id],{ off:1 }); }); toast(L("dem_ok")); }
  catch(e){ console.warn("demande:",e); PANNES.noter(e,"envoi","Demande depuis la liste"); toast(L("dem_ko")); }
  envoi=false; dessine();
}
const ov=(id,x)=>{ E.ov[id]=Object.assign({},E.ov[id],x); };
function sel(s){ const f=[...document.querySelectorAll(s)].find(x=>!x.disabled&&x.offsetParent); if(f) f.focus({ preventScroll:true }); }
const dans=(a,v)=>`[data-${a}="${CSS.escape(v)}"]`;
document.addEventListener("click", async e=>{
  const x=e.target.closest&&e.target.closest("[data-li],[data-limic],[data-licol],[data-livider],[data-liex],[data-lip],[data-lio],[data-lix],[data-liok],[data-liq],[data-limettre],[data-liannule],[data-lilien],[data-lidem],[data-lirel]"); if(!x||x.disabled) return; const d=x.dataset;
  if(d.li!==undefined) return ouvrir(d.li); if(view!=="liste"||!E) return;
  if(d.limic) return d.limic==="1"?parle():tait();
  if(d.licol){ let s=""; try{ s=await navigator.clipboard.readText(); }catch(z){} if(!s.trim()){ toast(L("e_coller")); el("li-txt").focus(); return; } const a=E.txt.replace(/\s+$/,""); E.fait=null; return pose((a?a+"\n":"")+s.trim()); }
  if(d.livider){ if(ecoute){ dit=""; tait(); } E.ov={}; E.ouv=null; E.fait=null; pose(""); el("li-txt").focus(); return; }
  if(d.liex) return exemple();
  if(d.lirel){ catalogError=false; dessine(); ckRefreshCatalog(true).then(dessine); return; }
  if(d.limettre) return mettre(); if(d.liannule) return annule(); if(d.lilien) return lien(); if(d.lidem) return demande();
  if(d.lip){ const l=lignes().find(l=>l.id===d.lip), p=pdFind(d.lik); if(l&&p){ ov(l.id,{ id:d.lik, pack:undefined, ok:1, q:undefined }); apprend(l.cle,p); } E.ouv=null; E.cher=""; dessine(); sel(dans("lio",d.lip)); return; }
  if(d.lio){ E.ouv=E.ouv===d.lio?null:d.lio; E.cher=""; dessine(); sel(E.ouv?dans("lis",d.lio):dans("lio",d.lio)); return; }
  if(d.lix){ ov(d.lix,{ off:1 }); dessine(); sel("[data-lix]"); return; }
  if(d.liok){ ov(d.liok,{ ok:1 }); dessine(); sel(dans("lin",d.liok)); return; }
  if(d.liq){ const i=d.liq.lastIndexOf("|"), id=d.liq.slice(0,i), l=lignes().find(l=>l.id===id); if(l){ ov(id,{ q:Math.max(1,l.q+ +d.liq.slice(i+1)) }); dessine(); sel(dans("liq",d.liq)); } }
});
document.addEventListener("input", e=>{ if(view!=="liste"||!E) return; const x=e.target;
  if(x.id==="li-txt"){ const v=!!E.txt.trim(); E.txt=x.value; E.fait=null; taille(x); garde(); if(v!==!!E.txt.trim()) outils(); bientot(); }
  else if(x.dataset.lis!=null){ E.cher=x.value; clearTimeout(_dt); _dt=setTimeout(()=>{ const i=x.selectionStart; dessine(); const n=document.querySelector("[data-lis]"); if(n){ n.focus({ preventScroll:true }); try{ n.setSelectionRange(i,i); }catch(z){} } },160); } });
document.addEventListener("change", e=>{ if(view!=="liste"||!E) return; const x=e.target, d=x.dataset||{};
  if(d.lif!=null){ ov(d.lif,{ pack:x.value, ok:1, q:undefined }); const l=lignes().find(l=>l.id===d.lif); if(l&&!l.d.u) apprend(l.cle,rootOf(l.v),x.value); dessine(); sel(dans("lif",d.lif)); }
  if(d.lin!=null){ const n=/^\s*\d+\s*$/.test(x.value)?Math.min(CK_MAX,+x.value):0; if(n>0) ov(d.lin,{ q:n }); setTimeout(()=>{ if(!(document.activeElement&&document.activeElement.dataset.lin!=null)) dessine(); },250); } });
document.addEventListener("keydown", e=>{ if(e.key==="Enter"&&e.target.dataset&&e.target.dataset.lin!=null) e.target.blur(); if(e.key==="Escape"&&ecoute) tait(); });
document.addEventListener("visibilitychange", ()=>{ if(document.hidden&&ecoute) tait(); });

/* ----- Ouverture, adresse, retour ----- */
function ouvrir(txt){
  if(view!=="liste") retour={ view, scroll:window.scrollY }; if(view==="product") pdLeave(); charge(); E.fait=null; if(txt) recoit(txt); view="liste";
  try{ history.pushState({ li:1 }, "", "?liste=1"); }catch(e){} render(); const h=el("li-t"); if(h) h.focus({ preventScroll:true }); sync();
}
function recoit(txt){ const s=String(txt).slice(0,12000).trim(), a=E.txt.trim(); if(s&&!a.includes(s)) E.txt=(a?a+"\n":"")+s; garde(); }
/* Lecture de l'adresse : vrai si elle parle de la liste. Le texte reçu est rangé dans la liste, puis retiré de l'adresse : recharger ne le double pas. */
function depuisUrl(){ let u; try{ u=new URLSearchParams(location.search); }catch(e){ return false; } if(!u.has("liste")) return false; const s=u.get("liste")||""; charge(); if(s&&s!=="1"){ recoit(s); try{ history.replaceState(history.state,"","?liste=1"); }catch(e){} } return true; }
function pop(){
  if(/[?&]liste=/.test(location.search)){ depuisUrl(); view="liste"; render(); sync(); return true; } if(view!=="liste") return false; quitte(1);
  const f=retour||{ view:"home", scroll:0 }; retour=null; view=/-auth$/.test(f.view)&&session?session.kind:f.view==="liste"?"home":f.view; render(); window.scrollTo(0,f.scroll||0); return true;
}
function quitte(garde){ if(ecoute){ dit=""; tait(); } if(!garde) try{ history.replaceState(null,"",location.pathname); }catch(e){} }
function lie(){ const a=el("li-txt"); if(a) taille(a); dessine(); }
function sync(){
  if(session&&client()&&CONFIGURED&&!myPricingTried) loadMyPricing().then(()=>dessine()); ckRefreshCatalog().then(()=>{ if(!tape()) dessine(); });
  if(client()){ loadClientProfileDoc().then(()=>{ fusionne(); if(!tape()) dessine(); }).catch(()=>{}); if(!Object.keys(_ordersCache).length) loadClientSnapshot().catch(()=>{}).then(()=>{ if(E) E.lu=1; if(!tape()) dessine(); }); else E.lu=1; }
}
const tape=()=>{ const d=document.activeElement&&document.activeElement.dataset; return !!(d&&(d.lin!=null||d.lis!=null)); };
/* Entrée : sous la recherche de l'accueil, au catalogue, et dans un panier vide */
const entree=c=>`<button type="button" class="li-in${c?" "+c:""}" data-li="">${mic(17)}<span>${L("entree")}</span></button>`;
return { vue, lie, ouvrir, pop, quitte, depuisUrl, entree, titre:()=>L("nav"), sync, retour:()=>!!retour, oublie:()=>{ if(ecoute){ dit=""; tait(); } E=null; mots=null; motsDe=null; retour=null; } };
})();
