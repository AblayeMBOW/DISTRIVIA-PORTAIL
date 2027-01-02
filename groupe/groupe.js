/* ============================================================
   COMMANDE GROUPÉE DE QUARTIER (02/01/2027) : des voisins commandent ensemble et débloquent le prix de gros.
   Adresse : ?groupe=<code>. Deux documents :
   - portal_groupes/{code} : ce que voient ceux qui ont le lien. { code, n:nom, lieu, par:uid, created, updated, fin:ms, st, v:version des règles,
     m:{ uid:{ n:nom affiché, v:montant au prix catalogue, c:nombre de produits } } } ; après la clôture, Gestion ajoute { r:remise, total, nb }.
   - portal_groupes_parts/{code_uid} : la part d'un client, lisible par lui et par l'équipe seulement (produits, téléphone, note).
   Jusqu'à l'heure de fin, chacun modifie ou retire sa part (règles Firestore v2.6). Ensuite Gestion recompte tout et crée les commandes.
   Réglages publiés par Gestion : catalog.groupes = { on, v, R:{ version:{ pal, min } }, inc, jours, non:[produits hors remise] }. on:false : plus de nouveau groupe, ceux en cours vont au bout.
   ============================================================ */
const GRP=(function(){
"use strict";
/* [français, anglais, chinois, espagnol] */
const T={
  nav:["Commande groupée","Group order","拼单","Pedido en grupo"],
  seul:["Commander avec mes voisins","Order with my neighbours","与邻居拼单","Pedir con mis vecinos"],
  seul_p:["Jusqu'à −{r} % à plusieurs","Up to −{r}% together","多人拼单最高优惠 {r}%","Hasta −{r} % en grupo"],
  c_h:["Créer un groupe","Start a group","创建拼单","Crear un grupo"],
  c_p:["Votre panier devient la première part. Vous envoyez ensuite le lien à vos voisins.","Your cart becomes the first share. You then send the link to your neighbours.","您的购物车将成为第一份，随后把链接发给邻居。","Su carrito será la primera parte. Después envía el enlace a sus vecinos."],
  c_n:["Nom du groupe","Group name","拼单名称","Nombre del grupo"], c_nd:["Groupe {n}","{n}'s group","{n} 的拼单","Grupo de {n}"],
  c_l:["Point de livraison commun","Shared delivery point","共同送货地点","Punto de entrega común"], c_lp:["Quartier, rue, repère","Area, street, landmark","街区、街道、地标","Barrio, calle, referencia"],
  c_lv:["Visible par toute personne qui a le lien.","Visible to anyone with the link.","任何拥有链接的人均可看到。","Visible para quien tenga el enlace."],
  c_f:["Fin des commandes","Orders close","截止时间","Cierre de pedidos"],
  nom:["Votre nom dans le groupe","Your name in the group","您在拼单中的名称","Su nombre en el grupo"], nom_p:["Vos voisins voient ce nom et le montant que vous ajoutez, jamais vos produits ni vos prix.","Your neighbours see this name and the amount you add, never your products or prices.","邻居只会看到此名称和您加入的金额，看不到您的产品和价格。","Sus vecinos ven este nombre y el importe que añade, nunca sus productos ni sus precios."],
  tel:["Téléphone","Phone","电话","Teléfono"], note:["Consigne pour DISTRIVIA (facultatif)","Note for DISTRIVIA (optional)","给 DISTRIVIA 的备注（可选）","Nota para DISTRIVIA (opcional)"],
  inc:["Si le groupe n'atteint aucun palier","If the group reaches no level","如果拼单未达到任何档位","Si el grupo no alcanza ningún nivel"],
  inc_a:["Annuler ma part","Cancel my share","取消我的部分","Anular mi parte"], inc_g:["Garder ma commande à mon prix habituel","Keep my order at my usual price","按我的常规价格保留订单","Mantener mi pedido a mi precio habitual"],
  inc_fa:["Si le groupe n'atteint aucun palier, votre part est annulée.","If the group reaches no level, your share is cancelled.","如果拼单未达到任何档位，您的部分将被取消。","Si el grupo no alcanza ningún nivel, su parte se anula."], inc_fg:["Si le groupe n'atteint aucun palier, votre commande reste à votre prix habituel.","If the group reaches no level, your order stays at your usual price.","如果拼单未达到任何档位，您的订单按常规价格保留。","Si el grupo no alcanza ningún nivel, su pedido se mantiene a su precio habitual."],
  c_ok:["Créer le groupe","Create the group","创建拼单","Crear el grupo"], j_h:["Votre part du groupe","Your share of the group","您的拼单部分","Su parte del grupo"], j_ok:["Confirmer ma part","Confirm my share","确认我的部分","Confirmar mi parte"],
  env:["Envoi…","Sending…","发送中…","Enviando…"], obl:["Remplissez le nom, le point de livraison et le téléphone.","Fill in the name, delivery point and phone.","请填写名称、送货地点和电话。","Indique el nombre, el punto de entrega y el teléfono."], obl2:["Indiquez votre nom et votre téléphone.","Enter your name and phone.","请填写您的名称和电话。","Indique su nombre y su teléfono."],
  e_ko:["L'envoi n'a pas abouti. Votre panier est conservé, vous pouvez réessayer.","Sending failed. Your cart is kept, you can try again.","发送失败，购物车已保留，您可以重试。","No se pudo enviar. Su carrito se conserva, puede reintentarlo."], e_fin:["Ce groupe est terminé. Votre panier est conservé.","This group has closed. Your cart is kept.","该拼单已结束，您的购物车已保留。","Este grupo ha terminado. Su carrito se conserva."], e_plein:["Ce groupe est complet. Créez le vôtre avec vos voisins.","This group is full. Start your own with your neighbours.","该拼单已满，请与邻居另建拼单。","Este grupo está completo. Cree el suyo con sus vecinos."], e_hors:["Vous êtes hors connexion.","You are offline.","您已离线。","Está sin conexión."], e_stock:["Le stock a changé. Vérifiez les articles signalés.","Stock has changed. Check the flagged items.","库存已变化，请检查标记的商品。","Las existencias han cambiado. Revise los artículos señalados."],
  enc:["Encore {x} et tout le groupe passe à −{r} %","{x} more and the whole group gets −{r}%","再加 {x}，全组享受 {r}% 优惠","Faltan {x} para que todo el grupo pase a −{r} %"],
  enc_n:["Encore {n} participants pour débloquer −{r} %","{n} more participants to unlock −{r}%","还需 {n} 位参与者即可享受 {r}% 优惠","Faltan {n} participantes para desbloquear −{r} %"], enc_n1:["Encore 1 participant pour débloquer −{r} %","1 more participant to unlock −{r}%","还需 1 位参与者即可享受 {r}% 优惠","Falta 1 participante para desbloquear −{r} %"],
  max:["Palier maximum atteint : −{r} % pour tout le groupe","Top level reached: −{r}% for the whole group","已达最高档位：全组优惠 {r}%","Nivel máximo alcanzado: −{r} % para todo el grupo"],
  act:["−{r} % déjà débloqué","−{r}% already unlocked","已解锁 {r}% 优惠","−{r} % ya desbloqueado"], tot:["Total du groupe, au prix catalogue","Group total, at catalogue prices","拼单总额（目录价）","Total del grupo, a precio de catálogo"], des:["dès {m}","from {m}","满 {m}","desde {m}"],
  fin:["Fin {d}","Closes {d}","截止 {d}","Cierra {d}"], r_j:["encore {j} j {h} h","{j} d {h} h left","剩余 {j} 天 {h} 小时","quedan {j} d {h} h"], r_h:["encore {h} h {m} min","{h} h {m} min left","剩余 {h} 小时 {m} 分钟","quedan {h} h {m} min"],
  liv:["Livraison possible dès le {d}","Delivery possible from {d}","最早可于 {d} 送货","Entrega posible desde el {d}"],
  part:["Participants","Participants","参与者","Participantes"], vous:["Vous","You","您","Usted"], ajoute:["Ajoute {x}","Adds {x}","加入 {x}","Añade {x}"], place:["Place libre pour un voisin","Spot open for a neighbour","邻居可加入的空位","Sitio libre para un vecino"],
  ma:["Ma part","My share","我的部分","Mi parte"], m_n:["À votre prix habituel","At your usual price","按您的常规价格","A su precio habitual"], m_g:["Avec le groupe","With the group","拼单价","Con el grupo"], m_e:["Vous économisez {x}","You save {x}","您节省 {x}","Ahorra {x}"], m_s:["Au palier suivant, vous économiserez {x}.","At the next level you will save {x}.","达到下一档位可节省 {x}。","En el siguiente nivel ahorrará {x}."], m_0:["Votre prix habituel est déjà plus bas que celui du groupe : vous le gardez.","Your usual price is already lower than the group's: you keep it.","您的常规价格已低于拼单价，将继续适用。","Su precio habitual ya es más bajo que el del grupo: lo conserva."], m_no:["hors remise de groupe","no group discount","不参与拼单优惠","sin descuento de grupo"], m_np:["Prix sur demande","Price on request","价格需询问","Precio a consultar"],
  mod:["Modifier mes produits","Change my products","修改我的产品","Cambiar mis productos"], qui:["Quitter le groupe","Leave the group","退出拼单","Salir del grupo"], qui_q:["Quitter ce groupe ?","Leave this group?","退出此拼单？","¿Salir de este grupo?"], qui_p:["Votre part est retirée du total. Vos produits reviennent dans votre panier.","Your share is taken off the total. Your products return to your cart.","您的部分将从总额中扣除，产品将回到购物车。","Su parte se resta del total. Sus productos vuelven a su carrito."], qui_ok:["Vous avez quitté le groupe","You have left the group","您已退出拼单","Ha salido del grupo"],
  mod_q:["Remplacer votre panier ?","Replace your cart?","替换购物车？","¿Sustituir su carrito?"], mod_p:["Votre panier contient d'autres produits. Ils seront remplacés par ceux de votre part.","Your cart holds other products. They will be replaced by those in your share.","购物车中有其他产品，将被您的拼单产品替换。","Su carrito tiene otros productos. Se sustituirán por los de su parte."], mod_ok:["Remplacer","Replace","替换","Sustituir"],
  inv:["Inviter mes voisins","Invite my neighbours","邀请邻居","Invitar a mis vecinos"], inv_p:["Plus vous êtes nombreux, plus le prix baisse pour tous.","The more you are, the lower the price for everyone.","人越多，大家的价格越低。","Cuantos más sean, más baja el precio para todos."], wa:["Envoyer sur WhatsApp","Send on WhatsApp","通过 WhatsApp 发送","Enviar por WhatsApp"], cop:["Copier le lien","Copy the link","复制链接","Copiar el enlace"],
  msg:["On commande ensemble chez DISTRIVIA : « {n} ». À plusieurs, on passe au prix de gros, jusqu'à −{r} %. Ajoutez vos produits avant {d} :","We are ordering together from DISTRIVIA: “{n}”. Together we get wholesale prices, up to −{r}%. Add your products before {d}:","我们一起向 DISTRIVIA 拼单：“{n}”。多人享批发价，最高优惠 {r}%。请在 {d} 前加入：","Pedimos juntos en DISTRIVIA: «{n}». En grupo pasamos a precio mayorista, hasta −{r} %. Añada sus productos antes de {d}:"],
  rej:["Rejoindre le groupe","Join the group","加入拼单","Unirse al grupo"], rej_p:["Choisissez vos produits. Vous commandez et payez seulement votre part.","Choose your products. You order and pay only for your share.","选择您的产品，您只需订购并支付自己的部分。","Elija sus productos. Solo pide y paga su parte."], rej_c:["Ajouter mon panier","Add my cart","加入我的购物车","Añadir mi carrito"], rej_v:["Choisir mes produits","Choose my products","选择产品","Elegir mis productos"],
  cib:["Vous préparez votre part pour « {n} »","You are preparing your share for “{n}”","您正在为“{n}”准备您的部分","Prepara su parte para «{n}»"], cib_v:["Voir le groupe","See the group","查看拼单","Ver el grupo"], cib_x:["Commander seul","Order alone","单独下单","Pedir solo"], cib_ok:["Ajouter au groupe","Add to the group","加入拼单","Añadir al grupo"], cib_m:["Mettre à jour ma part","Update my share","更新我的部分","Actualizar mi parte"], cib_t:["Avec votre panier, le groupe atteint {x}","With your cart, the group reaches {x}","加上您的购物车，拼单达到 {x}","Con su carrito, el grupo alcanza {x}"], cib_l:["Livraison au point commun : {l}","Delivery to the shared point: {l}","送至共同地点：{l}","Entrega en el punto común: {l}"],
  s_att:["Commandes terminées","Orders closed","下单已结束","Pedidos cerrados"], s_att_p:["DISTRIVIA vérifie les stocks et confirme les commandes. Le résultat s'affichera ici.","DISTRIVIA is checking stock and confirming orders. The result will appear here.","DISTRIVIA 正在核对库存并确认订单，结果将显示在此。","DISTRIVIA comprueba las existencias y confirma los pedidos. El resultado aparecerá aquí."],
  s_ok:["Pari gagné : −{r} % pour tout le groupe","You did it: −{r}% for the whole group","拼单成功：全组优惠 {r}%","Lo lograron: −{r} % para todo el grupo"], s_ok_p:["Les commandes sont créées. Suivez la vôtre dans Mes commandes.","The orders have been created. Follow yours in My orders.","订单已创建，请在我的订单中查看。","Los pedidos están creados. Siga el suyo en Mis pedidos."], s_ko:["Le groupe n'a pas atteint de palier","The group did not reach a level","拼单未达到档位","El grupo no alcanzó ningún nivel"], s_ko_g:["Votre commande est gardée à votre prix habituel.","Your order is kept at your usual price.","您的订单按常规价格保留。","Su pedido se mantiene a su precio habitual."], s_ko_a:["Votre part est annulée, comme vous l'aviez choisi. Rien n'est à payer.","Your share is cancelled, as you chose. Nothing to pay.","按您的选择，您的部分已取消，无需付款。","Su parte se anula, como eligió. No hay nada que pagar."], s_ko_v:["Chaque participant a été prévenu dans son espace.","Each participant has been told in their account.","每位参与者已在其账户中收到通知。","Cada participante ha sido avisado en su espacio."],
  s_x:["Groupe annulé par DISTRIVIA","Group cancelled by DISTRIVIA","拼单已被 DISTRIVIA 取消","Grupo anulado por DISTRIVIA"], s_x_p:["Aucune commande n'a été créée.","No order was created.","未创建任何订单。","No se ha creado ningún pedido."], cmd:["Voir mes commandes","See my orders","查看我的订单","Ver mis pedidos"],
  abs:["Groupe introuvable","Group not found","未找到拼单","Grupo no encontrado"], abs_p:["Vérifiez le lien reçu, ou demandez-le à nouveau à votre voisin.","Check the link you received, or ask your neighbour for it again.","请检查收到的链接，或再次向邻居索取。","Compruebe el enlace recibido o pídalo de nuevo a su vecino."], lire:["Le groupe ne peut pas être affiché pour le moment.","The group cannot be shown right now.","暂时无法显示拼单。","El grupo no se puede mostrar en este momento."], again:["Réessayer","Try again","重试","Reintentar"],
  mes:["Mes groupes","My groups","我的拼单","Mis grupos"], ouv:["Ouvrir","Open","打开","Abrir"], n_p:["{n} participants","{n} participants","{n} 位参与者","{n} participantes"], n_p1:["1 participant","1 participant","1 位参与者","1 participante"], cree:["Groupe créé. Envoyez le lien à vos voisins.","Group created. Send the link to your neighbours.","拼单已创建，请把链接发给邻居。","Grupo creado. Envíe el enlace a sus vecinos."], pris:["Votre part est enregistrée","Your share is saved","您的部分已保存","Su parte está guardada"], copie:["Lien copié","Link copied","链接已复制","Enlace copiado"],
  rgl:["Une seule livraison, au point commun. Chacun règle sa part à DISTRIVIA.","One delivery, to the shared point. Everyone pays DISTRIVIA for their own share.","一次送货至共同地点，各自向 DISTRIVIA 付款。","Una sola entrega, en el punto común. Cada uno paga su parte a DISTRIVIA."]
};
const I={ fr:0, en:1, zh:2, es:3 }, L=(k,v)=>Object.keys(v||{}).reduce((s,x)=>s.split("{"+x+"}").join(v[x]), T[k][I[lang]||0]);
const COL="portal_groupes", PARTS="portal_groupes_parts", MAX=40, lis=k=>{ try{ return JSON.parse(localStorage.getItem(k)||"null"); }catch(e){ return null; } }, ecris=(k,v)=>{ try{ v==null?localStorage.removeItem(k):localStorage.setItem(k,JSON.stringify(v)); }catch(e){} };
let P=lis("distrivia-portail-groupes"), code="", G=null, etat="", part, stop=null, retour=null, F=null, tic=null, miennes=[], cib=lis("dv-groupe");
const client=()=>!!session&&session.kind==="client", uidC=()=>client()?session.id:"", actif=()=>!!(P&&P.on&&P.R&&P.R[P.v]&&CONFIGURED);
const regle=g=>P&&P.R&&(P.R[g.v]||P.R[P.v])||{ pal:[], min:1 }, rMax=R=>GROUPES.paliers(R).reduce((a,p)=>Math.max(a,+p.r),0), exclu=id=>!!(P&&Array.isArray(P.non)&&P.non.some(x=>String(x)===String(id)));
const fini=g=>g.st!=="ouvert"||Date.now()>=g.fin, membres=g=>Object.entries(g.m||{}), nbM=g=>membres(g).length;
const quand=ms=>new Date(ms).toLocaleString(ES_LOC[lang]||"fr-FR",{ weekday:"long", day:"numeric", month:"long", hour:"2-digit", minute:"2-digit" });
const resteT=ms=>{ const m=Math.max(0,Math.floor((ms-Date.now())/6e4)), h=Math.floor(m/60); return h>=24?L("r_j",{ j:Math.floor(h/24), h:h%24 }):L("r_h",{ h, m:m%60 }); };
const adresse=c=>DISTRIVIA_BASE.lien(location.origin+location.pathname+"?groupe="+c);
function regler(x){ P=x===undefined?undefined:x||null; ecris("distrivia-portail-groupes",P||null); if(view==="groupe") dessine(); }

/* ----- Montants d'une liste de lignes { v:produit dans son format, q } ----- */
function compte(A, r){
  let cat=0, normal=0, groupe=0, sans=0; A.forEach(({ v, q })=>{ const pu=v?unitPriceFor(v,q):null; if(v&&+v.price>0) cat+=Math.round(v.price*q); if(pu==null){ sans++; return; } normal+=pu*q; groupe+=(r&&+v.price>0&&!exclu(v.id)?Math.min(pu,GROUPES.prix(v.price,r)):pu)*q; });
  return { cat, normal:Math.round(normal), groupe:Math.round(groupe), sans };
}
const duPanier=()=>cart.map(l=>({ v:lineV(l), q:l.qty })), deMaPart=()=>((part&&part.items)||[]).map(i=>({ v:rnProd(i), q:+i.qty||1, i }));
/* le groupe tel qu'il serait avec le panier actuel à la place de ma part */
function projette(g){ const u=uidC(), moi=+((g.m||{})[u]||{}).v||0, total=GROUPES.somme(g.m)-moi+compte(duPanier(),0).cat, n=nbM(g)+((g.m||{})[u]?0:1); return { total, n, r:GROUPES.remise(regle(g),total,n) }; }

/* ----- Page du groupe ----- */
function phrase(g, total, n){
  const R=regle(g), at=GROUPES.montant(R,total), nx=GROUPES.suivant(R,total), manque=Math.max(0,(+R.min||1)-n);
  if(at&&manque) return manque===1?L("enc_n1",{ r:at.r }):L("enc_n",{ n:manque, r:at.r });
  return nx?L("enc",{ x:money(nx.m-total), r:nx.r }):at?L("max",{ r:at.r }):"";
}
function rue(g, r){
  if(!window.SCENES) return ""; const n=nbM(g), min=+regle(g).min||1, N=Math.min(6,Math.max(n+(fini(g)?0:1),min)), w=N*138+300;
  return SCENES.svg("gq-rue",w,150,Array.from({ length:N },(_,i)=>i<n?SCENES.boutique(i*138+6,140):`<rect x="${i*138+10}" y="52" width="120" height="86" rx="4" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="2" stroke-dasharray="7 7"/>`).join("")+SCENES.fourgon(N*138+36,140,240,g.st==="clos"&&r>0),' preserveAspectRatio="xMidYMax meet"');
}
function jauge(g){
  const R=regle(g), A=GROUPES.paliers(R), total=GROUPES.somme(g.m), r=g.st==="clos"?+g.r||0:GROUPES.remise(R,total,nbM(g)), max=A.length?A[A.length-1].m:1, pc=x=>Math.min(100,x/max*100);
  return `<div class="es-card gq-j"><p class="gq-ph" aria-live="polite">${fini(g)?"":esc(phrase(g,total,nbM(g)))}</p>
    <div class="gq-b" role="img" aria-label="${esc(L("tot")+" : "+money(total))}"><i style="width:${pc(total)}%"></i>${A.slice(0,-1).map(p=>`<u style="left:${pc(p.m)}%"></u>`).join("")}</div>
    <ol class="gq-p">${A.map(p=>`<li class="${total>=p.m?"on":""}"><b>−${p.r} %</b><span>${L("des",{ m:money(p.m) })}</span></li>`).join("")}</ol>
    <p class="gq-t"><span>${L("tot")}</span><b class="ck-num">${money(total)}</b></p>${r&&!fini(g)?`<p class="gq-ok">${ckI("check",16)}${L("act",{ r })}</p>`:""}</div>`;
}
function gens(g){
  const u=uidC(), min=+regle(g).min||1, M=membres(g).sort((a,b)=>(b[0]===u)-(a[0]===u)||(a[1].at||0)-(b[1].at||0)), libre=fini(g)?0:Math.max(1,min-M.length);
  return `<div class="es-card"><h3>${L("part")} <span class="ck-muted">(${M.length})</span></h3><ul class="gq-g">${M.map(([k,x])=>`<li><i aria-hidden="true" data-i="${esc((x.n||"?").trim().charAt(0).toUpperCase())}"></i><span>${esc(x.n||"")}${k===u?` <em>${L("vous")}</em>`:""}</span><b class="ck-num">${L("ajoute",{ x:money(+x.v||0) })}</b></li>`).join("")}${Array.from({ length:M.length>=MAX?0:libre },()=>`<li class="libre"><i aria-hidden="true"></i><span>${L("place")}</span></li>`).join("")}</ul></div>`;
}
function maPart(g){
  const A=deMaPart(), total=GROUPES.somme(g.m), n=nbM(g), R=regle(g), r=g.st==="clos"?+g.r||0:GROUPES.remise(R,total,n), c=compte(A,r), nx=GROUPES.suivant(R,total), at=GROUPES.montant(R,total), cible=at&&!r?at.r:nx?nx.r:0, e=c.normal-c.groupe, e2=cible?c.normal-compte(A,cible).groupe:0;
  return `<div class="es-card gq-m"><h3>${L("ma")}</h3><ul>${A.map(({ v, q, i })=>`<li><span>${esc(v?fullName(v):i.name)}${v&&exclu(v.id)?`<small>${L("m_no")}</small>`:v&&unitPriceFor(v,q)==null?`<small>${L("m_np")}</small>`:""}</span><b class="ck-num">${nb(q)}</b></li>`).join("")}</ul>
    <p class="gq-l"><span>${L("m_n")}</span><span class="ck-num${e>0?" barre":""}">${money(c.normal)}</span></p>${e>0?`<p class="gq-l fort"><span>${L("m_g")}</span><b class="ck-num">${money(c.groupe)}</b></p><p class="gq-ok">${L("m_e",{ x:money(e) })}</p>`:r&&c.normal?`<p class="es-note">${L("m_0")}</p>`:""}
    ${!fini(g)&&e2>e?`<p class="es-note">${L("m_s",{ x:money(e2) })}</p>`:""}${fini(g)?"":`<p class="es-note">${L((P&&P.inc&&P.inc!=="choix"?P.inc:part.inc)==="garder"?"inc_fg":"inc_fa")}</p><div class="es-act"><button class="btn outline" data-gq="modifier">${L("mod")}</button><button class="more" data-gq="quitter">${L("qui")}</button></div>`}</div>`;
}
function partage(g){ return `<div class="es-card gq-s"><h3>${L("inv")}</h3><p class="es-note">${L("inv_p")}</p><div class="es-act"><a class="btn" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(message(g))}">${ckI("chat",17)}${L("wa")}</a><button class="btn outline" data-gq="copier">${L("cop")}</button></div></div>`; }
const message=g=>L("msg",{ n:g.n, r:rMax(regle(g)), d:quand(g.fin) })+"\n"+adresse(g.code);
function rejoindre(g){ const plein=nbM(g)>=MAX; return `<div class="es-card gq-r"><h3>${L("rej")}</h3><p class="es-note">${plein?L("e_plein"):L("rej_p")}</p>${plein?"":`<div class="es-act">${cart.length?`<button class="ck-cta" data-gq="mon-panier">${ckI("cart",18)}${L("rej_c")}</button>`:""}<button class="${cart.length?"ck-cta2":"ck-cta"}" data-gq="choisir">${L("rej_v")}</button></div>`}</div>`; }
function resultat(g){
  const la=part&&part.status!=="retire", B=(h,p,x,c)=>`<div class="es-card gq-e ${c||""}"><h3>${h}</h3><p>${p}</p>${x||""}</div>`, cmd=la&&part.status==="accepted"?`<div class="es-act"><button class="btn" data-gq="commandes">${L("cmd")}</button></div>`:"";
  if(g.st==="annule") return B(L("s_x"),L("s_x_p")); if(g.st==="clos") return +g.r>0?B(L("s_ok",{ r:g.r }),L("s_ok_p"),cmd,"ok"):B(L("s_ko"),!la?L("s_ko_v"):part.status==="accepted"?L("s_ko_g"):L("s_ko_a"),cmd);
  return B(L("s_att"),L("s_att_p"));
}
function corps(){
  if(etat==="abs") return `<div class="card empty"><h1 class="gq-h" id="gq-t" tabindex="-1">${L("abs")}</h1><p>${L("abs_p")}</p><button class="btn" onclick="go('catalog')">${t("nav_catalog")}</button></div>`;
  if(etat==="ko") return `<div class="card empty"><p>${L("lire")}</p><button class="btn" data-gq="relire">${L("again")}</button></div>`;
  if(!G) return `<div class="es-sk" role="status" aria-label="${t("es_loading")}"><i></i><i></i><i></i></div>`;
  const g=G, c=DECO.ciel(), F=fini(g), r=g.st==="clos"?+g.r||0:GROUPES.remise(regle(g),GROUPES.somme(g.m),nbM(g)), dedans=part&&part.status!=="retire"&&(g.m||{})[uidC()], z=!F&&passages&&PASSAGES.zone(passages,g.lieu), d=z?PASSAGES.prochain(passages,z,new Date(g.fin)):"";
  return `<div class="gq-c" style="${c.st}">${c.h}<div class="gq-x"><h1 class="gq-h" id="gq-t" tabindex="-1">${esc(g.n)}</h1><p>${ckI("truck",16)}<span>${esc(g.lieu)}</span></p>${F?"":`<p>${ckI("cal",16)}<span>${L("fin",{ d:esc(quand(g.fin)) })} · <b id="gq-r">${resteT(g.fin)}</b></span></p>`}</div>${rue(g,r)}<i class="lg-sol"></i></div>
    <div class="cv-g gq-gr"><div class="gq-col">${F?resultat(g):""}${jauge(g)}${gens(g)}</div><aside class="gq-col">${!F&&!dedans?rejoindre(g):""}${dedans?maPart(g):""}${!F&&nbM(g)<MAX?partage(g):""}<p class="es-note">${L("rgl")}${d?" "+L("liv",{ d:frD(d) })+".":""}</p></aside></div>`;
}
const vue=()=>`<section class="gq"><div class="wrap" id="gq-root">${corps()}</div></section>`;
function dessine(){ const x=el("gq-root"); if(!x||view!=="groupe") return; const a=document.activeElement, k=a&&a.dataset&&a.dataset.gq, t=a&&a.id==="gq-t"; x.innerHTML=corps(); const n=t?el("gq-t"):k&&x.querySelector(`[data-gq="${k}"]`); if(n) n.focus({ preventScroll:true }); }

/* ----- Lecture en direct ----- */
function lache(){ if(stop){ stop(); stop=null; } clearInterval(tic); tic=null; }
async function ecoute(){
  const c=code; lache(); if(!CONFIGURED){ etat="ko"; return dessine(); }
  try{ await fbReady(); if(c!==code||view!=="groupe") return;
    stop=fdb.collection(COL).doc(c).onSnapshot(s=>{ if(c!==code) return; if(!s.exists){ if(s.metadata&&s.metadata.fromCache) return; G=null; etat="abs"; } else { const av=G&&G.st; G=s.data(); etat=""; if(av&&av!==G.st) lirePart(); } dessine(); }, e=>{ console.warn("groupe:",e); if(!G){ etat="ko"; dessine(); } });
    tic=setInterval(()=>{ if(view!=="groupe") return lache(); const r=el("gq-r"); if(!r||!G) return; if(fini(G)) dessine(); else r.textContent=resteT(G.fin); },20000);
    lirePart(); if(client()&&!myPricingTried) loadMyPricing().then(dessine); ckRefreshCatalog().then(dessine);
  }catch(e){ etat="ko"; dessine(); }
}
async function lirePart(){ const c=code; await charger(true); if(c===code){ part=miennes.find(p=>p.g===c); dessine(); } }
/* Mes parts : lues avec le reste de l'espace client, seulement si Gestion a déjà publié l'option */
async function charger(force){
  const u=uidC(); if(!u||!CONFIGURED||(!P&&!force)){ if(!u) miennes=[]; return; }
  try{ await fbReady(); const s=await fdb.collection(PARTS).where("client_id","==",u).get(), A=s.docs.map(d=>d.data()).sort((a,b)=>a.created<b.created?1:-1); if(uidC()!==u) return;
    const R=A.filter(p=>p.status!=="retire").slice(0,6); await Promise.all(R.map(async p=>{ try{ const g=await fdb.collection(COL).doc(p.g).get(); if(g.exists) p.G=g.data(); }catch(e){} })); miennes=A;
  }catch(e){ console.warn("groupes:",e); }
}
const ouverts=()=>miennes.filter(p=>p.status==="new"&&p.G&&["ouvert","cloture"].includes(p.G.st));
function carteAccueil(){
  const A=ouverts(); if(!A.length) return "";
  return `<div class="es-card gq-a"><h3>${L("mes")}</h3><ul>${A.map(({ G:g })=>{ const s=GROUPES.somme(g.m), n=nbM(g), r=GROUPES.remise(regle(g),s,n); return `<li><div><b>${esc(g.n)}</b><small>${n>1?L("n_p",{ n }):L("n_p1")} · ${fini(g)?L("s_att"):resteT(g.fin)}${r?" · "+L("act",{ r }):""}</small>${fini(g)?"":`<small>${esc(phrase(g,s,n))}</small>`}</div><button class="btn outline" data-gq="ouvrir|${esc(g.code)}" aria-label="${esc(L("ouv")+" : "+g.n)}">${L("ouv")}</button></li>`; }).join("")}</ul></div>`;
}
function notifs(){ return miennes.filter(p=>p.G&&p.status!=="retire"&&["clos","annule"].includes(p.G.st)).map(({ G:g, status })=>({ id:"g:"+g.code+":"+g.st, cat:"orders", title:g.st==="annule"?L("s_x"):+g.r>0?L("s_ok",{ r:g.r }):L("s_ko"), text:g.n+" · "+(g.st==="annule"?L("s_x_p"):+g.r>0?L("s_ok_p"):L(status==="accepted"?"s_ko_g":"s_ko_a")), date:g.closAt||g.updated||g.created, go:"orders" })); }

/* ----- Dans le panier ----- */
function cibler(g){ cib=g?{ c:g.code, g:{ code:g.code, n:g.n, lieu:g.lieu, fin:g.fin, st:g.st, v:g.v, m:g.m } }:null; ecris("dv-groupe",cib); }
const cible=()=>{ if(cib&&(!cib.g||fini(cib.g)||!P)) cibler(null); return cib?cib.g:null; };
function panier(){
  const g=cible(); if(!g){ const r=actif()?rMax(P.R[P.v]):0; return r&&(!session||client())?`<button class="ck-cta2 gq-in" data-gq="creer" ${cart.length&&!ckTotals().issues.length?"":"disabled"}>${ckI("user",17)}<span>${L("seul")}<small>${L("seul_p",{ r })}</small></span></button>`:""; }
  frais(); const x=projette(g); return `<div class="gq-i"><b>${L("cib",{ n:esc(g.n) })}</b><p>${L("cib_t",{ x:money(x.total) })}. ${esc(phrase(g,x.total,x.n))}</p>${x.r?`<p class="gq-ok">${L("m_e",{ x:money((c=>c.normal-c.groupe)(compte(duPanier(),x.r))) })}</p>`:""}<div><button class="more" data-gq="ouvrir|${esc(g.code)}">${L("cib_v")}</button><button class="more" data-gq="seul">${L("cib_x")}</button></div></div>`;
}
let _frais=0;              // les voisins avancent pendant que je remplis mon panier : total relu au plus une fois par minute
function frais(){ if(!CONFIGURED||Date.now()-_frais<60000) return; _frais=Date.now(); const c=cib.c; fbReady().then(()=>fdb.collection(COL).doc(c).get()).then(s=>{ if(!cib||cib.c!==c) return; cibler(s.exists?s.data():null); if(view==="client"&&acctTab==="new") ckRefresh(); }).catch(()=>{}); }
/* remplace « Valider ma commande » tant qu'un groupe est visé */
function bouton(off){ const g=cible(); return g?`<button class="ck-cta" data-gq="ajouter" ${off?"disabled":""}>${L((g.m||{})[uidC()]?"cib_m":"cib_ok")}</button>`:""; }
const livraison=()=>{ const g=cible(); return g?`<p class="gq-lv">${L("cib_l",{ l:esc(g.lieu) })}</p>`:""; };
const bande=()=>{ const g=cible(); return g?`<div class="gq-i gq-bd"><b>${L("cib",{ n:esc(g.n) })}</b><div><button class="more" data-gq="ouvrir|${esc(g.code)}">${L("cib_v")}</button><button class="more" data-gq="panier">${t("nav_cart")}</button></div></div>`:""; };

/* ----- Créer, rejoindre, modifier ----- */
function dates(){ const J=Math.min(14,Math.max(1,+(P&&P.jours)||3)), A=[]; for(let i=1;i<=J;i++){ const d=new Date(); d.setDate(d.getDate()+i); d.setHours(20,0,0,0); A.push(d.getTime()); } return A; }
function fenetre(){
  const n=F.neuf, D=n?dates():[], ch=!P.inc||P.inc==="choix", c=(id,l,v,x,a)=>`<label for="${id}">${l}</label><input id="${id}" value="${esc(v||"")}" ${x||""}>${a?`<small>${a}</small>`:""}`;
  openModal(`<div class="gq-f" role="dialog" aria-modal="true" aria-labelledby="gq-fh"><h3 id="gq-fh" tabindex="-1">${L(n?"c_h":"j_h")}</h3>${n?`<p class="es-note">${L("c_p")}</p>`:`<p class="es-note">${esc(F.g.n)} · ${esc(F.g.lieu)}</p>`}
    ${n?c("gq-n",L("c_n"),F.n,'maxlength="60"')+c("gq-l",L("c_l"),F.lieu,`maxlength="160" placeholder="${esc(L("c_lp"))}"`,L("c_lv"))+`<label for="gq-d">${L("c_f")}</label><select id="gq-d">${D.map((d,i)=>`<option value="${d}" ${F.fin?+F.fin===d?"selected":"":i===Math.min(1,D.length-1)?"selected":""}>${esc(quand(d))}</option>`).join("")}</select>`:""}
    ${c("gq-q",L("nom"),F.qui,'maxlength="40"',L("nom_p"))}${c("gq-tel",L("tel"),F.tel,'type="tel" maxlength="30" autocomplete="tel"')}${c("gq-no",L("note"),F.note,'maxlength="300"')}
    ${ch?`<fieldset><legend>${L("inc")}</legend>${[["annuler","inc_a"],["garder","inc_g"]].map(([v,k])=>`<label><input type="radio" name="gq-inc" value="${v}" ${F.inc===v?"checked":""}>${L(k)}</label>`).join("")}</fieldset>`:`<p class="es-note">${L(P.inc==="garder"?"inc_fg":"inc_fa")}</p>`}
    <p class="dq-e" role="alert">${F.err?esc(F.err):""}</p><div class="dq-p"><button class="btn outline" data-gq="fermer">${t("cancel_btn")}</button><button class="btn" data-gq="envoyer" ${F.envoi?"disabled":""}>${F.envoi?L("env"):L(n?"c_ok":"j_ok")}</button></div></div>`);
  el("gq-fh").focus({ preventScroll:true });
}
function lit(){ const v=(k,id)=>{ const x=el(id); if(x) F[k]=x.value.trim(); }; v("n","gq-n"); v("lieu","gq-l"); v("fin","gq-d"); v("qui","gq-q"); v("tel","gq-tel"); v("note","gq-no"); const r=document.querySelector('[name="gq-inc"]:checked'); if(r) F.inc=r.value; }
function erreur(m){ if(!F) return toast(m); F.err=m; const e=document.querySelector(".gq-f .dq-e"); if(e) e.textContent=m; else toast(m); }
async function preparer(neuf){
  if(!client()) return openCart(); if(!cart.length||!requireVerified(()=>preparer(neuf))) return;
  await ckRefreshCatalog(true); if(!client()) return; if(acctTab==="new"&&view==="client") ckRefresh(); if(ckTotals().issues.length||!cart.length) return toast(L("e_stock"));
  const g=neuf?null:cible(); if(!neuf&&!g) return toast(L("e_fin")); if(!neuf) await charger(true); const moi=g&&miennes.find(p=>p.g===g.code), z=ckForm.zone||myZone()||"", q=moi&&((g.m||{})[uidC()]||{}).n||session.name||"";
  F={ neuf, g, n:L("c_nd",{ n:session.name||"" }).slice(0,60), lieu:z, qui:q.slice(0,40), tel:(moi&&moi.client_phone)||ckForm.phone||myPhone()||"", note:(moi&&moi.note)||ckForm.note||"", inc:(moi&&moi.inc)||"annuler", de:moi&&moi.created, err:"" }; fenetre();
}
function nouveauCode(){ const A="ABCDEFGHJKLMNPQRSTUVWXYZ23456789", b=crypto.getRandomValues(new Uint8Array(8)); return [...b].map(x=>A[x%32]).join(""); }
async function envoyer(){
  if(!F||F.envoi) return; lit(); const f=F; if(f.neuf&&(!f.n||!f.lieu)||!f.qui||!f.tel) return erreur(L(f.neuf?"obl":"obl2")); if(navigator.onLine===false) return erreur(L("e_hors"));
  if(f.neuf&&!(+f.fin>Date.now())) return fenetre();
  f.envoi=true; f.err=""; fenetre(); const u=uidC(), at=nowISO(), c=f.neuf?f.code||(f.code=nouveauCode()):f.g.code;
  const items=cart.map(l=>{ const v=lineV(l); return Object.assign({ name:v?fullName(v):l.name||"", family:l.family||"", qty:+l.qty||1, productId:v&&v.id!=null?v.id:null }, v&&v.packId!=null?{ packId:v.packId }:{}); }), moi={ n:f.qui, v:compte(duPanier(),0).cat, c:items.length, at:Date.now() };
  const row={ id:c+"_"+u, g:c, ref:"GRP-"+c+"-"+refCode(), client_id:u, client_name:session.name||"", client_email:session.email||"", client_phone:f.tel, items, inc:P.inc&&P.inc!=="choix"?P.inc:f.inc, note:f.note, status:"new", created:f.de||at, updated:at };
  try{
    await fbReady(); const gr=fdb.collection(COL).doc(c), pr=fdb.collection(PARTS).doc(row.id); let g;
    await fdb.runTransaction(async x=>{ const s=await x.get(gr), d=s.exists?s.data():null;
      if(f.neuf){ if(d&&d.par!==u) throw { gq:"e_ko" }; g={ code:c, n:f.n, lieu:f.lieu, par:u, created:at, updated:at, fin:+f.fin, st:"ouvert", v:P.v, m:{ [u]:moi } }; if(!d){ x.set(gr,g); x.set(pr,row); } return; }      // déjà créé : la réponse précédente s'était perdue
      if(!d||fini(d)) throw { gq:"e_fin" }; const m=Object.assign({},d.m); if(!m[u]&&Object.keys(m).length>=MAX) throw { gq:"e_plein" }; moi.at=(m[u]||moi).at; m[u]=moi; g=Object.assign({},d,{ m, updated:at }); x.update(gr,{ m, updated:at }); x.set(pr,row); });
    F=null; closeModal(); cart=[]; ckMsg={}; ckForm={}; cartSave(); cibler(null); ouvrir(c,g); part=row; dessine(); toast(L(f.neuf?"cree":"pris")+(f.neuf?"":" ✓"));
  }catch(e){ f.envoi=false; if(!(e&&e.gq)){ console.warn("groupe:",e); PANNES.noter(e,"envoi","Commande groupée"); } if(F===f){ if(document.querySelector(".gq-f")){ f.err=L(e&&e.gq||"e_ko"); fenetre(); } else toast(L(e&&e.gq||"e_ko")); } if(e&&e.gq==="e_fin") cibler(null); }
}
function enPanier(){ cart=[]; ckMsg={}; deMaPart().forEach(({ v, q })=>{ if(v) cartPut(v,q); }); cartSave(); }
function modifier(){ const f=()=>{ cartAdopt(); enPanier(); cibler(G); openCart(); }; cartAdopt(); cart.length?confirmModal({ title:L("mod_q"), body:`<p class="muted">${L("mod_p")}</p>`, okLabel:L("mod_ok") },f):f(); }
function quitter(){ confirmModal({ title:L("qui_q"), body:`<p class="muted">${L("qui_p")}</p>`, okLabel:L("qui") },async ()=>{
  const u=uidC(), c=code, p=part; if(!p) return;
  try{ await fbReady(); await fdb.runTransaction(async x=>{ const r=fdb.collection(COL).doc(c), s=await x.get(r), d=s.exists?s.data():null; if(!d||fini(d)) throw { gq:"e_fin" }; const m=Object.assign({},d.m), at=nowISO(); delete m[u]; x.update(r,{ m, updated:at }); x.update(fdb.collection(PARTS).doc(p.id),{ status:"retire", updated:at }); });
    cartAdopt(); if(!cart.length) enPanier(); cibler(null); part=Object.assign({},p,{ status:"retire" }); dessine(); ckHeaderCount(); toast(L("qui_ok"));
  }catch(e){ if(!(e&&e.gq)) PANNES.noter(e,"envoi","Quitter un groupe"); toast(L(e&&e.gq||"e_ko")); } }); }

/* ----- Ouverture, adresse, retour ----- */
function pose(c, g){ if(c!==code) part=undefined; code=c; G=g||(c===(G&&G.code)?G:null); etat=""; view="groupe"; }
function ouvrir(c, g){
  if(view!=="groupe") retour={ view, tab:acctTab, scroll:window.scrollY }; if(view==="product") pdLeave(); pose(c,g);
  try{ history.pushState({ gq:c }, "", "?groupe="+c); }catch(e){} render(); const h=el("gq-t"); if(h) h.focus({ preventScroll:true }); ecoute();
}
function depuisUrl(){ let c=""; try{ c=String(new URLSearchParams(location.search).get("groupe")||"").trim().toUpperCase(); }catch(e){} if(!c) return false; pose(c); if(!GROUPES.CODE.test(c)) etat="abs"; return true; }
function pop(){
  if(/[?&]groupe=/.test(location.search)){ depuisUrl(); render(); if(etat!=="abs") ecoute(); return true; } if(view!=="groupe") return false; lache();
  const f=retour||{ view:"home", scroll:0 }; retour=null; if(f.tab) acctTab=f.tab; view=/-auth$/.test(f.view)&&session?session.kind:f.view==="groupe"?"home":f.view; render(); window.scrollTo(0,f.scroll||0); return true;
}
function quitte(){ lache(); try{ history.replaceState(null,"",location.pathname); }catch(e){} }
const A={ creer:()=>{ if(!session){ toast(t("nav_client")); return openCart(); } preparer(true); }, ajouter:()=>preparer(false), envoyer, fermer:()=>{ if(!F||!F.envoi) F=null; closeModal(); }, modifier, quitter, relire:ecoute, ouvrir:c=>ouvrir(c), panier:()=>openCart(), commandes:()=>{ acctTab="orders"; go("client"); },
  "mon-panier":()=>{ cibler(G); openCart(); }, choisir:()=>{ cibler(G); go("catalog"); }, seul:()=>{ cibler(null); ckRefresh(); },
  copier:async()=>{ const u=adresse(code); if(navigator.share&&matchMedia("(pointer:coarse)").matches){ try{ return await navigator.share({ text:message(G) }); }catch(e){ if(e&&e.name==="AbortError") return; } } try{ await navigator.clipboard.writeText(u); toast(L("copie")); }catch(e){ toast(u); } } };
document.addEventListener("click",e=>{ const b=e.target.closest&&e.target.closest("[data-gq]"); if(!b||b.disabled) return; const [a,x]=b.dataset.gq.split("|"); if(Object.prototype.hasOwnProperty.call(A,a)){ e.preventDefault(); A[a](x); } });
document.addEventListener("keydown",e=>{ if(e.key==="Escape"&&document.querySelector(".gq-f")) A.fermer(); });
return { vue, regler, charger, carteAccueil, notifs, panier, bouton, livraison, bande, cible, depuisUrl, pop, quitte, sync:()=>{ if(etat!=="abs") ecoute(); }, retour:()=>!!retour, titre:()=>L("nav"), oublie:()=>{ lache(); miennes=[]; part=undefined; F=null; cibler(null); } };
})();
