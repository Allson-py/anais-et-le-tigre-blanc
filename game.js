(() => {
'use strict';
const $=id=>document.getElementById(id);
const C=$('jeu'), X=C.getContext('2d');
const nuit=document.createElement('canvas'), N=nuit.getContext('2d');
const T=32, SOL=320, J='#ffd21f', J2='#fff3a8';
let W=0,H=0,S=1,VW=640,VH=360,OY=0,dpr=1,secX=0,secY=0;
let tactile=false;

function taille(){
  dpr=Math.min(2,window.devicePixelRatio||1);
  W=window.innerWidth; H=window.innerHeight;
  S=Math.min(H/360,W/420);
  VW=W/S; VH=H/S;
  OY=Math.max(0,(VH-360)*.42);
  C.width=nuit.width=Math.max(1,Math.round(W*dpr));
  C.height=nuit.height=Math.max(1,Math.round(H*dpr));
  afficheOrientation();
}
function afficheOrientation(){
  const o=$('orientation');
  if(!tactile||H<W||o.dataset.ferme==='1'){ o.hidden=true; return; }
  o.hidden=false;
}
window.addEventListener('resize',taille);
window.addEventListener('orientationchange',()=>setTimeout(taille,120));

const rand=(a,b)=>a+Math.random()*(b-a);
const hasard=(n)=>{ const x=Math.sin(n*127.1+311.7)*43758.5453; return x-Math.floor(x); };
const rond=(x,y,r,col,g=X)=>{ g.fillStyle=col; g.beginPath(); g.arc(x,y,r,0,7); g.fill(); };
const boite=(x,y,w,h,col,g=X)=>{ g.fillStyle=col; g.fillRect(x,y,w,h); };
const ecrit=(t,x,y,px,col='#fff',al='center',g=X)=>{
  g.font='900 '+px+'px Georgia,serif'; g.textAlign=al; g.lineWidth=Math.max(2,px/6);
  g.strokeStyle='#000'; g.lineJoin='round'; g.strokeText(t,x,y);
  g.fillStyle=col; g.fillText(t,x,y);
};
const halo=(x,y,r,col,g=X)=>{
  const gr=g.createRadialGradient(x,y,0,x,y,r);
  gr.addColorStop(0,col); gr.addColorStop(1,'#ffd21f00');
  rond(x,y,r,gr,g);
};
const touche=(a,x,y,w,h)=>a.x<x+w&&a.x+a.w>x&&a.y<y+h&&a.y+a.h>y;

let ac=null,muet=false,themeSon=false;
function audioPrendre(){
  try{
    ac=ac||new (window.AudioContext||window.webkitAudioContext)();
    if(ac.state==='suspended') ac.resume();
  }catch(e){}
}
function bip(f,d=.1,type='square',vol=.05,fin=f){
  if(muet||!ac) return;
  try{
    const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime;
    o.type=type; o.frequency.setValueAtTime(f,t);
    o.frequency.exponentialRampToValueAtTime(Math.max(30,fin),t+d);
    g.gain.setValueAtTime(vol,t); g.gain.exponentialRampToValueAtTime(.001,t+d);
    o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t+d);
  }catch(e){}
}
const NOTES=[262,330,392,523,392,330,294,349,440,587,440,349];
let noteIdx=0, noteT=0;
function musique(dt){
  if(muet||!ac||ecran!=='jeu') return;
  noteT-=dt;
  if(noteT<=0){
    const base=ecran==='jeu'&&L?[0,0,2,0][niv%4]:0;
    const f=NOTES[(noteIdx+base)%NOTES.length];
    bip(f,.26,'triangle',.018,f);
    if(noteIdx%4===0) bip(f/2,.4,'sine',.02,f/2);
    noteIdx++; noteT=.42;
  }
}

const NIVEAUX=[
{
  nom:'Le Jardin des Papillons',quete:'Retrouve les 3 trémas volés',long:96,noir:false,theme:'jardin',
  ciel:['#2d2a12','#0b0d09'],sols:[[0,18],[21,40],[43,58],[61,96]],
  p:[[10,8,3],[14,6,3],[27,8,3],[32,6,3],[48,8,2],[52,7,2],[66,8,3],[71,6,3],[77,8,2]],
  pics:[[34,2],[68,2],[82,2]],scies:[],chutes:[],feux:[],dards:[],leviers:[],portes:[],lanternes:[],
  ennemis:[[24,30],[46,56],[72,80]],
  objets:[['t',15,5],['t',53,6],['t',72,5],['c',33,5],['c',49,7],['c',63,9],['plume',63,9],['coeur',78,7],['piege',88,9],['etoile',29,5]],
  drapeaux:[45],missions:[['Étoile secrète','Trouve l’étoile cachée du jardin','etoile'],['Sans faute','Termine avec au moins 70 % de vie','sansfaute']]
},
{
  nom:'La Grotte des Inconscients',quete:'Éclaire 4 lanternes, prends 3 trémas et bats La Gomme',long:110,noir:true,theme:'grotte',
  ciel:['#121722','#020305'],sols:[[0,14],[17,28],[33,47],[50,62],[66,110]],
  p:[[29,9,3,1],[21,7,3],[38,8,3],[43,6,2],[54,8,2],[57,6,2],[63,9,2,2],[73,8,3]],
  pics:[[24,2],[40,3],[55,2],[78,2]],scies:[],chutes:[11,26,36,45,59,70,76],feux:[],
  dards:[[49,7,1,2.6]],leviers:[[29,9,'grotte']],portes:[[31,'grotte',4]],
  lanternes:[[19,9],[35,9],[52,9],[69,9]],
  ennemis:[[18,23],[51,54],[68,76]],
  objets:[['t',22,6],['t',44,5],['t',58,5],['pollen',19,9],['pollen',35,9],['pollen',52,9],['pollen',69,9],['coeur',39,7],['bouclier',74,7],['encre',61,9],['etoile',46,5]],
  drapeaux:[34,80],boss:'gomme',
  missions:[['Éclaire la grotte','Allume les 4 lanternes avec la luciole','lanternes'],['Étoile secrète','Découvre l’étoile cachée','etoile']]
},
{
  nom:'Le Temple des Pièges',quete:'Désamorce le temple et récupère 4 trémas',long:130,noir:false,theme:'temple',
  ciel:['#3b2a12','#080706'],sols:[[0,12],[22,30],[40,50],[63,72],[84,96],[108,130]],
  p:[[13,9,2,1],[18,8,2,2],[31,9,2,2],[34,8,2,2],[37,7,2,2],[45,7,3],[52,9,2,1],[58,8,2,1],[66,7,2],[74,9,2,3],[79,7,2,2],[90,7,3],[98,9,2,1],[104,8,2,2],[115,8,2],[119,6,2]],
  pics:[[26,2],[88,2],[112,2],[123,2]],
  scies:[[28,9,50],[47,6,70],[69,9,60],[93,9,80],[117,9,60]],
  chutes:[65,71,86,95],feux:[24,43,68,91,121],
  dards:[[41,6,1,2.1,'t1'],[85,7,-1,1.9,'t2'],[109,7,1,2.0,'t3']],
  leviers:[[40,9,'t1'],[86,9,'t2'],[110,9,'t3']],
  portes:[[42,'t1',4],[87,'t2',4],[111,'t3',4]],
  lanternes:[],
  ennemis:[[41,48],[109,115],[86,94]],
  objets:[['t',38,5],['t',67,6],['t',91,5],['t',120,5],['coeur',46,6],['plume',64,9],['bouclier',85,9],['pollen',110,9],['inverse',100,7],['piege',71,9],['c',53,7],['c',75,6],['vitesse',95,6],['etoile',118,5]],
  drapeaux:[43,86],
  missions:[['Désamorceur','Actionne les 3 leviers du temple','leviers'],['Étoile secrète','Trouve l’étoile au bout du temple','etoile']]
},
{
  nom:'Le Repaire du Tigre Blanc',quete:'Traverse la nuit et corrige le Tigre Blanc',long:100,noir:true,theme:'repaire',
  ciel:['#2a1d06','#000000'],sols:[[0,10],[14,22],[28,36],[44,52],[60,100]],
  p:[[11,9,2,2],[24,9,2,1],[32,7,2],[38,9,2,3],[41,7,2,2],[54,9,2,1],[57,8,2,2],[80,7,3],[90,7,3]],
  pics:[[19,2],[33,2],[66,2]],scies:[[18,9,40],[48,9,50]],
  chutes:[16,30,34,46,50,64],feux:[21,51,68],
  dards:[[45,6,1,1.7,'r1'],[67,7,-1,1.6,'r2']],
  leviers:[[44,9,'r1'],[66,9,'r2']],
  portes:[[46,'r1',4],[68,'r2',4]],
  lanternes:[[8,9],[35,9],[62,9]],
  ennemis:[[29,32],[62,70],[46,50]],
  objets:[['pollen',8,9],['pollen',20,9],['pollen',35,9],['pollen',51,9],['pollen',67,9],['plume',62,9],['coeur',32,6],['coeur',70,9],['bouclier',71,9],['encre',45,9],['aimant',52,6],['vitesse',24,7],['etoile',39,6]],
  drapeaux:[29,72],boss:'tigre',
  missions:[['Luciole maîtresse','Allume les 3 lanternes du repaire','lanternes'],['Étoile secrète','Récupère l’étoile cachée','etoile']]
}
];

const SAUVE_CLE='anais-save-v2';
let sau={
  debloque:0,scores:[0,0,0,0],etoiles:[0,0,0,0],
  son:true,secousse:true,pad:-1,facile:false
};
try{ const o=JSON.parse(localStorage.getItem(SAUVE_CLE)||'null'); if(o&&typeof o==='object') sau={...sau,...o}; }catch(e){}
const enregistrer=()=>{ try{ localStorage.setItem(SAUVE_CLE,JSON.stringify(sau)); }catch(e){} };
muet=!sau.son;

let ecran='intro',niv=0,L=null,P=null,cam=0,temps=0,score=0,parts=[],textes=[],flashes=[],secousse=0,gel=0;
const K={g:false,d:false,s:false,l:false,dash:false};
let sautNeuf=false,lumNeuf=false,dashNeuf=false,der=0,hudT=0,combo=0,comboT=0;

function charger(i,cpX){
  niv=i; const d=NIVEAUX[i];
  L={
    d,
    plats:d.p.map(([x,y,w,g=0])=>({x:x*T,y:y*T,w:w*T,h:14,g,x0:x*T,y0:y*T,t:0,dx:0,dy:0,secoué:0})),
    sols:d.sols.map(([a,b])=>({x:a*T,y:SOL,w:(b-a)*T,h:160})),
    ennemis:d.ennemis.map(([a,b])=>({x:a*T,y:SOL-22,a:a*T,b:b*T,v:45+niv*15,mort:false,phase:hasard(a)*7,mot:['anais','Anais','anaiss','annais','ANAIS'][a%5]})),
    objets:d.objets.map(([k,x,y])=>({k,x:x*T+16,y:y*T+8,pris:false,phase:hasard(x*3+y)*7})),
    chutes:d.chutes.map(x=>({x:x*T,y:30,v:0,etat:0,t:0})),
    dards:d.dards.map(([x,y,dir,per,cle])=>({x:x*T,y:y*T+16,dir,per,cle,t:hasard(x)*per,bal:[]})),
    chocs:[],leviers:d.leviers.map(([x,y,cle])=>({x:x*T+16,y:y*T+16,cle,actif:false})),
    portes:d.portes.map(([x,cle,h])=>({x:x*T,cle,h:h*T,actif:false})),
    lanternes:d.lanternes.map(([x,y])=>({x:x*T+16,y:y*T+16,allume:false})),
    drapeaux:d.drapeaux.map(x=>({x:x*T,pris:false})),
    trema:0,total:d.objets.filter(o=>o[0]==='t').length,
    etoilePris:false,degats:0,leviersActifs:0,lanternesAllumees:0,
    boss:null,proj:[],ferme:false,finT:0,gagne:false
  };
  if(d.boss) L.boss={k:d.boss,x:(d.long-5)*T,y:SOL-(d.boss==='tigre'?62:70),w:d.boss==='tigre'?92:64,h:d.boss==='tigre'?62:70,
    pv:d.boss==='tigre'?6:4,max:d.boss==='tigre'?6:4,vx:0,vy:0,t:2,etat:'attente',blesse:0,actif:false,mort:false,phrase:''};
  P={x:40,y:SOL-40,w:18,h:38,vx:0,vy:0,sol:null,dir:1,pv:sau.facile?130:100,pvmax:sau.facile?130:100,
    inv:0,plume:0,bouclier:false,encre:0,inverse:0,vitesse:0,aimant:0,lum:10,allume:false,
    double:false,coyote:0,tampon:0,dash:0,dashCD:0,images:[],pas:0,atterri:0};
  if(cpX){ P.x=P.sur=cpX; P.y=SOL-60; cam=Math.max(0,cpX-VW*.4); }
  else { P.sur=40; cam=0; }
  parts=[]; textes=[]; flashes=[]; combo=0; comboT=0;
  majHud(true);
}

function dire(t,x=P.x,y=P.y-22){ textes.push({t,x,y,v:1.8}); }
function toast(t,cls=''){ const e=document.createElement('div'); e.className='toast '+cls; e.textContent=t; $('toasts').appendChild(e); setTimeout(()=>e.remove(),2800); }
function eclat(x,y,col,n=14,vit=1){ for(let i=0;i<n;i++){ const a=Math.random()*7,v=rand(40,150)*vit; parts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-55,v:rand(.45,.9),col,r:rand(2,4)}); } }
function poussiere(x,y,n=5){ for(let i=0;i<n;i++) parts.push({x,y,vx:rand(-60,60),vy:rand(-45,-10),v:rand(.25,.5),col:'#ffffff55',r:rand(2,4)}); }
function secouer(f){ if(sau.secousse) secousse=Math.max(secousse,f); }
function point(lbl,x,y,col=J){ textes.push({t:lbl,x,y,v:1.2,col}); }
function ajouteScore(n){ score+=n; combo=n>=100?combo+1:combo; comboT=2.5; }

function blesser(q,recul){
  if(P.inv>0||ecran!=='jeu'||L.gagne) return;
  P.inv=1.35; secouer(.3); flashes.push({a:.28,col:'#ff3a2a'});
  L.degats+=q; combo=0;
  if(P.bouclier){ P.bouclier=false; dire('Bouclier brisé !',P.x,P.y-20); bip(300,.2,'sawtooth'); toast('🛡️ Bouclier brisé','malus'); return; }
  P.pv-=q; bip(180,.25,'sawtooth',.08,60);
  if(recul){ P.vy=-320; P.vx=-P.dir*170; }
  point('-'+q,P.x+9,P.y-4,'#ff7d63');
  if(P.pv<=0) perdu();
}

function maj(dt){
  const d=L.d;
  L.plats.forEach(p=>{
    const ax=p.x,ay=p.y;
    if(p.g===1) p.x=p.x0+Math.sin(temps*(1.2+niv*.15))*56;
    if(p.g===3) p.y=p.y0+Math.sin(temps*1.5)*52;
    if(p.g===2){
      if(p.t>0){ p.t+=dt; p.secoué=p.t; if(p.t>.55) p.y+=420*dt; if(p.t>3){ p.t=0; p.y=p.y0; p.secoué=0; } }
      else if(P.sol===p&&Math.abs(P.y+p.h-p.y)<3) p.t=.001;
    }
    p.dx=p.x-ax; p.dy=p.y-ay;
  });
  if(P.sol&&P.sol.g){ P.x+=P.sol.dx; P.y+=P.sol.dy; }

  let dir=(K.d?1:0)-(K.g?1:0);
  if(P.inverse>0) dir=-dir;
  if(dir) P.dir=dir;
  const vmax=(P.encre>0?105:190)*(P.vitesse>0?1.32:1);
  P.vx+=(dir*vmax-P.vx)*Math.min(1,dt*(P.sol?14:8));
  P.coyote=P.sol?.11:Math.max(0,P.coyote-dt);
  P.tampon=sautNeuf?.13:Math.max(0,P.tampon-dt);
  sautNeuf=false;

  if(P.dashCD>0) P.dashCD-=dt;
  if(dashNeuf&&P.dashCD<=0){
    dashNeuf=false; P.dash=.18; P.dashCD=1.15; P.vx=P.dir*(P.vitesse>0?640:540); P.vy=Math.min(P.vy,40);
    eclat(P.x+9,P.y+19,'#79d5ff',12,.8); bip(620,.14,'sawtooth',.05,220);
  } else dashNeuf=false;
  if(P.dash>0){
    P.dash-=dt; P.vy=0;
    if(Math.floor(temps*60)%2===0) P.images.push({x:P.x,y:P.y,dir:P.dir,v:.28});
  }
  P.images=P.images.filter(im=>(im.v-=dt)>0);

  if(P.tampon>0){
    if(P.coyote>0){
      P.vy=P.encre>0?-560:-630; P.tampon=0; P.coyote=0; P.double=true;
      poussiere(P.x+9,P.y+P.h,7); bip(330,.14,'square',.04,660);
    } else if(P.double&&P.plume>0){
      P.vy=-570; P.tampon=0; P.double=false;
      eclat(P.x+9,P.y+P.h,'#fff',9,.6); bip(500,.14,'square',.04,900);
    }
  }
  if(!K.s&&P.vy<-250) P.vy=-250;
  P.vy=Math.min(720,P.vy+1800*dt);

  const gauche=L.ferme?(d.long-15)*T:0;
  const avant=P.x;
  P.x+=P.vx*dt;
  P.x=Math.max(gauche,Math.min(P.x,d.long*T-P.w));
  L.portes.forEach(o=>{
    if(o.actif) return;
    if(touche(P,o.x,SOL-o.h,12,o.h)){
      if(P.x+P.w/2<o.x+6) P.x=o.x-P.w;
      else P.x=o.x+12;
      P.vx=0;
    }
  });
  if(Math.abs(P.x-avant)>1&&P.sol&&P.dash<=0&&Math.random()<.3) poussiere(P.x+9,P.y+P.h,1);

  const pied=P.y+P.h; P.y+=P.vy*dt; P.sol=null;
  for(const s of [...L.sols,...L.plats]){
    if(P.x+P.w>s.x&&P.x<s.x+s.w&&P.vy>=0&&pied<=s.y+Math.max(8,(s.dy||0)+6)&&P.y+P.h>=s.y){
      const atterri=!P.sol&&P.vy>220;
      P.y=s.y-P.h; P.vy=0; P.sol=s;
      if(atterri){ P.atterri=.14; poussiere(P.x+9,s.y,5); }
      if(!s.g&&s.y===SOL&&P.x>s.x+30&&P.x<s.x+s.w-48) P.sur=P.x;
    }
  }
  for(const s of L.sols){
    if(P.y+P.h>s.y+6&&P.x+P.w>s.x&&P.x<s.x+s.w) P.x=(P.x+P.w/2<s.x+s.w/2)?s.x-P.w:s.x+s.w;
  }
  if(P.atterri>0) P.atterri-=dt;
  if(P.y>440){
    P.inv=0; blesser(sau.facile?18:25,false);
    if(ecran!=='jeu') return;
    P.x=Math.max(gauche,P.sur); P.y=SOL-80; P.vy=0; P.vx=0;
    dire('Aïe, le vide !'); toast('🕳️ Aïe, le vide !','malus');
  }

  if(P.inv>0) P.inv-=dt;
  ['plume','encre','inverse','vitesse','aimant'].forEach(k=>{ if(P[k]>0) P[k]-=dt; });
  P.pas+=Math.abs(P.vx)*dt*(P.sol?.075:.02);

  if(lumNeuf){
    lumNeuf=false;
    if(P.allume){ P.allume=false; }
    else if(P.lum>=2.5){ P.allume=true; bip(880,.2,'sine',.05,1400); }
    else { dire('La luciole se repose...'); toast('💡 La luciole se repose','malus'); }
  }
  if(P.allume){
    P.lum-=dt*(sau.facile?.75:1);
    if(P.lum<=0){ P.lum=0; P.allume=false; dire('La luciole est fatiguée !'); bip(400,.3,'sine',.05,100); toast('💡 Luciole épuisée','malus'); }
  } else P.lum=Math.min(10,P.lum+dt*.9);

  L.lanternes.forEach(a=>{
    if(!a.allume&&P.allume&&Math.hypot(P.x+9-a.x,P.y+19-a.y)<46){
      a.allume=true; L.lanternesAllumees++; ajouteScore(300);
      eclat(a.x,a.y,J,26,1.2); bip(660,.35,'sine',.07,1320);
      toast('🏮 Lanterne allumée (+300)','bonus');
    }
  });
  L.leviers.forEach(v=>{
    if(!v.actif&&Math.abs(P.x+9-v.x)<26&&Math.abs(P.y+19-v.y)<44){
      v.actif=true; L.leviersActifs++;
      L.portes.forEach(o=>{ if(o.cle===v.cle) o.actif=true; });
      eclat(v.x,v.y,'#79d5ff',20); bip(240,.25,'square',.06,480);
      toast('🔓 Piège désamorcé !','bonus');
      secouer(.15);
    }
  });

  d.pics.forEach(([x,w])=>{ if(touche(P,x*T+3,SOL-13,w*T-6,13)) blesser(18,true); });
  d.scies.forEach(([x,y,a],i)=>{
    const sx=x*T+Math.sin(temps*(1.6+i*.2))*a,sy=y*T+16;
    if(Math.hypot(P.x+9-sx,P.y+19-sy)<28) blesser(22,true);
  });
  d.feux.forEach((x,i)=>{
    const t=(temps+i*.7)%3;
    if(t<1.2&&touche(P,x*T+6,SOL-78,20,78)) blesser(20,true);
  });
  L.chutes.forEach(c=>{
    if(c.etat===0&&Math.abs(c.x+16-P.x)<72){ c.etat=1; c.t=.45; }
    else if(c.etat===1){ c.t-=dt; if(c.t<=0){ c.etat=2; c.v=0; } }
    else if(c.etat===2){
      c.v+=1400*dt; c.y+=c.v*dt;
      if(touche(P,c.x+4,c.y,24,34)) blesser(22,false);
      if(c.y>SOL-30){ eclat(c.x+16,SOL,'#aaa',12); poussiere(c.x+16,SOL,8); c.etat=3; c.t=3; secouer(.1); }
    } else if(c.etat===3){ c.t-=dt; if(c.t<=0){ c.etat=0; c.y=30; } }
  });
  L.dards.forEach(a=>{
    a.t-=dt;
    if(a.t<=0){
      a.t=a.per;
      if(!a.cle||L.leviers.some(v=>v.cle===a.cle&&v.actif)) return;
      a.bal.push({x:a.dir>0?a.x+8:a.x-8,y:a.y,vx:a.dir*290});
      bip(410,.08,'square',.03,180);
    }
    a.bal=a.bal.filter(q=>{
      q.x+=q.vx*dt;
      if(touche(P,q.x-6,q.y-4,12,8)){ blesser(16,true); return false; }
      return q.x>gauche-20&&q.x<d.long*T+20;
    });
  });
  L.ennemis.forEach(e=>{
    if(e.mort) return;
    e.x+=e.v*dt;
    if(e.x>e.b){ e.v=-Math.abs(e.v); } if(e.x<e.a){ e.v=Math.abs(e.v); }
    if(touche(P,e.x,e.y,44,22)){
      if(P.vy>60&&P.y+P.h<e.y+18){
        e.mort=true; P.vy=-440; P.double=true; ajouteScore(100+combo*20);
        eclat(e.x+22,e.y,J,18); point('INCONSCIENT !',e.x,e.y-8);
        bip(200,.15,'square',.07,500); secouer(.15);
      } else blesser(15,true);
    }
  });
  L.objets.forEach(o=>{
    if(o.pris) return;
    let ox=o.x,oy=o.y+Math.sin(temps*3+o.phase)*4;
    if((o.k==='t'||o.k==='c'||o.k==='etoile')&&P.aimant>0){
      const dd=Math.hypot(P.x+9-ox,P.y+19-oy);
      if(dd<160){ ox+=(P.x+9-ox)*.12; oy+=(P.y+19-oy)*.12; }
    }
    if(Math.hypot(P.x+9-ox,P.y+19-oy)<20||touche(P,ox-12,oy-12,24,24)){
      o.pris=true;
      const malus=o.k==='piege'||o.k==='encre'||o.k==='inverse';
      eclat(ox,oy,malus?'#888':J,16); bip(700,.15,'triangle',.08,1300);
      if(o.k==='t'){ L.trema++; ajouteScore(500); dire('Tréma '+L.trema+'/'+L.total+' !'); toast('¨ Tréma '+L.trema+'/'+L.total,'bonus'); }
      else if(o.k==='c'){ ajouteScore(200); point('+200',ox,oy); }
      else if(o.k==='etoile'){ L.etoilePris=true; ajouteScore(1000); eclat(ox,oy,'#fff',36,1.4); toast('⭐ Étoile secrète ! (+1000)','bonus'); bip(900,.4,'sine',.07,1600); }
      else if(o.k==='coeur'){ P.pv=Math.min(P.pvmax,P.pv+35); dire('+ vie'); toast('❤ +35 vie','bonus'); }
      else if(o.k==='plume'){ P.plume=20; toast('🪶 Double saut 20 s','bonus'); }
      else if(o.k==='bouclier'){ P.bouclier=true; toast('🛡️ Bouclier','bonus'); }
      else if(o.k==='pollen'){ P.lum=10; toast('🌼 Luciole rechargée','bonus'); }
      else if(o.k==='vitesse'){ P.vitesse=12; toast('⚡ Élan renforcé','bonus'); }
      else if(o.k==='aimant'){ P.aimant=14; toast('🧲 Aimant à trémas','bonus'); }
      else if(o.k==='encre'){ P.encre=6; toast('⚫ Malus : tache d’encre','malus'); }
      else if(o.k==='inverse'){ P.inverse=5; toast('🌀 Malus : tout est inversé','malus'); }
      else if(o.k==='piege'){ P.pv=Math.max(1,P.pv-15); secouer(.3); toast('🎁 Faux cadeau, inconscient !','malus'); }
    }
  });
  L.drapeaux.forEach(f=>{
    if(!f.pris&&P.x>f.x){
      f.pris=true; P.cp=f.x; P.pv=Math.min(P.pvmax,P.pv+15); P.lum=Math.max(P.lum,6);
      eclat(f.x+16,SOL-40,J,22); bip(520,.3,'triangle',.08,1040); toast('🚩 Point de sauvegarde');
    }
  });
  if(L.boss) majBoss(dt);

  const fin=(d.long-2)*T;
  if(P.x>fin-10&&!L.boss&&!L.gagne){
    if(L.trema<L.total){ if(!textes.length) dire('Il manque des trémas !'); P.x=fin-10; }
    else gagne();
  }
  let but=L.ferme?(d.long-15)*T:P.x-VW*.4;
  but=Math.max(0,Math.min(but,d.long*T-VW));
  cam+=(but-cam)*Math.min(1,dt*7);
  if(comboT>0){ comboT-=dt; if(comboT<=0) combo=0; }
  parts=parts.filter(q=>(q.v-=dt)>0);
  parts.forEach(q=>{ q.x+=q.vx*dt; q.y+=q.vy*dt; q.vy+=400*dt; });
  textes=textes.filter(t=>(t.v-=dt)>0); textes.forEach(t=>t.y-=22*dt);
  flashes=flashes.filter(f=>(f.a-=dt*1.6)>0);
}

function majBoss(dt){
  const b=L.boss,d=L.d,g=(d.long-15)*T,dr=d.long*T;
  if(!b.actif){
    if(P.x>g+60){
      if(L.trema<L.total){ P.x=g+60; if(!textes.length) dire('Il manque des trémas !'); return; }
      b.actif=true; L.ferme=true; secouer(.35);
      toast(b.k==='tigre'?'🐯 « anais... hé hé »':'🧽 La Gomme veut tout effacer !','malus');
      bip(90,.8,'sawtooth',.12,50);
    }
    return;
  }
  if(b.mort||L.gagne) return;
  const rage=b.pv<=b.max/2;
  b.t-=dt; if(b.blesse>0) b.blesse-=dt;
  const vers=Math.sign(P.x-(b.x+b.w/2))||-1;
  if(b.etat==='attente'){
    b.vx=0;
    if(b.t<=0){
      const r=Math.random();
      if(r<.34){ b.etat='saut'; b.vy=-700; b.vx=vers*160; }
      else if(r<.67){ b.etat='tir'; b.t=.5; }
      else { b.etat='prepare'; b.t=rage?.45:.7; }
    }
  } else if(b.etat==='tir'){
    if(b.t<=0){
      for(let i=0;i<(rage?3:2);i++) L.proj.push({x:b.x+b.w/2,y:b.y+20,vx:vers*(150+i*55),vy:-220-i*60,m:b.k==='tigre'?'anais':'▰'});
      b.etat='attente'; b.t=rage?.9:1.4; bip(250,.2,'square',.06,120);
    }
  } else if(b.etat==='prepare'){
    if(b.t<=0){ b.etat='charge'; b.vx=vers*(rage?400:300); }
  } else if(b.etat==='charge'){
    if((b.x<=g+4&&b.vx<0)||(b.x+b.w>=dr-4&&b.vx>0)){
      b.etat='sonne'; b.t=1.9; b.vx=0; secouer(.45); bip(80,.4,'sawtooth',.12,40);
      dire('Sonné ! Saute-lui dessus !',b.x,b.y-14); toast('💥 Sonné ! Saute-lui dessus','bonus');
    }
  } else if(b.etat==='sonne'){ if(b.t<=0){ b.etat='attente'; b.t=.6; } }
  b.vy+=1800*dt;
  b.x=Math.max(g,Math.min(dr-b.w,b.x+b.vx*dt));
  b.y+=b.vy*dt;
  if(b.y>SOL-b.h){
    b.y=SOL-b.h; b.vy=0;
    if(b.etat==='saut'){
      b.etat='attente'; b.t=rage?.7:1.2; secouer(.3); bip(60,.3,'sawtooth',.12,30);
      [-1,1].forEach(s=>L.proj.push({x:b.x+b.w/2,y:SOL-10,vx:s*(rage?250:190),vy:0,m:'≋',onde:true}));
    }
  }
  L.proj.forEach(q=>{
    q.x+=q.vx*dt;
    if(!q.onde){ q.vy+=500*dt; q.y+=q.vy*dt; }
    if(touche(P,q.x-12,q.y-8,24,16)){ blesser(14,true); q.fini=true; }
  });
  L.proj=L.proj.filter(q=>!q.fini&&q.y<SOL+10&&q.x>g-20&&q.x<dr+20);
  if(touche(P,b.x+6,b.y+4,b.w-12,b.h-4)){
    if(P.vy>60&&P.y+P.h<b.y+30){
      P.vy=-520; P.vx=-vers*210; P.double=true;
      if(b.blesse<=0){
        b.pv--; b.blesse=1; ajouteScore(300); secouer(.35); gel=.06;
        eclat(b.x+b.w/2,b.y,J,28,1.3); point('INCONSCIENT !',b.x,b.y-10);
        bip(150,.3,'square',.1,600);
        if(b.pv<=0){
          b.mort=true; L.proj=[]; L.gagne=true; ajouteScore(2000);
          eclat(b.x+b.w/2,b.y+20,'#fff',70,1.6); secouer(.5);
          toast('✨ Corrigé !','bonus');
          setTimeout(()=>{ if(ecran==='jeu') gagne(); },1200);
        } else { b.etat='attente'; b.t=.85; }
      }
    } else if(b.etat!=='sonne'&&b.blesse<=0) blesser(20,true);
  }
}

const THEMES={
  jardin:{mont1:'#1d2312',mont2:'#141a0c',sol:'#1d1a10',sol2:'#2a2415',bord:'#ffe07a',part:'#ffd21f'},
  grotte:{mont1:'#131a24',mont2:'#0a0e15',sol:'#151a22',sol2:'#212936',bord:'#7fd4ff',part:'#8ad8ff'},
  temple:{mont1:'#2b2111',mont2:'#1b150b',sol:'#221c12',sol2:'#33291a',bord:'#ffcf5c',part:'#ffae42'},
  repaire:{mont1:'#241409',mont2:'#150b06',sol:'#1d130e',sol2:'#2d1d14',bord:'#ff9b3d',part:'#ff6b2b'}
};
function decor(d,camx){
  const th=THEMES[d.theme];
  const g=X.createLinearGradient(0,-OY,0,VH-OY);
  g.addColorStop(0,d.ciel[0]); g.addColorStop(1,d.ciel[1]);
  boite(0,-OY,VW,VH,g);
  if(d.theme==='jardin'||d.theme==='temple'){
    const mx=VW*.78,my=64-OY*.2;
    halo(mx,my,95,'#fff6d055'); rond(mx,my,26,'#fff7d8');
    rond(mx+9,my-6,23,d.ciel[0]);
  } else {
    for(let i=0;i<46;i++){
      const sx=((hasard(i*13)*1900-camx*.03)%VW+VW)%VW;
      const sy=hasard(i*7)*220-OY*.1;
      rond(sx,sy,.8+hasard(i*3)*1.4,`rgba(255,245,210,${.25+.55*Math.abs(Math.sin(temps*1.5+i))})`);
    }
    if(d.theme==='repaire'&&Math.sin(temps*.7)> .985) flashes.push({a:.12,col:'#cfe8ff'});
  }
  [[.12,th.mont1,190,150],[.28,th.mont2,130,95]].forEach(([vit,col,h,pas],couche)=>{
    X.fillStyle=col;
    for(let i=-2;i<VW/pas+3;i++){
      const x=i*pas-(camx*vit)%pas,k=Math.floor(camx*vit/pas)+i;
      const sommet=SOL-h+Math.sin(k*2.3+couche)*38;
      X.beginPath(); X.moveTo(x-pas*.75,SOL); X.lineTo(x,sommet); X.lineTo(x+pas*.75,SOL); X.fill();
    }
  });
  if(d.theme==='jardin'){
    X.fillStyle='#0e1509';
    for(let i=-1;i<VW/38+2;i++){
      const x=i*38-(camx*.45)%38;
      boite(x,SOL-175,5,175,'#10180b');
      for(let k=0;k<4;k++){ X.beginPath(); X.ellipse(x+(k%2?14:-14),SOL-50-k*38,16,4,k%2?.4:-.4,0,7); X.fill(); }
    }
  } else if(d.theme==='temple'){
    for(let i=-1;i<VW/150+2;i++){
      const x=i*150-(camx*.42)%150;
      boite(x,SOL-200,14,200,'#1a140b'); boite(x-12,SOL-205,38,9,'#2b2110');
      halo(x+7,SOL-150,26,'#ffb03c44'); rond(x+7,SOL-150,5,'#ffc65c');
    }
  } else if(d.theme==='grotte'){
    X.fillStyle='#0c1118';
    for(let i=-1;i<VW/60+2;i++){
      const x=i*60-(camx*.4)%60,hh=60+hasard(i+Math.floor(camx*.4/60))*70;
      X.beginPath(); X.moveTo(x,0); X.lineTo(x+30,hh); X.lineTo(x+60,0); X.fill();
    }
    for(let i=0;i<8;i++){ const x=((hasard(i*11)*1200-camx*.5)%VW+VW)%VW;
      halo(x,SOL-40-hasard(i)*70,14,'#79d5ff33'); }
  } else if(d.theme==='repaire'){
    X.fillStyle='#0b0705';
    for(let i=-1;i<VW/110+2;i++){
      const x=i*110-(camx*.35)%110;
      X.beginPath(); X.moveTo(x,SOL); X.lineTo(x+35,SOL-120-hasard(i)*60); X.lineTo(x+85,SOL-80); X.lineTo(x+110,SOL); X.fill();
    }
  }
  for(let i=0;i<18;i++){
    const px=((hasard(i*31)*1400-camx*(.5+hasard(i)*.4)+temps*(8+hasard(i)*12))%(VW+40)+(VW+40))%(VW+40)-20;
    const py=(hasard(i*17)*290+Math.sin(temps*1.2+i)*14);
    rond(px,py,hasard(i)*1.8+.8,th.part+'66');
  }
}

function solDessin(s,th){
  const g=X.createLinearGradient(0,s.y,0,s.y+140);
  g.addColorStop(0,th.sol2); g.addColorStop(1,th.sol);
  boite(s.x,s.y,s.w,160,g);
  boite(s.x,s.y,s.w,5,th.bord);
  boite(s.x,s.y+5,s.w,2,'#0008');
  for(let x=s.x+12;x<s.x+s.w-8;x+=36){
    boite(x,s.y+14+(Math.floor(x)%3)*9,13,3,'#ffffff14');
    boite(x+6,s.y+44+(Math.floor(x)%5)*11,9,2,'#00000033');
    if(THEMES&&(Math.floor(x/36)%4===0)){
      X.strokeStyle=th.bord+'55'; X.lineWidth=1;
      X.beginPath(); X.moveTo(x,s.y+5); X.lineTo(x+4,s.y+12); X.lineTo(x-2,s.y+19); X.stroke();
    }
  }
}
function platDessin(p,th){
  const trem=p.g===2&&p.t>0?Math.sin(temps*50)*2:0;
  X.save(); X.translate(trem,0);
  boite(p.x,p.y+3,p.w,p.h,'#0007');
  boite(p.x,p.y,p.w,p.h-3,p.g===2?'#8a8a8a':p.g?'#e8e4d5':'#c9a514');
  boite(p.x,p.y,p.w,3,p.g===2?'#c7c7c7':'#fff2b0');
  if(p.g===2){
    ecrit('≈ ≈',p.x+p.w/2,p.y+11,10,'#222');
    if(p.t>.2){ X.strokeStyle='#2229'; X.lineWidth=1.5;
      X.beginPath(); X.moveTo(p.x+p.w*.3,p.y); X.lineTo(p.x+p.w*.42,p.y+7); X.lineTo(p.x+p.w*.36,p.y+14); X.stroke(); }
  } else if(p.g){
    const dir=p.g===1?'↔':'↕';
    ecrit(dir,p.x+p.w/2,p.y+11,10,'#333');
    halo(p.x+p.w/2,p.y+7,24,'#ffffff33');
  }
  X.restore();
}
function heroine(x,y,dir,pas,air,vx,dash){
  X.save(); X.translate(x+9,y); X.scale(dir,1);
  if(dash){ halo(0,19,32,'#79d5ff66'); }
  const j=air?.7:Math.sin(pas)*.75;
  X.strokeStyle='#8a5a3c'; X.lineWidth=4.5; X.lineCap='round';
  [j,-j].forEach(a=>{ X.beginPath(); X.moveTo(0,28); X.lineTo(Math.sin(a)*11,28+Math.cos(a)*10); X.stroke(); });
  boite(-8,26,6,4,'#4a2f1f'); boite(3,26,6,4,'#4a2f1f');
  X.fillStyle=J; X.beginPath(); X.moveTo(-5,15); X.lineTo(5,15); X.lineTo(12,31); X.lineTo(-12,31); X.fill();
  boite(-6,23,12,3,'#111');
  X.strokeStyle='#8a5a3c'; X.lineWidth=3.5;
  X.beginPath(); X.moveTo(1,19); X.lineTo(10,23-j*5); X.stroke();
  const vent=Math.min(12,Math.abs(vx)*.035);
  X.strokeStyle=J; X.lineWidth=3;
  X.beginPath(); X.moveTo(-2,16); X.quadraticCurveTo(-10-vent,14+Math.sin(temps*9)*3,-18-vent,19+Math.sin(temps*7)*4); X.stroke();
  rond(-8,4,6,'#161616'); rond(2,0,6,'#161616'); rond(0,8,9,'#8a5a3c');
  X.fillStyle='#161616'; X.beginPath(); X.arc(0,7,9.5,Math.PI*.85,Math.PI*1.95); X.fill();
  X.fillStyle='#e8b23a'; X.beginPath(); X.ellipse(-3,-2,3,2,.4,0,7); X.fill();
  rond(4,8,1.6,'#000'); boite(-9,3,8,3,'#fff');
  X.strokeStyle='#161616'; X.lineWidth=1.5;
  X.beginPath(); X.moveTo(-8,9); X.quadraticCurveTo(-14-vent*.4,11+Math.sin(temps*5)*2,-18-vent*.6,8); X.stroke();
  X.restore();
}
function tigre(x,y,e,dir,etat,hurt){
  X.save(); X.translate(x,y); X.scale(e*dir,e);
  const charge=etat==='charge';
  if(charge) halo(-20,0,58,'#ffffff44');
  X.strokeStyle='#fff'; X.lineWidth=7; X.lineCap='round';
  X.beginPath(); X.moveTo(-34,-4); X.quadraticCurveTo(-62,-8,-55,-36+Math.sin(temps*4)*6); X.stroke();
  X.strokeStyle='#111'; X.lineWidth=2.5;
  [-50,-44].forEach(px=>{ X.beginPath(); X.moveTo(px,-32); X.lineTo(px+5,-34); X.stroke(); });
  const m=charge?Math.sin(temps*30)*6:Math.sin(temps*9)*2;
  [-28,-12,10,24].forEach((px,i)=>boite(px+(i%2?m:-m),6,10,22,'#f2f2f2'));
  X.fillStyle=hurt?'#ffd0c5':'#fff';
  X.beginPath(); X.ellipse(-4,0,38,19,0,0,7); X.fill();
  X.fillStyle='#111'; [-28,-15,-2].forEach(px=>{ X.beginPath(); X.moveTo(px,-17); X.lineTo(px+7,-18); X.lineTo(px+2,0); X.fill(); });
  X.fillStyle=hurt?'#ffd0c5':'#fff';
  X.beginPath(); X.moveTo(16,-24); X.lineTo(14,-44); X.lineTo(30,-34); X.moveTo(34,-34); X.lineTo(48,-44); X.lineTo(46,-22); X.fill();
  rond(31,-16,21,'#fff'); boite(29,-36,4,10,'#111'); boite(12,-16,8,3,'#111'); boite(12,-9,8,3,'#111');
  if(etat==='sonne'){
    ecrit('x x',33,-17,13,'#111');
    ecrit('✶ ✶',30,-44-Math.sin(temps*9)*3,14,J);
  } else {
    rond(27,-20,4,J); rond(42,-20,4,J); rond(28,-20,1.6,'#000'); rond(43,-20,1.6,'#000');
    X.strokeStyle='#111'; X.lineWidth=2.5;
    X.beginPath(); X.moveTo(21,-28); X.lineTo(31,-24); X.moveTo(49,-28); X.lineTo(39,-24); X.stroke();
  }
  X.fillStyle='#111'; X.beginPath(); X.moveTo(32,-12); X.lineTo(40,-12); X.lineTo(36,-7); X.fill();
  X.strokeStyle='#111'; X.lineWidth=2;
  X.beginPath(); X.moveTo(29,-2); X.quadraticCurveTo(36,-8,44,-2); X.stroke();
  X.strokeStyle='#ffffffaa'; X.lineWidth=1;
  [0,4,-4].forEach(o=>{ X.beginPath(); X.moveTo(46,-11+o); X.lineTo(60,-13+o*1.6); X.stroke(); });
  X.restore();
}
function gomme(x,y,w,h,etat){
  boite(x,y+3,w,h,'#0006');
  boite(x,y,w,h,'#f5f2e8');
  boite(x,y+h*.62,w,h*.38,'#ff8fa3');
  boite(x,y+h*.62,w,3,'#d96b82');
  boite(x+5,y+8,w-10,h*.4,'#ffffff');
  ecrit(etat==='sonne'?'x  x':'ò  ó',x+w/2,y+30,20,'#111');
  ecrit('GOMME',x+w/2,y+h-10,13,'#111');
  X.strokeStyle='#111'; X.lineWidth=2;
  X.beginPath(); X.moveTo(x+8,y+h*.45); X.lineTo(x+w-8,y+h*.45); X.stroke();
}
function papillon(x,y,r,camx){
  const a=.3+.7*Math.abs(Math.sin(temps*11));
  X.fillStyle=J;
  for(const c of [-1,1]){
    X.beginPath(); X.ellipse(x+c*r*.7*a,y-r*.35,r*.8*a,r*.6,c*-.5,0,7);
    X.ellipse(x+c*r*.5*a,y+r*.45,r*.5*a,r*.4,c*.5,0,7); X.fill();
  }
  boite(x-1,y-r*.8,2,r*1.6,'#fff');
  if(Math.floor(temps*14)%2===0) rond(x-r*a,y-r*.2,1.5,'#fff8c4');
}
function luciole(x,y,force){
  halo(x,y,8+force*18,'#ffe966aa');
  rond(x,y,3.5,'#fff8bd'); rond(x-4,y-3,2.5,'#ffffffaa');
}

function dessinJeu(){
  const d=L.d,th=THEMES[d.theme];
  decor(d,cam);
  X.save(); X.translate(-cam,0);
  L.sols.forEach(s=>solDessin(s,th));
  L.plats.forEach(p=>platDessin(p,th));
  L.portes.forEach(o=>{
    if(o.actif){ boite(o.x,SOL-o.h,12,o.h,'#79d5ff22'); return; }
    boite(o.x,SOL-o.h,12,o.h,'#555b66'); boite(o.x+2,SOL-o.h,3,o.h,'#9aa6b8');
    ecrit('🔒',o.x+6,SOL-o.h/2+5,11,'#ffd21f');
  });
  L.leviers.forEach(v=>{
    boite(v.x-5,v.y-2,10,20,'#4a4a4a');
    X.save(); X.translate(v.x,v.y); X.rotate(v.actif?-.6:.6);
    boite(-2,-16,4,18,'#ddd'); rond(0,-16,5,v.actif?'#6ee7a8':'#ff5b3a'); X.restore();
    halo(v.x,v.y-14,20,v.actif?'#6ee7a855':'#ff5b3a44');
  });
  L.lanternes.forEach(a=>{
    boite(a.x-2,a.y-12,4,12,'#666');
    boite(a.x-7,a.y-2,14,16,'#333');
    boite(a.x-5,a.y,10,12,a.allume?J:'#555');
    if(a.allume) halo(a.x,a.y+6,60,'#ffd21f55');
    else ecrit('✦',a.x,a.y+10,10,'#888');
  });
  d.pics.forEach(([x,w])=>{
    boite(x*T,SOL-4,w*T,4,'#666');
    X.fillStyle='#eee';
    for(let i=0;i<w*3;i++){
      const px=x*T+i*T/3;
      X.beginPath(); X.moveTo(px,SOL); X.lineTo(px+T/6,SOL-14); X.lineTo(px+T/3,SOL); X.fill();
      boite(px+T/6-1,SOL-11,1,6,'#fff');
    }
  });
  d.feux.forEach((x,i)=>{
    const t=(temps+i*.7)%3;
    boite(x*T+4,SOL-6,24,6,'#777');
    if(t>2.4) rond(x*T+16,SOL-10,3+(t-2.4)*8,'#ffb000');
    if(t<1.2){
      halo(x*T+16,SOL-30,40,'#ff8a0033');
      for(let k=0;k<9;k++) rond(x*T+16+Math.sin(temps*20+k)*5,SOL-10-k*8,11-k*.8,k%2?J:'#ff8a00');
    }
  });
  d.scies.forEach(([x,y,a],i)=>{
    const sx=x*T+Math.sin(temps*(1.6+i*.2))*a,sy=y*T+16;
    X.save(); X.translate(sx,sy); X.rotate(temps*9);
    X.fillStyle='#ddd'; X.beginPath();
    for(let k=0;k<20;k++){ const r=k%2?12:19,an=k*Math.PI/10; X.lineTo(Math.cos(an)*r,Math.sin(an)*r); }
    X.fill(); rond(0,0,5,'#111'); X.restore();
  });
  L.chutes.forEach(c=>{
    if(c.etat===3) return;
    if(c.etat===1){ boite(c.x,SOL-3,32,3,'#ffd21f66'); }
    const s=c.etat===1?Math.sin(temps*60)*3:0;
    X.fillStyle='#bbb'; X.beginPath();
    X.moveTo(c.x+4+s,c.y); X.lineTo(c.x+28+s,c.y); X.lineTo(c.x+16+s,c.y+34); X.fill();
    boite(c.x+8+s,c.y+4,6,14,'#ffffff44');
  });
  L.dards.forEach(a=>{
    boite(a.x-5,a.y-8,10,16,'#555'); boite(a.x-3,a.y-6,6,12,'#222');
    a.bal.forEach(q=>{ boite(q.x-6,q.y-2,12,4,'#ddd'); boite(q.dir>0?q.x+4:q.x-8,q.y-4,4,8,'#fff'); });
  });
  L.drapeaux.forEach(f=>{
    boite(f.x,SOL-56,4,56,'#fff'); rond(f.x+2,SOL-56,3,J);
    X.fillStyle=f.pris?J:'#666'; X.beginPath();
    X.moveTo(f.x+4,SOL-54); X.lineTo(f.x+34+Math.sin(temps*4)*2,SOL-44); X.lineTo(f.x+4,SOL-34); X.fill();
    if(f.pris) halo(f.x+16,SOL-44,34,'#ffd21f44');
  });
  L.objets.forEach(o=>{
    if(o.pris) return;
    const y=o.y+Math.sin(temps*3+o.phase)*4;
    if(o.k==='t'){
      halo(o.x,y,28,'#ffd21faa');
      X.strokeStyle='#ffd21f99'; X.lineWidth=1.5;
      X.beginPath(); X.arc(o.x,y,12,-.4,Math.PI+.4); X.stroke();
      rond(o.x-7,y,5.5,J); rond(o.x+7,y,5.5,J);
      rond(o.x-7,y-1.5,1.6,'#fff'); rond(o.x+7,y-1.5,1.6,'#fff');
    } else if(o.k==='etoile'){
      halo(o.x,y,36,'#ffffffaa'); ecrit('★',o.x,y+9,26,'#fff8c4');
    } else {
      const ic={c:'★',coeur:'❤️',plume:'🪶',bouclier:'🛡️',pollen:'🌼',piege:'🎁',encre:'⚫',inverse:'🌀',vitesse:'⚡',aimant:'🧲'}[o.k];
      ecrit(ic,o.x,y+7,19,J);
    }
  });
  if(!L.boss){
    const x=(d.long-2)*T,ok=L.trema>=L.total;
    halo(x+12,SOL-42,60,ok?'#ffd21fcc':'#ffffff22');
    boite(x-6,SOL-76,38,76,ok?'#fff':'#444');
    boite(x-1,SOL-70,26,70,ok?J:'#111');
    ecrit('¨',x+12,SOL-26,26,ok?'#111':'#666');
  }
  L.ennemis.forEach(e=>{
    if(e.mort) return;
    const s=Math.sin(temps*12+e.phase)*3;
    boite(e.x+8,e.y+17,6,5+s,'#999'); boite(e.x+30,e.y+17,6,5-s,'#999');
    boite(e.x,e.y,44,18,'#fff'); ecrit(e.mot,e.x+22,e.y+13,12,'#fff');
    rond(e.x+11,e.y-4,4,J); rond(e.x+33,e.y-4,4,J);
  });
  const b=L.boss;
  if(b&&!b.mort&&!(b.blesse>0&&Math.floor(temps*14)%2)){
    const vers=P.x<b.x+b.w/2?-1:1;
    if(b.etat==='prepare') halo(b.x+b.w/2,b.y+b.h/2,80,'#ffffff77');
    if(b.k==='tigre') tigre(b.x+b.w/2,b.y+b.h-32,1.15,b.etat==='charge'?Math.sign(b.vx):vers,b.etat,b.blesse>0);
    else gomme(b.x,b.y,b.w,b.h,b.etat);
  }
  L.proj.forEach(q=>ecrit(q.m,q.x,q.y+5,q.onde?22:15,q.onde?J:'#fff'));
  P.images.forEach(im=>{ X.globalAlpha=im.v*2; heroine(im.x,im.y,im.dir,0,false,0,false); });
  X.globalAlpha=1;
  if(P.bouclier) rond(P.x+9,P.y+19,27,'#ffffff33');
  if(!(P.inv>0&&Math.floor(temps*16)%2)) heroine(P.x,P.y,P.dir,P.pas,!P.sol,P.vx,P.dash>0);
  parts.forEach(q=>{ X.globalAlpha=Math.min(1,q.v*2); rond(q.x,q.y,q.r,q.col); });
  X.globalAlpha=1;
  X.restore();

  if(d.noir){
    N.setTransform(1,0,0,1,0,0);
    N.globalCompositeOperation='source-over';
    N.clearRect(0,0,nuit.width,nuit.height);
    N.fillStyle='rgba(0,0,0,.97)'; N.fillRect(0,0,nuit.width,nuit.height);
    N.setTransform(S*dpr,0,0,S*dpr,secX*S*dpr,(OY+secY)*S*dpr);
    N.globalCompositeOperation='destination-out';
    const trou=(x,y,r)=>{
      const g=N.createRadialGradient(x,y,r*.28,x,y,r);
      g.addColorStop(0,'#000f'); g.addColorStop(1,'#0000');
      rond(x,y,r,g,N);
    };
    const vacille=P.allume&&P.lum<2.5?(Math.sin(temps*30)>0?1:.62):1;
    trou(P.x-cam+9,P.y+18,P.allume?215*vacille:52);
    L.lanternes.forEach(a=>{ if(a.allume) trou(a.x-cam,a.y+6,105+Math.sin(temps*3)*5); });
    L.objets.forEach(o=>{ if(!o.pris&&(o.k==='t'||o.k==='pollen'||o.k==='etoile')) trou(o.x-cam,o.y,36); });
    L.drapeaux.forEach(f=>{ if(f.pris) trou(f.x-cam+10,SOL-40,72); });
    if(L.ferme&&L.boss) trou(L.boss.x-cam+L.boss.w/2,L.boss.y+30,130+Math.sin(temps*2)*25);
    X.setTransform(1,0,0,1,0,0);
    X.drawImage(nuit,0,0);
  }
  const lx=P.x-cam+9-P.dir*22,ly=P.y-6+Math.sin(temps*4)*5;
  if(P.allume&&Math.random()<.5) parts.push({x:P.x+9-P.dir*22,y:P.y-6,vx:rand(-12,12),vy:rand(-16,-4),v:.45,col:'#ffe966',r:1.5});
  luciole(lx,ly,P.allume?1:P.lum/20);

  const but=L.objets.find(o=>o.k==='t'&&!o.pris)||L.objets.find(o=>o.k==='etoile'&&!o.pris);
  const bx=but?but.x:(b?b.x+b.w/2:(d.long-2)*T);
  const sens=Math.sign(bx-P.x)||1;
  const px=P.x-cam+9+sens*(48+Math.sin(temps*2)*8),py=P.y-22+Math.sin(temps*5)*7;
  papillon(px,py,8,cam);
  ecrit(sens>0?'›':'‹',px+sens*14,py+5,18,J);

  textes.forEach(t=>ecrit(t.t,Math.max(90,Math.min(VW-90,t.x-cam)),Math.max(70,t.y),t.col?14:14,t.col||J));
  flashes.forEach(f=>{ X.globalAlpha=f.a; boite(0,-OY,VW,VH,f.col); });
  X.globalAlpha=1;
  majHud();
}

function majHud(force){
  if(!force&&hudT>0) return;
  hudT=.08;
  $('barre-vie').style.width=Math.max(0,P.pv/P.pvmax*100)+'%';
  $('barre-vie').classList.toggle('faible',P.pv/P.pvmax<.35);
  $('txt-vie').textContent=Math.max(0,Math.ceil(P.pv));
  $('barre-lum').style.width=P.lum*10+'%';
  $('txt-lum').textContent=(P.allume?'✦ ':'')+P.lum.toFixed(1)+'s';
  $('score-val').textContent='★ '+score;
  $('dash-pip').classList.toggle('pret',P.dashCD<=0);
  const pips=$('trema-pips');
  if(pips.childElementCount!==L.total) pips.innerHTML='<i></i>'.repeat(L.total);
  [...pips.children].forEach((el,i)=>el.classList.toggle('pris',i<L.trema));
  const q=L.d.quete+(L.d.noir?' · lanternes '+L.lanternesAllumees+'/'+L.lanternes.length:'');
  if($('quete-texte').textContent!==q) $('quete-texte').textContent=q;
  const eff=[];
  if(P.plume>0) eff.push('🪶 '+Math.ceil(P.plume));
  if(P.bouclier) eff.push('🛡️ Bouclier');
  if(P.vitesse>0) eff.push('⚡ '+Math.ceil(P.vitesse)+'s');
  if(P.aimant>0) eff.push('🧲 '+Math.ceil(P.aimant)+'s');
  if(P.encre>0) eff.push('<span class="malus">⚫ lent '+Math.ceil(P.encre)+'s</span>');
  if(P.inverse>0) eff.push('<span class="malus">🌀 inversé '+Math.ceil(P.inverse)+'s</span>');
  const eh=eff.join('');
  if($('effets').innerHTML!==eh) $('effets').innerHTML=eh;
  const bb=$('barre-boss');
  if(L.boss&&L.boss.actif&&!L.boss.mort){
    bb.hidden=false;
    $('boss-nom').textContent=L.boss.k==='tigre'?'🐯 TIGRE BLANC':'🧽 LA GOMME';
    $('boss-remplissage').style.width=(L.boss.pv/L.boss.max*100)+'%';
  } else bb.hidden=true;
}

function journal(){
  const c=$('journal-contenu');
  const d=L.d;
  const items=[['Objectif principal',d.quete,L.total?L.trema/L.total:(L.boss&&L.boss.mort?1:0)]];
  d.missions.forEach(([t,desc,cle])=>{
    let v=0,tot=1;
    if(cle==='etoile'){ v=L.etoilePris?1:0; }
    else if(cle==='sansfaute'){ v=P.pv/P.pvmax>=.7?1:0; }
    else if(cle==='lanternes'){ v=L.lanternesAllumees; tot=L.lanternes.length; }
    else if(cle==='leviers'){ v=L.leviersActifs; tot=L.leviers.length; }
    items.push([t,desc,Math.min(1,v/tot)]);
  });
  c.innerHTML=items.map(([t,desc,pr])=>`<div class="qbloc ${pr>=1?'fait':''}"><h3>${t}</h3><p>${desc}</p><div class="prog"><i style="width:${Math.round(pr*100)}%"></i></div></div>`).join('');
}

const INTRO=[
  {t:'Au Royaume des Lettres, chaque nom brillait fièrement dans la nuit...',f:'calme',d:3.6},
  {t:'Mais cette nuit-là, le Tigre Blanc vola une grosse craie jaune.',f:'craie',d:3.4},
  {t:'Sur le mur il écrivit, en minuscule... « anais ». Sans tréma !',f:'ecrit',d:4.2},
  {t:'« HA HA ! Deux points en moins, deux points volés ! » L’INCONSCIENT !',f:'rire',d:3.5},
  {t:'Il s’enfuit dans la nuit, les deux points bien au chaud dans sa poche.',f:'fuite',d:3.6},
  {t:'Anaïs, sa luciole et son papillon se lancent à sa poursuite.',f:'heros',d:3.6},
  {t:'Elle ne s’arrêtera pas avant qu’il n’ait corrigé son prénom. À l’aventure !',f:'titre',d:4.2}
];
const FIN=[
  {t:'« D’accord, d’accord... j’ai compris ! » soupire le Tigre Blanc.',f:'excuse',d:3.3},
  {t:'Cette fois, il s’applique. Majuscule. Et deux points bien au-dessus du ï.',f:'corrige',d:3.8},
  {t:'ANAÏS. Et que personne ne l’oublie jamais.',f:'victoire',d:4.2}
];
let scenes=[],sc=0,scT=0,apres=null;
function cine(liste,suite){
  scenes=liste; sc=0; scT=0; apres=suite; ecran='cine'; cam=0;
  $('cine').hidden=false; $('passer').textContent=liste===INTRO?'Passer l’intro ▶▶':'Passer ▶▶';
  $('menu').hidden=true; $('hud').hidden=true; $('haut').hidden=true; $('pad').hidden=true; $('journal').hidden=true;
  $('points-cine').innerHTML='<i></i>'.repeat(liste.length);
  toucheClavierReset();
  bip(262,.5,'sine',.04,392);
}
function finCine(){ if(!apres) return; const f=apres; apres=null; $('cine').hidden=true; f(); }
function avancerCine(){ if(scT<1) return; if(++sc>=scenes.length) finCine(); else { scT=0; bip(440,.09,'triangle',.04); } }
function murCine(n,haut){
  const x=VW/2;
  boite(x-165,58,330,124,'#2a2a2a'); boite(x-158,65,316,110,'#151515');
  boite(x-165,58,330,3,'#ffd21f66');
  const mot=haut?'ANAIS':'anais';
  ecrit(mot.slice(0,n),x,142,58,J);
  if(haut){
    const l=X.measureText(mot).width;
    const ix=x-l/2+X.measureText('ANA').width+X.measureText('I').width/2;
    const k=Math.min(1,Math.max(0,scT-1)),yy=10+92*k;
    halo(ix,yy,22,'#fff9b088'); rond(ix-7,yy,5,'#fff'); rond(ix+7,yy,5,'#fff');
  }
}
function dessinCine(){
  const s=scenes[sc],x=VW/2,fond={ciel:['#1c1802','#000'],noir:false,theme:'jardin'};
  decor(fond,cam);
  boite(0,SOL-40,VW,VH,'#1d1a10'); boite(0,SOL-40,VW,4,J);
  for(let i=0;i<10;i++){
    const lx=((hasard(i*19)*1000+temps*10)%VW);
    rond(lx,60+hasard(i*7)*180+Math.sin(temps+i)*10,1.5,'#ffd21f77');
  }
  if(s.f==='calme'){
    for(let i=0;i<10;i++) luciole((i*97+temps*14)%VW,70+(i*61)%160+Math.sin(temps+i)*12,.6);
    papillon(x+Math.sin(temps)*110,150+Math.cos(temps*1.7)*40,14,cam);
    heroine(x-9,SOL-78,1,0,false,0,false);
    ecrit('ANAÏS',x,92,30,'#fff8c4');
  }
  if(s.f==='craie'){
    heroine(x-170,SOL-78,1,0,false,0,false);
    tigre(x+90,SOL-72,1.3,-1,'attente',false);
    halo(x+40,SOL-110,40+Math.sin(temps*8)*10,'#ffd21f55');
    ecrit('✎',x+40+Math.sin(temps*6)*8,SOL-100,28,J);
  }
  if(s.f==='ecrit'){ murCine(Math.min(5,Math.floor(Math.max(0,scT-.5)*2.6)),false); tigre(x+120,SOL-72,1.3,-1,'attente',false); }
  if(s.f==='rire'){
    murCine(5,false);
    tigre(x+90,SOL-72+Math.abs(Math.sin(temps*9))*-10,1.3,-1,'attente',false);
    ecrit('HA HA !',x+80,SOL-150,24,'#fff');
    rond(x-30,SOL-140,7,J); rond(x-10,SOL-140,7,J);
  }
  if(s.f==='fuite'){
    murCine(5,false);
    const tx=Math.min(VW+120,x-120+scT*140);
    tigre(tx,SOL-72,1.3,1,'charge',false);
    rond(tx-75,SOL-130+Math.sin(temps*10)*6,7,J); rond(tx-57,SOL-130+Math.sin(temps*10+1)*6,7,J);
    ecrit('anais',tx-95,SOL-150,16,'#fff');
  }
  if(s.f==='heros'){
    const hx=Math.min(x,-30+scT*110);
    heroine(hx-9,SOL-78,1,scT*12,false,0,false);
    luciole(hx-34,SOL-90+Math.sin(temps*4)*6,1);
    papillon(hx+40,SOL-100,12,cam);
    ecrit('À MOI, TIGRE !',x,110,26,J);
  }
  if(s.f==='titre'){
    for(let i=0;i<50;i++){ const a=i*.63,r=(temps*55+i*23)%170;
      rond(x+Math.cos(a)*r*1.5,110+Math.sin(a)*r,2.5,i%2?J:'#fff'); }
    ecrit('ANAÏS',x,120,62,J);
    ecrit('et le Tigre Blanc',x,158,24,'#fff8c4');
    const k=Math.min(1,Math.max(0,scT-1.2));
    rond(x-38,38+62*k,5,'#fff'); rond(x-24,38+62*k,5,'#fff');
    heroine(x-130,SOL-78,1,0,false,0,false);
    tigre(x+110,SOL-72,1,-1,'attente',false);
  }
  if(s.f==='excuse'){ tigre(x+70,SOL-70,1.4,-1,'sonne',false); heroine(x-90,SOL-78,1,0,false,0,false); ecrit('INCONSCIENT !',x-80,SOL-110,18,J); }
  if(s.f==='corrige'){ murCine(5,true); tigre(x+130,SOL-72,1.2,-1,'attente',false); heroine(x-140,SOL-78,1,0,false,0,false); }
  if(s.f==='victoire'){
    for(let i=0;i<60;i++){ const a=i*.63,r=(temps*60+i*23)%180;
      rond(x+Math.cos(a)*r*1.5,120+Math.sin(a)*r,2.5,i%2?J:'#fff'); }
    ecrit('ANAÏS',x,140,74,J);
    for(let i=0;i<6;i++) papillon(x+Math.cos(temps+i)*(150-i*9),130+Math.sin(temps*1.4+i*2)*80,11,cam);
    heroine(x-30,SOL-78,1,0,false,0,false); tigre(x+60,SOL-72,1,-1,'attente',false);
  }
  const tt=$('texte-cine');
  tt.textContent=s.t.slice(0,Math.floor(scT*42));
  const pts=$('points-cine').children;
  for(let i=0;i<pts.length;i++) pts[i].classList.toggle('actif',i===sc);
}

function bouton(txt,fn,cls='',extra=''){
  const b=document.createElement('button');
  b.type='button'; b.className='bouton '+cls; b.innerHTML=txt+(extra?` <small>${extra}</small>`:'');
  b.onclick=()=>{ audioPrendre(); bip(520,.08,'triangle',.04); fn(); };
  return b;
}
function menu(contenu,boutons){
  const c=$('contenu-menu');
  c.innerHTML=contenu;
  const g=document.createElement('div'); g.className='boutons';
  boutons.forEach(([t,f,cl,ex])=>g.appendChild(bouton(t,f,cl,ex)));
  c.appendChild(g);
  $('menu').hidden=false; $('hud').hidden=true; $('haut').hidden=true; $('pad').hidden=true; $('journal').hidden=true;
  ecran='menu';
}
function interfaceJeu(){
  $('menu').hidden=true; $('cine').hidden=true; $('journal').hidden=true;
  $('hud').hidden=false; $('haut').hidden=false;
  $('pad').hidden=!(tactile||sau.pad===1);
  ecran='jeu';
}
function toucheClavierReset(){ K.g=K.d=K.s=K.l=K.dash=false; }
function titre(){
  $('cadre').hidden=false;
  const bts=[['▶ Nouvelle aventure',()=>{ score=0; cine(INTRO,()=>presenter(0)); }]];
  if(sau.debloque>0) bts.push(['Continuer · Niveau '+(sau.debloque+1),()=>presenter(sau.debloque),'s']);
  bts.push(['🎬 Revoir l’intro',()=>cine(INTRO,titre),'s']);
  bts.push(['🗺️ Choisir un niveau',choixNiveaux,'s']);
  bts.push(['❓ Comment jouer',aide,'s']);
  bts.push(['⚙️ Réglages',reglages,'s']);
  menu('<h1>Anaïs<br>et le Tigre<span class="trema">¨</span> Blanc</h1><p>Il a écrit ton prénom en minuscule, sans tréma.<br>Attrape-le, récupère les points et fais-le corriger.</p>',bts);
}
function aide(){
  menu('<h2>Comment jouer</h2><div class="basique"><div><b>◀ ▶ / A D</b><br>Courir et se faufiler</div><div><b>⤒ / Espace / W</b><br>Sauter (maintenir = plus haut)</div><div><b>💡 / L / E</b><br>Luciole : 10 s max, puis recharge</div><div><b>⚡ / Maj / K</b><br>Élan rapide pour franchir les pièges</div><div><b>Sauter sur les ennemis</b><br>Écrase les « inconscients » et les boss</div><div><b>🏮 & 🔓</b><br>Allume les lanternes et active les leviers</div></div><p class="sous">Le papillon montre le prochain objectif. Les étoiles secrètes et les missions rapportent des bonus. Clavier : Échap pour la pause.</p>',[['Retour',titre,'s']]);
}
function reglages(){
  const bts=[
    ['🔊 Son : '+(sau.son?'activé':'coupé'),()=>{ sau.son=!sau.son; muet=!sau.son; enregistrer(); if(!muet){ audioPrendre(); bip(660,.15,'sine',.05); } reglages(); },'s'],
    ['📳 Secousse : '+(sau.secousse?'activée':'coupée'),()=>{ sau.secousse=!sau.secousse; enregistrer(); reglages(); },'s'],
    ['🎮 Pad tactile : '+(sau.pad===1?'toujours':sau.pad===0?'jamais':'auto'),()=>{ sau.pad=sau.pad<0?1:sau.pad===1?0:-1; enregistrer(); reglages(); },'s'],
    ['🛡️ Mode doux : '+(sau.facile?'activé':'normal'),()=>{ sau.facile=!sau.facile; enregistrer(); reglages(); },'s'],
    ['Retour',titre,'s']
  ];
  menu('<h2>Réglages</h2><p class="sous">Le mode doux donne plus de vie et ralentit la consommation de la luciole.</p>',bts);
}
function choixNiveaux(){
  const c=(sau.scores||[]).reduce((a,b)=>a+b,0);
  let html='<h2>Les quatre chapitres</h2><div class="grille-niveaux">';
  NIVEAUX.forEach((d,i)=>{
    const ok=i<=sau.debloque;
    html+=`<div class="niveau-carte"><span class="num">${ok?i+1:'🔒'}</span><div class="infos"><b>${d.nom}</b><small>${ok?d.quete:'Termine le niveau précédent'}</small></div><span class="etoiles">${'★'.repeat(sau.etoiles[i]||0)}${'☆'.repeat(3-(sau.etoiles[i]||0))}</span></div>`;
  });
  html+=`</div><p class="sous">Score total : ★ ${c}</p>`;
  const c2=$('contenu-menu'); c2.innerHTML=html;
  const g=document.createElement('div'); g.className='boutons';
  NIVEAUX.forEach((d,i)=>{
    const ok=i<=sau.debloque;
    const b=bouton(`▶ ${i+1}. ${d.nom}`,()=>presenter(i),ok?'':'s',ok?'':'(verrouillé)');
    if(!ok) b.disabled=true;
    g.appendChild(b);
  });
  g.appendChild(bouton('Retour',titre,'s'));
  c2.appendChild(g);
  $('menu').hidden=false; $('hud').hidden=true; $('haut').hidden=true; $('pad').hidden=true; $('journal').hidden=true;
  ecran='menu';
}
function presenter(i){
  charger(i);
  const d=NIVEAUX[i];
  menu(`<p class="sous">Chapitre ${i+1} sur ${NIVEAUX.length}</p><h1>${d.nom}</h1><p>🎯 ${d.quete}</p>${d.noir?'<p class="sous">🌑 Salles sombres : la luciole n’éclaire pas plus de 10 secondes. Allume les lanternes.</p>':''}<p class="sous">Missions bonus : ${d.missions.map(m=>m[0]).join(' · ')}</p>`,[['C’est parti !',interfaceJeu],['Retour',titre,'s']]);
}
function pause(){
  if(ecran!=='jeu') return;
  toucheClavierReset();
  menu('<h2>Pause</h2><p class="sous">'+NIVEAUX[niv].nom+'</p>',[
    ['Reprendre',interfaceJeu],
    ['📜 Journal des quêtes',()=>{ journal(); $('journal').hidden=false; $('menu').hidden=true; ecran='journal'; },'s'],
    ['Recommencer le niveau',()=>presenter(niv),'s'],
    ['Choisir un niveau',choixNiveaux,'s'],
    ['Menu principal',titre,'s']
  ]);
}
function perdu(){
  ecran='perdu'; P.pv=0; bip(300,.8,'sawtooth',.1,50); secouer(.4);
  menu('<h2>Perdu !</h2><p>Le Tigre rigole : « anais, anais... »</p>',[
    ['Reprendre au dernier drapeau',()=>{
      if(L.boss&&L.boss.actif){
        const t=L.trema,o=L.objets,f=L.drapeaux,la=L.lanternes,le=L.leviers,cp=P.cp,es=L.etoilePris;
        charger(niv,cp);
        L.trema=t; L.objets=o; L.drapeaux=f; L.lanternes=la; L.leviers=le; L.etoilePris=es;
        L.portes.forEach(p=>{ if(L.leviers.some(v=>v.cle===p.cle&&v.actif)) p.actif=true; });
        P.inv=2;
      } else charger(niv,P.cp);
      interfaceJeu();
    }],
    ['Recommencer le niveau',()=>presenter(niv),'s'],
    ['Menu principal',titre,'s']
  ]);
}
function gagne(){
  if(ecran!=='jeu') return;
  L.gagne=true;
  bip(523,.6,'triangle',.1,1046);
  const d=L.d;
  let et=1;
  if(P.pv/P.pvmax>=.7) et++;
  const pot=L.etoilePris&&(L.lanternes.length?L.lanternesAllumees===L.lanternes.length:true)&&(L.leviers.length?L.leviersActifs===L.leviers.length:true);
  if(pot) et++;
  et=Math.min(3,et);
  sau.scores[niv]=Math.max(sau.scores[niv]||0,score);
  sau.etoiles[niv]=Math.max(sau.etoiles[niv]||0,et);
  if(niv<NIVEAUX.length-1){
    sau.debloque=Math.max(sau.debloque,niv+1); enregistrer();
    menu(`<h1>${'★'.repeat(et)}${'☆'.repeat(3-et)}</h1><h2>Niveau réussi !</h2><p>Score : ${score}</p><p class="sous">${d.nom} terminé · ${et} mission${et>1?'s':''} bonus réussie${et>1?'s':''}</p>`,
      [['▶ Niveau suivant',()=>presenter(niv+1)],['Rejouer',()=>presenter(niv),'s'],['Menu principal',titre,'s']]);
  } else {
    enregistrer();
    cine(FIN,()=>menu('<h1>ANAÏS</h1><h2>Aventure terminée 👑</h2><p>Le Tigre Blanc a enfin corrigé sa faute.<br>Score final : ★ '+score+'</p><p class="sous">Signé : quelqu’un qui n’oublie plus tes deux points. 💛</p>',[['Rejouer',titre]]));
  }
}

function presse(k,v){
  if(v&&!K[k]){
    if(k==='s') sautNeuf=true;
    if(k==='l') lumNeuf=true;
    if(k==='dash') dashNeuf=true;
  }
  K[k]=v;
}
document.querySelectorAll('#pad button').forEach(b=>{
  const k=b.dataset.k;
  b.addEventListener('pointerdown',e=>{
    e.preventDefault(); audioPrendre();
    try{ b.setPointerCapture(e.pointerId); }catch(_){}
    b.classList.add('on'); presse(k,true);
  });
  ['pointerup','pointercancel','lostpointercapture'].forEach(n=>b.addEventListener(n,()=>{ b.classList.remove('on'); presse(k,false); }));
});
const TOUCHES={ArrowLeft:'g',KeyA:'g',ArrowRight:'d',KeyD:'d',ArrowUp:'s',Space:'s',KeyW:'s',KeyL:'l',KeyE:'l',ShiftLeft:'dash',ShiftRight:'dash',KeyK:'dash',KeyX:'dash'};
window.addEventListener('keydown',e=>{
  audioPrendre();
  if(ecran==='cine'&&(e.code==='Space'||e.code==='Enter')){ e.preventDefault(); finCine(); return; }
  if(e.code==='Escape'){
    if(ecran==='jeu') pause();
    else if(ecran==='journal'){ $('journal').hidden=true; interfaceJeu(); }
    else if(ecran==='menu'&&L) pause();
    return;
  }
  if(ecran==='jeu'&&TOUCHES[e.code]){ e.preventDefault(); presse(TOUCHES[e.code],true); }
});
window.addEventListener('keyup',e=>{ if(TOUCHES[e.code]) presse(TOUCHES[e.code],false); });
C.addEventListener('pointerdown',()=>{ audioPrendre(); if(ecran==='cine') finCine(); });
$('passer').onclick=()=>{ audioPrendre(); finCine(); };
$('b-pause').onclick=pause;
$('b-son').onclick=()=>{ sau.son=!sau.son; muet=!sau.son; enregistrer(); $('b-son').textContent=muet?'🔇':'🔊'; $('b-son').classList.toggle('éteint',muet); if(!muet){ audioPrendre(); bip(660,.15,'sine',.05); } };
$('b-secousse').onclick=()=>{ sau.secousse=!sau.secousse; enregistrer(); $('b-secousse').classList.toggle('éteint',!sau.secousse); };
$('b-quetes').onclick=()=>{ if(ecran!=='jeu') return; journal(); $('journal').hidden=false; $('menu').hidden=true; ecran='journal'; };
$('b-fermer-journal').onclick=()=>{ $('journal').hidden=true; if(L) interfaceJeu(); else titre(); };
$('b-fermer-orientation').onclick=()=>{ $('orientation').dataset.ferme='1'; afficheOrientation(); };
$('b-son').textContent=muet?'🔇':'🔊';
$('b-son').classList.toggle('éteint',muet);
$('b-secousse').classList.toggle('éteint',!sau.secousse);

tactile=('ontouchstart' in window)||(window.matchMedia&&window.matchMedia('(pointer: coarse)').matches);
afficheOrientation();
window.addEventListener('pointerdown',()=>{ audioPrendre(); },{once:true});
document.addEventListener('visibilitychange',()=>{ if(document.hidden&&ecran==='jeu') pause(); });

function gamepad(){
  const ps=navigator.getGamepads?navigator.getGamepads():[];
  const p=ps&&ps[0];
  if(!p||ecran!=='jeu') return;
  const ax=p.axes[0]||0;
  presse('g',ax<-.3||!!p.buttons[14]?.pressed);
  presse('d',ax>.3||!!p.buttons[15]?.pressed);
  presse('s',!!p.buttons[0]?.pressed);
  presse('dash',!!p.buttons[1]?.pressed||!!p.buttons[5]?.pressed);
  presse('l',!!p.buttons[2]?.pressed||!!p.buttons[3]?.pressed);
}

function boucle(t){
  const dt=Math.min(.033,(t-der)/1000||0); der=t;
  hudT-=dt;
  if(ecran!=='pause'&&ecran!=='menu') temps+=dt;
  if(ecran==='cine'){
    scT+=dt;
    if(scT>=(scenes[sc]?.d||3)) avancerCine();
  }
  if(ecran==='jeu'){
    gamepad();
    if(gel>0) gel-=dt;
    else maj(dt);
    musique(dt);
  }
  secousse=Math.max(0,secousse-dt*1.8);
  secX=secousse?(Math.random()-.5)*12:0;
  secY=secousse?(Math.random()-.5)*9:0;
  X.setTransform(1,0,0,1,0,0);
  X.fillStyle='#000'; X.fillRect(0,0,C.width,C.height);
  X.setTransform(S*dpr,0,0,S*dpr,secX*S*dpr,(OY+secY)*S*dpr);
  if(ecran==='cine') dessinCine();
  else if(L&&ecran!=='titre'&&ecran!=='menu'&&ecran!=='fin') dessinJeu();
  else {
    decor({ciel:['#2b2606','#000'],noir:false,theme:'jardin'},cam);
    for(let i=0;i<14;i++) luciole((i*83+temps*18)%VW,40+(i*67)%280+Math.sin(temps+i)*15,.6);
    tigre(VW-80,SOL-30,1.2,-1,'attente',false);
    heroine(50,SOL-36,1,0,false,0,false);
    papillon(120,SOL-90,9,cam);
  }
  requestAnimationFrame(boucle);
}
taille();
cine(INTRO,titre);
requestAnimationFrame(boucle);
})();
