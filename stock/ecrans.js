/* ============================================================
   STOCK DU CLIENT — écrans (01/01/2027) : Stock, Paniers, Bilan, Alertes. Calculs dans stock/moteur.js.
   Les livraisons viennent de Gestion (commandes du client) ; les comptages, réglages et paniers sont au client :
   gardés sur l'appareil (« dv-stock-… ») et dans sa fiche portal_clients/{uid}, champ « stock ».
   Rien n'est commandé tout seul : un panier s'ouvre toujours sur la feuille de vérification (prix et stock du jour).
   Chargé avant le script principal : ses fonctions (fv, rnFind, unitPriceFor…) ne sont lues qu'à l'usage.
   ============================================================ */
const SKV=(function(){
"use strict";
const J=864e5, HZ=42, H=[14,30,60];
/* [français, anglais, chinois, espagnol] */
const T={
  v_bilan:["Bilan","Review","统计","Balance"],
  p_date:["Jusqu'au…","Until…","截至…","Hasta…"], p_date_l:["Tenir jusqu'au","Last until","可用至","Durar hasta"], p_bud:["Budget maximum (F)","Maximum budget (F)","最高预算 (F)","Presupuesto máximo (F)"], p_bud_ph:["Sans limite","No limit","不限","Sin límite"],
  p_bud_ok:["Dans ce budget, tout tient jusqu'à {d}, au lieu de {e} ({x}).","Within this budget, everything lasts until {d}, instead of {e} ({x}).","在此预算内，所有产品可用到{d}，而不是{e}（{x}）。","Con este presupuesto, todo dura hasta {d}, en lugar de {e} ({x})."],
  p_bud_non:["Ce budget est trop petit pour tout couvrir, même un seul jour. Il faudrait au moins {x}.","This budget is too small to cover everything, even for one day. You would need at least {x}.","此预算不足以覆盖所有产品一天的用量，至少需要 {x}。","Este presupuesto no alcanza para cubrirlo todo ni un solo día. Harían falta al menos {x}."],
  pt_t:["Prévenir DISTRIVIA de vos prochains besoins","Tell DISTRIVIA what you will need next","提前告知 DISTRIVIA 您的需求","Avisar a DISTRIVIA de sus próximas necesidades"],
  pt_p:["DISTRIVIA voit quels produits vous allez finir, la quantité à prévoir et la date. Cela aide à préparer votre prochaine livraison. Rien n'est commandé, et vous pouvez arrêter quand vous voulez.","DISTRIVIA sees which products you will run out of, the quantity to plan and the date. It helps prepare your next delivery. Nothing is ordered, and you can stop at any time.","DISTRIVIA 将看到您即将用完的产品、所需数量和日期，以便提前备货。不会自动下单，您可随时停止。","DISTRIVIA ve qué productos se le van a acabar, la cantidad prevista y la fecha. Ayuda a preparar su próxima entrega. No se pide nada y puede pararlo cuando quiera."],
  pt_on:["Partager mes prochains besoins","Share my upcoming needs","分享我的近期需求","Compartir mis próximas necesidades"], pt_v:["Ce que DISTRIVIA voit","What DISTRIVIA sees","DISTRIVIA 可见内容","Lo que ve DISTRIVIA"], pt_x:["Ce que DISTRIVIA verrait","What DISTRIVIA would see","DISTRIVIA 将看到的内容","Lo que vería DISTRIVIA"], pt_0:["Rien à signaler pour l'instant.","Nothing to report for now.","暂无内容。","Nada que señalar por ahora."], pt_l:["{q} avant {d}","{q} before {d}","{d}前需 {q}","{q} antes de {d}"],
  pt_ok:["Vos prochains besoins sont partagés","Your upcoming needs are shared","已分享您的近期需求","Sus próximas necesidades se comparten"], pt_non:["Partage arrêté","Sharing stopped","已停止分享","Ya no se comparte"],
  b_mois:["Environ {x} de produits ce mois-ci","About {x} of products this month","本月约使用 {x} 的产品","Unos {x} en productos este mes"], b_fin:["Déjà {x} utilisés.","{x} used so far.","目前已使用 {x}。","Ya se han usado {x}."], b_proch:["Mois prochain : prévoyez environ {x}.","Next month: plan about {x}.","下月预计约 {x}。","Mes próximo: prevea unos {x}."],
  b_est:["Estimation à vos prix d'aujourd'hui, d'après vos livraisons et vos comptages.","Estimated at today's prices, from your deliveries and counts.","根据到货和盘点，按今日价格估算。","Estimación a sus precios de hoy, según sus entregas y recuentos."],
  b_par:["Utilisé chaque mois","Used each month","每月用量","Usado cada mes"], b_cours:["en cours","so far","进行中","en curso"], b_det:["Par produit","By product","按产品","Por producto"], b_pdt:["Produit","Product","产品","Producto"], b_m:["Par mois","Per month","每月","Al mes"], b_c:["Coût par mois","Cost per month","每月费用","Coste al mes"], b_tot:["Total","Total","合计","Total"], b_perte:["Dont perdu, abîmé ou donné sur 3 mois : {x}","Lost, damaged or given away over 3 months: {x}","近 3 个月丢失、损坏或赠送：{x}","Perdido, dañado o regalado en 3 meses: {x}"],
  b_eco:["Payer moins pour la même chose","Pay less for the same thing","同样的产品，更低的价格","Pagar menos por lo mismo"], b_eco_l:["En prenant {q} à la fois","By taking {q} at a time","每次购买 {q}","Comprando {q} cada vez"], b_eco_g:["{x} de moins par mois","{x} less per month","每月节省 {x}","{x} menos al mes"], b_eco_d:["Cela vous dure environ {n} jours","This lasts you about {n} days","约可用 {n} 天","Le dura unos {n} días"], b_eco_0:["Vous achetez déjà au meilleur prix pour vos quantités.","You already buy at the best price for your quantities.","您已按当前用量以最优价格购买。","Ya compra al mejor precio para sus cantidades."],
  b_vide:["Votre bilan arrive avec votre premier rythme","Your review comes with your first usage rate","有了用量数据后即可查看统计","Su balance llega con su primer ritmo"], b_vide_p:["Comptez une fois vos produits, ou attendez une deuxième livraison : ce que vous utilisez et ce que cela coûte s'afficheront ici.","Count your products once, or wait for a second delivery: what you use and what it costs will show here.","盘点一次产品，或等待第二次到货，用量和费用即会显示在这里。","Cuente una vez sus productos o espere una segunda entrega: lo que usa y lo que cuesta aparecerán aquí."], b_pdf:["Télécharger le bilan (PDF)","Download the review (PDF)","下载统计 (PDF)","Descargar el balance (PDF)"],
  tab:["Mon stock","My stock","我的库存","Mi stock"], v_stock:["Stock","Stock","库存","Stock"], v_paniers:["Paniers","Baskets","购物篮","Cestas"], v_alertes:["Alertes","Alerts","提醒","Alertas"],
  vide_t:["Votre stock se remplira tout seul","Your stock will fill itself","您的库存会自动更新","Su stock se llenará solo"],
  vide_p:["Dès votre première livraison, les produits reçus apparaissent ici avec les jours qui vous restent. Vous pouvez aussi ajouter un produit que vous avez déjà.","From your first delivery, the products you receive appear here with the days you have left. You can also add a product you already have.","首次到货后，收到的产品及剩余天数会显示在这里。您也可以添加已有的产品。","Desde su primera entrega, los productos recibidos aparecen aquí con los días que le quedan. También puede añadir un producto que ya tiene."],
  h_fin:["Plus que {n} de {p}","Only {n} left of {p}","{p} 仅剩 {n}","Solo {n} de {p}"], h_fin0:["Dernier jour de {p}","Last day of {p}","{p} 仅剩最后一天","Último día de {p}"], h_zero:["Probablement terminé : {p}","Probably run out: {p}","可能已用完：{p}","Probablemente agotado: {p}"],
  h_rien:["Rien à commander cette semaine","Nothing to order this week","本周无需订购","Nada que pedir esta semana"], h_rien_n:["Rien à commander pour le moment","Nothing to order for now","目前无需订购","Nada que pedir por ahora"],
  h_compte:["Comptez une fois, le reste se calcule","Count once, the rest is worked out","盘点一次，其余自动计算","Cuente una vez, lo demás se calcula"],
  s_autre1:["Un autre produit est aussi à recommander.","One more product needs reordering too.","另有 1 种产品需要补货。","Otro producto también hay que pedirlo."], s_autres:["{n} autres produits sont aussi à recommander.","{n} other products need reordering too.","另有 {n} 种产品需要补货。","Otros {n} productos también hay que pedirlos."],
  s_avant:["Commandez avant {d} pour être livré à temps.","Order before {d} to be delivered in time.","请在{d}前下单以便及时送达。","Pida antes de {d} para recibirlo a tiempo."], s_vite:["Commandez aujourd'hui : vos livraisons prennent environ {n} j.","Order today: your deliveries take about {n} d.","请今天下单：配送约需 {n} 天。","Pida hoy: sus entregas tardan unos {n} d."],
  s_premier:["Premier à finir : {p}, {d}.","First to run out: {p}, {d}.","最先用完：{p}，{d}。","Primero en acabarse: {p}, {d}."], s_compte:["Dites combien il reste d'un produit : la date de fin s'affiche aussitôt.","Say how much of a product is left: its end date appears right away.","填写剩余数量，即可显示用完日期。","Diga cuánto queda de un producto: su fecha de fin aparece enseguida."],
  s_route:["Livraison attendue {d}.","Delivery expected {d}.","预计{d}到货。","Entrega prevista {d}."], s_route0:["Livraison en cours, date à confirmer.","Delivery under way, date to be confirmed.","配送中，日期待确认。","Entrega en curso, fecha por confirmar."],
  valeur:["Environ {x} de marchandise chez vous, à vos prix d'aujourd'hui","About {x} of goods at your place, at your prices today","您现有货品约值 {x}（按今日价格）","Unos {x} de mercancía en su local, a sus precios de hoy"],
  b_panier:["Voir le panier prêt","See the ready basket","查看备好的购物篮","Ver la cesta lista"], b_tour:["Tout compter","Count everything","全部盘点","Contar todo"], b_feuille:["Feuille à imprimer","Printable sheet","打印表","Hoja para imprimir"], b_ajout:["Ajouter un produit","Add a product","添加产品","Añadir un producto"],
  frise:["Combien de temps ça tient","How long it will last","还能用多久","Cuánto va a durar"], auj:["Aujourd'hui","Today","今天","Hoy"], plus6:["Plus de 6 semaines","Over 6 weeks","超过 6 周","Más de 6 semanas"],
  fini:["Terminé ?","Run out?","已用完？","¿Agotado?"], reste_j:["{n} jours","{n} days","{n} 天","{n} días"], reste_1:["1 jour","1 day","1 天","1 día"], reste_0:["moins d'un jour","less than a day","不足 1 天","menos de un día"],
  inc:["Rythme inconnu","Usage unknown","用量未知","Ritmo desconocido"], inc_p:["Comptez pour connaître la date de fin","Count to get the end date","盘点后可知用完日期","Cuente para saber la fecha de fin"], calme:["Ne baisse pas","Not going down","未减少","No baja"],
  env:["environ {q}","about {q}","约 {q}","unos {q}"], rien:["plus rien","none left","没有了","no queda nada"], rien_p:["probablement plus rien","probably none left","可能已用完","probablemente nada"], et:["{a} et {b}","{a} and {b}","{a}和{b}","{a} y {b}"], recu:["reçu : {q}","{q} received","已收 {q}","recibido: {q}"],
  attendu:["+ {q} en route","+ {q} on the way","+ {q} 在途","+ {q} en camino"], trou:["Sans stock du {a} au {b}","Out of stock from {a} to {b}","{a}至{b}缺货","Sin stock del {a} al {b}"], verif:["à vérifier","to check","待核对","por comprobar"],
  compter:["Compter","Count","盘点","Contar"], legende_a:["Ce que vous avez","What you have","现有库存","Lo que tiene"], legende_b:["Après la livraison attendue","After the expected delivery","到货后","Tras la entrega prevista"], legende_c:["À recommander","To reorder","需补货","Por pedir"],
  act_t:["Une période plus chargée ou plus calme ?","A busier or quieter period?","近期更忙还是更闲？","¿Un periodo con más o menos trabajo?"], act_p:["Fête, événement, fermeture : les dates de fin se recalculent.","Holiday, event, closure: end dates are recalculated.","节日、活动、停业：用完日期会重新计算。","Fiesta, evento, cierre: las fechas de fin se recalculan."], act_0:["Normale","Normal","正常","Normal"], act_x2:["Double","Double","翻倍","Doble"], act_j:["Jusqu'au","Until","截至","Hasta el"],
  c_t:["Combien en reste-t-il ?","How much is left?","还剩多少？","¿Cuánto queda?"], c_est:["Nous pensons qu'il reste {q}. Corrigez si besoin.","We think {q} is left. Correct it if needed.","我们估计还剩 {q}。如不符请更正。","Creemos que queda {q}. Corríjalo si hace falta."], c_recu:["Livré : {q}. Mettez ce qu'il reste aujourd'hui.","Delivered: {q}. Enter what is left today.","已送达：{q}。请填写今天的剩余量。","Entregado: {q}. Ponga lo que queda hoy."],
  c_zero:["Il n'en reste plus","None left","已用完","Ya no queda"], c_ok:["Enregistrer","Save","保存","Guardar"], c_suiv:["Enregistrer et continuer","Save and continue","保存并继续","Guardar y seguir"], c_pass:["Passer","Skip","跳过","Omitir"], c_n:["Produit {a} sur {b}","Product {a} of {b}","第 {a} 个，共 {b} 个","Producto {a} de {b}"], c_err:["Entrez une quantité, par exemple 3 ou 2,5.","Enter a quantity, for example 3 or 2.5.","请输入数量，例如 3 或 2.5。","Ponga una cantidad, por ejemplo 3 o 2,5."],
  f_t:["C'est noté","Saved","已保存","Anotado"], f_r:["Vous en utilisez {r}.","You use {r}.","您的用量为{r}。","Usa {r}."], f_d:["Il en reste jusqu'à {d}.","It will last until {d}.","可用到{d}。","Queda hasta {d}."], f_n:["Au prochain comptage, nous connaîtrons votre rythme et la date de fin.","At your next count we will know your usage and the end date.","下次盘点后即可得知用量和用完日期。","En el próximo recuento sabremos su ritmo y la fecha de fin."], f_plus:["Il y en a plus que prévu. Si vous en avez acheté ailleurs, notez-le dans la fiche du produit.","There is more than expected. If you bought some elsewhere, note it on the product page.","数量比预计多。若您在别处购买过，请在产品页记录。","Hay más de lo previsto. Si compró en otro sitio, anótelo en la ficha del producto."],
  ferme:["Fermer","Close","关闭","Cerrar"], voir_stock:["Voir mon stock","See my stock","查看库存","Ver mi stock"],
  d_reste:["Reste","Left","剩余","Queda"], d_rythme:["Rythme","Usage","用量","Ritmo"], d_fin:["Fin prévue","Expected end","预计用完","Fin previsto"], d_avant:["À commander avant","Order before","最迟下单","Pedir antes de"],
  par_j:["{q} par jour","{q} per day","每天 {q}","{q} al día"], par_s:["{q} par semaine","{q} per week","每周 {q}","{q} por semana"], par_m:["{q} par mois","{q} per month","每月 {q}","{q} al mes"],
  src_compte:["Calculé sur vos comptages","Worked out from your counts","根据您的盘点计算","Calculado con sus recuentos"], src_livre:["Estimé d'après vos {n} livraisons. Un comptage le rendra plus juste.","Estimated from your {n} deliveries. A count will make it more accurate.","根据 {n} 次到货估算，盘点后更准确。","Estimado según sus {n} entregas. Un recuento lo hará más preciso."], src_activite:["Estimé d'après votre activité dans le conseiller. Un comptage le rendra plus juste.","Estimated from your business in the adviser. A count will make it more accurate.","根据顾问中的行业估算，盘点后更准确。","Estimado según su actividad en el asesor. Un recuento lo hará más preciso."], src_:["Pas encore de rythme. Comptez ce qu'il reste pour l'obtenir.","No usage yet. Count what is left to get it.","暂无用量，请盘点剩余数量。","Aún sin ritmo. Cuente lo que queda para obtenerlo."],
  age0:["Compté aujourd'hui","Counted today","今天已盘点","Contado hoy"], age1:["Compté hier","Counted yesterday","昨天已盘点","Contado ayer"], agen:["Compté il y a {n} jours","Counted {n} days ago","{n} 天前盘点","Contado hace {n} días"], jamais:["Jamais compté","Never counted","从未盘点","Nunca contado"],
  courbe:["Niveau du stock : passé, aujourd'hui et suite prévue","Stock level: past, today and forecast","库存走势：过去、今天与预测","Nivel de stock: pasado, hoy y previsión"],
  a_moi:["Me prévenir","Alert me","提醒我","Avisarme"], a_jav:["{n} j avant","{n} d before","提前 {n} 天","{n} d antes"], a_ou:["ou dès qu'il en reste moins de","or as soon as less than this is left","或剩余少于","o en cuanto quede menos de"],
  m_plus:["Acheté ailleurs","Bought elsewhere","别处购买","Comprado en otro sitio"], m_moins:["Perdu, abîmé ou donné","Lost, damaged or given away","丢失、损坏或赠送","Perdido, dañado o regalado"], m_t:["Corriger sans compter","Adjust without counting","不盘点直接调整","Corregir sin contar"], m_q:["Quantité","Quantity","数量","Cantidad"],
  hist:["Ce qui s'est passé","History","历史记录","Historial"], e_livre:["Livré","Delivered","已送达","Entregado"], e_rendu:["Rendu à DISTRIVIA","Returned to DISTRIVIA","已退回 DISTRIVIA","Devuelto a DISTRIVIA"], e_n:["Compté","Counted","盘点","Contado"], annuler:["Annuler","Undo","撤销","Deshacer"], annule:["Annulé","Undone","已撤销","Deshecho"],
  cacher:["Ne plus suivre ce produit","Stop tracking this product","不再跟踪此产品","Dejar de seguir este producto"], caches1:["1 produit non suivi","1 product not tracked","1 种产品未跟踪","1 producto sin seguir"], cachesn:["{n} produits non suivis","{n} products not tracked","{n} 种产品未跟踪","{n} productos sin seguir"], remettre:["Suivre","Track","跟踪","Seguir"],
  commander:["Commander","Order","订购","Pedir"], retire:["N'est plus au catalogue","No longer in the catalogue","已下架","Ya no está en el catálogo"],
  p_pret:["Votre panier prêt","Your ready basket","为您备好的购物篮","Su cesta lista"], p_pret_p:["Calculé sur ce qu'il vous reste, votre rythme et ce qui est déjà commandé.","Worked out from what you have left, your usage and what is already ordered.","根据剩余库存、用量和已下订单计算。","Calculado con lo que le queda, su ritmo y lo ya pedido."], p_tenir:["Pour tenir","To last","可用","Para durar"], p_14:["2 semaines","2 weeks","2 周","2 semanas"], p_30:["1 mois","1 month","1 个月","1 mes"], p_60:["2 mois","2 months","2 个月","2 meses"],
  p_rien:["Votre stock suffit pour cette durée.","Your stock is enough for this period.","现有库存足够。","Su stock basta para este periodo."], p_rien0:["Comptez vos produits : le panier se préparera tout seul.","Count your products: the basket will prepare itself.","盘点产品后，购物篮会自动备好。","Cuente sus productos: la cesta se preparará sola."], p_tient:["Tient jusqu'à {d}","Lasts until {d}","可用到{d}","Dura hasta {d}"], p_court:["DISTRIVIA n'en a que {q} en ce moment","DISTRIVIA only has {q} right now","DISTRIVIA 目前仅有 {q}","DISTRIVIA solo tiene {q} ahora"], p_out:["En rupture chez DISTRIVIA","Out of stock at DISTRIVIA","DISTRIVIA 缺货","Agotado en DISTRIVIA"], p_lot:["Prix par quantité atteint","Quantity price reached","已达批量价","Precio por cantidad alcanzado"],
  p_verif:["Vérifier et commander","Check and order","核对并订购","Comprobar y pedir"], p_garder:["Garder comme panier","Keep as a basket","存为购物篮","Guardar como cesta"],
  p_miens:["Vos paniers","Your baskets","您的购物篮","Sus cestas"], p_aucun:["Gardez une liste que vous commandez souvent, avec un rappel le jour choisi.","Keep a list you order often, with a reminder on the day you choose.","保存常订清单，并在指定日期提醒。","Guarde una lista que pide a menudo, con un aviso el día elegido."], p_nouveau:["Nouveau panier","New basket","新建购物篮","Nueva cesta"], p_cart:["Depuis le panier en cours","From the current cart","从当前购物车","Desde el carrito actual"], p_last:["Depuis la dernière commande","From the last order","从上次订单","Desde el último pedido"], p_zero:["Liste vide","Empty list","空清单","Lista vacía"],
  p_nom:["Nom du panier","Basket name","购物篮名称","Nombre de la cesta"], p_nomd:["Mon panier","My basket","我的购物篮","Mi cesta"], p_ryth:["Me le rappeler","Remind me","提醒频率","Recordármelo"], f_0:["Jamais","Never","从不","Nunca"], f_1:["Chaque semaine","Every week","每周","Cada semana"], f_2:["Toutes les 2 semaines","Every 2 weeks","每 2 周","Cada 2 semanas"], f_m:["Chaque mois","Every month","每月","Cada mes"], p_start:["À partir du","Starting","开始日期","A partir del"], p_max:["M'alerter si le total dépasse (F)","Alert me if the total exceeds (F)","总额超过时提醒 (F)","Avisarme si el total supera (F)"], p_prix:["M'alerter si un prix change","Alert me if a price changes","价格变动时提醒","Avisarme si cambia un precio"], p_add:["Ajouter un produit","Add a product","添加产品","Añadir un producto"], p_choix:["Choisir…","Choose…","请选择…","Elegir…"], p_sup:["Supprimer le panier","Delete basket","删除购物篮","Eliminar la cesta"], p_e0:["Ajoutez au moins un produit.","Add at least one product.","请至少添加一种产品。","Añada al menos un producto."], p_ed:["Modifier","Edit","修改","Modificar"], p_ren:["Panier","Basket","购物篮","Cesta"], p_n1:["1 produit","1 product","1 种产品","1 producto"], p_n:["{n} produits","{n} products","{n} 种产品","{n} productos"], p_proch:["Prochain rappel {d}","Next reminder {d}","下次提醒：{d}","Próximo aviso {d}"], p_auj:["C'est le jour de commander","It's time to order","该下单了","Es el día de pedir"], p_hausse:["{x} de plus que la dernière fois","{x} more than last time","比上次多 {x}","{x} más que la última vez"], p_baisse:["{x} de moins que la dernière fois","{x} less than last time","比上次少 {x}","{x} menos que la última vez"], p_depasse:["Dépasse votre limite de {x}","Over your limit of {x}","超过您的限额 {x}","Supera su límite de {x}"], p_manque:["{n} produit(s) indisponible(s)","{n} product(s) unavailable","{n} 种产品缺货","{n} producto(s) no disponible(s)"], p_garde:["Panier enregistré","Basket saved","购物篮已保存","Cesta guardada"], p_suppr:["Panier supprimé","Basket deleted","购物篮已删除","Cesta eliminada"],
  p_sub:["Prix et stock d'aujourd'hui. Rien n'est envoyé sans votre accord.","Today's prices and stock. Nothing is sent without your approval.","按今日价格和库存。未经您同意不会发送。","Precios y existencias de hoy. Nada se envía sin su acuerdo."],
  al_now:["À voir maintenant","To look at now","现在需关注","Para ver ahora"], al_no:["Aucune alerte. Nous surveillons votre stock et vos paniers.","No alerts. We are watching your stock and baskets.","暂无提醒。我们正在关注您的库存和购物篮。","Ninguna alerta. Vigilamos su stock y sus cestas."], al_reg:["Ce qui vous prévient","What alerts you","提醒设置","Qué le avisa"], al_j:["Un produit va finir","A product is running out","产品即将用完","Un producto se acaba"], al_jp:["Réglage général. Chaque produit peut avoir le sien.","General setting. Each product can have its own.","通用设置，每种产品可单独设置。","Ajuste general. Cada producto puede tener el suyo."],
  al_prix:["Un prix a changé depuis votre dernier achat","A price has changed since your last purchase","价格与上次购买时不同","Un precio ha cambiado desde su última compra"], al_dispo:["DISTRIVIA n'a plus assez d'un de vos produits","DISTRIVIA is short of one of your products","DISTRIVIA 某产品库存不足","DISTRIVIA no tiene suficiente de un producto suyo"], al_hausse:["Un produit part beaucoup plus vite que d'habitude","A product is going much faster than usual","某产品消耗明显加快","Un producto se gasta mucho más rápido de lo normal"], al_panier:["Un panier attend, ou sa date arrive","A basket is waiting, or its date is near","购物篮待处理或日期临近","Una cesta espera, o llega su fecha"],
  ag_t:["Être prévenu même sans ouvrir le Portail","Be alerted without opening the Portal","无需打开门户也能收到提醒","Recibir avisos sin abrir el Portal"], ag_p:["Les alertes s'affichent ici et sur la cloche quand vous ouvrez le Portail. Pour que votre téléphone sonne, ajoutez les dates à son agenda. Refaites-le après un comptage : les dates changent.","Alerts show here and on the bell when you open the Portal. To have your phone ring, add the dates to its calendar. Do it again after a count, as dates change.","打开门户时，提醒会显示在此处和铃铛上。若要手机响铃，请将日期加入日历。盘点后请重新添加，因为日期会变。","Las alertas aparecen aquí y en la campana al abrir el Portal. Para que suene su teléfono, añada las fechas a su agenda. Repítalo tras un recuento: las fechas cambian."], ag_b:["Ajouter à mon agenda","Add to my calendar","加入日历","Añadir a mi agenda"], ag_0:["Aucune date à ajouter pour le moment.","No date to add for now.","暂无可添加的日期。","Ninguna fecha que añadir por ahora."],
  n_bas:["Bientôt fini : {p}","Running low: {p}","即将用完：{p}","Se acaba pronto: {p}"], n_zero:["Probablement fini : {p}","Probably run out: {p}","可能已用完：{p}","Probablemente agotado: {p}"], n_bas_t:["Il reste {q}, jusqu'à {d}","{q} left, until {d}","剩余 {q}，可用到{d}","Queda {q}, hasta {d}"], n_min:["Il reste {q}","{q} left","剩余 {q}","Queda {q}"], n_route:["La suite est déjà commandée","More is already on order","补货已下单","Ya hay más pedido"], n_cmd:["Ouvrez votre stock pour commander ou compter","Open your stock to order or count","打开库存以订购或盘点","Abra su stock para pedir o contar"],
  n_prix_b:["Prix en baisse : {p}","Price down: {p}","降价：{p}","Baja de precio: {p}"], n_prix_h:["Prix en hausse : {p}","Price up: {p}","涨价：{p}","Sube de precio: {p}"], n_prix_t:["{a} à votre dernier achat, {b} aujourd'hui","{a} at your last purchase, {b} today","上次 {a}，今天 {b}","{a} en su última compra, {b} hoy"], n_dispo:["Stock limité chez DISTRIVIA : {p}","Limited stock at DISTRIVIA: {p}","DISTRIVIA 库存有限：{p}","Stock limitado en DISTRIVIA: {p}"], n_dispo_t:["Moins que ce que vous utilisez en un mois","Less than you use in a month","少于您一个月的用量","Menos de lo que usa en un mes"], n_dispo_0:["En rupture en ce moment","Out of stock right now","目前缺货","Agotado en este momento"],
  n_hausse:["Part plus vite : {p}","Going faster: {p}","消耗加快：{p}","Se gasta más rápido: {p}"], n_hausse_t:["{n} % de plus que d'habitude entre vos deux derniers comptages","{n}% more than usual between your last two counts","最近两次盘点之间比平时多 {n}%","Un {n} % más de lo normal entre sus dos últimos recuentos"], n_pj:["Panier à commander : {p}","Basket to order: {p}","待下单购物篮：{p}","Cesta por pedir: {p}"], n_pp:["Le total a changé : {p}","Total changed: {p}","总额有变：{p}","El total ha cambiado: {p}"], n_pm:["Limite dépassée : {p}","Limit exceeded: {p}","超出限额：{p}","Límite superado: {p}"], n_cart:["Votre panier attend","Your cart is waiting","您的购物车待处理","Su carrito le espera"], n_cart_t:["{n} non commandé(s)","{n} not ordered yet","{n}尚未订购","{n} sin pedir"],
  chez:["Chez vous : {q}","You have: {q}","您现有：{q}","Usted tiene: {q}"], chez_d:["Chez vous : {q}, jusqu'à {d}","You have: {q}, until {d}","您现有：{q}，可用到{d}","Usted tiene: {q}, hasta {d}"],
  band:["Bientôt à recommander","Time to reorder soon","即将需要补货","Pronto habrá que pedir"], mem:["Enregistré sur cet appareil. Sera envoyé à votre compte au retour du réseau.","Saved on this device. It will sync to your account when you are back online.","已保存在本设备，联网后将同步到您的账户。","Guardado en este dispositivo. Se enviará a su cuenta cuando vuelva la conexión."],
  compte:["Votre stock et vos paniers sont enregistrés dans votre compte DISTRIVIA et vous suivent sur tous vos appareils.","Your stock and baskets are saved in your DISTRIVIA account and follow you on all your devices.","您的库存和购物篮保存在 DISTRIVIA 账户中，可在所有设备上使用。","Su stock y sus cestas se guardan en su cuenta DISTRIVIA y le siguen en todos sus dispositivos."],
  aj_t:["Un produit que vous avez déjà","A product you already have","您已有的产品","Un producto que ya tiene"], aj_p:["Choisissez-le, puis comptez ce qu'il reste.","Choose it, then count what is left.","请选择产品，然后盘点剩余数量。","Elíjalo y luego cuente lo que queda."], moins:["Moins","Less","减少","Menos"], plus:["Plus","More","增加","Más"], retirer:["Retirer","Remove","移除","Quitar"],
};
const LG={ fr:0, en:1, zh:2, es:3 };
const S=(k,v)=>{ const x=T[k]||[k]; let s=x[LG[lang]]||x[0]; Object.keys(v||{}).forEach(n=>{ s=s.split("{"+n+"}").join(v[n]); }); return s; };
const loc=()=>ES_LOC[lang]||"fr-FR";

/* ---------- Données du client ---------- */
let st=null, sid=null, vue="stock", att=false, _t=null, _memo=null, neuf=null;   // neuf : produit choisi, pas encore compté
const cle=()=>"dv-stock-"+sid;
function lire(){
  const id=session&&session.kind==="client"?session.id:null; if(!id) return st=sid=null;
  if(sid!==id){ sid=id; _memo=null; vue="stock"; let l=null; try{ l=JSON.parse(localStorage.getItem(cle())||"null"); att=localStorage.getItem(cle()+"-att")==="1"; }catch(e){} st=SK.fusion(l,null); if(att) envoyer(1500); }
  return st;
}
/* La fiche du compte vient d'être lue : ce que les autres appareils ont noté s'ajoute */
function recevoir(doc){ if(!lire() || !doc || !doc.stock) return; const n=SK.fusion(st,doc.stock), a=JSON.stringify(n); if(a!==JSON.stringify(st)){ st=n; _memo=null; ranger(); } }
function ranger(){ try{ localStorage.setItem(cle(),JSON.stringify(st)); localStorage.setItem(cle()+"-att",att?"1":""); }catch(e){ console.warn("stock, appareil:",e); } }
function noter(f){ if(!lire()) return; f(st); st=SK.alleger(st); _memo=null; att=true; ranger(); envoyer(600); updateBell(); }
function envoyer(ms){
  if(!CONFIGURED) return; clearTimeout(_t);
  _t=setTimeout(async()=>{ const id=sid; if(!id || !session || session.id!==id || navigator.onLine===false) return;
    try{ await fbReady(); const ref=fdb.collection("portal_clients").doc(id), part=JSON.stringify(st);
      const m=await fdb.runTransaction(async x=>{ const d=await x.get(ref); if(!d.exists) return null; const n=JSON.parse(JSON.stringify(SK.fusion(JSON.parse(part),d.data().stock))); const maj={ stock:n }, b=n.set&&n.set.pt?besoins():n.set&&n.set.pt===0?null:undefined; if(b!==undefined){ maj.besoins=b; maj.partage=!!b; } x.update(ref,maj); return n; });
      if(!m || sid!==id) return; const fini=JSON.stringify(st)===part; st=SK.fusion(st,m); _memo=null; if(_profDoc){ _profDoc.stock=m; if(m.set&&m.set.pt) _profDoc.besoins={ at:Date.now() }; } att=!fini; ranger(); if(!fini) envoyer(600); const e=el("sk-att"); if(e&&fini) e.hidden=true;
    }catch(e){ console.warn("stock, compte:",e); } }, ms);
}
/* Ce que le client accepte de montrer à DISTRIVIA : produit, quantité à prévoir, date. undefined : données pas encore lues, on ne change rien */
function besoins(){
  if(!catalogProducts.length||!_csCache||_csCache.sid!==sid) return undefined; const now=Date.now(), h=st.set.h||30;
  return { v:1, at:now, l:suivis().filter(m=>m.r&&m.r.id!=null&&m.c.r>0&&m.c.fin!=null&&m.c.fin<now+45*J).map(m=>({ id:m.r.id, n:m.r.name, q:Math.ceil(SK.besoin(m.c,h,now,st.set.act)-1e-6), fin:iso(m.c.fin) })).filter(x=>x.q>0) };
}
window.addEventListener("online",()=>{ if(att) envoyer(800); });
const ev=(k,ty,q)=>({ id:uid(), k, t:ty, q:Math.round(q*100)/100, at:Date.now() });
const regle=(c,k,x)=>noter(s=>{ s[c][k]=Object.assign({},s[c][k],x,{ at:Date.now() }); });
const general=x=>noter(s=>{ s.set=Object.assign({},s.set,x,{ at:Date.now() }); });

/* ---------- Produits : livraisons → quantités en unités de base ---------- */
function ligne(i){
  const pid=i.pid!=null?i.pid:i.productId, f=rnFind(i), r=f.r; let v=f.v;
  if(r && fmts(r).length && i.packId==null){ const nu=i.name===r.name; if(nu) v=fv(r,""); }      // acheté avant les formats : à l'unité
  if(r && !v) return { k:"n:"+i.name, size:1, r:null, v:null, name:i.name, family:r.family };
  return { k:r&&r.id!=null?"p"+r.id:pid!=null?"p"+pid:"n:"+i.name, size:v&&v.size||1, r, v, name:r?shortName(v||r):i.name, family:(r&&r.family)||i.family||"" };
}
function liste(){
  if(!lire()) return []; const snap=_csCache&&_csCache.sid===sid?_csCache:null, now=Date.now();
  const sig=[snap&&snap.at,catalogProducts.length,_ckCatAt,Math.floor(now/6e4),lang,!!myPricing,neuf].join(); if(_memo&&_memo.sig===sig&&_memo.cat===catalogProducts) return _memo.L;
  const M=new Map(), P=x=>{ let m=M.get(x.k); if(!m) M.set(x.k,m={ k:x.k, r:x.r, v:null, size:1, name:x.name, family:x.family, D:[], I:[], B:[], pa:null, paAt:0 }); return m; }, delais=[];
  ((snap&&snap.orders)||[]).forEach(o=>{
    if(o.stage==="cancelled" || o.state==="retournee") return; const noms={}, fini=!esOpen(o), ships=o.ships||[], ms=d=>{ const x=esDate(d); return x?Math.min(+x,now):null; };
    const A=(o.items||[]).filter(i=>i.name&&+i.qty>0).map(i=>{ const x=ligne(i); noms[i.name]=x; return [x,i]; });
    const net=l=>noms[l.name]||ligne(l), pris=(x,q,at)=>{ const m=P(x); m.D.push({ at, q:q*x.size, ref:o.ref }); if(at>=m.dAt||m.dAt==null){ m.dAt=at; if(x.v){ m.v=x.v; m.size=x.size; } } };
    if(ships.length) ships.forEach(s=>{ const at=ms(s.at||s.date); if(at) (s.lines||[]).forEach(l=>{ if(l.name&&+l.qty>0) pris(net(l),+l.qty,at); }); });
    else if(fini){ const at=ms(o.deliveredAt||o.date); if(at) A.forEach(([x,i])=>pris(x,+i.qty,at)); }
    (o.back||[]).forEach((b,n)=>{ const at=ms(b.at||b.date); if(at) (b.lines||[]).forEach(l=>{ if(l.name&&+l.qty>0){ const x=net(l); P(x).B.push({ id:"retour:"+o.ref+":"+n, ref:o.ref, k:x.k, t:"-", q:+l.qty*x.size, at }); } }); });   // rendu à DISTRIVIA : sort du stock
    if(!fini){ const q=o.planned?esDate(String(o.planned).slice(0,10)):null, at=q?+q:null, L=ships.length?(o.left||[]).map(l=>[net(l),l]):A; L.forEach(([x,l])=>{ if(+l.qty>0){ const m=P(x); m.I.push({ at, q:+l.qty*x.size, ref:o.ref }); if(!m.v&&x.v){ m.v=x.v; m.size=x.size; } } }); }
    if(fini&&o.deliveredAt&&o.date){ const d=(esDate(String(o.deliveredAt).slice(0,10))-esDate(String(o.date).slice(0,10)))/J; if(d>=0&&d<60) delais.push(d); }
    if(!o.estimated) A.forEach(([x,i])=>{ const m=P(x), at=String(o.date); if(+i.price>0 && at>=String(m.paAt)){ m.pa=+i.price; m.paAt=at; m.paV=x.v; m.paQ=+i.qty; } });
  });
  (neuf?[...st.ev,{ k:neuf }]:st.ev).forEach(e=>{ if(e.x||M.has(e.k)) return; const r=e.k[0]==="p"?catalogProducts.find(p=>"p"+p.id===e.k):ckProd(e.k.slice(2)); if(r){ const v=fv(r); P({ k:e.k, r, name:shortName(v), family:r.family }).v=v; M.get(e.k).size=v.size||1; } });
  delais.sort((a,b)=>a-b); const lead=delais.length?Math.max(1,Math.ceil(delais[Math.floor(delais.length/2)])):SK.DEF.lead, sec=secours([...M.values()]);
  const L=[...M.values()].map(m=>{ m.it=st.it[m.k]||{}; m.hide=!!m.it.hide; if(m.r&&!m.v){ m.v=fv(m.r); m.size=m.v.size||1; } if(m.v) m.v=(m.r&&fmts(m.r).length?fv(m.r,m.v.packId):m.r)||m.v; m.c=SK.calc({ now, D:m.D, I:m.I, E:st.ev.filter(e=>e.k===m.k).concat(m.B), it:m.it, set:st.set, lead, secours:sec[m.k] }); return m; });
  const rg=m=>m.c.et==="vide"?0:m.c.fin!=null?1:2; L.sort((a,b)=>rg(a)-rg(b)||(a.c.fin||0)-(b.c.fin||0)||a.name.localeCompare(b.name));
  _memo={ sig, cat:catalogProducts, L }; return L;
}
const suivis=()=>liste().filter(m=>!m.hide && (m.D.length||m.c.last||m.c.q>0));
const de=k=>liste().find(m=>m.k===k)||null;
/* Activité indiquée dans le conseiller : un rythme de départ, en attendant mieux */
function secours(L){
  const out={}, s=cvSaved(); if(!s || !s.mien || CV_P[s.p].ev) return out; const base={ a:s.a, b:s.b, ab:s.a+s.b, j:1 };
  CV_P[s.p].n.forEach(([id,d,n0,per0])=>{ const N=CV_N[id], [n,per]=s.rate[id]||[n0,per0], j=n/per*base[d]*s.o/7; if(!(j>0)) return;
    const X=L.filter(m=>m.v&&!out[m.k]&&N.rx.test(srNorm(m.v.name))&&!(N.no&&N.no.test(srNorm(m.v.name)))).map(m=>[m,cvCount(m.v,N)]).filter(x=>x[1]); X.forEach(([m,c])=>{ out[m.k]=j/X.length/(c/(m.v.size||1)); }); });
  return out;
}

/* ---------- Mots : quantités et dates ---------- */
const mot=s=>{ const w=fmtWord(s).toLowerCase(); return /^[a-zà-öø-ÿ]{3,}$/.test(w)?w:""; };
const unite=m=>m.r&&fmts(m.r).length?mot(fmtBaseName(m.r)):mot(m.v?packLabel(m.v):"");
const gros=m=>{ if(!m.r||!fmts(m.r).length) return null; const v=m.size>1?m.v:fmts(m.r).filter(k=>+k.size>1).sort((a,b)=>b.size-a.size).map(k=>fv(m.r,k.id))[0]; return v&&v.size>1?v:null; };
const rond=(x,fin)=>{ if(fin) return Math.round(x*10)/10; if(x<10) return Math.round(x*2)/2; const p=Math.pow(10,Math.max(0,Math.floor(Math.log10(x))-1)); return Math.round(x/p)*p; };
const dec=n=>(+n||0).toLocaleString(loc(),{ maximumFractionDigits:2 });
const qu=(n,u)=>u?dec(n)+"\u00a0"+plur(n,u):dec(n);
function qt(m,q,exact){                    // « 2 cartons et 340 pièces »
  if(q<=0) return S("rien"); const g=gros(m), u=unite(m); if(!g) return qu(exact?q:Math.max(.5,rond(q)),u);
  let n=Math.floor(q/g.size+1e-9), r=q-n*g.size; if(!exact){ r=Math.round(rond(r)); if(n>=1&&r<g.size*(n>=3?.1:.05)) r=0; if(n>=10) r=0; if(r>=g.size){ n++; r=0; } } else r=Math.round(r*100)/100;
  const a=qu(n,mot(g.unit)||g.unit), b=qu(r,u); return n&&r?S("et",{ a, b }):n?a:b;
}
const sur=m=>m.c.last&&m.c.age<.5;
const qe=m=>m.c.q<=0?S(m.c.last&&m.c.last.q<=0||sur(m)?"rien":"rien_p"):!m.c.connu?S("recu",{ q:qt(m,m.c.q,1) }):sur(m)?qt(m,m.c.q):S("env",{ q:qt(m,m.c.q) });
const er=s=>lang==="fr"?s.replace(/(^|\s)1 (?=[a-zé]{3})/,"$11er "):s;
const dl=t=>{ const x=new Date(t), n=new Date(), k=Math.round((new Date(x.getFullYear(),x.getMonth(),x.getDate())-new Date(n.getFullYear(),n.getMonth(),n.getDate()))/J);
  return k===0?I18N.es_today[lang]:k===1?I18N.es_tomorrow[lang]:k===-1?I18N.es_yesterday[lang]:(lang==="fr"?"le ":"")+er(x.toLocaleDateString(loc(),{ weekday:"long", day:"numeric", month:"long" })); };
/* « jusqu'au mardi », « jusqu'à demain » : l'article se contracte en français */
const dj=(k,v,t)=>{ let s=S(k,Object.assign({ d:dl(t) },v)); return lang==="fr"?s.replace("jusqu'à le ","jusqu'au "):s; };
const dc=t=>er(new Date(t).toLocaleDateString(loc(),{ day:"numeric", month:"short" }));
const titreFin=m=>{ const s=m.c.jrs<1?S("h_fin0",{ p:m.name }):S("h_fin",{ n:njrs(m.c.jrs), p:m.name }); return lang==="fr"?s.replace(/ de (?=[aeiouyéèêâîôûœ])/i," d'"):s; };
const njrs=j=>j<1?S("reste_0"):Math.floor(j)===1?S("reste_1"):S("reste_j",{ n:Math.floor(j) });
const ry=m=>{ const r=m.c.r, u=unite(m); return r>=1?S("par_j",{ q:qu(rond(r),u) }):r*7>=1?S("par_s",{ q:qu(rond(r*7),u) }):S("par_m",{ q:qu(rond(r*30),u) }); };
const vign=(m,c)=>`<span class="ck-th ${artTint(m.family)} ${c||""}" aria-hidden="true">${thumbHTML(m.v||m)}</span>`;
const agir=m=>(m.c.et==="bas"||m.c.et==="vide") && !m.c.enRoute;

/* ---------- Ce qu'il faut commander ---------- */
/* Des centaines de pièces au détail sont pénibles à préparer : un paquet passe devant s'il ne coûte pas 8 % de plus */
const gene=o=>o.cout*(o.v.packId!=null&&(o.v.size||1)===1&&o.q>=50?1.08:1);
/* Le format qui couvre le besoin au plus bas prix ; un lot de prix par quantité est pris s'il ne coûte pas plus */
function offre(m, b){
  if(!m.r || !(b>0)) return null; const F=fmts(m.r), V=F.length?F.map(k=>fv(m.r,k.id)):[m.r], out=[];
  V.forEach(v=>{ const sz=v.size||1, dispo=typeof v.stock==="number"?Math.max(0,v.stock):null; let q=Math.max(1,Math.ceil(b/sz-1e-6)), lot=false, court=false; if(dispo!=null&&q>dispo){ q=dispo; court=true; } if(q<1) return;
    let pu=unitPriceFor(v,q); const t=pu>0&&tierNext(v,q); if(t && +t.min*+t.price<=q*pu && (dispo==null||+t.min<=dispo)){ q=+t.min; pu=unitPriceFor(v,q); lot=true; }
    out.push({ m, v, q, pu, lot, court, cout:pu>0?pu*q:Infinity, base:q*sz }); });
  return out.sort((a,b)=>a.court-b.court||(a.court?b.base-a.base:0)||gene(a)-gene(b)||a.q-b.q)[0]||null;
}
const horizon=()=>st.set.til>Date.now()+J/4?Math.min(180,Math.max(1,(st.set.til-Date.now())/J)):st.set.h||30;
function pret(h){
  const b=st.set.bud, P=pretH(h||horizon()); if(h||!(b>0)||P.tot<=b) return P;
  const n=SK.tenir(P.h,b,x=>pretH(x).tot), Q=n?pretH(n):pretH(1); return Object.assign(Q,{ plein:P, court:!n }); }
function pretH(h){
  const now=Date.now(), act=st.set.act, L=[], out=[];
  suivis().forEach(m=>{ const b=SK.besoin(m.c,h,now,act), o=b>0?offre(m,b):null; if(o) L.push(Object.assign(o,{ tient:SK.finDe(m.c.q+m.c.enRoute+o.base,m.c.r,now,act) })); else if(b>0&&m.r) out.push(m); });
  return { h, L, out, tot:L.reduce((a,l)=>a+(l.pu>0?l.pu*l.q:0),0) };
}
/* Feuille de vérification du Portail (celle de « Renouveler ») : prix, stock, livraison, puis envoi */
async function commander(titre, L, fait){
  const me=rn={ key:"stock", ref:"", date:"", titre, sub:S("p_sub"), fait, lines:L.map(l=>({ name:l.v.name, productId:l.v.id, packId:l.v.packId, family:l.v.family||"", want:l.q, old:l.q, prix:l.prix||null })), form:{ delivery:"delivery", zone:null, phone:null, note:"" }, open:false, busy:false, ready:false, err:"" };
  const d=lastOrder(); if(d){ if(d.delivery==="pickup") me.form.delivery="pickup"; me.form.zone=d.zone||null; me.form.phone=(d.raw&&d.raw.client_phone)||null; }
  rnShow(); await Promise.all([ ckRefreshCatalog(false), loadAddresses().catch(()=>[]), loadClientProfileDoc().catch(()=>null), myPricingTried?null:loadMyPricing() ]).catch(()=>{});
  if(rn!==me) return; me.ready=true; if(me.form.zone==null) me.form.zone=myZone(); if(me.form.phone==null) me.form.phone=myPhone(); rnDraw(true);
}

/* ---------- Paniers gardés ---------- */
const paniers=()=>Object.entries(lire()?st.bk:{}).filter(([,b])=>!b.del).map(([id,b])=>({ id, b, e:etat(b) })).sort((a,b)=>(a.e.du===b.e.du?0:a.e.du?-1:1)||(a.e.next||9e15)-(b.e.next||9e15)||String(a.b.n).localeCompare(String(b.b.n)));
const vl=l=>{ const r=(l.id!=null&&catalogProducts.find(p=>String(p.id)===String(l.id)))||ckProd(l.n); return !r?null:fmts(r).length?fv(r,l.p==null?undefined:l.p):r; };
function etat(b){
  const now=Date.now(), L=(b.l||[]).map(l=>{ const v=vl(l), off=!v||fmtOut(v), pu=v?unitPriceFor(v,l.q):null; return { l, v, off, pu, q:l.q, prix:l.pu||null }; });
  const ok=L.filter(x=>!x.off), tot=ok.reduce((a,x)=>a+(x.pu>0?x.pu*x.q:0),0), cmp=L.filter(x=>x.v&&x.pu>0&&x.prix>0), diff=cmp.reduce((a,x)=>a+(x.pu-x.prix)*x.q,0), next=SK.echeance(b,now);
  return { L, ok, tot, diff:Math.round(diff), off:catalogProducts.length?L.length-ok.length:0, next, du:next!=null&&next<=now+12*36e5, max:b.max>0&&tot>b.max };
}
const lignesDe=L=>L.map(x=>{ const o={ id:x.v.id!=null?x.v.id:null, n:rootOf(x.v).name, q:x.q }; if(x.v.packId!=null) o.p=x.v.packId; const pu=unitPriceFor(x.v,x.q); if(pu>0) o.pu=pu; return o; });

/* ---------- Alertes ---------- */
function alertes(){
  if(!lire() || !catalogProducts.length) return []; const N=[], now=Date.now(), off=st.set.off||{}, iso=t=>new Date(Math.min(t,now)).toISOString(), A=(id,title,text,date,x)=>N.push(Object.assign({ id:"s:"+id, cat:"stock", title, text, date:iso(date), go:"stock", vue:"stock" },x));
  suivis().forEach(m=>{ const c=m.c, p=m.name, cyc=Math.round(Math.max(c.last?c.last.at:0,...m.D.map(d=>d.at))/6e4);        // une alerte par cycle : elle revient après une livraison ou un comptage
    if(c.et==="vide"&&(c.r>0||c.last)) A("z"+m.k+":"+cyc,S("n_zero",{ p }),S(c.enRoute?"n_route":"n_cmd"),c.zero||now,{ warn:!c.enRoute, k:m.k });
    else if(c.et==="bas") A("b"+m.k+":"+cyc,S("n_bas",{ p }),(c.fin!=null?dj("n_bas_t",{ q:qe(m) },c.fin):S("n_min",{ q:qe(m) }))+(c.enRoute?". "+S("n_route"):""),c.avertir!=null?c.avertir:now,{ warn:!c.enRoute, k:m.k });
    if(c.hausse&&c.hausse.pct>0&&!off.hausse) A("h"+m.k+":"+Math.round(c.hausse.at/6e4),S("n_hausse",{ p }),S("n_hausse_t",{ n:c.hausse.pct }),c.hausse.at,{ k:m.k });
    if(m.r&&m.pa&&m.paV&&!off.prix){ const v=fmts(m.r).length?fv(m.r,m.paV.packId):m.r, pu=v&&unitPriceFor(v,m.paQ); if(pu>0&&Math.abs(pu/m.pa-1)>=.01) A("p"+m.k+":"+Math.round(m.pa)+":"+Math.round(pu),S(pu<m.pa?"n_prix_b":"n_prix_h",{ p }),S("n_prix_t",{ a:money(m.pa), b:money(pu) }),now,{ k:m.k }); }
    if(m.r&&c.r>0&&!off.dispo){ const b=fmtBase(m.r); if(b!=null&&b<c.r*30) A("d"+m.k+":"+(b<=0?0:1)+":"+new Date(now).toISOString().slice(0,7),S("n_dispo",{ p }),S(b<=0?"n_dispo_0":"n_dispo_t"),now,{ k:m.k }); } });
  if(!off.panier){ paniers().forEach(({id,b,e})=>{ const p=b.n, x={ vue:"paniers" };
      if(e.du) A("j"+id+":"+Math.round(e.next/J),S("n_pj",{ p }),S(e.ok.length===1?"p_n1":"p_n",{ n:e.ok.length })+(e.tot?" · "+money(e.tot):""),e.next,x);
      if(b.prix&&Math.abs(e.diff)>=1) A("c"+id+":"+e.diff,S("n_pp",{ p }),S(e.diff>0?"p_hausse":"p_baisse",{ x:money(Math.abs(e.diff)) }),now,x);
      if(e.max) A("m"+id+":"+b.max,S("n_pm",{ p }),money(e.tot)+" / "+money(b.max),now,Object.assign({ warn:true },x)); });
    try{ const c=JSON.parse(localStorage.getItem(cartKey(sid))||"null"); if(c&&(c.lines||[]).length&&now-c.at>J&&now-c.at<30*J) A("w"+Math.round(c.at/6e4),S("n_cart"),S("n_cart_t",{ n:S(c.lines.length===1?"p_n1":"p_n",{ n:c.lines.length }) }),c.at+J,{ go:"new" }); }catch(e){} }
  return N.sort((a,b)=>(b.warn?1:0)-(a.warn?1:0));
}

/* ---------- Écran ---------- */
async function corps(){
  if(CONFIGURED && !emailVerified()) return `<div class="card"><p>${t("es_verify")}</p></div>`;
  await loadClientSnapshot(); if(!catalogProducts.length) await loadCatalog(true); recevoir(_profDoc); lire();
  if(st&&st.set.pt&&_profDoc&&!(_profDoc.besoins&&Date.now()-_profDoc.besoins.at<6*36e5)) envoyer(1500);   // le partage suit le temps qui passe
  return `<div id="sk">${dedans()}</div>`;
}
function dedans(){
  const n=alertes().length, B=(k,l)=>`<button class="${vue===k?"active":""}" aria-pressed="${vue===k}" data-sk="vue|${k}">${l}</button>`;
  return `<div class="cs-subnav sk-nav">${B("stock",S("v_stock"))}${B("paniers",S("v_paniers"))}${B("bilan",S("v_bilan"))}${B("alertes",S("v_alertes")+(n?" ("+n+")":""))}</div>
    <p class="es-note" id="sk-att" ${att&&navigator.onLine===false?"":"hidden"}>${S("mem")}</p>${vue==="paniers"?hPaniers():vue==="bilan"?hBilan():vue==="alertes"?hAlertes():hStock()}`;
}
function refaire(foyer){ const r=el("sk"); if(!r) return; const y=window.scrollY; r.innerHTML=dedans(); window.scrollTo(0,y); const f=foyer&&r.querySelector(foyer); if(f) f.focus({preventScroll:true}); }

function tete(L){
  const A=L.filter(agir), a=A[0], n=A.length-1, P=pret(), prem=L.find(m=>m.c.fin!=null&&m.c.q>0), R=L.find(m=>(m.c.et==="bas"||m.c.et==="vide")&&m.c.enRoute); let h, s="";
  if(a){ h=a.c.q<=0?S("h_zero",{ p:a.name }):titreFin(a); if(a.c.q>0&&a.c.fin==null) h=S("n_min",{ q:qe(a) })+" : "+a.name;
    s=(a.c.avant!=null&&a.c.avant>Date.now()+J/2?S("s_avant",{ d:dl(a.c.avant) }):S("s_vite",{ n:a.c.lead }))+(n>0?" "+(n===1?S("s_autre1"):S("s_autres",{ n })):""); }
  else if(R){ const d=R.c.I.filter(i=>i.at!=null).map(i=>i.at).sort((x,y)=>x-y)[0]; h=R.c.q>0&&R.c.fin!=null?titreFin(R):S("h_zero",{ p:R.name }); s=d?S("s_route",{ d:dl(Math.max(d,Date.now())) }):S("s_route0"); }
  else if(prem){ h=S(prem.c.jrs>7?"h_rien":"h_rien_n"); s=S("s_premier",{ p:prem.name, d:dl(prem.c.fin) }); } else { h=S("h_compte"); s=S("s_compte"); }
  let val=0; L.forEach(m=>{ const pu=m.v&&unitPriceFor(m.v,1); if(pu>0) val+=m.c.q/(m.v.size||1)*pu; });
  return `<div class="sk-top${a?" warn":""}"><div><h2>${esc(h)}</h2><p>${esc(s)}</p>${val>0?`<small>${S("valeur",{ x:money(rond(val)) })}</small>`:""}</div>
    <div class="sk-top-a">${P.L.length?`<button class="btn sk-go" data-sk="vue|paniers">${ckI("cart",17)}${S("b_panier")}${P.tot?`<span class="ck-num">${money(P.tot)}</span>`:""}</button>`:""}<button class="btn outline" data-sk="tour">${ckI("check",17)}${S("b_tour")}</button></div></div>`;
}
/* Une barre = les jours couverts. Plein : ce qui est là. Hachuré : après la livraison attendue. Le texte dit la même chose. */
function barre(m, hz){
  const c=m.c, now=Date.now(), x=ms=>Math.max(0,Math.min(100,(ms-now)/(hz*J)*100)), f=n=>n.toFixed(2)+"%"; let h="";
  if(c.connu && c.r<=0 && c.q>0) h=`<u class="calme" style="left:0;width:100%"></u>`;
  if(c.fin!=null&&c.q>0) h+=`<u class="n-${c.et}" style="left:0;width:max(5px,${f(x(c.fin))})"></u>`;
  const D=c.I.filter(i=>i.at!=null&&i.at<now+hz*J).sort((a,b)=>a.at-b.at); if(D.length&&c.r>0&&c.fin2!=null){ const a=Math.max(c.q>0?c.fin:now,Math.min(now+hz*J,c.trou?c.trou.b:0)), w=x(c.fin2)-x(a); if(w>0) h+=`<u class="att" style="left:${f(x(a))};width:${f(w)}"></u>`; }
  D.forEach(i=>{ h+=`<i class="liv" style="left:${f(Math.max(1.5,x(i.at)))}" title="${esc(S("s_route",{ d:dl(Math.max(i.at,now)) }))}"></i>`; });
  if(!c.connu) h=`<u class="inc" style="left:0;width:100%"></u>`+h; return h;
}
function quand(m){ const c=m.c; return !c.connu?[S("inc"),"inc"]:c.q<=0?[S("fini"),"vide"]:c.fin==null?[S("calme"),""]:c.jrs>HZ?[S("plus6"),""]:[njrs(c.jrs),c.et==="bas"?"bas":""]; }
function rang(m){
  const c=m.c, [w,k]=quand(m), sous=c.trou&&c.trou.b-c.trou.a>J/2?S("trou",{ a:dc(c.trou.a), b:dc(c.trou.b) }):!c.connu?S("inc_p"):"", inc=c.enRoute>0?S("attendu",{ q:qt(m,c.enRoute,1) }):"";
  return `<li class="sk-r"><button class="sk-p" data-sk="fiche|${esc(m.k)}">${vign(m)}<span><b>${esc(m.name)}</b><small>${esc(cap(qe(m)))}${c.averif&&c.q>0?" · "+S("verif"):""}${inc?` <em>${esc(inc)}</em>`:""}</small></span></button>
    <span class="sk-b" aria-hidden="true">${barre(m,HZ)}</span>
    <span class="sk-w ${k}"><b>${esc(w)}</b>${c.fin!=null&&c.q>0&&c.jrs<=HZ?`<small>${dc(c.fin)}</small>`:""}</span>
    <button class="btn sm outline" data-sk="compte|${esc(m.k)}" aria-label="${esc(S("compter")+" : "+m.name)}">${S("compter")}</button>${sous?`<small class="sk-s">${esc(sous)}</small>`:""}</li>`;
}
function hStock(){
  const L=suivis(), cach=liste().filter(m=>m.hide), now=Date.now();
  const outils=`<div class="sk-tools"><button class="more" data-sk="ajout">${S("b_ajout")}</button>${L.length?`<button class="more" data-sk="feuille">${S("b_feuille")}</button>`:""}${cach.length?`<button class="more" data-sk="caches">${cach.length===1?S("caches1"):S("cachesn",{ n:cach.length })}</button>`:""}</div>`;
  if(!L.length) return esVide(S("vide_t"),S("vide_p"),`<div class="sk-vide"><button class="btn" data-sk="ajout">${S("b_ajout")}</button></div>`)+(cach.length?outils:"");
  const sem=[0,1,2,3,4,5].map(i=>`<span style="left:${(i*7/HZ*100).toFixed(2)}%">${i?dc(now+i*7*J):S("auj")}</span>`).join(""), act=st.set.act&&st.set.act.until>now?st.set.act:null, pct=act?act.pct:0;
  return `${tete(L)}
    <div class="es-card sk-f"><h3>${S("frise")}</h3><div class="sk-ax" aria-hidden="true"><div>${sem}</div></div><ul>${L.map(rang).join("")}</ul>
      <div class="sk-lg" aria-hidden="true"><span><u class="n-ok"></u>${S("legende_a")}</span><span><u class="n-bas"></u>${S("legende_c")}</span>${L.some(m=>m.c.I.some(i=>i.at!=null)&&m.c.r>0)?`<span><u class="att"></u>${S("legende_b")}</span>`:""}</div></div>
    ${L.some(m=>m.c.r>0)?`<div class="es-card sk-act"><div><h3 id="sk-act-t">${S("act_t")}</h3><p class="es-note">${S("act_p")}</p></div><div class="sk-act-r">${seg("act",[[-50,"− 50 %"],[0,S("act_0")],[30,"+ 30 %"],[50,"+ 50 %"],[100,S("act_x2")]],pct,"sk-act-t")}${act?`<label class="sk-du">${S("act_j")} <input type="date" id="sk-until" value="${iso(act.until)}" min="${iso(now+J)}"></label>`:""}</div></div>`:""}
    ${outils}<p class="sk-pied">${S("compte")}</p>`;
}
const iso=ms=>{ const d=new Date(ms); return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0"); };
const seg=(n,O,v,lab)=>`<div class="cv-seg sk-seg" role="radiogroup" aria-labelledby="${lab}">${O.map(([k,l])=>`<label class="${String(k)===String(v)?"on":""}"><input type="radio" name="sk-${n}" value="${k}" ${String(k)===String(v)?"checked":""}>${l}</label>`).join("")}</div>`;

/* ---------- Paniers ---------- */
function hPaniers(){
  const P=pret(), B=paniers(), L=suivis(), su=L.some(m=>m.c.r>0), d=lastOrder(), now=Date.now(), til=st.set.til>now+J/4?st.set.til:0, F=P.plein, bz=su&&besoins();
  return `<div class="es-card sk-pr"><div class="sk-pr-h"><div><h3>${S("p_pret")}</h3><p class="es-note">${S("p_pret_p")}</p></div>${su?`<div><span class="sk-lab" id="sk-h-t">${S("p_tenir")}</span>${seg("h",H.map(h=>[h,S("p_"+h)]).concat([["d",S("p_date")]]),til?"d":st.set.h||30,"sk-h-t")}</div>`:""}</div>
      ${su?`<div class="sk-lim">${til?`<label>${S("p_date_l")} <input type="date" id="sk-til" value="${iso(til)}" min="${iso(now+J)}" max="${iso(now+180*J)}"></label>`:""}<label>${S("p_bud")} <input id="sk-bud" type="text" inputmode="numeric" autocomplete="off" placeholder="${S("p_bud_ph")}" value="${st.set.bud>0?dec(st.set.bud):""}"></label>${F?`<p role="status" class="${P.court?"non":""}">${esc(P.court?S("p_bud_non",{ x:money(P.tot) }):dj("p_bud_ok",{ e:dl(now+F.h*J), x:money(F.tot) },now+P.h*J).replace("au lieu de le ","au lieu du "))}</p>`:""}</div>`:""}
      ${P.L.length||P.out.length?`<ul class="sk-pl">${P.L.map(l=>`<li>${vign(l.m)}<span><b>${esc(l.m.name)}</b><small>${l.tient?esc(dj("p_tient",{},l.tient)):""}</small>${l.court?`<em>${esc(S("p_court",{ q:dec(l.q) }))}</em>`:l.lot?`<em class="ok">${S("p_lot")}</em>`:""}</span><span class="sk-q"><b>${qfmt(l.v,l.q)}</b>${l.pu>0?`<small class="ck-num">${money(l.pu*l.q)}</small>`:""}</span></li>`).join("")}${P.out.map(m=>`<li class="off">${vign(m)}<span><b>${esc(m.name)}</b><em>${S("p_out")}</em></span></li>`).join("")}</ul>
      ${P.L.length?`<div class="sk-pf"><div>${P.tot?`<span>${t("cart_estimate")}</span><b class="ck-num">${money(P.tot)}</b>`:""}</div><button class="btn outline" data-sk="garder">${S("p_garder")}</button><button class="btn sk-go" data-sk="pret">${S("p_verif")}</button></div>`:""}`
      :`<p class="sk-rien">${ckI(su?"check":"pkg",18)}${S(su?"p_rien":"p_rien0")}</p>${su?"":`<button class="btn outline" data-sk="tour">${S("b_tour")}</button>`}`}</div>
    <div class="es-hr sk-hr"><h2 class="es-h">${S("p_miens")}</h2></div>
    ${B.length?`<div class="es-rows">${B.map(({id,b,e})=>{ const K=e.L.filter(x=>x.v); return `<article class="es-card sk-bk${e.du?" du":""}"><div class="sk-bk-m"><span class="es-th" aria-hidden="true">${K.slice(0,3).map(x=>`<span class="ck-th ${artTint(x.v.family)}">${thumbHTML(x.v)}</span>`).join("")}</span><div><b>${esc(b.n)}</b><small>${b.l.length===1?S("p_n1"):S("p_n",{ n:b.l.length })}${b.freq?" · "+S("f_"+b.freq):""}</small>
        ${e.du?`<em class="w">${S("p_auj")}</em>`:e.next?`<small>${esc(S("p_proch",{ d:dl(e.next) }))}</small>`:""}${Math.abs(e.diff)>=1?`<em class="${e.diff<0?"ok":""}">${S(e.diff>0?"p_hausse":"p_baisse",{ x:money(Math.abs(e.diff)) })}</em>`:""}${e.max?`<em class="d">${S("p_depasse",{ x:money(b.max) })}</em>`:""}${e.off?`<em class="d">${S("p_manque",{ n:e.off })}</em>`:""}</div></div>
      <b class="ck-num sk-bk-t">${e.tot?money(e.tot):""}</b><div class="sk-bk-a"><button class="btn sm outline" data-sk="edit|${id}">${S("p_ed")}</button><button class="btn sm ${e.du?"sk-go":"outline"}" data-sk="panier|${id}" ${e.ok.length?"":"disabled"}>${S("commander")}</button></div></article>`; }).join("")}</div>`:`<p class="muted sk-au">${S("p_aucun")}</p>`}
    <div class="sk-new"><span>${S("p_nouveau")}</span>${cart.length?`<button class="btn outline" data-sk="neuf|cart">${S("p_cart")}</button>`:""}${d?`<button class="btn outline" data-sk="neuf|last">${S("p_last")}</button>`:""}<button class="btn outline" data-sk="neuf|vide">${S("p_zero")}</button></div>
    ${bz?`<div class="es-card sk-pt"><h3>${S("pt_t")}</h3><p class="es-note">${S("pt_p")}</p><label class="sk-ck"><input type="checkbox" id="sk-pt" ${st.set.pt?"checked":""}><span>${S("pt_on")}</span></label>
      <div class="sk-vu${st.set.pt?" on":""}"><b>${S(st.set.pt?"pt_v":"pt_x")}</b>${bz.l.length?`<ul>${bz.l.map(x=>{ const m=L.find(m=>m.r&&m.r.id===x.id); return `<li><span>${esc(m.name)}</span><span>${esc(S("pt_l",{ q:qt(m,x.q,1), d:dl(m.c.q>0?m.c.fin:now) }).replace("avant aujourd'hui","dès aujourd'hui"))}</span></li>`; }).join("")}</ul>`:`<p>${S("pt_0")}</p>`}</div></div>`:""}`;
}
const qfmt=(v,q)=>{ const u=v.packId!=null?mot(v.unit)||v.unit:mot(packLabel(v)); return esc(qu(q,u)); };

/* ---------- Bilan : ce que le client utilise, ce que cela coûte, ce qu'il pourrait payer de moins ---------- */
const prixU=m=>{ const v=m.v, pu=v&&unitPriceFor(v,m.paQ||1)||m.pa; return pu>0?pu/(v&&v.size||1):0; };      // prix d'une unité de base, comme il l'achète aujourd'hui
function economie(m){
  const u0=prixU(m), r=m.c.r; if(!m.r||!(r>0)||!(u0>0)||!m.pa) return null; const F=fmts(m.r), V=F.length?F.map(k=>fv(m.r,k.id)):[m.r]; let best=null;
  V.forEach(v=>{ let q=1, g=0; while(q&&g++<12){ const pu=unitPriceFor(v,q), base=q*(v.size||1), j=base/r, gain=(u0-pu/(v.size||1))*r*30; if(pu>0&&j<=90&&(typeof v.stock!=="number"||v.stock>=q)&&gain>=100&&gain>=u0*r*30*.01&&(!best||gain>best.gain+1)) best={ m, v, q, pu, gain, j }; const t=tierNext(v,q); q=t?+t.min:0; } });
  return best;
}
function bilan(){
  const now=Date.now(), d=new Date(now), act=st.set.act, mo=i=>+new Date(d.getFullYear(),d.getMonth()+i,1), L=suivis().filter(m=>m.c.r>0||m.c.pts.some((p,i)=>i&&p[1]<m.c.pts[i-1][1])), deb=Math.min(now,...L.map(m=>m.c.pts.length?m.c.pts[0][0]:now));
  const M=[]; for(let i=-5;i<=0;i++){ const a=mo(i), b=Math.min(now,mo(i+1)); if(mo(i+1)<=deb) continue; M.push({ a, v:L.reduce((s,m)=>s+SK.conso(m.c,a,b,act)*prixU(m),0), part:a<deb }); }
  const P=L.filter(m=>m.c.r>0).map(m=>({ m, q:m.c.r*30, c:m.c.r*30*prixU(m) })).sort((a,b)=>b.c-a.c), suite=(a,b)=>P.reduce((s,x)=>s+x.m.c.r*SK.jours(a,b,act)*prixU(x.m),0);
  const perte=L.reduce((s,m)=>s+SK_pertes(m,now-90*J)*prixU(m),0);
  return { M, P, tot:P.reduce((s,x)=>s+x.c,0), fin:M.length?M[M.length-1].v+suite(now,mo(1)):0, proch:suite(mo(1),mo(2)), perte, E:P.map(x=>economie(x.m)).filter(Boolean).sort((a,b)=>b.gain-a.gain), deb };
}
const SK_pertes=(m,a)=>st.ev.filter(e=>e.k===m.k&&e.t==="-"&&!e.x&&e.at>=a).reduce((s,e)=>s+e.q,0);
const mF=x=>money(rond(x)).replace(/ /g,"\u00a0"), moisN=(t,l)=>cap(new Date(t).toLocaleDateString(loc(),{ month:l||"short" }));
function hBilan(){
  const B=bilan(); if(!B.P.length) return esVide(S("b_vide"),S("b_vide_p"),`<div class="sk-vide"><button class="btn" data-sk="tour">${S("b_tour")}</button></div>`);
  const c=B.M[B.M.length-1], max=Math.max(1,B.fin,...B.M.map(x=>x.v));
  return `<div class="sk-top"><div><h2>${esc(S("b_mois",{ x:mF(B.fin) }))}</h2><p>${esc(S("b_fin",{ x:mF(c.v) }))} ${esc(S("b_proch",{ x:mF(B.proch) }))}</p><small>${S("b_est")}</small></div></div>
    <div class="es-card sk-bi"><h3>${S("b_par")}</h3><ul class="sk-mo">${B.M.map(x=>`<li><b class="ck-num">${mF(x.v)}</b><span aria-hidden="true">${x===c?`<i class="att" style="height:${((B.fin-x.v)/max*100).toFixed(1)}%"></i>`:""}<i style="height:${(x.v/max*100).toFixed(1)}%"></i></span><small>${esc(moisN(x.a))}${x===c?`<br>${S("b_cours")}`:x.part?"<br>"+esc(dc(B.deb))+" →":""}</small></li>`).join("")}</ul></div>
    <div class="es-card sk-bi"><h3>${S("b_eco")}</h3>${B.E.length?`<ul class="sk-pl">${B.E.map(e=>`<li>${vign(e.m)}<span><b>${esc(e.m.name)}</b><small>${esc(S("b_eco_l",{ q:"\u0001" })).replace("\u0001",qfmt(e.v,e.q))}${e.v.packId!=null&&e.v.size>1&&e.v.size!==e.m.size?` (${esc(fmtLabel(e.v))})`:""}. ${esc(S("b_eco_d",{ n:Math.max(1,Math.round(e.j)) }))}</small><em class="ok">${esc(S("b_eco_g",{ x:mF(e.gain) }))}</em></span><button class="btn sm outline" data-sk="eco|${esc(e.m.k)}">${S("commander")}</button></li>`).join("")}</ul>`:`<p class="sk-rien">${ckI("check",18)}${S("b_eco_0")}</p>`}</div>
    <div class="es-card sk-bi"><h3>${S("b_det")}</h3><table class="sk-tb"><thead><tr><th>${S("b_pdt")}</th><th>${S("b_m")}</th><th>${S("b_c")}</th></tr></thead><tbody>${B.P.map(x=>`<tr><td><button class="more" data-sk="fiche|${esc(x.m.k)}">${esc(x.m.name)}</button></td><td>${esc(qt(x.m,x.q))}</td><td class="ck-num">${x.c>0?mF(x.c):"—"}</td></tr>`).join("")}</tbody><tfoot><tr><td>${S("b_tot")}</td><td></td><td class="ck-num">${mF(B.tot)}</td></tr></tfoot></table>${B.perte>0?`<p class="es-note">${esc(S("b_perte",{ x:mF(B.perte) }))}</p>`:""}</div>
    <div class="sk-tools"><button class="more" data-sk="bilanpdf">${S("b_pdf")}</button></div>`;
}
function bilanpdf(){
  if(!pdfPret()) return toast(t("es_pdf_ko")); const l=lang; lang="fr";
  try{ const B=bilan(), D=DOC.pdf({ titre:"Bilan de consommation", sous:session.name||"", public:true });
    D.tableau({ cols:[{t:"Mois"},{t:"Utilisé (estimation)",l:60}], lignes:B.M.map((x,i)=>[cap(new Date(x.a).toLocaleDateString("fr-FR",{ month:"long", year:"numeric" }))+(i===B.M.length-1?" (en cours)":""), mF(x.v)]) });
    D.tableau({ cols:[{t:"Produit"},{t:"Par mois",l:50},{t:"Coût par mois",l:42}], lignes:B.P.map(x=>[x.m.name, qt(x.m,x.q), x.c>0?mF(x.c):""]).concat([["Total","",mF(B.tot)]]) });
    D.fin().save(DOC.nom("Bilan", iso(Date.now()))+".pdf"); } finally{ lang=l; }
}

/* ---------- Alertes ---------- */
function hAlertes(){
  const A=alertes(), rd=notifReadSet(), off=st.set.off||{}, j=st.set.j!=null?st.set.j:SK.DEF.j, C=(k,l)=>`<label class="sk-ck"><input type="checkbox" data-skoff="${k}" ${off[k]?"":"checked"}><span>${l}</span></label>`;
  return `<h2 class="es-h">${S("al_now")}</h2>${A.length?`<div class="cs-notifs sk-al">${A.map(n=>`<button class="cs-notif ${rd.has(n.id)?"":"unread"} ${n.warn?"warn":""}" data-sk="alerte|${esc(n.id)}"><span class="cs-dot"></span><span class="cs-nb"><b>${esc(n.title)}</b><span>${esc(n.text)}</span></span></button>`).join("")}</div>`:`<div class="es-card es-none">${ckI("check",22)}<p>${S("al_no")}</p></div>`}
    <div class="sk-2"><div class="es-card"><h3>${S("al_reg")}</h3><p class="sk-lab sk-lab1" id="sk-j-t">${S("al_j")}</p>${seg("j",[3,7,10,14].map(n=>[n,S("a_jav",{ n })]),j,"sk-j-t")}<p class="es-note">${S("al_jp")}</p>
      <div class="sk-cks">${C("panier",S("al_panier"))}${C("prix",S("al_prix"))}${C("dispo",S("al_dispo"))}${C("hausse",S("al_hausse"))}</div></div>
    <div class="es-card"><h3>${S("ag_t")}</h3><p class="es-note">${S("ag_p")}</p><button class="btn outline sk-ag" data-sk="agenda">${ckI("cal",17)}${S("ag_b")}</button></div></div>`;
}
/* Fichier d'agenda (.ics) : les jours où commander, avec une sonnerie à 9 h */
function agenda(){
  const J1={}, now=Date.now(), pose=(ms,x)=>{ const k=iso(Math.max(ms,now+J)); (J1[k]=J1[k]||[]).push(x); };
  suivis().forEach(m=>{ if(m.c.fin!=null&&m.c.fin<now+120*J&&!m.c.enRoute) pose(Math.min(m.c.avertir,m.c.avant),m.name); }); paniers().forEach(({b,e})=>{ if(e.next) pose(e.next,S("p_ren")+" "+b.n); });
  const K=Object.keys(J1).sort(); if(!K.length) return toast(S("ag_0")); const x=s=>String(s).replace(/([\\;,])/g,"\\$1").replace(/\n/g,"\\n"), z=new Date().toISOString().replace(/[-:]|\.\d+/g,"");
  const pli=l=>{ const B=new TextEncoder().encode(l); if(B.length<74) return l; let o="", n=0; for(const c of l){ const k=new TextEncoder().encode(c).length; if(n+k>72){ o+="\r\n "; n=1; } o+=c; n+=k; } return o; };
  const L=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//DISTRIVIA//Portail//FR","METHOD:PUBLISH"]; K.forEach(k=>{ const ti="DISTRIVIA : "+S("commander").toLowerCase()+" "+J1[k].join(", "), d=k.replace(/-/g,"");
    L.push("BEGIN:VEVENT","UID:stock-"+d+"-"+String(sid).slice(0,8)+"@distrivia","DTSTAMP:"+z,"DTSTART:"+d+"T090000","DTEND:"+d+"T091500",pli("SUMMARY:"+x(ti)),pli("URL:"+DISTRIVIA_BASE.lien(location.origin+location.pathname+"?stock=1")),"BEGIN:VALARM","ACTION:DISPLAY","TRIGGER:PT0M",pli("DESCRIPTION:"+x(ti)),"END:VALARM","END:VEVENT"); }); L.push("END:VCALENDAR");
  const a=document.createElement("a"), u=URL.createObjectURL(new Blob([L.join("\r\n")+"\r\n"],{ type:"text/calendar;charset=utf-8" })); a.href=u; a.download="distrivia-stock.ics"; document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(u),4e3);
}
/* Feuille à donner à un employé : produit, estimation, case à remplir */
function feuille(){
  if(!pdfPret()) return toast(t("es_pdf_ko")); const D=DOC.pdf({ titre:"Feuille de comptage", sous:session.name||"", public:true });
  D.tableau({ cols:[{t:"Produit"},{t:"Il devrait rester"},{t:"Compté",l:42},{t:"Remarque",l:42}], lignes:suivis().map(m=>{ const l=lang; lang="fr"; try{ return [m.name, m.c.connu?cap(qe(m)):"À compter", "", ""]; } finally{ lang=l; } }) });
  D.fin().save(DOC.nom("Comptage", iso(Date.now()))+".pdf");
}

/* ---------- Compter (un produit, ou le tour complet) ---------- */
let co=null;                       // { K:[produits], i, a, b, err, fait }
function compter(K){ K=K.filter(de); if(!K.length) return; co={ K, i:0 }; coInit(); coVoir(); }
function coInit(){ const m=de(co.K[co.i]), g=gros(m), q=m.c.connu?m.c.q:0; co.fait=null; co.err=""; if(g){ co.a=Math.floor(q/g.size+1e-9); let r=q-co.a*g.size; r=Math.round(sur(m)?r:rond(r)); if(r>=g.size){ co.a++; r=0; } co.b=r; } else { co.a=sur(m)?Math.round(q*100)/100:rond(q); co.b=0; } co.touch=false; }
const fld=(k,v,l)=>`<div class="sk-c"><label for="sk-${k}">${esc(l)}</label><div class="rn-q"><button type="button" data-sk="pas|${k}|-1" aria-label="${S("moins")}">${ckI("minus",17)}</button><input id="sk-${k}" type="text" inputmode="decimal" autocomplete="off" value="${v===""?"":String(v).replace(".",lang==="fr"||lang==="es"?",":".")}"><button type="button" data-sk="pas|${k}|1" aria-label="${S("plus")}">${ckI("plus",17)}</button></div></div>`;
function feuilleHTML(titre, corps, pied, sous){ return `<div class="rn sk-m"><div class="rn-h"><h3 id="sk-t" tabindex="-1">${titre}</h3><button class="x" data-sk="ferme" aria-label="${S("ferme")}">×</button>${sous?`<p>${sous}</p>`:""}</div><div class="rn-b">${corps}</div>${pied?`<div class="rn-f">${pied}</div>`:""}</div>`; }
function ouvrir(html, large){ const nouveau=!document.querySelector(".sk-m"); if(nouveau) openModal(html); else document.querySelector(".sk-m").parentNode.innerHTML=html; const r=document.querySelector(".sk-m"), m=r.parentNode; m.classList.add("rn-modal"); m.classList.toggle("sk-large",!!large); m.setAttribute("role","dialog"); m.setAttribute("aria-modal","true"); m.setAttribute("aria-labelledby","sk-t"); el("sk-t").focus({preventScroll:true}); }
function coVoir(foyer){
  const m=de(co.K[co.i]), n=co.K.length, c=m.c, g=gros(m), dern=co.i===n-1;
  const barr=n>1?`<div class="sk-tour"><span>${S("c_n",{ a:co.i+1, b:n })}</span><i><u style="width:${Math.round((co.i+(co.fait?1:0))/n*100)}%"></u></i></div>`:"";
  if(co.fait){ const k=c.r>0&&c.q>0;
    return ouvrir(feuilleHTML(S("f_t"),`${barr}<div class="sk-ok">${vign(m)}<div><b>${esc(m.name)}</b><p>${esc(cap(qe(m)))}</p></div></div><p class="sk-res">${co.fait.plus?S("f_plus"):k?`${esc(S("f_r",{ r:ry(m) }))}${c.fin?" <b>"+esc(dj("f_d",{},c.fin))+"</b>":""}`:c.q>0?S("f_n"):""}</p>${k&&!co.fait.plus?`<div class="sk-b big" aria-hidden="true">${barre(m,HZ)}</div>`:""}`,
      `<button class="ck-cta" data-sk="${n>1?"voir":"ferme"}">${n>1?S("voir_stock"):S("ferme")}</button>${agir(m)&&m.r?`<button class="more" data-sk="cmd|${esc(m.k)}">${S("commander")}</button>`:""}`)); }
  ouvrir(feuilleHTML(S("c_t"),`${barr}<div class="sk-ok">${vign(m,"xl")}<div><b>${esc(m.name)}</b><p>${esc(c.connu?c.q>0?S("c_est",{ q:qe(m) }):S("n_zero",{ p:m.name }):S("c_recu",{ q:qt(m,c.q,1) }))}</p></div></div>
    <div class="sk-cs">${g?fld("a",co.a,cap(plur(2,fmtLabel(g))))+fld("b",co.b,cap(plur(2,unite(m)||fmtBaseName(m.r)))):fld("a",co.a,cap(unite(m)?plur(2,unite(m)):S("m_q")))}</div><p class="cs-err" role="alert" ${co.err?"":'style="display:none"'}>${co.err}</p>`,
    `<button class="ck-cta" data-sk="ok">${dern?S("c_ok"):S("c_suiv")}</button><div class="sk-2b"><button class="more" data-sk="zero">${S("c_zero")}</button>${n>1?`<button class="more" data-sk="passe">${S("c_pass")}</button>`:""}</div>`));
  if(foyer){ const f=document.querySelector(foyer); if(f) f.focus({preventScroll:true}); }
}
const val=s=>{ s=String(s).trim().replace(/[\s\u00a0\u202f]/g,"").replace(",","."); return s===""?0:/^\d{1,7}(\.\d{1,2})?$/.test(s)?+s:null; };
function saisie(){ ["a","b"].forEach(k=>{ const e=el("sk-"+k); if(e){ const v=val(e.value); co[k]=v; } }); return co.a!=null&&co.b!=null; }
function coOk(zero){
  const m=de(co.K[co.i]), g=gros(m); if(zero){ co.a=co.b=0; } else if(!saisie()){ co.err=S("c_err"); const a=el("sk-a").value, b=el("sk-b")&&el("sk-b").value; co.a=val(a)==null?a:val(a); co.b=b==null?0:val(b)==null?b:val(b); coVoir(); return; }
  const q=g?co.a*g.size+co.b:co.a, avant=m.c, plus=avant.last&&q>avant.last.q+m.D.filter(d=>d.at>avant.last.at).reduce((s,d)=>s+d.q,0)+st.ev.concat(m.B).filter(e=>!e.x&&e.k===m.k&&e.at>avant.last.at&&e.t!=="n").reduce((s,e)=>s+(e.t==="+"?e.q:-e.q),0)+.01;
  noter(s=>s.ev.push(ev(m.k,"n",q))); suite({ plus });
}
function suite(f){ if(f && co.K.length===1 || co.i===co.K.length-1){ if(f) co.fait=f; else { finir(); return; } coVoir(); refaire(); return; } co.i++; coInit(); coVoir(); }
function finir(){ closeModal(); co=null; refaire(); }

/* ---------- Fiche d'un produit ---------- */
let fi=null;                       // { k, mv:"+"|"-", err }
function courbe(m){
  const now=Date.now(), c=m.c, W=isMobileP()?350:560, Ht=150, g=8, b=22, a=Math.max(now-60*J,c.pts.length?c.pts[0][0]:now-J), z=now+HZ*J, P=c.pts.filter(p=>p[0]>=a), F=c.F.filter(p=>p[0]<=z);
  const av=c.pts.filter(p=>p[0]<a).pop(); if(av&&P.length){ const p=P[0]; P.unshift([a,p[0]>av[0]?av[1]+(p[1]-av[1])*(a-av[0])/(p[0]-av[0]):av[1]]); } const last=c.F.find(p=>p[0]>z), fl=F[F.length-1]; if(last){ const r=(z-fl[0])/(last[0]-fl[0]); F.push([z,fl[1]+(last[1]-fl[1])*r]); } else if(c.r<=0) F.push([z,fl[1]]);
  const max=Math.max(1,...P.map(p=>p[1]),...F.map(p=>p[1])), x=t=>g+(t-a)/(z-a)*(W-2*g), y=q=>8+(1-q/max)*(Ht-b-8), d=L=>L.map((p,i)=>(i?"L":"M")+x(p[0]).toFixed(1)+" "+y(p[1]).toFixed(1)).join(" "), xn=x(now);
  const pose=(t,an)=>`<text x="${Math.max(g,Math.min(W-g,x(t))).toFixed(1)}" y="${Ht-5}" text-anchor="${an}">${t===now?S("auj"):dc(t)}</text>`;
  return `<svg class="sk-cv" viewBox="0 0 ${W} ${Ht}" role="img" aria-label="${esc(S("courbe"))}"><path class="z" d="M${g} ${Ht-b}H${W-g}"/><path class="a" d="${d(P)} L${xn.toFixed(1)} ${Ht-b} L${x(P.length?P[0][0]:now).toFixed(1)} ${Ht-b}Z"/><path class="p" d="${d(P)}"/><path class="f" d="${d(F)}"/><path class="n" d="M${xn.toFixed(1)} 4V${Ht-b}"/>
    ${c.last&&c.last.at>=a?`<circle cx="${x(c.last.at).toFixed(1)}" cy="${y(c.last.q).toFixed(1)}" r="4"/>`:""}${xn>90?pose(a,"start"):""}${pose(now,xn<60?"start":"middle")}${pose(z,"end")}</svg>`;
}
function fiche(k){ if(!de(k)) return; fi={ k }; fiVoir(); }
function fiVoir(foyer){
  const m=de(fi.k), c=m.c, j=m.it.j!=null?m.it.j:"", g0=st.set.j!=null?st.set.j:SK.DEF.j, u=unite(m), age=c.age==null?S("jamais"):c.age<.9&&new Date(c.last.at).getDate()===new Date().getDate()?S("age0"):c.age<1.9?S("age1"):S("agen",{ n:Math.round(c.age) });
  const E=m.D.map(d=>({ at:d.at, l:S("e_livre"), q:"+ "+qt(m,d.q,1), s:d.ref })).concat(m.B.map(b=>({ at:b.at, l:S("e_rendu"), q:"− "+qt(m,b.q,1), s:b.ref }))).concat(st.ev.filter(e=>e.k===m.k&&!e.x).map(e=>({ at:e.at, id:e.id, l:e.t==="n"?S("e_n"):e.t==="+"?S("m_plus"):S("m_moins"), q:(e.t==="n"?"":e.t==="+"?"+ ":"− ")+qt(m,e.q,1) }))).sort((a,b)=>b.at-a.at).slice(0,12);
  ouvrir(feuilleHTML(esc(m.name),`${c.connu||m.D.length?courbe(m):""}
    <dl class="es-figs sk-figs"><div><dt>${S("d_reste")}</dt><dd>${esc(cap(qe(m)))}</dd><small>${age}</small></div><div><dt>${S("d_rythme")}</dt><dd>${c.r>0?esc(ry(m)):"—"}</dd></div><div><dt>${S("d_fin")}</dt><dd class="${c.et==="bas"||c.et==="vide"?"k-late":""}">${c.q<=0?S("fini"):c.fin!=null?esc(dc(c.fin)):"—"}</dd>${c.fin!=null&&c.q>0?`<small>${njrs(c.jrs)}</small>`:""}</div><div><dt>${S("d_avant")}</dt><dd>${c.fin!=null&&c.q>0?esc(c.avant<Date.now()?I18N.es_today[lang]:dc(c.avant)):"—"}</dd></div></dl>
    <p class="es-note sk-src">${S("src_"+c.src,{ n:c.n })}</p>
    <div class="es-act sk-fa"><button class="btn" data-sk="compte|${esc(m.k)}">${S("compter")}</button>${m.r?`<button class="btn outline" data-sk="cmd|${esc(m.k)}">${S("commander")}</button>`:`<span class="muted">${S("retire")}</span>`}</div>
    <h4 id="sk-fj-t">${S("a_moi")}</h4>${seg("fj",[3,7,10,14].map(n=>[n,S("a_jav",{ n })]),j===""?g0:j,"sk-fj-t")}<label class="sk-min" for="sk-min">${S("a_ou")} <input id="sk-min" type="text" inputmode="decimal" value="${m.it.min!=null?dec(m.it.min):""}"> ${esc(u?plur(2,u):"")}</label>
    <h4>${S("m_t")}</h4><div class="sk-mv"><select id="sk-mvt" aria-label="${S("m_t")}"><option value="+">${S("m_plus")}</option><option value="-" ${fi.mv==="-"?"selected":""}>${S("m_moins")}</option></select><input id="sk-mvq" type="text" inputmode="decimal" aria-label="${S("m_q")}" placeholder="${S("m_q")}${u?", "+esc(plur(2,u)):""}"><button class="btn outline" data-sk="mv">${S("c_ok")}</button></div><p class="cs-err" role="alert" ${fi.err?"":'style="display:none"'}>${fi.err||""}</p>
    ${E.length?`<h4>${S("hist")}</h4><ul class="sk-h">${E.map(e=>`<li><time>${dc(e.at)}</time><span>${esc(e.l)}${e.s?` <small>${esc(e.s)}</small>`:""}</span><b class="ck-num">${esc(e.q)}</b>${e.id?`<button class="more" data-sk="ann|${esc(e.id)}">${S("annuler")}</button>`:"<i></i>"}</li>`).join("")}</ul>`:""}
    <button class="more sk-cache" data-sk="cache|${esc(m.k)}">${S("cacher")}</button>`),true);
  if(foyer){ const f=document.querySelector(foyer); if(f) f.focus({preventScroll:true}); }
}

/* ---------- Panier : création et modification ---------- */
let bk=null;                       // { id, n, l:[{v,q,pu}], freq, start, max, prix, err, neuf }
function bkOuvrir(x){ bk=Object.assign({ id:uid(), n:"", l:[], freq:"", start:iso(Date.now()+7*J), max:"", prix:true, err:"" },x); bkVoir(); }
const bkLit=()=>{ const g=i=>el("sk-k-"+i); if(!g("n")) return; bk.n=g("n").value; bk.freq=g("f").value; if(g("s")) bk.start=g("s").value||bk.start; bk.max=g("m").value; bk.prix=g("p").checked; document.querySelectorAll("[data-skq]").forEach(e=>{ const v=val(e.value), l=bk.l[+e.dataset.skq]; if(l) l.q=v>0?Math.round(Math.min(CK_MAX,v))||1:1; }); };
function bkVoir(foyer){
  const tot=bk.l.reduce((a,l)=>{ const pu=unitPriceFor(l.v,l.q); return a+(pu>0?pu*l.q:0); },0), ici=new Set(liste().map(m=>m.r&&m.r.name));
  const opt=catalogProducts.slice().sort((a,b)=>(ici.has(b.name)-ici.has(a.name))||a.name.localeCompare(b.name));
  ouvrir(feuilleHTML(S(bk.neuf?"p_nouveau":"p_ed"),`<label for="sk-k-n">${S("p_nom")}</label><input id="sk-k-n" maxlength="60" value="${esc(bk.n)}" placeholder="${S("p_nomd")}">
    <div class="sk-bl">${bk.l.map((l,i)=>`<div class="rn-l"><span class="ck-th ${artTint(l.v.family)}" aria-hidden="true">${thumbHTML(l.v)}</span><div class="rn-n"><b>${esc(shortName(l.v))}</b><span>${l.v.packId!=null?esc(cap(fmtLabel(l.v)))+" · ":""}${unitPriceFor(l.v,l.q)>0?money(unitPriceFor(l.v,l.q)):t("rn_noprice")}</span></div><div class="rn-q"><button type="button" data-sk="bq|${i}|-1" aria-label="${S(l.q>1?"moins":"retirer")} : ${esc(shortName(l.v))}">${ckI(l.q>1?"minus":"trash",15)}</button><input data-skq="${i}" type="text" inputmode="numeric" value="${l.q}" aria-label="${S("m_q")} : ${esc(shortName(l.v))}"><button type="button" data-sk="bq|${i}|1" aria-label="${S("plus")} : ${esc(shortName(l.v))}">${ckI("plus",15)}</button></div></div>`).join("")}</div>
    <label for="sk-k-a">${S("p_add")}</label><select id="sk-k-a"><option value="">${S("p_choix")}</option>${opt.map(p=>fmts(p).length?fmts(p).map(k=>`<option value="${esc(pdKey(p)+LK+k.id)}">${esc(shortName(p)+" ("+k.name+")")}</option>`).join(""):`<option value="${esc(pdKey(p))}">${esc(p.name)}</option>`).join("")}</select>
    <div class="sk-k2"><div><label for="sk-k-f">${S("p_ryth")}</label><select id="sk-k-f">${[["","f_0"],["1","f_1"],["2","f_2"],["m","f_m"]].map(([v,l])=>`<option value="${v}" ${bk.freq===v?"selected":""}>${S(l)}</option>`).join("")}</select></div>${bk.freq?`<div><label for="sk-k-s">${S("p_start")}</label><input id="sk-k-s" type="date" value="${esc(bk.start)}"></div>`:""}</div>
    <label for="sk-k-m">${S("p_max")}</label><input id="sk-k-m" type="text" inputmode="numeric" value="${esc(bk.max||"")}"><label class="sk-ck"><input type="checkbox" id="sk-k-p" ${bk.prix?"checked":""}><span>${S("p_prix")}</span></label>
    ${bk.neuf?"":`<button class="more sk-cache" data-sk="bsup">${S("p_sup")}</button>`}`,`${bk.err?`<div class="rn-err" role="alert">${ckI("warn",16)}<span>${bk.err}</span></div>`:""}<div class="rn-t"><span>${t("cart_estimate")}</span><b id="sk-k-t">${tot?money(tot):"—"}</b></div><button class="ck-cta" data-sk="bok">${S("c_ok")}</button>`));
  if(foyer){ const f=document.querySelector(foyer); if(f) f.focus({preventScroll:true}); }
}
function bkOk(){
  bkLit(); if(!bk.l.length){ bk.err=S("p_e0"); return bkVoir(); } const max=val(bk.max), b={ n:bk.n.trim()||S("p_nomd"), l:lignesDe(bk.l), freq:bk.freq, start:bk.start, max:max>0?max:0, prix:bk.prix }; if(bk.neuf) b.done=0;
  regle("bk",bk.id,b); closeModal(); bk=null; vue="paniers"; refaire(); toast(S("p_garde"));
}
const depuisCmd=o=>(o.items||[]).filter(i=>i.name).map(i=>({ v:rnProd(i), q:Math.max(1,Math.round(+i.qty||1)) })).filter(x=>x.v);

/* ---------- Gestes ---------- */
function choisir(liste0, fait){ ouvrir(feuilleHTML(S("aj_t"),`<label for="sk-aj">${S("aj_p")}</label><select id="sk-aj"><option value="">${S("p_choix")}</option>${liste0.map(p=>`<option value="${esc(pdKey(p))}">${esc(shortName(p))}</option>`).join("")}</select>`)); el("sk-aj").onchange=e=>{ const p=e.target.value!==""&&pdFind(e.target.value); if(p) fait(p); }; el("sk-aj").focus(); }
const G={
  vue:v=>{ vue=v; refaire(`[data-sk="vue|${v}"]`); window.scrollTo(0,0); },
  tour:()=>compter(suivis().slice().sort((a,b)=>(b.c.age==null)-(a.c.age==null)).map(m=>m.k)), compte:k=>compter([k]), fiche, ferme:()=>{ closeModal(); co=fi=bk=null; refaire(); }, voir:()=>{ vue="stock"; finir(); window.scrollTo(0,0); },
  pas:(k,d)=>{ if(!saisie()){ co.a=co.a||0; co.b=co.b||0; } const g=gros(de(co.K[co.i])); co[k]=Math.max(0,Math.round((co[k]+ +d*(k==="b"&&g&&g.size>=100?10:1))*100)/100); coVoir(`[data-sk="pas|${k}|${d}"]`); },
  ok:()=>coOk(), zero:()=>coOk(true), passe:()=>suite(null),
  cmd:k=>{ const m=de(k); if(!m||!m.r) return; const o=offre(m,SK.besoin(m.c,horizon(),Date.now(),st.set.act))||{ v:cur(m.r), q:1 }; closeModal(); co=fi=null; commander(S("commander"),[o]); },
  pret:()=>{ const P=pret(); commander(S("p_pret"),P.L); }, garder:()=>bkOuvrir({ neuf:true, l:pret().L.map(l=>({ v:l.v, q:l.q })) }),
  panier:id=>{ const b=st.bk[id]; if(!b) return; commander(b.n,etat(b).ok,()=>{ const e=etat(b); regle("bk",id,{ done:Math.max(Date.now(),e.du?e.next:0), l:b.l.map((l,i)=>{ const x=e.L[i]; return x.pu>0?Object.assign({},l,{ pu:x.pu }):l; }) }); }); },
  edit:id=>{ const b=st.bk[id]; if(b) bkOuvrir({ id, n:b.n, l:etat(b).L.filter(x=>x.v).map(x=>({ v:x.v, q:x.q })), freq:b.freq||"", start:b.start, max:b.max||"", prix:!!b.prix }); },
  neuf:o=>bkOuvrir({ neuf:true, l:o==="cart"?cart.map(l=>({ v:lineV(l), q:l.qty })).filter(x=>x.v):o==="last"&&lastOrder()?depuisCmd(lastOrder()):[] }),
  bq:(i,d)=>{ bkLit(); const l=bk.l[+i], q=l.q+ +d; if(q<1) bk.l.splice(+i,1); else l.q=Math.min(CK_MAX,q); bkVoir(`[data-sk="bq|${i}|${d}"]`); }, bok:bkOk,
  bsup:()=>{ const id=bk.id; regle("bk",id,{ del:1, l:[] }); closeModal(); bk=null; refaire(); toast(S("p_suppr")); },
  mv:()=>{ const q=val(el("sk-mvq").value); fi.mv=el("sk-mvt").value; if(!(q>0)){ fi.err=S("c_err"); return fiVoir("#sk-mvq"); } fi.err=""; noter(s=>s.ev.push(ev(fi.k,fi.mv,q))); fiVoir("#sk-mvq"); refaire(); },
  ann:id=>{ noter(s=>{ s.ev=s.ev.map(e=>e.id===id?Object.assign({},e,{ x:1 }):e); }); if(de(fi.k)) fiVoir(); else closeModal(); refaire(); toast(S("annule")); },
  cache:k=>{ regle("it",k,{ hide:1 }); G.ferme(); }, remettre:k=>{ regle("it",k,{ hide:0 }); if(liste().some(m=>m.hide)) G.caches(); else closeModal(); refaire(); },
  caches:()=>{ const L=liste().filter(m=>m.hide); ouvrir(feuilleHTML(L.length===1?S("caches1"):S("cachesn",{ n:L.length }),L.map(m=>`<div class="rn-l">${vign(m)}<div class="rn-n"><b>${esc(m.name)}</b></div><button class="btn sm outline" data-sk="remettre|${esc(m.k)}">${S("remettre")}</button></div>`).join(""))); },
  ajout:()=>{ const la=new Set(suivis().map(m=>m.k)); choisir(catalogProducts.filter(p=>!la.has("p"+p.id)).sort((a,b)=>a.name.localeCompare(b.name)),p=>{ const k="p"+p.id; neuf=k; if(de(k).hide) regle("it",k,{ hide:0 }); compter([k]); }); },
  eco:k=>{ const m=de(k), e=m&&economie(m); if(e) commander(S("commander"),[e]); }, bilanpdf,
  agenda, feuille, stock:v=>aller(v), alerte:id=>{ const a=alertes().find(x=>x.id===id); markNotifsRead([id]); if(!a) return; if(a.go!=="stock") return setTab(a.go); if(a.vue==="paniers"){ vue="paniers"; refaire(); return window.scrollTo(0,0); } refaire(); if(a.k) fiche(a.k); },
};
document.addEventListener("click",e=>{ const b=e.target.closest&&e.target.closest("[data-sk]"); if(!b||b.disabled) return; const [a,...x]=b.dataset.sk.split("|"); if(G[a]){ e.preventDefault(); G[a](...x); } });
document.addEventListener("change",e=>{ const x=e.target; if(!x.name&&!x.id&&!x.dataset.skoff) return;
  if(x.id==="sk-til"){ const d=+new Date(x.value+"T20:00:00"); if(x.value&&d>Date.now()){ general({ til:Math.min(d,Date.now()+180*J) }); refaire("#sk-til"); } }
  if(x.id==="sk-bud"){ const v=val(x.value); general({ bud:v>0?v:null }); refaire("#sk-bud"); }
  if(x.id==="sk-pt"){ general({ pt:x.checked?1:0 }); refaire("#sk-pt"); toast(S(x.checked?"pt_ok":"pt_non")); }
  if(x.name==="sk-h"){ general(x.value==="d"?{ til:Date.now()+45*J }:{ h:+x.value, til:null }); refaire('[name="sk-h"]:checked'); } if(x.name==="sk-j"){ general({ j:+x.value }); refaire('[name="sk-j"]:checked'); } if(x.name==="sk-fj"&&fi){ regle("it",fi.k,{ j:+x.value }); fiVoir('[name="sk-fj"]:checked'); refaire(); }
  if(x.name==="sk-act"){ const p=+x.value, a=st.set.act, n=Date.now(); general({ act:p?{ pct:p, from:n, until:a&&a.pct&&a.until>n?a.until:n+14*J }:null }); refaire('[name="sk-act"]:checked'); }
  if(x.id==="sk-until"&&x.value&&st.set.act){ const d=+new Date(x.value+"T23:59:00"); if(d>Date.now()){ general({ act:Object.assign({},st.set.act,{ until:d }) }); refaire("#sk-until"); } }
  if(x.dataset.skoff){ const o=Object.assign({},st.set.off); o[x.dataset.skoff]=x.checked?0:1; general({ off:o }); refaire(`[data-skoff="${x.dataset.skoff}"]`); }
  if(x.id==="sk-min"&&fi){ const v=val(x.value); regle("it",fi.k,{ min:v>0?v:null }); refaire(); }
  if(x.id==="sk-k-a"&&x.value){ bkLit(); const [k,p]=x.value.split(LK), r=pdFind(k), v=r&&fv(r,p); if(v){ const d=bk.l.find(l=>lk(l.v)===lk(v)); if(d) d.q++; else bk.l.push({ v, q:1 }); bk.err=""; } bkVoir("#sk-k-a"); }
  if(x.id==="sk-k-f"){ bkLit(); bkVoir("#sk-k-f"); } if(x.dataset.skq!=null) setTimeout(()=>{ if(bk&&el("sk-k-n")&&!(document.activeElement&&document.activeElement.dataset.skq)){ bkLit(); const f=document.activeElement&&document.activeElement.id; bkVoir(f?"#"+f:null); } },250);
});
document.addEventListener("keydown",e=>{ if(!document.querySelector(".sk-m")) return; if(e.key==="Escape") G.ferme(); if(e.key==="Enter"&&co&&/^sk-[ab]$/.test(e.target.id)){ e.preventDefault(); coOk(); } });
function aller(v){ vue=v||"stock"; acctTab="stock"; if(view!=="client") go("client"); else setTab("stock"); }

/* ---------- Ailleurs dans le Portail ---------- */
function carteAccueil(){
  const L=lire()&&catalogProducts.length?suivis():[]; if(!L.length) return ""; const A=L.slice(0,3), a=L.filter(agir);
  return `<div class="es-card sk-home"><div class="es-hr"><h3>${S("tab")}</h3><button class="more" data-sk="stock|stock">${t("es_see_all")}</button></div><ul>${A.map(m=>{ const [w,k]=quand(m); return `<li><span>${esc(m.name)}</span><span class="sk-b" aria-hidden="true">${barre(m,HZ)}</span><b class="sk-w ${k}">${esc(w)}</b></li>`; }).join("")}</ul>${a.length?`<button class="btn outline" data-sk="stock|paniers">${ckI("cart",16)}${S("b_panier")}</button>`:`<button class="btn outline" data-sk="stock|stock">${S("voir_stock")}</button>`}</div>`;
}
function bandeau(){
  if(!lire()||!catalogProducts.length) return ""; const A=suivis().filter(agir).slice(0,3); if(!A.length) return "";
  return `<section class="cv-band soon"><div class="wrap"><div><h2 class="title">${S("band")}</h2><ul>${A.map(m=>`<li>${esc(m.c.q<=0?S("h_zero",{ p:m.name }):m.c.fin!=null?titreFin(m):m.name+" : "+qe(m))}</li>`).join("")}</ul></div><button class="btn" data-sk="stock|paniers">${S("b_panier")}</button></div></section>`;
}
function chezVous(p){ if(!p||!lire()||!_csCache) return ""; const r=rootOf(p), m=suivis().find(m=>m.r&&m.r.id===r.id); return !m||!m.c.connu?"":`<button type="button" class="more sk-chez" data-sk="stock|stock">${ckI("pkg",16)}${esc(m.c.fin!=null&&m.c.q>0?dj("chez_d",{ q:qe(m) },m.c.fin):S("chez",{ q:qe(m) }))}</button>`; }
return { S, corps, alertes, recevoir, carteAccueil, bandeau, chezVous, aller, vers:v=>{ vue=v; }, titre:()=>S("tab"), _liste:liste, _pret:pret, _st:()=>lire(), _paniers:paniers, _bilan:bilan, _besoins:besoins };
})();
