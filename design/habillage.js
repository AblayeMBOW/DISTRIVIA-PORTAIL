/* DISTRIVIA Portail — décor et dessins (02/01/2027) : la même rue que Gestion, à l'heure qu'il est.
   Dessins seulement : aucun chiffre, aucun texte commercial. Styles : design/habillage.css. */
window.DECO = window.SCENES && (function(){
  const CI={ nuit:["#0B1F38","#17395F"], aube:["#1B3D63","#8C5A52"], jour:["#1D4F80","#3D78AC"], soir:["#16304F","#A35A3E"] };
  const ciel=()=>{ const m=SCENES.moment(); return { m, st:`--c1:${CI[m][0]};--c2:${CI[m][1]}`, h:SCENES.decor(m) }; };
  const K="#CFA271",Kd="#AD7F4C",C="#F6EFE2",Cd="#DFD1BB",W="#FFFFFF",Wd="#D5DDE6",N="#1D456F",Nd="#0F2A4A",T="#C4622D",G="#5F8F62",B="#A9C5DF",Bd="#6E97BE";
  const r=(x,y,w,h,f,q)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${q||0}" fill="${f}"/>`;
  const dessin=t=>`<svg class="art" viewBox="0 0 120 120" aria-hidden="true" focusable="false"><ellipse cx="60" cy="104" rx="42" ry="5" fill="#0F2A4A" opacity=".13"/>${t}</svg>`;
  /* Ce qui n'est pas un produit : rendez-vous, échanges, établissements */
  const D={
    camion:`<svg x="2" y="34" width="116" height="72" viewBox="0 0 300 186">${SCENES.fourgon(0,172,300,false)}</svg>`,
    palette:SCENES.caisse(20,62,42,36,1)+SCENES.caisse(62,62,40,36,1)+SCENES.caisse(36,26,50,36)+r(14,98,94,5,Kd,1)+r(18,103,10,4,K)+r(56,103,10,4,K)+r(94,103,10,4,K),
    agenda:r(22,28,76,74,W,5)+r(70,28,28,74,Wd,5)+r(22,28,76,20,T,5)+r(22,40,76,8,T)+r(36,20,6,16,Nd,3)+r(78,20,6,16,Nd,3)+[0,1,2].map(j=>[0,1,2,3].map(i=>r(31+i*16,56+j*14,10,8,j===1&&i===2?T:B,2)).join("")).join(""),
    hotel:r(28,22,64,82,C)+r(74,22,18,82,Cd)+r(24,16,72,8,Nd,2)+[0,1,2].map(j=>[0,1,2].map(i=>r(36+i*17,32+j*17,10,11,j===1&&i===1?"#F7DFA8":N,1)).join("")).join("")+r(50,84,20,20,N)+r(46,80,28,5,T,1),
    echange:`<path d="M18 34Q18 26 26 26H78Q86 26 86 34V62Q86 70 78 70H44L28 84V70H26Q18 70 18 62Z" fill="${N}"/>${r(30,38,42,5,W,2)}${r(30,50,28,5,B,2)}<path d="M104 56Q104 50 97 50H62Q55 50 55 57V80Q55 87 62 87H82L96 99V87H97Q104 87 104 80Z" fill="${T}"/>${r(65,61,28,5,W,2)}${r(65,72,18,5,"#F3D3BF",2)}`,
    boutique:`<svg x="6" y="18" width="108" height="88" viewBox="-8 -108 144 110">${SCENES.boutique(0,0)}</svg>`,
    bureau:null
  };
  const art=k=>D[k]?dessin(D[k]):ART.draw(k);
  const ACT={ resto:"assiettekraft", fast:"boite", cafe:"gobelet", event:"kit", hotel:"papierwc", sante:"gant", bureau:"papier", commerce:"boutique" };
  function cote(titre, suite){
    const c=ciel(), b=330, q=SCENES.svg("sc-quai",640,360,`<g transform="translate(20 ${b}) scale(1.6)">${SCENES.boutique(0,0)}</g>${SCENES.fourgon(290,b,290,true)}`,' preserveAspectRatio="xMidYMax meet"');
    return `<div class="au-ciel" style="${c.st}">${c.h}<div class="au-mot"><h2 class="title">${titre}</h2>${suite}</div>${q}<i class="lg-sol"></i></div>`;
  }
  /* Le camion à l'étape réelle de la commande */
  const route=(pas,fini)=>{ const c=ciel(); return `<div class="es-route" style="${c.st}" aria-hidden="true">${c.h}${SCENES.route(pas,4,fini)}</div>`; };
  return { ciel, art, ACT, cote, route };
})();
