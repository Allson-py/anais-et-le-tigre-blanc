import { Rendu2D, calculerVue, dessinerApercuPersonnage, dessinerVignette } from './renderer2d.js';
import { creerPostFX } from './shaders.js';

(() => {
'use strict';
const $=id=>document.getElementById(id);
const Rendu=new Rendu2D();
const C=$('jeu'), X=C.getContext('2d'), FX=$('fx');
const nuit=document.createElement('canvas'), N=nuit.getContext('2d');
const T=32, SOL=320, J='#ecc978';
let W=0,H=0,S=1,VW=640,VH=360,OY=0,dpr=1,secX=0,secY=0;
let tactile=false;
const padPointers=new Map(), padComptes={};

function taille(){
  dpr=Math.min(2,window.devicePixelRatio||1);
  W=window.innerWidth; H=window.innerHeight;
  const vue=calculerVue(W,H);
  S=vue.echelle; VW=vue.largeur; VH=vue.hauteur; OY=vue.oy;
  C.width=nuit.width=Math.max(1,Math.round(W*dpr));
  C.height=nuit.height=Math.max(1,Math.round(H*dpr));
}
window.addEventListener('resize',taille);
window.addEventListener('orientationchange',()=>setTimeout(taille,120));

const rand=(a,b)=>a+Math.random()*(b-a);
const hasard=(n)=>{ const x=Math.sin(n*127.1+311.7)*43758.5453; return x-Math.floor(x); };
const rond=(x,y,r,col,g=X)=>{ g.fillStyle=col; g.beginPath(); g.arc(x,y,r,0,7); g.fill(); };
const boite=(x,y,w,h,col,g=X)=>{ g.fillStyle=col; g.fillRect(x,y,w,h); };
const ecrit=(t,x,y,px,col='#f5efe2',al='center',g=X)=>{
  g.font='700 '+px+'px "Cormorant Garamond",Georgia,serif'; g.textAlign=al; g.lineWidth=Math.max(2,px/6.5);
  g.strokeStyle='rgba(8,10,16,.9)'; g.lineJoin='round'; g.strokeText(t,x,y);
  g.fillStyle=col; g.fillText(t,x,y);
};
const halo=(x,y,r,col,g=X)=>{
  const gr=g.createRadialGradient(x,y,0,x,y,r);
  gr.addColorStop(0,col); gr.addColorStop(1,'#ffd21f00');
  rond(x,y,r,gr,g);
};
const touche=(a,x,y,w,h)=>a.x<x+w&&a.x+a.w>x&&a.y<y+h&&a.y+a.h>y;

let ac=null,muet=false,themeSon='chiptune',sfxBus=null,masterBus=null,voixActives=0,duck=1,duckT=0,bruitBuf=null;
function audioPrendre(){
  try{
    if(!ac){
      ac=new (window.AudioContext||window.webkitAudioContext)();
      sfxBus=ac.createGain(); masterBus=ac.createGain(); masterBus.gain.value=.9;
      const lim=ac.createDynamicsCompressor();
      lim.threshold.value=-6; lim.knee.value=6; lim.ratio.value=12; lim.attack.value=.003; lim.release.value=.12;
      sfxBus.connect(masterBus); masterBus.connect(lim); lim.connect(ac.destination);
      const nb=Math.floor(ac.sampleRate*.4), buf=ac.createBuffer(1,nb,ac.sampleRate), d=buf.getChannelData(0);
      for(let i=0;i<nb;i++) d[i]=Math.random()*2-1;
      bruitBuf=buf;
    }
    if(ac.state==='suspended') ac.resume();
    if(bgAudio&&bgAudio.paused) appliquerMusiqueBg();
    majVolumes();
  }catch(e){}
}
function majVolumes(){
  const v=sau.volumes||{musique:.7,effets:.8};
  if(sfxBus&&ac) sfxBus.gain.setTargetAtTime(muet?0:v.effets*v.effets,ac.currentTime,.02);
  if(bgAudio) bgAudio.volume=Math.max(0,Math.min(1,.7*(v.musique*v.musique)*duck*(muet?0:1)));
}
function duckMusique(niv=.45,dur=.35){
  duck=Math.min(duck,niv); duckT=Math.max(duckT,dur); majVolumes();
}
function majDuck(dt){
  if(duck>=1){ duck=1; duckT=0; return; }
  duckT=Math.max(0,duckT-dt);
  if(duckT<=0){ duck=Math.min(1,duck+dt*1.8); majVolumes(); }
}
function bip(f,d=.1,type='square',vol=.05,fin=f,pan=0){
  if(muet||!ac||!sfxBus||voixActives>=20) return;
  try{
    const t=ac.currentTime, varPitch=1+(Math.random()-.5)*.09;
    const o=ac.createOscillator(),o2=ac.createOscillator(),g=ac.createGain();
    const p=ac.createStereoPanner?ac.createStereoPanner():null;
    o.type=type==='sine'?'sine':type==='triangle'?'triangle':'square';
    o.frequency.setValueAtTime(f*varPitch,t);
    o.frequency.exponentialRampToValueAtTime(Math.max(30,fin*varPitch),t+d);
    o2.type='triangle'; o2.frequency.setValueAtTime(f*2*varPitch,t);
    o2.frequency.exponentialRampToValueAtTime(Math.max(60,fin*2*varPitch),t+d);
    const g2=ac.createGain(); g2.gain.value=.22;
    g.gain.setValueAtTime(.0001,t); g.gain.linearRampToValueAtTime(vol,t+.006);
    g.gain.exponentialRampToValueAtTime(.0008,t+d);
    o.connect(g); o2.connect(g2); g2.connect(g);
    if(p){ p.pan.value=Math.max(-1,Math.min(1,pan)); g.connect(p); p.connect(sfxBus); }
    else g.connect(sfxBus);
    voixActives++;
    o.onended=()=>{ voixActives--; try{ o.disconnect(); o2.disconnect(); g2.disconnect(); g.disconnect(); if(p)p.disconnect(); }catch(_){} };
    o.start(t); o2.start(t); o.stop(t+d); o2.stop(t+d);
  }catch(e){}
}
function bruit(d=.08,vol=.06,filtre=1200,pan=0){
  if(muet||!ac||!sfxBus||!bruitBuf||voixActives>=20) return;
  try{
    const t=ac.currentTime, s=ac.createBufferSource(), f=ac.createBiquadFilter(), g=ac.createGain();
    const p=ac.createStereoPanner?ac.createStereoPanner():null;
    s.buffer=bruitBuf; f.type='highpass'; f.frequency.value=filtre;
    g.gain.setValueAtTime(vol,t); g.gain.exponentialRampToValueAtTime(.0008,t+d);
    s.connect(f); f.connect(g);
    if(p){ p.pan.value=Math.max(-1,Math.min(1,pan)); g.connect(p); p.connect(sfxBus); }
    else g.connect(sfxBus);
    voixActives++;
    s.onended=()=>{ voixActives--; try{ s.disconnect(); f.disconnect(); g.disconnect(); if(p)p.disconnect(); }catch(_){} };
    s.start(t,Math.random()*.2,d);
  }catch(e){}
}
function sfx(nom,pan=0){
  if(nom==='jump'){ bip(300,.14,'square',.055,620,pan); bruit(.05,.025,1800,pan); }
  else if(nom==='land'){ bip(150,.09,'triangle',.05,70,pan); bruit(.07,.045,600,pan); }
  else if(nom==='dash'){ bip(520,.16,'square',.05,180,pan); bruit(.14,.05,900,pan); duckMusique(.6,.18); }
  else if(nom==='attack'){ bip(660,.09,'square',.055,260,pan); bruit(.05,.03,2200,pan); }
  else if(nom==='hit'){ bip(240,.12,'square',.07,90,pan); bruit(.09,.06,700,pan); duckMusique(.45,.2); }
  else if(nom==='hurt'){ bip(220,.22,'sawtooth',.09,70,pan); bruit(.16,.08,400,pan); duckMusique(.35,.35); }
  else if(nom==='coin'){ bip(880,.07,'square',.04,880,pan); setTimeout(()=>bip(1320,.11,'square',.04,1320,pan),55); }
  else if(nom==='shield'){ bip(420,.24,'triangle',.07,980,pan); bip(630,.24,'sine',.05,1260,pan); }
  else if(nom==='bossHit'){ bip(160,.18,'square',.09,55,pan); bruit(.14,.08,500,pan); duckMusique(.3,.4); }
  else if(nom==='bossRage'){ bip(110,.45,'sawtooth',.1,55,pan); bruit(.4,.09,200,pan); duckMusique(.25,.6); }
  else if(nom==='bossStun'){ [520,390,300].forEach((f,i)=>setTimeout(()=>bip(f,.13,'square',.055,f*.8,pan),i*80)); }
  else if(nom==='bossDefeat'){ [392,494,587,784].forEach((f,i)=>setTimeout(()=>bip(f,.24,'square',.07,f,pan),i*110)); bruit(.35,.07,400,pan); duckMusique(.3,.8); }
  else if(nom==='guardian'){ bip(740,.22,'sawtooth',.055,320,pan); bruit(.12,.04,1400,pan); }
  else if(nom==='powerup'){ [523,659,784,1046].forEach((f,i)=>setTimeout(()=>bip(f,.12,'square',.05,f,pan),i*70)); }
  else if(nom==='menu'){ bip(587,.07,'square',.035,587,pan); }
  else bip(440,.1,'square',.05,440,pan);
}
let bgAudio=null;
const MUSIQUES={chiptune:'assets/musiques/chiptune-aventure.mp3',chiptuneBoss:'assets/musiques/chiptune-boss.wav',forever:'assets/musiques/forever.mp3'};
function sourceMusique(){
  if(themeSon==='forever') return MUSIQUES.forever;
  const bossActif=ecran==='jeu'&&L&&L.boss&&L.boss.actif&&!L.boss.mort&&!L.gagne;
  return bossActif?MUSIQUES.chiptuneBoss:MUSIQUES.chiptune;
}
function appliquerMusiqueBg(){
  if(!bgAudio) return;
  const src=sourceMusique();
  if(!bgAudio.src.endsWith(src)){ bgAudio.src=src; bgAudio.load(); }
  majVolumes();
  if(!sau.son||muet){ bgAudio.pause(); return; }
  if(bgAudio.paused) bgAudio.play().catch(()=>{});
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
},
{
  nom:'Le Jardin des Majuscules',quete:'Réveille le Tigre et retrouve le premier carnet',long:100,noir:true,tome:2,acte:1,theme:'jardin',
  ciel:['#18202f','#05070d'],sols:[[0,18],[22,42],[46,70],[74,100]],
  p:[[18,9,4],[42,9,4],[70,9,4],[30,8,3],[56,8,3],[82,8,3]],
  murs:[[50,6,2,4,'tigre']],pics:[[28,2],[62,2]],scies:[],chutes:[26,58],feux:[],dards:[],leviers:[],portes:[],
  lanternes:[[20,9],[48,9],[76,9]],ennemis:[[30,38],[60,68],[84,92]],
  objets:[['t',12,9],['t',38,9],['t',64,9],['c',32,6],['c',58,6],['pollen',24,9],['pollen',48,9],['coeur',75,7],['etoile',84,6],['page',10,9,0]],
  drapeaux:[26,74],missions:[['Carnet I','Trouve le premier carnet du Tome II','pages'],['Étoile secrète','Trouve l’étoile cachée','etoile']]
},
{
  nom:'La Bibliothèque des Points Perdus',quete:'Défais la Gomme-Censeure et récupère 4 trémas',long:115,noir:false,tome:2,acte:1,theme:'bibliotheque',
  ciel:['#2c2230','#0a0810'],sols:[[0,20],[24,45],[49,72],[76,115]],
  p:[[20,9,4],[45,9,4],[72,9,4],[32,7,3],[58,7,3],[90,8,3]],
  pics:[[30,2],[60,2],[88,2]],scies:[[37,9,45],[65,9,55]],chutes:[],feux:[],dards:[[52,7,1,2.4]],leviers:[],portes:[],lanternes:[],
  ennemis:[[28,40],[54,68],[84,96]],
  objets:[['t',14,9],['t',38,9],['t',62,9],['t',92,9],['coeur',50,6],['plume',76,9],['etoile',102,6],['page',86,9,1],['c',34,5],['c',58,5]],
  drapeaux:[26,78],boss:'gomme-censeure',missions:[['Étoile secrète','Trouve l’étoile cachée','etoile'],['Sans faute','Termine avec au moins 70 % de vie','sansfaute']]
},
{
  nom:'Les Égouts de l’Encre',quete:'Épelle A-N-A-Ï-S pour ouvrir les cinq portes',long:120,noir:true,tome:2,acte:1,theme:'egouts',
  ciel:['#101824','#020306'],sols:[[0,16],[20,38],[42,64],[68,90],[94,120]],
  p:[[16,9,4],[38,9,4],[64,9,4],[90,9,4],[28,7,3],[52,7,3],[78,7,3]],
  pics:[[30,2],[54,2],[80,2]],scies:[],chutes:[],feux:[24,50,76],dards:[],
  leviers:[[26,9,'M1'],[48,9,'M2'],[72,9,'M3'],[96,9,'M4'],[112,9,'M5']],
  portes:[[36,'M1',4],[60,'M2',4],[84,'M3',4],[106,'M4',4],[118,'M5',4]],
  lanternes:[[12,9],[44,9],[70,9],[98,9]],ennemis:[[24,34],[50,60],[78,88],[104,114]],
  objets:[['t',10,9],['t',46,9],['t',74,9],['t',100,9],['pollen',12,9],['pollen',44,9],['pollen',70,9],['pollen',98,9],['coeur',32,6],['bouclier',82,9],['etoile',110,6],['page',58,6,2]],
  drapeaux:[22,68],missions:[['Mot de passe','Actionne les 5 leviers A-N-A-Ï-S','leviers'],['Étoile secrète','Trouve l’étoile cachée','etoile']]
},
{
  nom:'Le Pont des Accents',quete:'Place les trois accents sur leurs socles',long:125,noir:false,tome:2,acte:2,theme:'pont',
  ciel:['#1d2a38','#070a12'],sols:[[0,18],[24,42],[48,68],[74,95],[101,125]],
  p:[[18,9,3,1],[42,9,3,1],[68,9,3,1],[95,9,3,1],[30,7,3],[56,7,3],[82,7,3],[108,7,3]],
  socles:[[34,7,'¨','accent1'],[60,7,'´','accent2'],[86,7,'ˆ','accent3']],
  portes:[[40,'accent1',4],[66,'accent2',4],[92,'accent3',4]],
  pics:[],scies:[[30,9,40],[80,9,50]],chutes:[],feux:[],dards:[],leviers:[],lanternes:[],
  ennemis:[[26,38],[52,64],[102,118]],
  objets:[['accent',26,6,'¨'],['accent',52,6,'´'],['accent',78,6,'ˆ'],['t',12,9],['t',50,9],['t',76,9],['t',110,9],['coeur',44,6],['plume',70,9],['etoile',118,6],['page',104,9,3],['c',32,5],['c',84,5]],
  drapeaux:[26,76],missions:[['Les bons accents','Place les 3 accents sur leurs socles','accents'],['Étoile secrète','Trouve l’étoile cachée','etoile']]
},
{
  nom:'La Forteresse des Majuscules',quete:'Frappe les murs d’encre et déjoue les gardes',long:130,noir:false,tome:2,acte:2,theme:'forteresse',
  ciel:['#2b2118','#080706'],sols:[[0,16],[20,36],[40,58],[62,84],[88,110],[114,130]],
  p:[[16,9,4],[36,9,4],[58,9,4],[84,9,4],[110,9,4],[26,7,3],[50,7,3],[74,7,3],[98,7,3]],
  murs:[[44,6,2,4,'tigre'],[92,6,2,4,'tigre']],pics:[[24,2],[66,2],[102,2]],scies:[[30,9,45],[70,9,55],[100,9,45]],chutes:[],feux:[42,76,116],
  dards:[[52,6,1,2.2],[96,6,-1,2.0]],leviers:[[32,9,'f1'],[80,9,'f2']],portes:[[38,'f1',4],[86,'f2',4]],lanternes:[[10,9],[64,9],[118,9]],
  ennemis:[[24,34],[50,58],[74,82],[104,112]],
  objets:[['t',12,9],['t',48,9],['t',70,9],['t',104,9],['pollen',10,9],['pollen',64,9],['pollen',118,9],['coeur',54,6],['bouclier',90,9],['etoile',122,6],['page',68,6,4],['vitesse',26,7]],
  drapeaux:[22,64,90],missions:[['Brise l’encre','Ouvre les 2 murs avec le Tigre','tigre'],['Étoile secrète','Trouve l’étoile cachée','etoile']]
},
{
  nom:'Le Cabinet des Oublis',quete:'Réveille les accents et bats Le Correcteur',long:110,noir:true,tome:2,acte:2,theme:'repaire',
  ciel:['#221630','#04030a'],sols:[[0,16],[20,40],[44,70],[74,110]],
  p:[[16,9,4],[40,9,4],[70,9,4],[28,7,3],[56,7,3],[88,8,3]],
  socles:[[32,7,'¨','c1'],[60,7,'´','c2']],portes:[[38,'c1',4],[68,'c2',4]],
  pics:[[26,2],[54,2]],scies:[],chutes:[],feux:[],dards:[],leviers:[],lanternes:[[12,9],[46,9],[76,9]],
  ennemis:[[24,36],[50,66]],
  objets:[['accent',24,6,'¨'],['accent',52,6,'´'],['t',10,9],['t',48,9],['t',76,9],['t',92,9],['pollen',12,9],['pollen',46,9],['pollen',76,9],['coeur',58,6],['plume',84,9],['etoile',104,6]],
  drapeaux:[22,76],boss:'correcteur',missions:[['Étoile secrète','Trouve l’étoile cachée','etoile'],['Luciole maîtresse','Allume les 3 lanternes','lanternes']]
},
{
  nom:'La Tour du Tréma',quete:'Gravis la tour en brisant les murs d’encre',long:80,noir:true,tome:2,acte:3,theme:'forteresse',
  ciel:['#1a1426','#030207'],sols:[[0,14],[18,32],[36,54],[58,80]],
  p:[[14,9,3],[32,9,3],[54,9,3],[22,7,3],[26,5,3],[40,7,3],[44,5,3],[62,7,3],[66,5,3]],
  murs:[[20,6,2,4,'tigre'],[42,4,2,4,'tigre'],[64,4,2,4,'tigre']],pics:[],scies:[],chutes:[28,50,68],feux:[24,46,70],dards:[],leviers:[],portes:[],
  lanternes:[[8,9],[38,9],[60,9]],ennemis:[[20,30],[40,52],[62,76]],
  objets:[['t',10,9],['t',40,9],['t',62,9],['pollen',8,9],['pollen',38,9],['pollen',60,9],['coeur',28,4],['plume',46,4],['etoile',70,4],['c',24,4],['c',66,4]],
  drapeaux:[20,60],missions:[['Ascension','Brise les 3 murs d’encre','tigre'],['Étoile secrète','Trouve l’étoile cachée','etoile']]
},
{
  nom:'Les Pages Volantes',quete:'Traverse les pages mouvantes sans perdre le fil',long:120,noir:false,tome:2,acte:3,theme:'bibliotheque',
  ciel:['#30273a','#0a0710'],sols:[[0,14],[20,36],[42,64],[70,94],[100,120]],
  p:[[14,9,3,1],[36,9,3,3],[64,9,3,1],[94,9,3,3],[26,7,3,1],[50,7,3,3],[78,7,3,1],[104,7,3,3]],
  pics:[[46,2],[74,2],[110,2]],scies:[[28,9,40],[56,9,45],[84,9,50]],chutes:[],feux:[],dards:[[52,6,1,1.9],[102,6,-1,1.8]],leviers:[],portes:[],lanternes:[],
  ennemis:[[24,34],[48,62],[76,92]],
  objets:[['t',10,9],['t',46,6],['t',74,6],['t',108,9],['plume',30,6],['coeur',58,6],['vitesse',80,6],['etoile',116,6],['c',36,5],['c',86,5]],
  drapeaux:[22,72],missions:[['Étoile secrète','Trouve l’étoile cachée','etoile'],['Sans faute','Termine avec au moins 70 % de vie','sansfaute']]
},
{
  nom:'Le Cœur de l’Encre',quete:'Récupère les 4 trémas et bats l’Effaceur',long:105,noir:true,tome:2,acte:3,theme:'encre',
  ciel:['#13111f','#010104'],sols:[[0,16],[20,40],[44,70],[74,105]],
  p:[[16,9,4],[40,9,4],[70,9,4],[28,7,3],[56,7,3],[88,8,3]],
  murs:[[50,6,2,4,'tigre'],[78,6,2,4,'tigre']],pics:[[26,2],[60,2]],scies:[],chutes:[],feux:[30,64],
  dards:[[52,6,1,1.8,'e1'],[80,6,-1,1.8,'e2']],leviers:[[46,9,'e1'],[74,9,'e2']],portes:[[48,'e1',4],[76,'e2',4]],
  lanternes:[[10,9],[44,9],[76,9]],ennemis:[[24,38],[52,68]],
  objets:[['t',10,9],['t',46,9],['t',72,8],['t',84,9],['pollen',10,9],['pollen',44,9],['pollen',76,9],['coeur',56,6],['bouclier',86,9],['etoile',102,6]],
  drapeaux:[22,76],boss:'effaceur',missions:[['Cœur d’encre','Vaincs l’Effaceur','boss'],['Étoile secrète','Trouve l’étoile cachée','etoile']]
},
{
  nom:'La Dernière Ligne',quete:'Rends son nom à l’Effaceur',long:70,noir:false,tome:2,acte:3,theme:'encre',final:2,
  ciel:['#1c182b','#06050c'],sols:[[0,24],[28,50],[54,70]],
  p:[[24,9,4],[50,9,4],[36,7,3]],murs:[[38,6,2,4,'tigre']],pics:[],scies:[],chutes:[],feux:[],dards:[],leviers:[],portes:[],
  lanternes:[[10,9],[58,9]],ennemis:[[30,46]],
  objets:[['c',12,9],['c',44,9],['coeur',36,6]],drapeaux:[30],
  missions:[['Écrire le nom','Atteins le mur final','boss']]
}
];

const BOSS_CFG={
  gomme:{w:64,h:70,pv:4,phrase:'🧽 La Gomme veut tout effacer !'},
  tigre:{w:92,h:62,pv:6,phrase:'🐯 « anais... hé hé »'},
  'gomme-censeure':{w:64,h:70,pv:5,phrase:'🧽 « Les points ne comptent pas ! »'},
  correcteur:{w:64,h:70,pv:6,phrase:'✏️ « Tout est à l’envers ! »'},
  effaceur:{w:80,h:84,pv:8,phrase:'🖋️ « Je t’ai déjà effacée... »'}
};
const BOUTIQUE=[
  {id:'craie',cat:'armes',nom:'Craie d’or',prix:80,max:1,infini:true,desc:'L’arme d’origine : frappe devant toi, frappe plongeante et améliorations sans limite.'},
  {id:'pinceau',cat:'armes',nom:'Pinceau d’encre',prix:360,max:1,infini:true,desc:'Touche F / ⚔ : trait d’encre qui étourdit et blesse les boss · améliorable sans limite.'},
  {id:'gomme',cat:'armes',nom:'Gomme effaceuse',prix:640,max:1,infini:true,desc:'Efface les projectiles autour de toi · rayon améliorable sans limite.'},
  {id:'plume',cat:'armes',nom:'Plume de corbeau',prix:920,max:1,infini:true,desc:'Maintiens Saut en l’air pour piquer · puissance améliorable sans limite.'},
  {id:'lyre',cat:'armes',nom:'Lyre des Noms',prix:1450,max:1,infini:true,desc:'Tigre plus long, recharge rapide · améliorable sans limite.'},
  {id:'vie',cat:'pouvoirs',nom:'Cœur de cire',prix:420,max:1,infini:true,desc:'+25 vie maximum par niveau, sans limite.'},
  {id:'luciole',cat:'pouvoirs',nom:'Bocal à lucioles',prix:360,max:1,infini:true,desc:'+4 s d’éclairage par niveau, sans limite.'},
  {id:'collier',cat:'pouvoirs',nom:'Collier du Tigre',prix:580,max:1,infini:true,desc:'+4 s de jauge et +1 s d’invocation par niveau, sans limite.'},
  {id:'aimant',cat:'pouvoirs',nom:'Aimant d’or',prix:520,max:1,infini:true,desc:'Attire pièces et trémas · portée améliorable sans limite.'},
  {id:'bouclier',cat:'pouvoirs',nom:'Écu d’encre',prix:700,max:1,infini:true,desc:'Bouclier au début de chaque niveau et drapeau · charges améliorables sans limite.'},
  {id:'bonus-pieces',cat:'bonus',nom:'Bourse dorée',prix:280,max:1,infini:true,desc:'+50 % de pièces par niveau, sans limite.'},
  {id:'bonus-score',cat:'bonus',nom:'Étoile filante',prix:330,max:1,infini:true,desc:'+25 % de score par niveau, sans limite.'},
  {id:'bonus-trema',cat:'bonus',nom:'Tréma guide',prix:420,max:1,infini:true,desc:'Chaque tréma rapporte +100 % de pièces par niveau, sans limite.'},
  {id:'bonus-reprise',cat:'bonus',nom:'Fil d’Ariane',prix:480,max:1,infini:true,desc:'+1 drapeau automatique tous les 2 niveaux, sans limite.'},
  {id:'anais',cat:'persos',nom:'Anaïs (d’origine)',prix:120,max:1,infini:true,desc:'Le personnage du conte · vigueur, vitesse et score améliorables sans limite.'},
  {id:'skin-bronze',cat:'persos',nom:'Valkyrie du Bronze',prix:700,max:1,infini:true,desc:'Armure de bronze patiné · améliorable sans limite.'},
  {id:'skin-destin',cat:'persos',nom:'Ailes du Destin',prix:1100,max:1,infini:true,desc:'Valkyrie rapide et élégante · améliorable sans limite.'},
  {id:'skin-foret',cat:'persos',nom:'Gardienne Sylvestre',prix:1500,max:1,infini:true,desc:'Protectrice de la forêt enchantée · améliorable sans limite.'},
  {id:'skin-roux',cat:'persos',nom:'Shinobi Roux',prix:900,max:1,infini:true,desc:'Ninja rouge en pixel art · 4 animations · améliorable sans limite.'},
  {id:'skin-faux',cat:'persos',nom:'Shinobi Fauve',prix:1200,max:1,infini:true,desc:'Ninja sombre aux lames fines · 4 animations · améliorable sans limite.'},
  {id:'skin-samourai',cat:'persos',nom:'Shinobi Samouraï',prix:1600,max:1,infini:true,desc:'Ninja au sabre · 4 animations · améliorable sans limite.'}
];
const SAUVE_CLE='anais-save-v3',SAUVE_BAK=SAUVE_CLE+'.bak',SAUVE_ANCIENNE='anais-save-v2',SAUVE_VERSION=4;
const ACTIONS=[['g','Gauche'],['d','Droite'],['s','Saut'],['l','Luciole'],['dash','Élan'],['tigre','Tigre Blanc'],['attaque','Attaque'],['bas','Taillade basse']];
const TOUCHES_DEFAUT={
  g:['ArrowLeft','KeyA'],d:['ArrowRight','KeyD'],s:['ArrowUp','Space','KeyW'],
  l:['KeyL','KeyE'],dash:['ShiftLeft','ShiftRight','KeyK','KeyX'],
  tigre:['KeyT','KeyC'],attaque:['KeyF','KeyJ'],bas:['KeyS','ArrowDown']
};
function normaliserBindings(b){
  const out={};
  for(const [a] of ACTIONS){
    const src=Array.isArray(b?.[a])?b[a].filter(c=>typeof c==='string'&&c):[...TOUCHES_DEFAUT[a]];
    out[a]=src.length?[...new Set(src)]:[...TOUCHES_DEFAUT[a]];
  }
  const vus=new Set();
  for(const [a] of ACTIONS){
    out[a]=out[a].filter(c=>!vus.has(c));
    if(!out[a].length) out[a]=TOUCHES_DEFAUT[a].filter(c=>!vus.has(c));
    if(!out[a].length) out[a]=[TOUCHES_DEFAUT[a][0]];
    out[a].forEach(c=>vus.add(c));
  }
  return out;
}
const sauBase={
  debloque:0,scores:[],etoiles:[],pages:[],pieces:0,achats:['craie','anais'],equipe:'craie',skin:'anais',niv:{},
  son:true,secousse:true,eclairs:true,pad:-1,facile:false,sansPieges:false,
  volumes:{musique:.7,effets:.8},bindings:null
};
function normaliserSauve(o){
  if(!o||typeof o!=='object'||Array.isArray(o)) return null;
  if(Number(o.version||3)>SAUVE_VERSION) return null;
  const s={...sauBase,...o,version:SAUVE_VERSION};
  s.scores=Array.from({length:NIVEAUX.length},(_,i)=>Math.max(0,Number(s.scores?.[i])||0));
  s.etoiles=Array.from({length:NIVEAUX.length},(_,i)=>Math.min(3,Math.max(0,Number(s.etoiles?.[i])||0)));
  s.pages=Array.isArray(s.pages)?[...new Set(s.pages.filter(p=>Number.isInteger(p)&&p>=0&&p<5))]:[];
  s.pieces=Math.max(0,Math.floor(Number(s.pieces)||0));
  s.achats=Array.isArray(s.achats)?[...new Set(['craie','anais',...s.achats.filter(id=>BOUTIQUE.some(b=>b.id===id))])]:['craie','anais'];
  s.niv=s.niv&&typeof s.niv==='object'?s.niv:{};
  for(const b of BOUTIQUE){
    const n=Math.max(0,Math.floor(Number(s.niv[b.id])||0));
    s.niv[b.id]=b.infini?Math.min(9999,n):Math.min(b.max,n);
    if(s.niv[b.id]>0&&!s.achats.includes(b.id)) s.achats.push(b.id);
  }
  if(!s.achats.includes(s.equipe)) s.equipe='craie';
  if(!s.achats.includes(s.skin)||!BOUTIQUE.some(b=>b.id===s.skin&&b.cat==='persos')) s.skin='anais';
  s.debloque=Math.min(NIVEAUX.length-1,Math.max(0,Number(s.debloque)||0));
  s.son=s.son!==false; s.secousse=s.secousse!==false; s.eclairs=s.eclairs!==false;
  s.facile=!!s.facile; s.sansPieges=!!s.sansPieges;
  s.pad=[-1,0,1].includes(Number(s.pad))?Number(s.pad):-1;
  const v=s.volumes&&typeof s.volumes==='object'?s.volumes:{};
  s.volumes={
    musique:Math.max(0,Math.min(1,Number(v.musique??.7))),
    effets:Math.max(0,Math.min(1,Number(v.effets??.8)))
  };
  s.bindings=normaliserBindings(s.bindings);
  return s;
}
let sau={...sauBase},sauRecuperee=false;
try{
  for(const cle of [SAUVE_CLE,SAUVE_BAK,SAUVE_ANCIENNE]){
    const txt=localStorage.getItem(cle);
    if(!txt) continue;
    try{
      const n=normaliserSauve(JSON.parse(txt));
      if(n){ sau=n; sauRecuperee=cle!==SAUVE_CLE; break; }
    }catch(e){}
  }
}catch(e){}
sau=normaliserSauve(sau)||{...sauBase,version:SAUVE_VERSION,bindings:normaliserBindings(null)};
let sauDernier=0,sauEnAttente=null;
const enregistrer=(force=false)=>{
  const t=Date.now();
  if(!force&&t-sauDernier<400){ return; }
  sauDernier=t;
  try{
    const prec=localStorage.getItem(SAUVE_CLE);
    if(prec&&prec!==sauEnAttente) localStorage.setItem(SAUVE_BAK,prec);
    const txt=JSON.stringify(sau);
    localStorage.setItem(SAUVE_CLE,txt);
    sauEnAttente=txt;
  }catch(e){}
};
try{ if(!localStorage.getItem(SAUVE_CLE)) enregistrer(true); }catch(e){}
muet=!sau.son;
const nivItem=id=>Math.max(0,Math.min(9999,Math.floor(Number(sau.niv[id])||0)));
const possede=id=>sau.achats.includes(id)||nivItem(id)>0;
const prixItem=b=>b.prix+(b.infini?nivItem(b.id):(b.max>1?(sau.niv[b.id]||0):0))*Math.round(b.prix*.5);
function appliquerNiveaux(){
  if(!P||!L) return;
  const pvmax=(sau.facile?130:100)+25*nivItem('vie')+(sau.skin&&sau.skin!=='anais'?2*nivItem(sau.skin):0);
  P.pv=Math.min(pvmax,Math.max(1,P.pv+(pvmax-(P.pvmax||pvmax))));
  P.pvmax=pvmax;
  const lumMax=10+4*nivItem('luciole');
  P.lum=Math.min(lumMax,P.lum+(lumMax-(P.lumMax||lumMax)));
  P.lumMax=lumMax;
  L.tigreMax=10+4*nivItem('collier');
  L.tigreJauge=Math.min(L.tigreMax,Math.max(L.tigreJauge||0,L.tigreMax));
  L.tigreDuree=2.5+nivItem('collier')+(sau.equipe==='lyre'?1.25*(1+nivItem('lyre')*.15):0);
  L.tigreRecharge=sau.equipe==='lyre'?Math.max(.5,1.8-nivItem('lyre')*.08):1;
  P.bouclierCharges=nivItem('bouclier')>0?Math.min(5,1+Math.floor((nivItem('bouclier')-1)/2)):0;
  if(P.bouclierCharges>0) P.bouclier=true;
}
function gagnePieces(n,x,y){
  let v=Math.max(0,Math.round(n*(1+.5*nivItem('bonus-pieces'))));
  if(v>0){ sau.pieces+=v; enregistrer(); if(x!==undefined) point('+'+v+' ◇',x,y,'#ffd21f'); }
  return v;
}

let ecran='intro',niv=0,L=null,P=null,cam=0,temps=0,score=0,parts=[],textes=[],flashes=[],ondes=[],secousse=0,gel=0,menuFinale=false;
let postFX=null,fxAberration=0,fxFlash=0,fxRage=0,ondesChoc=[];
let ptrX=0,ptrY=0,ptrTX=0,ptrTY=0;
window.addEventListener('pointermove',e=>{
  if(!W||!H) return;
  ptrTX=(e.clientX/W-.5)*2;
  ptrTY=(e.clientY/H-.5)*2;
});
function onde(x,y,col='#ecc978',r0=10,r1=70,dur=.4,w=4){ ondes.push({x,y,col,r0,r1,v:dur,maxV:dur,w}); }
const K={g:false,d:false,s:false,l:false,dash:false,tigre:false,attaque:false,bas:false};
let sautNeuf=false,lumNeuf=false,dashNeuf=false,tigreNeuf=false,attaqueNeuf=false,basNeuf=false,der=0,hudT=0,combo=0,comboT=0,manqueT=0;

function charger(i,cpX){
  niv=i;
  const niveau=NIVEAUX[i];
  const d=sau.sansPieges
    ? {...niveau,pics:[],scies:[],chutes:[],feux:[],dards:[],objets:niveau.objets.filter(o=>o[0]!=='piege')}
    : niveau;
  L={
    d,
    plats:d.p.map(([x,y,w,g=0])=>({x:x*T,y:y*T,w:w*T,h:14,g,x0:x*T,y0:y*T,t:0,dx:0,dy:0,secoué:0})),
    sols:d.sols.map(([a,b])=>({x:a*T,y:SOL,w:(b-a)*T,h:160})),
    ennemis:d.ennemis.map(([a,b])=>({x:a*T,y:SOL-22,a:a*T,b:b*T,v:45+niv*15,mort:false,phase:hasard(a)*7,mot:['anais','Anais','anaiss','annais','ANAIS'][a%5]})),
    objets:(()=>{
      const o=d.objets.map(([k,x,y,arg])=>({k,x:x*T+16,y:y*T+8,arg,pris:false,phase:hasard(x*3+y)*7}));
      const coin=(x,y)=>o.push({k:'piece',x:x*T+16,y:y*T+8,pris:false,phase:hasard(x*7+y)*7});
      d.sols.forEach(([a,b])=>{ for(let x=a+3;x<b-2;x+=5) coin(x,9); });
      d.p.forEach(([x,y,w])=>{ const n=Math.min(3,Math.max(1,Math.floor(w/2))); for(let k=0;k<n;k++) coin(x+.5+k*(w-1)/n,y-1.4); });
      return o;
    })(),
    murs:(d.murs||[]).map(([x,y,w,h,cle])=>({x:x*T,y:y*T,w:w*T,h:h*T,cle,brise:false})),
    socles:(d.socles||[]).map(([x,y,acc,cle])=>({x:x*T,y:y*T,w:T,h:T,acc,cle,actif:false})),
    accents:[],pagesPris:0,tigreMax:10,tigreJauge:10,
    tigreDuree:2.5,tigreRecharge:1,tigreT:0,piecesRamassees:0,cpAuto:{},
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
  if(d.boss){
    const cfg=BOSS_CFG[d.boss]||BOSS_CFG.gomme;
    L.boss={k:d.boss,x:(d.long-5)*T,y:SOL-cfg.h,w:cfg.w,h:cfg.h,
      pv:cfg.pv,max:cfg.pv,vx:0,vy:0,t:2,etat:'attente',blesse:0,actif:false,mort:false,phrase:'',phase:1};
  }
  const pvmax=(sau.facile?130:100)+25*nivItem('vie'),lumMax=10+4*nivItem('luciole');
  P={x:40,y:SOL-40,w:18,h:38,vx:0,vy:0,sol:null,dir:1,pv:pvmax,pvmax,
    inv:0,plume:0,bouclierCharges:0,bouclier:possede('bouclier'),encre:0,inverse:0,vitesse:0,aimant:0,lum:lumMax,lumMax,allume:false,
    double:false,coyote:0,tampon:0,dash:0,dashCD:0,attaqueCD:0,atkT:0,atkDirection:'devant',atkMelee:false,atkCibles:new Set(),plonge:false,images:[],pas:0,atterri:0,
    wall:0,glisse:0,griffe:0,griffeDir:0,attente:0,attenteDir:0,
    squash:0,flash:0,tilt:0,reaction:'',reactionT:0};
  if(cpX){ P.x=P.sur=cpX; P.y=SOL-60; cam=Math.max(0,cpX-VW*.4); }
  else { P.sur=40; cam=0; }
  appliquerNiveaux();
  parts=[]; textes=[]; flashes=[]; ondes=[]; combo=0; comboT=0; manqueT=0;
  majHud(true);
  if(d.tome===2&&i===4) setTimeout(()=>{ if(ecran==='jeu'&&niv===i) toast('🐯 Touche T pour invoquer le Tigre Blanc !'); },900);
}

function dire(t,x=P.x,y=P.y-22){ textes.push({t,x,y,v:1.8}); }
function signalerTremaManquant(){
  if(manqueT>0) return;
  manqueT=4;
  const r=L.total-L.trema;
  dire('Il manque '+r+' tréma'+(r>1?'s':'')+' !');
  toast('¨ Il reste '+r+' tréma'+(r>1?'s':'')+' à trouver · suis le papillon 🦋','malus');
}
function toast(t,cls=''){ const e=document.createElement('div'); e.className='toast '+cls; e.textContent=t; $('toasts').appendChild(e); setTimeout(()=>e.remove(),2800); }
function eclat(x,y,col,n=14,vit=1){
  for(let i=0;i<n;i++){
    const a=Math.random()*7,v=rand(40,150)*vit;
    parts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-55,v:rand(.45,.9),col,r:rand(2,4),add:Math.random()<.55,forme:Math.random()<.3?'etoile':'rond'});
  }
}
function eclatCone(x,y,angle,etendue,n,col,vit=1){
  for(let i=0;i<n;i++){
    const a=angle+(Math.random()-.5)*etendue,v=rand(60,190)*vit;
    parts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,v:rand(.3,.65),col,r:rand(1.5,3.5),add:true,forme:'etoile'});
  }
}
function poussiere(x,y,n=5){ for(let i=0;i<n;i++) parts.push({x,y,vx:rand(-60,60),vy:rand(-45,-10),v:rand(.25,.5),col:'#ffffff55',r:rand(2,4)}); }
function ondeChoc(x,y,amp=.08){ ondesChoc.push({x,y,t:0,amp}); if(ondesChoc.length>4) ondesChoc.shift(); }
function secouer(f){ if(sau.secousse) secousse=Math.min(1.3,Math.max(secousse,f)); }
function ecranFlash(v){ fxFlash=Math.max(fxFlash,v*(sau.eclairs===false?.35:1)); }
function ecranAberration(v){ fxAberration=Math.max(fxAberration,v*(sau.eclairs===false?.45:1)); }
function impact(x,y,force=.2){
  secouer(force);
  ecranFlash(force*.9);
  ecranAberration(force*2.2);
  ondeChoc(x,y,Math.min(.14,force*.32));
}
function point(lbl,x,y,col=J){ textes.push({t:lbl,x,y,v:1.2,col}); }
function ajouteScore(n){ const v=Math.round(n*(1+.25*nivItem('bonus-score'))*(1+.05*nivItem(sau.skin))); score+=v; combo=n>=100?combo+1:combo; comboT=2.5; }
function zoneAttaque(){
  return P.atkDirection==='bas'
    ? {x:P.x-8,y:P.y+P.h-2,w:P.w+16,h:34}
    : {x:P.dir>0?P.x+P.w-2:P.x-30,y:P.y+7,w:32,h:26};
}
function toucherEnnemi(e){
  e.mort=true; ajouteScore(150); gagnePieces(25,e.x+22,e.y-8);
  onde(e.x+22,e.y+10,J,8,56,.34,3.5); eclat(e.x+22,e.y,J,20);
  eclatCone(e.x+22,e.y+10,0,6.2,10,'#ffe9a8',.9);
  point('FRAPPÉ !',e.x,e.y-8); sfx('hit'); impact(e.x+22,e.y+10,.22); gel=Math.max(gel,.05);
  P.squash=.3; P.reaction='frappe'; P.reactionT=.25;
  if(P.atkDirection==='bas'){ P.vy=-440; P.double=true; }
}

function blesser(q,recul){
  if(P.inv>0||ecran!=='jeu'||L.gagne) return;
  P.inv=1.35; secouer(.35); flashes.push({a:sau.eclairs===false?.08:.28,col:'#ff3a2a'});
  P.squash=.85; P.flash=.65; P.tilt=-P.dir*.18; P.reaction='blesse'; P.reactionT=.5;
  P.glisse=0; P.griffe=0; P.attente=0;
  L.degats+=q; combo=0;
  if(P.bouclier){
    P.bouclierCharges=Math.max(0,(P.bouclierCharges||1)-1);
    P.bouclier=P.bouclierCharges>0;
    dire(P.bouclier?'Bouclier fissuré !':'Bouclier brisé !',P.x,P.y-20);
    sfx('shield'); ondeChoc(P.x+9,P.y+19,.08); eclatCone(P.x+9,P.y+19,-Math.PI/2,6.2,14,'#9ce2ee',1);
    toast(P.bouclier?'🛡️ Bouclier fissuré':'🛡️ Bouclier brisé','malus'); return;
  }
  P.pv-=q; sfx('hurt'); impact(P.x+9,P.y+19,.35); gel=Math.max(gel,.05);
  eclatCone(P.x+9,P.y+19,Math.PI/2,3,10,'#ff7d63',.8);
  if(recul){ P.vy=-320; P.vx=-P.dir*170; }
  point('-'+q,P.x+9,P.y-4,'#ff7d63');
  if(P.pv<=0) perdu();
  else if(Math.random()<.5) dire('Aïe !',P.x+9,P.y-24);
}

function maj(dt){
  const d=L.d;
  if(P.attaqueCD>0) P.attaqueCD-=dt;
  if(P.atkT>0) P.atkT=Math.max(0,P.atkT-dt);
  if(attaqueNeuf){
    attaqueNeuf=false;
    if(sau.equipe==='pinceau'){
      P.atkMelee=false; P.atkDirection='devant';
      if(P.attaqueCD<=0){
        P.attaqueCD=1.1; P.atkT=.26;
        L.proj.push({x:P.x+9+P.dir*18,y:P.y+19,vx:P.dir*(440+20*nivItem('pinceau')),vy:0,m:'—',arme:true});
        onde(P.x+9+P.dir*16,P.y+19,'#9ce2ee',6,36,.28,3);
        sfx('attack'); eclatCone(P.x+9+P.dir*18,P.y+19,P.dir>0?0:Math.PI,1.2,10,'#b9d8e2',.8);
        P.squash=.3; P.reaction='attaque'; P.reactionT=.22;
      }
    } else if(sau.equipe==='gomme'){
      P.atkMelee=false; P.atkDirection='devant';
      if(P.attaqueCD<=0){
        P.attaqueCD=1.6; P.atkT=.3;
        const r=180+20*nivItem('gomme'),er=95+8*nivItem('gomme');
        onde(P.x+9,P.y+19,'#f2ebe0',14,r,.42,4.5);
        L.proj=L.proj.filter(q=>Math.abs(q.x-(P.x+9))>r);
        L.ennemis.forEach(e=>{
          if(e.mort||Math.abs(e.x+22-(P.x+9))>er||Math.abs(e.y-P.y)>65) return;
          e.mort=true; ajouteScore(150); gagnePieces(25,e.x+22,e.y-12); eclat(e.x+22,e.y,'#e8e4dc',18); point('EFFACÉ !',e.x,e.y-8);
        });
        eclat(P.x+9,P.y+19,'#e8e4dc',26,1.1); sfx('attack'); impact(P.x+9,P.y+19,.18);
        ondeChoc(P.x+9,P.y+19,.07); P.squash=.45; P.reaction='attaque'; P.reactionT=.3;
      }
    } else if(P.attaqueCD<=0){
      P.attaqueCD=Math.max(.2,.42-.01*nivItem('craie')); P.atkT=.26; P.atkMelee=true; P.atkCibles.clear();
      P.atkDirection=!P.sol&&(K.bas||(K.s&&P.vy>60))?'bas':'devant';
      const zone=zoneAttaque();
      onde(zone.x+zone.w/2,P.atkDirection==='bas'?P.y+P.h+6:P.y+20,J,5,28,.2,2.5);
      sfx('attack'); P.squash=.25; P.reaction='attaque'; P.reactionT=.2;
      eclatCone(zone.x+zone.w/2,zone.y+zone.h/2,P.atkDirection==='bas'?Math.PI/2:(P.dir>0?0:Math.PI),1.4,6,'#ffefc4',.7);
    }
  }
  if(sau.equipe==='gomme') L.proj=L.proj.filter(q=>!(Math.hypot(q.x-(P.x+9),q.y-(P.y+19))<58));
  P.plonge=sau.equipe==='plume'&&!P.sol&&K.s&&P.vy>60;
  if(P.wall>0&&!P.sol){
    if(K.s&&P.griffe<=0&&P.attente<=0&&P.glisse<=0){
      P.vy=Math.max(P.vy,P.glisse>0?720:-115);
      if(P.vy>0){ P.glisse=.1; P.vx=0; if(Math.random()<.4) onde(P.x+9,P.y+P.h,'#ffeed0',2,15,0.2,1); poussiere(P.x+9,P.y+P.h,1); }
    }
    P.griffe=Math.max(0,P.griffe-dt);
    if(P.griffe<=0){
      if(K.s){ P.vy=Math.min(P.vy,-560); P.vx=-P.wall*430; P.glisse=0; P.griffe=.24; P.double=true; P.attente=.14; P.attenteDir=(P.wall>0?1:-1);
        eclat(P.x+9-P.wall*10,P.y+19,'#bfe9ff',12,.8); sfx('jump'); secouer(.08);
        P.squash=-.5; P.tilt=-P.wall*.14; P.reaction='mur'; P.reactionT=.3; }
      else if(P.glisse<=0){ P.glisse=1.2; P.vy=Math.max(P.vy,0); P.vx=-P.wall*280; P.double=true; bip(340,.08,'triangle',.03,220); }
    }
  } else { P.griffe=0; P.glisse=Math.max(0,P.glisse-dt); }
  if(P.attente>0){ P.attente-=dt; if(P.attente<=0) P.dir=P.attenteDir||P.dir; }
  if(tigreNeuf){
    tigreNeuf=false;
    if(L.tigreT<=0&&L.tigreJauge>=3){
      L.tigreT=L.tigreDuree; L.tigreJauge=Math.max(0,L.tigreJauge-3);
      onde(P.x+9,P.y+19,'#ffefc4',14,118,.52,5);
      eclat(P.x+9,P.y+19,'#f3e5c4',28,1.2); sfx('powerup');
      ondeChoc(P.x+9,P.y+19,.11); ecranAberration(.5); P.squash=-.35; secouer(.2);
      toast('🐯 Tigre Blanc invoqué !','bonus'); dire('Je suis là, Anaïs !',P.x+8,P.y-46);
    } else { dire('Le Tigre reprend son souffle...'); toast('🐯 Tigre en attente','malus'); }
  }
  if(L.tigreT>0){
    L.tigreT-=dt;
    L.tigreJauge=Math.min(L.tigreMax,L.tigreJauge+dt*.9*L.tigreRecharge);
    L.murs.forEach(m=>{
      if(m.brise||!touche(P,m.x-80,m.y-20,m.w+160,m.h+40)) return;
      m.brise=true; onde(m.x+m.w/2,m.y+m.h/2,'#d1aee0',14,112,.48,5); eclat(m.x+m.w/2,m.y+m.h/2,'#c9a8e8',30,1.2); ajouteScore(250); gagnePieces(40,m.x+m.w/2,m.y);
      toast('💥 Mur d’encre brisé !','bonus'); secouer(.25); bip(140,.25,'sawtooth',.07,70);
    });
    L.ennemis.forEach(e=>{
      if(e.mort||Math.abs(e.x+22-(P.x-P.dir*30))>95||Math.abs(e.y-P.y)>75) return;
      e.mort=true; ajouteScore(150); gagnePieces(25,e.x+22,e.y-8); eclat(e.x+22,e.y,J,18); point('EFFACÉ !',e.x,e.y-8);
    });
    L.proj=L.proj.filter(q=>!(Math.abs(q.x-(P.x-P.dir*30))<65&&Math.abs(q.y-(P.y+19))<65));
    if(L.boss&&L.boss.actif&&!L.boss.mort&&L.boss.etat!=='sonne'&&Math.abs(L.boss.x-(P.x-P.dir*30))<95){
      L.boss.etat='sonne'; L.boss.t=1.4; L.boss.vx=0; L.boss.flash=.45;
      sfx('bossStun'); impact(L.boss.x+L.boss.w/2,L.boss.y+L.boss.h/2,.32);
      toast('💥 Le Tigre sonne le gardien !','bonus');
    }
  } else L.tigreJauge=Math.min(L.tigreMax,L.tigreJauge+dt*.55*L.tigreRecharge);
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
    eclat(P.x+9,P.y+19,'#79d5ff',12,.8); sfx('dash');
    ecranAberration(.45); P.squash=-.4; P.reaction='dash'; P.reactionT=.25;
    eclatCone(P.x+9,P.y+19,P.dir>0?Math.PI:0,1.1,10,'#79d5ff',.9);
  } else dashNeuf=false;
  if(P.dash>0){
    P.dash-=dt; P.vy=0;
    if(Math.floor(temps*60)%2===0){
      P.images.push({x:P.x,y:P.y,dir:P.dir,v:.28});
      onde(P.x+9,P.y+19,'#79d5ff',2,12,.22,1.5);
    }
  }
  P.images=P.images.filter(im=>(im.v-=dt)>0);

  if(P.tampon>0){
    if(P.coyote>0){
      P.vy=P.encre>0?-560:-630; P.tampon=0; P.coyote=0; P.double=true;
      onde(P.x+9,P.y+P.h,'#ffeed0',2,15,0.2,1); poussiere(P.x+9,P.y+P.h,7); sfx('jump');
      P.squash=-.55; P.reaction='saut'; P.reactionT=.25;
      eclatCone(P.x+9,P.y+P.h,-Math.PI/2,1.4,7,'#ffe9a8',.5);
    } else if(P.double&&P.plume>0){
      P.vy=-570; P.tampon=0; P.double=false;
      eclat(P.x+9,P.y+P.h,'#fff',9,.6); sfx('jump'); P.squash=-.5; P.reaction='saut'; P.reactionT=.25;
    }
  }
  if(!K.s&&P.vy<-250) P.vy=-250;
  P.vy=Math.min(P.plonge?960:720,P.vy+(P.plonge?2800:1800)*dt);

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
  L.murs.forEach(m=>{
    if(m.brise||!touche(P,m.x,m.y,m.w,m.h)) return;
    P.x=P.x+P.w/2<m.x+m.w/2?m.x-P.w:m.x+m.w;
    P.vx=0;
    if(!textes.length) dire('Un mur d’encre… Invoque le Tigre !',P.x,P.y-24);
  });
  if(Math.abs(P.x-avant)>1&&P.sol&&P.dash<=0&&Math.random()<.3) onde(P.x+9,P.y+P.h,'#ffeed0',2,15,0.2,1); poussiere(P.x+9,P.y+P.h,1);

  const pied=P.y+P.h; P.y+=P.vy*dt; P.sol=null;
  for(const s of [...L.sols,...L.plats]){
    if(P.x+P.w>s.x&&P.x<s.x+s.w&&P.vy>=0&&pied<=s.y+Math.max(8,(s.dy||0)+6)&&P.y+P.h>=s.y){
      const atterri=!P.sol&&P.vy>220;
      P.y=s.y-P.h; P.vy=0; P.sol=s;
      if(atterri){
        P.atterri=.14; P.squash=.7; P.reaction='atterri'; P.reactionT=.2;
        onde(P.x+9,s.y,'#ffeed0',2,18,0.24,1.4); poussiere(P.x+9,s.y,6); sfx('land');
      }
      if(!s.g&&s.y===SOL&&P.x>s.x+30&&P.x<s.x+s.w-48) P.sur=P.x;
    }
  }
  for(const s of L.sols){
    if(P.y+P.h>s.y+6&&P.x+P.w>s.x&&P.x<s.x+s.w) P.x=(P.x+P.w/2<s.x+s.w/2)?s.x-P.w:s.x+s.w;
  }
  if(P.atterri>0) P.atterri-=dt;
  P.squash*=.82; if(Math.abs(P.squash)<.005) P.squash=0;
  P.flash=Math.max(0,P.flash-dt*4.5);
  P.tilt*=.84; if(Math.abs(P.tilt)<.005) P.tilt=0;
  if(P.reactionT>0){ P.reactionT-=dt; if(P.reactionT<=0) P.reaction=''; }
  if(P.y>440){
    P.inv=0;
    if(!sau.sansPieges) blesser(sau.facile?18:25,false);
    if(ecran!=='jeu') return;
    P.x=Math.max(gauche,P.sur); P.y=SOL-80; P.vy=0; P.vx=0;
    const message=sau.sansPieges?'Retour au chemin !':'Aïe, le vide !';
    dire(message); toast(message,sau.sansPieges?'bonus':'malus');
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
  } else P.lum=Math.min(P.lumMax,P.lum+dt*.9);

  if(possede('bonus-reprise')){
    const prog=P.x/(d.long*T),n=1+2*nivItem('bonus-reprise');
    for(let k=0;k<n;k++){
      const p=(k+1)/(n+1);
      if(prog>=p&&!L.cpAuto[k]){ L.cpAuto[k]=1; P.sur=P.x; P.bouclier=P.bouclierCharges>0; toast('🧵 Fil d’Ariane : chemin marqué','bonus'); }
    }
  }

  L.lanternes.forEach(a=>{
    if(!a.allume&&P.allume&&Math.hypot(P.x+9-a.x,P.y+19-a.y)<46){
      a.allume=true; L.lanternesAllumees++; ajouteScore(300); gagnePieces(30,a.x,a.y-14);
      eclat(a.x,a.y,J,26,1.2); bip(660,.35,'sine',.07,1320);
      toast('🏮 Lanterne allumée (+300)','bonus');
    }
  });
  L.leviers.forEach(v=>{
    if(!v.actif&&Math.abs(P.x+9-v.x)<38&&Math.abs(P.y+19-v.y)<70){
      v.actif=true; L.leviersActifs++;
      L.portes.forEach(o=>{ if(o.cle===v.cle) o.actif=true; });
      gagnePieces(30,v.x,v.y-14); eclat(v.x,v.y,'#79d5ff',20); bip(240,.25,'square',.06,480);
      toast('🔓 Piège désamorcé !','bonus');
      secouer(.15);
    }
  });
  L.socles.forEach(s=>{
    if(s.actif||!touche(P,s.x-4,s.y-6,s.w+8,s.h+16)) return;
    const i=L.accents.indexOf(s.acc);
    if(i>=0){
      L.accents.splice(i,1); s.actif=true;
      L.portes.forEach(o=>{ if(o.cle===s.cle) o.actif=true; });
      gagnePieces(25,s.x,s.y-12); eclat(s.x+16,s.y+8,'#a6e9db',24); bip(560,.3,'sine',.06,1120);
      toast('✧ Accent '+(s.acc==='¨'?'tréma':s.acc==='´'?'aigu':'circonflexe')+' placé !','bonus');
      secouer(.15);
    } else if(!textes.length) dire('Il manque l’accent '+s.acc+' !',s.x,s.y-12);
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
    if(P.atkMelee&&P.atkT>0&&!P.atkCibles.has(e)&&touche(zoneAttaque(),e.x,e.y,44,22)){
      P.atkCibles.add(e); toucherEnnemi(e); return;
    }
    if(touche(P,e.x,e.y,44,22)){
      if((P.vy>60||P.plonge)&&P.y+P.h<e.y+18){
        e.mort=true; P.vy=-440; P.double=true; ajouteScore(100+combo*20); gagnePieces(25,e.x+22,e.y-8);
        onde(e.x+22,e.y+10,J,8,56,.34,3.5);
        eclat(e.x+22,e.y,J,18); point('INCONSCIENT !',e.x,e.y-8);
        bip(200,.15,'square',.07,500); secouer(.15);
      } else blesser(15,true);
    }
  });
  const boss=L.boss;
  if(P.atkMelee&&P.atkT>0&&boss?.actif&&!boss.mort&&boss.etat==='sonne'&&!P.atkCibles.has(boss)&&touche(zoneAttaque(),boss.x,boss.y,boss.w,boss.h)){
    P.atkCibles.add(boss);
    blesserBoss(boss,Math.sign(boss.x+boss.w/2-(P.x+P.w/2))||P.dir);
    if(P.atkDirection==='bas'){ P.vy=-520; P.double=true; }
  }
  L.objets.forEach(o=>{
    if(o.pris) return;
    let ox=o.x,oy=o.y+Math.sin(temps*3+o.phase)*4;
    if((o.k==='t'||o.k==='c'||o.k==='etoile'||o.k==='accent'||o.k==='page'||o.k==='piece')&&(P.aimant>0||possede('aimant'))){
      const dd=Math.hypot(P.x+9-ox,P.y+19-oy);
      if(dd<Math.min(340,(P.aimant>0?160:150)+25*nivItem('aimant'))){ ox+=(P.x+9-ox)*.12; oy+=(P.y+19-oy)*.12; }
    }
    if(Math.hypot(P.x+9-ox,P.y+19-oy)<20||touche(P,ox-12,oy-12,24,24)){
      o.pris=true;
      const malus=o.k==='piege'||o.k==='encre'||o.k==='inverse';
      eclat(ox,oy,o.k==='piece'?'#ffd21f':malus?'#888':J,16);
      sfx(o.k==='piece'?'coin':'powerup');
      if(o.k==='t'||o.k==='etoile'){ ondeChoc(ox,oy,.08); ecranFlash(.25); }
      if(o.k==='piece'){ L.piecesRamassees++; gagnePieces(10,ox,oy-8); }
      else if(o.k==='t'){ L.trema++; ajouteScore(500); gagnePieces(50*(1+nivItem('bonus-trema')),ox,oy-10); onde(ox,oy,'#ffefc4',8,56,.42,3.5); dire('Tréma '+L.trema+'/'+L.total+' !'); toast('¨ Tréma '+L.trema+'/'+L.total,'bonus'); }
      else if(o.k==='c'){ ajouteScore(200); gagnePieces(15,ox,oy); point('+200',ox,oy); }
      else if(o.k==='etoile'){ L.etoilePris=true; ajouteScore(1000); gagnePieces(200,ox,oy-10); onde(ox,oy,'#fff4cc',12,86,.52,4); eclat(ox,oy,'#fff',36,1.4); toast('⭐ Étoile secrète ! (+1000)','bonus'); bip(900,.4,'sine',.07,1600); }
      else if(o.k==='coeur'){ P.pv=Math.min(P.pvmax,P.pv+35); dire('+ vie'); toast('❤ +35 vie','bonus'); }
      else if(o.k==='plume'){ P.plume=20; toast('🪶 Double saut 20 s','bonus'); }
      else if(o.k==='bouclier'){ P.bouclier=P.bouclierCharges>0; toast('🛡️ Bouclier','bonus'); }
      else if(o.k==='pollen'){ P.lum=P.lumMax; toast('🌼 Luciole rechargée','bonus'); }
      else if(o.k==='vitesse'){ P.vitesse=12; toast('⚡ Élan renforcé','bonus'); }
      else if(o.k==='aimant'){ P.aimant=14; toast('🧲 Aimant à trémas','bonus'); }
      else if(o.k==='encre'){ P.encre=6; toast('⚫ Malus : tache d’encre','malus'); }
      else if(o.k==='inverse'){ P.inverse=5; toast('🌀 Malus : tout est inversé','malus'); }
      else if(o.k==='piege'){ P.pv=Math.max(1,P.pv-15); secouer(.3); toast('🎁 Faux cadeau, inconscient !','malus'); }
      else if(o.k==='accent'){ L.accents.push(o.arg||'¨'); ajouteScore(150); gagnePieces(20,ox,oy-8); dire('Accent '+o.arg+' ramassé',ox,oy-8); toast('¨ Accent '+o.arg+' trouvé','bonus'); }
      else if(o.k==='page'){
        if(!sau.pages.includes(o.arg)){ sau.pages.push(o.arg); enregistrer(); }
        L.pagesPris++; ajouteScore(400); gagnePieces(100,ox,oy-8);
        toast('📖 Carnet '+['I','II','III','IV','V'][o.arg||0]+' retrouvé !','bonus');
        dire('Carnet trouvé !',ox,oy-10);
      }
    }
  });
  L.drapeaux.forEach(f=>{
    if(!f.pris&&P.x>f.x){
      f.pris=true; P.cp=f.x; P.pv=Math.min(P.pvmax,P.pv+15); P.lum=Math.max(P.lum,Math.min(P.lumMax,6));
      if(P.bouclierCharges>0) P.bouclier=true;
      eclat(f.x+16,SOL-40,J,22); bip(520,.3,'triangle',.08,1040); toast('🚩 Point de sauvegarde');
    }
  });
  if(L.boss) majBoss(dt);

  const fin=(d.long-2)*T;
  if(P.x>fin-10&&!L.boss&&!L.gagne){
    if(L.trema<L.total){ signalerTremaManquant(); P.x=fin-10; }
    else gagne();
  }
  let but=L.ferme?(d.long-15)*T:P.x-VW*.4;
  but=Math.max(0,Math.min(but,d.long*T-VW));
  cam+=(but-cam)*Math.min(1,dt*7);
  if(comboT>0){ comboT-=dt; if(comboT<=0) combo=0; }
  if(manqueT>0) manqueT-=dt;
  parts=parts.filter(q=>(q.v-=dt)>0);
  parts.forEach(q=>{ q.x+=q.vx*dt; q.y+=q.vy*dt; q.vy+=400*dt; });
  ondes=ondes.filter(q=>(q.v-=dt)>0);
  textes=textes.filter(t=>(t.v-=dt)>0); textes.forEach(t=>t.y-=22*dt);
  flashes=flashes.filter(f=>(f.a-=dt*1.6)>0);
}

function blesserBoss(b,vers){
  b.pv-=1+Math.floor(nivItem(sau.equipe)/3); b.blesse=1; b.flash=.5; b.reaction='blesse'; b.reactionT=.45;
  b.recul=vers*-18; ajouteScore(300);
  gagnePieces((sau.equipe==='lyre'?60:35)*(1+.2*nivItem('lyre')),b.x+b.w/2,b.y);
  impact(b.x+b.w/2,b.y+b.h/2,.48); gel=.07;
  onde(b.x+b.w/2,b.y+b.h/2,J,14,96,.44,5);
  eclat(b.x+b.w/2,b.y,J,28,1.3); eclatCone(b.x+b.w/2,b.y+b.h/2,vers>0?0:Math.PI,2.2,14,'#ffe9a8',1.2);
  point('INCONSCIENT !',b.x,b.y-10); sfx('bossHit'); P.reaction='frappe'; P.reactionT=.3;
  if(b.pv<=0){
    b.mort=true; L.proj=[]; L.gagne=true; ajouteScore(2000); gagnePieces(sau.equipe==='lyre'?300:150,b.x+b.w/2,b.y+20);
    eclat(b.x+b.w/2,b.y+20,'#fff',70,1.6); eclatCone(b.x+b.w/2,b.y+20,-Math.PI/2,6.2,32,'#ecd0ff',1.8);
    ondeChoc(b.x+b.w/2,b.y+20,.16); ecranFlash(.65); secouer(.65); sfx('bossDefeat');
    toast(b.k==='effaceur'?'🖋️ « Mon nom… »':'✨ Corrigé !','bonus');
    setTimeout(()=>{ if(ecran==='jeu') gagne(); },1200);
  } else {
    if(b.k==='effaceur'&&b.phase===1&&b.pv<=b.max/2){
      b.phase=2; b.t=.6; secouer(.45); eclat(b.x+b.w/2,b.y+30,'#a77de0',44,1.4);
      fxRage=.8; sfx('bossRage');
      toast('🖋️ « INCONNU… » L’Effaceur perd son nom !','malus');
    }
    if(b.k==='correcteur') P.inverse=Math.max(P.inverse,2.5);
    b.etat='attente'; b.t=.85;
  }
}

function majBoss(dt){
  const b=L.boss,d=L.d,g=(d.long-15)*T,dr=d.long*T;
  if(!b.actif){
    if(P.x>g+60){
      if(L.trema<L.total){ P.x=g+60; signalerTremaManquant(); return; }
      b.actif=true; L.ferme=true; secouer(.45); b.reaction='surgit'; b.reactionT=1.2;
      ondeChoc(b.x+b.w/2,b.y+b.h/2,.1); ecranAberration(.7); sfx('bossRage');
      P.reaction='surpris'; P.reactionT=.8; dire('?!',P.x+9,P.y-26);
      toast(BOSS_CFG[b.k]?.phrase||'🧽 La Gomme veut tout effacer !','malus');
    }
    return;
  }
  if(b.mort||L.gagne) return;
  const rage=b.pv<=b.max/2;
  b.t-=dt; if(b.blesse>0) b.blesse-=dt;
  b.flash=Math.max(0,(b.flash||0)-dt*3.6);
  b.reactionT=Math.max(0,(b.reactionT||0)-dt);
  if(b.reactionT<=0) b.reaction='';
  b.recul=(b.recul||0)*.82;
  if(rage&&Math.random()<.25) eclatCone(b.x+b.w/2,b.y+b.h*.4,Math.random()*7,1,1,'#e07a9a',.55);
  const vers=Math.sign(P.x-(b.x+b.w/2))||-1;
  b.dir=vers;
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
       const mot=b.k==='tigre'?'anais':b.k==='correcteur'?'✕':b.k==='effaceur'?(b.phase===2?'—':'¨'):b.k==='gomme-censeure'?'·':'▰';
       for(let i=0;i<(rage?3:2);i++) L.proj.push({x:b.x+b.w/2,y:b.y+20,vx:vers*(150+i*55),vy:-220-i*60,m:mot});
       
        if(Math.random() < 0.7) {
          toast('⚠️ Le Gardien surgit !', 'malus');
          L.proj.push({x:b.x+b.w/2,y:b.y-40,vx:vers*110,vy:-110,m:'✦',gardien:true});
          onde(b.x+b.w/2,b.y-40,'#e6c5ec',6,48,.35,3); sfx('guardian'); b.reaction='invocation'; b.reactionT=.45;
        }
       b.etat='attente'; b.t=rage?.9:1.4; sfx('attack');
     }
   } else if(b.etat==='prepare'){
     b.telegraphe=(b.telegraphe||0)+dt;
     if(Math.random()<.4) eclatCone(b.x+b.w/2,b.y+b.h/2,Math.random()*7,1,1,'#ffbbc2',.5);
     if(b.t<=0){ b.etat='charge'; b.vx=vers*(rage?400:300); b.telegraphe=0; sfx('dash'); secouer(.2); }
   } else if(b.etat==='charge'){
     if(Math.random()<.5) poussiere(b.x+b.w/2,b.y+b.h,2);
     if((b.x<=g+4&&b.vx<0)||(b.x+b.w>=dr-4&&b.vx>0)){
       b.etat='sonne'; b.t=1.9; b.vx=0; secouer(.45); sfx('bossStun');
      onde(b.x+b.w/2,b.y+b.h/2,'#ffbbc2',12,86,.42,4.5);
      dire('Sonné ! Saute-lui dessus !',b.x,b.y-14); toast('💥 Sonné ! Saute-lui dessus','bonus');
    }
  } else if(b.etat==='sonne'){ if(b.t<=0){ b.etat='attente'; b.t=.6; } }
  b.vy+=1800*dt;
  b.x=Math.max(g,Math.min(dr-b.w,b.x+(b.vx+(b.recul||0)*20)*dt));
  b.y+=b.vy*dt;
  if(b.y>SOL-b.h){
    b.y=SOL-b.h; b.vy=0;
    if(b.etat==='saut'){
      b.etat='attente'; b.t=rage?.7:1.2; sfx('land'); secouer(.3);
      ondeChoc(b.x+b.w/2,SOL-4,.09); ecranAberration(.4);
      onde(b.x+b.w/2,SOL-4,'#e99aa6',16,120,.45,4);
      [-1,1].forEach(s=>L.proj.push({x:b.x+b.w/2,y:SOL-10,vx:s*(rage?250:190),vy:0,m:'≋',onde:true}));
    }
  }
  L.proj.forEach(q=>{
    if(q.gardien){
      const dx=P.x+9-q.x, dy=P.y+19-q.y, dd=Math.hypot(dx,dy)||1;
      q.vx+=(dx/dd)*380*dt; q.vy+=(dy/dd)*380*dt;
      const v=Math.hypot(q.vx,q.vy);
      if(v>260){ q.vx=q.vx/v*260; q.vy=q.vy/v*260; }
      if(Math.random()<.35) onde(q.x,q.y,'#e6c5ec',1,8,.18,1);
    }
    q.x+=q.vx*dt;
    if(!q.onde){ q.vy+=500*dt; q.y+=q.vy*dt; }
    if(q.arme){
      if(touche({x:q.x-8,y:q.y-8,w:16,h:16},b.x,b.y,b.w,b.h)){
        q.fini=true;
        if(b.blesse<=0) blesserBoss(b,vers);
      }
      return;
    }
    if(P.atkMelee&&P.atkT>0&&!q.arme&&touche(zoneAttaque(),q.x-8,q.y-8,16,16)){
      q.fini=true; eclat(q.x,q.y,'#e6c5ec',10,.8); bip(680,.07,'triangle',.04,1200); return;
    }
    if(touche(P,q.x-12,q.y-8,24,16)){
      blesser(q.gardien?18:14,true); q.fini=true;
      if(b.k==='correcteur'&&P.inv>0) P.inverse=Math.max(P.inverse,2.5);
    }
  });
  L.proj=L.proj.filter(q=>!q.fini&&q.y<SOL+10&&q.x>g-20&&q.x<dr+20);
  if(touche(P,b.x+6,b.y+4,b.w-12,b.h-4)){
    if((P.vy>60||P.plonge)&&P.y+P.h<b.y+30){
      P.vy=-520; P.vx=-vers*210; P.double=true;
      if(b.blesse<=0) blesserBoss(b,vers);
    } else if(b.etat!=='sonne'&&b.blesse<=0){
      blesser(20,true);
      if(b.k==='correcteur'&&P.inv>0) P.inverse=Math.max(P.inverse,2.5);
    }
  }
}

function dessinJeu(){
  X.setTransform(1,0,0,1,0,0);
  X.clearRect(0,0,C.width,C.height);
  X.setTransform(S*dpr,0,0,S*dpr,secX*S*dpr,(OY+secY)*S*dpr);
  Rendu.dessinerJeu(X,{L,P,cam,temps,largeur:VW,hauteur:VH,oy:OY,arme:sau.equipe,skin:sau.skin,atkProgress:P.atkT>0?1-P.atkT/.26:0,atkDirection:P.atkDirection,ondes});

  if(L.d.noir){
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
    L.objets.forEach(o=>{ if(!o.pris&&(o.k==='t'||o.k==='pollen'||o.k==='etoile'||o.k==='piece')) trou(o.x-cam,o.y,o.k==='piece'?24:36); });
    L.drapeaux.forEach(f=>{ if(f.pris) trou(f.x-cam+10,SOL-40,72); });
    if(L.ferme&&L.boss) trou(L.boss.x-cam+L.boss.w/2,L.boss.y+30,130+Math.sin(temps*2)*25);
    if(L.tigreT>0) trou(P.x-cam+9-P.dir*30,P.y+19,145+Math.sin(temps*4)*10);
    X.setTransform(1,0,0,1,0,0);
    X.drawImage(nuit,0,0);
    X.setTransform(S*dpr,0,0,S*dpr,secX*S*dpr,(OY+secY)*S*dpr);
  }

  if(L.boss&&L.boss.actif&&!L.boss.mort){
    const b=L.boss;
    if(b.flash>0){
      X.save(); X.globalCompositeOperation='lighter'; X.globalAlpha=Math.min(.65,b.flash)*(sau.eclairs===false?.4:1);
      halo(b.x+b.w/2-cam,b.y+b.h*.45,Math.max(b.w,b.h)*.75,'#fff0d8cc');
      X.restore();
    }
    if(b.etat==='prepare'&&b.t>0){
      X.save(); X.globalAlpha=.35+.35*Math.sin(temps*22);
      X.strokeStyle='#ff9aa8'; X.lineWidth=2;
      X.strokeRect(b.x-cam-3,b.y-3,b.w+6,b.h+6);
      X.restore();
    }
    if(b.reaction==='surgit'&&b.reactionT>0){
      X.save(); X.globalAlpha=b.reactionT/1.2;
      halo(b.x+b.w/2-cam,b.y+b.h*.4,140,'#a77de088');
      X.restore();
    }
  }
  if(P.flash>0){
    X.save(); X.globalCompositeOperation='lighter'; X.globalAlpha=Math.min(.5,P.flash);
    halo(P.x+9-cam,P.y+19,42,'#fff0d8aa'); X.restore();
  }
  if(P.allume&&Math.random()<.5) parts.push({x:P.x+9-P.dir*22,y:P.y-6,vx:rand(-12,12),vy:rand(-16,-4),v:.45,col:'#ffe966',r:1.5,add:true});
  L.proj.forEach(q=>ecrit(q.m,q.x-cam,q.y+5,q.gardien?19:q.onde?22:q.arme?18:15,q.arme?'#ffd21f':q.gardien?'#e6c5ec':q.onde?J:'#fff'));
  X.save(); X.globalCompositeOperation='lighter';
  parts.forEach(q=>{ if(!q.add) return; X.globalAlpha=Math.min(1,q.v*2); rond(q.x-cam,q.y,q.r,q.col); });
  X.restore();
  parts.forEach(q=>{
    if(q.add) return; X.globalAlpha=Math.min(1,q.v*2);
    if(q.forme==='etoile'){
      const s=q.r*2, px=q.x-cam; X.strokeStyle=q.col; X.lineWidth=Math.max(1,q.r*.5);
      X.beginPath(); X.moveTo(px-s,q.y); X.lineTo(px+s,q.y); X.moveTo(px,q.y-s); X.lineTo(px,q.y+s); X.stroke();
    } else rond(q.x-cam,q.y,q.r,q.col);
  });
  X.globalAlpha=1;
  textes.forEach(t=>ecrit(t.t,Math.max(90,Math.min(VW-90,t.x-cam)),Math.max(70,t.y),14,t.col||J));
  flashes.forEach(f=>{ X.globalAlpha=f.a; boite(0,-OY,VW,VH,f.col); });
  X.globalAlpha=1;
  X.setTransform(1,0,0,1,0,0);
  if(!postFX||!postFX.actif) dessinerVignette(X,C.width,C.height);
  majHud();
}

function majHud(force){
  if(!force&&hudT>0) return;
  hudT=.08;
  $('barre-vie').style.width=Math.max(0,P.pv/P.pvmax*100)+'%';
  $('barre-vie').classList.toggle('faible',P.pv/P.pvmax<.35);
  $('txt-vie').textContent=Math.max(0,Math.ceil(P.pv));
  $('barre-lum').style.width=P.lum/P.lumMax*100+'%';
  $('txt-lum').textContent=(P.allume?'✦ ':'')+P.lum.toFixed(1)+'s';
  $('score-val').textContent=String(score);
  $('b-boutique').textContent='◇ '+sau.pieces;
  $('dash-pip').classList.toggle('pret',P.dashCD<=0);
  const tp=$('tigre-pip');
  if(tp){ tp.classList.toggle('pret',L.tigreT<=0&&L.tigreJauge>=3); tp.classList.toggle('actif',L.tigreT>0); }
  const pips=$('trema-pips');
  if(pips.childElementCount!==L.total) pips.innerHTML='<i></i>'.repeat(L.total);
  [...pips.children].forEach((el,i)=>el.classList.toggle('pris',i<L.trema));
  const q=L.d.quete+(L.d.noir?' · lanternes '+L.lanternesAllumees+'/'+L.lanternes.length:'')+(L.d.tome===2?' · Tome II':'');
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
    bb.classList.toggle('rage',L.boss.pv<=L.boss.max/2);
    $('boss-nom').textContent={gomme:'LA GOMME',tigre:'TIGRE BLANC','gomme-censeure':'LA GOMME-CENSEURE',correcteur:'LE CORRECTEUR',effaceur:L.boss.phase===2?'INCONNU':'L’EFFACEUR'}[L.boss.k]||'LA GOMME';
    $('boss-remplissage').style.width=(L.boss.pv/L.boss.max*100)+'%';
  } else { bb.hidden=true; bb.classList.remove('rage'); }
}

const CARNETS=[
  'Ce matin, un corbeau d’encre a laissé une page pliée. Le Tigre n’a pas agi seul : quelqu’un lui a soufflé « écris anais, en minuscule ».',
  'Tous les points des ï ont été rayés du registre. La Gomme-Censeure gardait les pages… mais elle ne faisait qu’obéir.',
  'A-N-A-Ï-S. Cinq lettres pour rouvrir le chemin. Le message gravé dans l’égout n’était pas une menace : c’était un appel au secours.',
  'L’Effaceur était l’ancien gardien du Livre des Noms. Il a commencé par effacer les siens, un à un, jusqu’à ne plus savoir qui il était.',
  'Un nom volé ne disparaît pas. Il attend que quelqu’un d’autre le prononce. Même INCONNU mérite d’être appelé.'
];
let ongletJ='quetes';
function missionProgres(cle){
  let v=0,tot=1;
  if(cle==='etoile') v=L.etoilePris?1:0;
  else if(cle==='sansfaute') v=P.pv/P.pvmax>=.7?1:0;
  else if(cle==='lanternes'){ v=L.lanternesAllumees; tot=L.lanternes.length||1; }
  else if(cle==='leviers'){ v=L.leviersActifs; tot=L.leviers.length||1; }
  else if(cle==='pages') v=L.pagesPris;
  else if(cle==='accents'){ v=L.socles.filter(s=>s.actif).length; tot=L.socles.length||1; }
  else if(cle==='tigre'){ v=L.murs.filter(m=>m.brise).length; tot=L.murs.length||1; }
  else if(cle==='boss') v=(L.boss?L.boss.mort:L.gagne)?1:0;
  return Math.min(1,v/tot);
}
function journal(){
  const c=$('journal-contenu');
  document.querySelectorAll('#onglets-journal button').forEach(b=>b.classList.toggle('actif',b.dataset.onglet===ongletJ));
  if(ongletJ==='carnets'){
    c.innerHTML=CARNETS.map((t,i)=>sau.pages.includes(i)
      ?`<div class="qbloc fait"><h3>Carnet ${['I','II','III','IV','V'][i]}</h3><p>${t}</p></div>`
      :`<div class="qbloc"><h3>Carnet ${['I','II','III','IV','V'][i]}</h3><p>… page encore égarée dans le Tome II …</p></div>`).join('');
    return;
  }
  const d=L.d;
  const items=[['Objectif principal',d.quete,L.total?L.trema/L.total:(L.boss&&L.boss.mort?1:0)]];
  d.missions.forEach(([t,desc,cle])=>items.push([t,desc,missionProgres(cle)]));
  c.innerHTML=items.map(([t,desc,pr])=>`<div class="qbloc ${pr>=1?'fait':''}"><h3>${t}</h3><p>${desc}</p><div class="prog"><i style="width:${Math.round(pr*100)}%"></i></div></div>`).join('');
}
document.querySelectorAll('#onglets-journal button').forEach(b=>{
  b.onclick=()=>{ ongletJ=b.dataset.onglet; journal(); };
});
let journalRetour='jeu';
function ouvrirJournal(depuisMenu=false){
  journalRetour=depuisMenu?'titre':'jeu';
  journal(); $('journal').hidden=false; $('menu').hidden=true; ecran='journal';
}
function equiper(id){
  const b=BOUTIQUE.find(x=>x.id===id);
  if(!b||!possede(id)||(b.cat!=='armes'&&b.cat!=='persos')) return;
  if(b.cat==='armes') sau.equipe=id; else sau.skin=id;
  enregistrer(); bip(660,.15,'sine',.05);
  toast('✦ '+b.nom+' équipée','bonus'); boutique();
}
function acheter(id){
  const b=BOUTIQUE.find(x=>x.id===id);
  if(!b) return;
  const lvl=b.infini?nivItem(id):(b.max>1?(sau.niv[id]||0):(possede(id)?1:0));
  if(!b.infini&&lvl>=b.max){
    if(b.cat==='armes'){
      sau.equipe=id; enregistrer(); bip(660,.15,'sine',.05);
      toast('⚔ '+b.nom+' équipée','bonus'); boutique();
    }else if(b.cat==='persos'){
      sau.skin=id; enregistrer(); bip(660,.15,'sine',.05);
      toast('✦ '+b.nom+' équipée','bonus'); boutique();
    }
    return;
  }
  const prix=prixItem(b);
  if(sau.pieces<prix){ toast('◇ Il manque '+(prix-sau.pieces)+' pièces','malus'); bip(180,.2,'sawtooth'); return; }
  sau.pieces-=prix;
  if(b.infini||b.max>1){
    sau.niv[id]=nivItem(id)+1;
    if(!b.infini&&sau.niv[id]>=b.max) sau.achats.push(id);
  }
  if(!sau.achats.includes(id)) sau.achats.push(id);
  if(b.cat==='armes') sau.equipe=id;
  if(b.cat==='persos') sau.skin=id;
  appliquerNiveaux();
  if(P) majHud(true);
  enregistrer(); bip(880,.22,'triangle',.06,1320);
  toast('◇ '+b.nom+(b.infini?' · niv. '+sau.niv[id]:b.max>1?' · niv. '+sau.niv[id]:b.cat==='persos'?' débloquée et équipée !':' acquis !'),'bonus');
  boutique();
}
let ongletB='armes',boutiqueRetour='titre',apercuTick=0;
function boutique(){
  $('pieces-boutique').textContent='◇ '+sau.pieces+' pièces';
  document.querySelectorAll('#onglets-boutique button').forEach(b=>b.classList.toggle('actif',b.dataset.onglet===ongletB));
  const liste=BOUTIQUE.filter(b=>b.cat===ongletB);
  const infoPersos=ongletB==='persos'?'<div class="qbloc persos-info"><p>✦ Choisis le personnage que tu incarnes en jeu et sur l’écran titre. Tes armes et pouvoirs restent actifs avec tous les personnages !</p></div>':'';
  $('boutique-contenu').innerHTML=infoPersos+liste.map(b=>{
    const lvl=b.infini?nivItem(b.id):(b.max>1?(sau.niv[b.id]||0):(possede(b.id)?1:0));
    const prix=prixItem(b);
    const equipe=b.cat==='persos'?sau.skin===b.id:sau.equipe===b.id;
    const max=!b.infini&&lvl>=b.max;
    const act='max'+(equipe?' equipe':'');
    const equippable=b.cat==='armes'||b.cat==='persos';
    const owned=possede(b.id);
    let actions;
    if(equippable&&owned&&b.infini){
      actions=`<div class="boutique-actions"><button class="boutique-acheter equiper" data-equiper="${b.id}" ${equipe?'disabled':''}>${equipe?'Équipée ✓':'Équiper'}</button><button class="boutique-acheter ameliorer" data-acheter="${b.id}">◇ ${prix} · niv. ${lvl+1}</button></div>`;
    } else {
      let etat;
      if(equipe&&!b.infini) etat='Équipée ✓';
      else if(equippable&&owned) etat='Équiper';
      else if(max) etat='Au maximum ✓';
      else etat='◇ '+prix+(b.infini?' · niv. '+(lvl+1):'');
      const desact=(equipe&&!b.infini)||(max&&!equippable)?'disabled':'';
      const attr=equippable&&owned?`data-equiper="${b.id}"`:`data-acheter="${b.id}"`;
      actions=`<button class="boutique-acheter" ${attr} ${desact}>${etat}</button>`;
    }
    if(b.cat==='persos'){
      return `<div class="qbloc persos-carte ${act}"><canvas class="skin-apercu" width="104" height="104" data-apercu="${b.id}" aria-hidden="true"></canvas><div class="persos-txt"><h3>${b.nom}${b.infini?' <small>niv. '+lvl+' · ∞</small>':''}</h3><p>${b.desc}</p>${actions}</div></div>`;
    }
    return `<div class="qbloc ${act}"><h3>${b.nom}${b.infini?' <small>niv. '+lvl+' · ∞</small>':b.max>1?' <small>niv. '+lvl+'/'+b.max+'</small>':''}</h3><p>${b.desc}</p>${actions}</div>`;
  }).join('');
  majApercuBoutique(true);
}
function majApercuBoutique(force=false){
  if(ecran!=='boutique'||ongletB!=='persos') return;
  apercuTick-=1/60;
  if(!force&&apercuTick>0) return;
  apercuTick=0.08;
  const t=performance.now()/1000;
  document.querySelectorAll('#boutique-contenu .skin-apercu').forEach(c=>dessinerApercuPersonnage(c,c.dataset.apercu,t,sau.equipe));
}
document.querySelectorAll('#onglets-boutique button').forEach(b=>{
  b.onclick=()=>{ ongletB=b.dataset.onglet; boutique(); bip(520,.08,'sine',.03); };
});
$('boutique-contenu').addEventListener('click',e=>{
  const eq=e.target.closest('[data-equiper]');
  if(eq){ equiper(eq.dataset.equiper); return; }
  const b=e.target.closest('[data-acheter]');
  if(b) acheter(b.dataset.acheter);
});
function ouvrirBoutique(depuisMenu=false){
  boutiqueRetour=depuisMenu?'titre':'pause';
  boutique(); $('boutique').hidden=false; $('menu').hidden=true; ecran='boutique';
}
function fermerBoutique(){
  $('boutique').hidden=true;
  if(boutiqueRetour==='titre') titre();
  else { ecran='jeu'; pause(); }
}

const INTRO=[
  {t:'Au Royaume des Lettres, chaque nom brillait fièrement dans la nuit...',f:'calme',d:3},
  {t:'Mais cette nuit-là, le Tigre Blanc vola une grosse craie jaune.',f:'craie',d:2.8},
  {t:'Sur le mur il écrivit, en minuscule... « anais ». Sans tréma !',f:'ecrit',d:3.6},
  {t:'« HA HA ! Deux points en moins, deux points volés ! » L’INCONSCIENT !',f:'rire',d:3},
  {t:'Il s’enfuit dans la nuit, les deux points bien au chaud dans sa poche.',f:'fuite',d:3.2},
  {t:'Anaïs, sa luciole et son papillon se lancent à sa poursuite.',f:'heros',d:3.5},
  {t:'Elle ne s’arrêtera pas avant qu’il n’ait corrigé son prénom. À l’aventure !',f:'titre',d:3.2}
];
const FIN=[
  {t:'« D’accord, d’accord... j’ai compris ! » soupire le Tigre Blanc.',f:'excuse',d:3.3},
  {t:'Cette fois, il s’applique. Majuscule. Et deux points bien au-dessus du ï.',f:'corrige',d:3.8},
  {t:'ANAÏS. Et que personne ne l’oublie jamais.',f:'victoire',d:4.2}
];
const SUITE_INTRO=[
  {t:'« ANAÏS… » Le Tigre s’incline, mais un corbeau d’encre fond sur le mur.',f:'suite',d:3.4},
  {t:'« Trop tard, petit. Toutes les lettres du Livre m’appartiennent désormais. »',f:'corbeau',d:3.6},
  {t:'« Le Tigre n’était que ma craie… » avoue-t-il. « Il m’a forcé à écrire anais pour t’éloigner. »',f:'pacte',d:4},
  {t:'Anaïs lui tend la main. « Alors viens avec moi. On va rendre son nom à ton maître. »',f:'appel',d:3.8}
];
const FIN_ACTE1=[
  {t:'La Gomme-Censeure se dissout en points oubliés. Un couloir d’encre s’ouvre.',f:'fin-acte1',d:3.4},
  {t:'« Continue, Anaïs… » murmure le Tigre. « Le vrai coupable t’attend sous la ville. »',f:'appel',d:3.4}
];
const FIN_ACTE2=[
  {t:'Le Correcteur tombe, son crayon rouge brisé. La vérité apparaît en filigrane.',f:'fin-acte2',d:3.6},
  {t:'L’Effaceur fut le gardien du Livre… avant d’effacer son propre nom.',f:'corbeau',d:3.8}
];
const FIN_TOME2=[
  {t:'Anaïs trace une dernière ligne. « INCONNU… c’est ton nom maintenant. »',f:'nom',d:4},
  {t:'L’Effaceur s’apaise. Le Tigre Blanc pose sa tête contre la sienne.',f:'noel',d:3.8},
  {t:'Mais dans le Livre, une page vierge se tourne toute seule… Tome III — Les Mots Volés.',f:'cliffhanger',d:4.4}
];
let scenes=[],sc=0,scT=0,apres=null;
function cine(liste,suite){
  scenes=liste; sc=0; scT=0; apres=suite; ecran='cine'; cam=0;
  $('cine').hidden=false; $('passer').textContent=liste===INTRO?'Passer l’intro ▶▶':'Passer ▶▶';
  $('menu').hidden=true; $('hud').hidden=true; $('haut').hidden=true; $('pad').hidden=true; $('journal').hidden=true; $('boutique').hidden=true;
  $('points-cine').innerHTML='<i></i>'.repeat(liste.length);
  toucheClavierReset();
  bip(262,.5,'sine',.04,392);
}
function finCine(){ if(!apres) return; const f=apres; apres=null; $('cine').hidden=true; f(); }
function avancerCine(){ if(scT<1) return; if(++sc>=scenes.length) finCine(); else { scT=0; bip(440,.09,'triangle',.04); } }
function murCine(n,haut,mot){
  const x=VW/2;
  const echelle=Math.min(1,(VW-32)/330),w=330*echelle,h=124*echelle;
  boite(x-w/2,58*echelle,w,h,'#101522'); boite(x-w/2+7*echelle,65*echelle,w-14*echelle,h-14*echelle,'#080b12');
  X.strokeStyle='#ecc978'; X.lineWidth=1.5*echelle; X.strokeRect(x-w/2+3*echelle,61*echelle,w-6*echelle,h-6*echelle);
  X.strokeStyle='#9ce2ee'; X.lineWidth=1.1*echelle;
  for(const side of [-1,1]){
    const cx=x+side*(w/2-13*echelle), cy=70*echelle;
    X.beginPath(); X.moveTo(cx,cy+12*echelle); X.lineTo(cx,cy); X.lineTo(cx-side*10*echelle,cy); X.stroke();
    X.beginPath(); X.moveTo(cx,177*echelle); X.lineTo(cx,187*echelle); X.lineTo(cx-side*10*echelle,187*echelle); X.stroke();
  }
  const texte=mot||(haut?'ANAIS':'anais');
  ecrit(texte.slice(0,n),x,142*echelle,58*echelle,'#e8e4dc');
  if(haut){
    const l=X.measureText(texte).width;
    const ix=x-l/2+X.measureText('ANA').width+X.measureText('I').width/2;
    const k=Math.min(1,Math.max(0,scT-1)),yy=(10+92*k)*echelle;
    halo(ix,yy,24*echelle,'#ecc97899'); rond(ix-7*echelle,yy,5*echelle,'#fff6da'); rond(ix+7*echelle,yy,5*echelle,'#fff6da');
  }
}
function dessinCine(){
  const s=scenes[sc],x=VW/2;
  X.setTransform(1,0,0,1,0,0);
  X.clearRect(0,0,C.width,C.height);
  X.setTransform(S*dpr,0,0,S*dpr,secX*S*dpr,(OY+secY)*S*dpr);
  Rendu.dessinerCine(X,{stage:s.f,scT,temps,largeur:VW,hauteur:VH,oy:OY});
  if(s.f==='calme') ecrit('ANAÏS',x,92,32,'#e8e4dc');
  if(s.f==='craie'){ halo(x+30,SOL-110,40+Math.sin(temps*8)*10,'#a6ddec55'); ecrit('✎',x+30+Math.sin(temps*6)*8,SOL-100,28,'#e8e4dc'); }
  if(s.f==='ecrit') murCine(Math.min(5,Math.floor(Math.max(0,scT-.5)*2.6)),false);
  if(s.f==='rire'){ murCine(5,false); ecrit('HA HA !',x+Math.min(80,VW*.15),SOL-150,Math.min(24,VW*.09),'#fff'); rond(x-30,SOL-140,7,J); rond(x-10,SOL-140,7,J); }
  if(s.f==='fuite') murCine(5,false);
  if(s.f==='heros') ecrit('À MOI, TIGRE !',x,110,Math.min(26,VW*.095),'#e8e4dc');
  if(s.f==='titre'){
    for(let i=0;i<50;i++){ const a=i*.63,r=(temps*55+i*23)%170; rond(x+Math.cos(a)*r*1.5,110+Math.sin(a)*r,2.5,i%2?J:'#fff'); }
    ecrit('ANAÏS',x,120,Math.min(62,VW*.26),'#e8e4dc'); ecrit('et le Tigre Blanc',x,158,Math.min(24,VW*.12),'#c8e2e4');
    const k=Math.min(1,Math.max(0,scT-1.2));
    rond(x-38,38+62*k,5,'#fff'); rond(x-24,38+62*k,5,'#fff');
  }
  if(s.f==='excuse') ecrit('INCONSCIENT !',x,SOL-110,Math.min(18,VW*.08),J);
  if(s.f==='corrige') murCine(5,true);
  if(s.f==='victoire'){
    for(let i=0;i<60;i++){ const a=i*.63,r=(temps*60+i*23)%180; rond(x+Math.cos(a)*r*1.5,120+Math.sin(a)*r,2.5,i%2?J:'#fff'); }
    ecrit('ANAÏS',x,140,Math.min(74,VW*.32),'#e8e4dc');
  }
  if(s.f==='suite') murCine(5,true);
  if(s.f==='corbeau'){
    halo(x+Math.min(90,VW*.22),98,42,'#c9a8e866');
    ecrit('✒',x+Math.min(90,VW*.22)+Math.sin(temps*3)*6,102,34,'#d9c3f0');
    for(let i=0;i<12;i++) rond(x+35+i*9,SOL-120-(i*17+temps*30)%120,2,'#c9a8e8');
  }
  if(s.f==='pacte'){
    boite(x-46,SOL-132,92,132,'#07050baa');
    ecrit('EFFACEUR',x,SOL-148,Math.min(16,VW*.07),'#d9c3f0');
    ecrit('« anais »',x-80,SOL-60,Math.min(14,VW*.06),'#e8e4dc');
  }
  if(s.f==='appel') ecrit('ENSEMBLE',x,110,Math.min(28,VW*.11),'#f3e5c4');
  if(s.f==='fin-acte1') ecrit('· · ·',x,142,Math.min(58,VW*.24),'#d9c3f0');
  if(s.f==='fin-acte2') ecrit('INCONNU',x,124,Math.min(38,VW*.16),'#d9c3f0');
  if(s.f==='effaceur') ecrit('L’EFFACEUR',x,110,Math.min(26,VW*.1),'#d9c3f0');
  if(s.f==='nom'){
    ecrit('INCONNU',x,140,Math.min(52,VW*.22),'#e8e4dc');
    const k=Math.min(1,Math.max(0,scT-1));
    halo(x,88+50*k,26,'#c9a8e888'); rond(x-8,88+50*k,5,'#eaf7f5'); rond(x+8,88+50*k,5,'#eaf7f5');
  }
  if(s.f==='noel'){
    for(let i=0;i<55;i++){ const a=i*.63,r=(temps*55+i*23)%175; rond(x+Math.cos(a)*r*1.5,120+Math.sin(a)*r,2.5,i%2?J:'#fff'); }
    ecrit('ANAÏS',x,138,Math.min(66,VW*.29),'#e8e4dc');
  }
  if(s.f==='cliffhanger'){
    ecrit('Tome III',x,112,Math.min(34,VW*.14),'#d9c3f0');
    ecrit('Les Mots Volés',x,156,Math.min(24,VW*.1),'#e8e4dc');
  }
  $('texte-cine').textContent=s.t.slice(0,Math.floor(scT*42));
  const pts=$('points-cine').children;
  for(let i=0;i<pts.length;i++) pts[i].classList.toggle('actif',i===sc);
}

function bouton(txt,fn,cls='',extra=''){
  const b=document.createElement('button');
  b.type='button'; b.className='bouton '+cls; b.innerHTML=txt+(extra?` <small>${extra}</small>`:'');
  b.onclick=()=>{ audioPrendre(); bip(520,.08,'triangle',.04); fn(); };
  return b;
}
function dessinerTigreFinal(){
  const canvas=$('illustration-tigre-fin');
  if(!canvas) return;
  const rect=canvas.getBoundingClientRect();
  if(!rect.width||!rect.height) return;
  const ratio=dpr;
  const width=Math.round(rect.width*ratio),height=Math.round(rect.height*ratio);
  if(canvas.width!==width||canvas.height!==height){ canvas.width=width; canvas.height=height; }
  const ctx=canvas.getContext('2d');
  ctx.setTransform(ratio,0,0,ratio,0,0);
  Rendu.dessinerTigreFinal(ctx,{largeur:rect.width,hauteur:rect.height,temps});
}
function menu(contenu,boutons,finale=false,large=false){
  menuFinale=finale;
  const carte=$('carte');
  if(carte) carte.classList.toggle('large',large);
  const c=$('contenu-menu');
  c.innerHTML=contenu;
  const g=document.createElement('div'); g.className='boutons';
  boutons.forEach(([t,f,cl,ex])=>g.appendChild(bouton(t,f,cl,ex)));
  c.appendChild(g);
  $('menu').hidden=false; $('hud').hidden=true; $('haut').hidden=true; $('pad').hidden=true; $('journal').hidden=true; $('boutique').hidden=true;
  ecran='menu';
}
function interfaceJeu(){
  $('menu').hidden=true; $('cine').hidden=true; $('journal').hidden=true; $('boutique').hidden=true;
  $('hud').hidden=false; $('haut').hidden=false;
  $('pad').hidden=!(sau.pad===1||(sau.pad<0&&tactile));
  ecran='jeu';
}
function toucheClavierReset(){
  padPointers.clear(); for(const k in padComptes) padComptes[k]=0;
  document.querySelectorAll('#pad button.on').forEach(b=>b.classList.remove('on'));
  K.g=K.d=K.s=K.bas=K.l=K.dash=K.tigre=K.attaque=false;
}
function titre(){
  $('cadre').hidden=false;
  const carte=$('carte');
  if(carte) carte.classList.remove('large');
  menuFinale=false;
  const c=$('contenu-menu');
  c.innerHTML='<span class="menu-badge">Tome I &amp; II · Conte illustré</span><h1>Anaïs<br>et le Tigre Blanc</h1><p>Il a écrit ton prénom en minuscule, sans tréma.<br>Mais le vrai coupable rôde dans le Livre des Noms…</p><p class="credits">Illustrations 2D à l’encre · pensé pour le mobile</p>';
  const g=document.createElement('div'); g.className='boutons';
  g.appendChild(bouton('▶ Nouvelle aventure',()=>{ score=0; cine(INTRO,()=>presenter(0)); }));
  if(sau.debloque>0) g.appendChild(bouton('Continuer · Niveau '+(sau.debloque+1),()=>presenter(sau.debloque),'s'));
  if(sau.debloque>=4) g.appendChild(bouton('▶ Rejouer le Tome II',()=>cine(SUITE_INTRO,()=>presenter(4)),'s'));
  const grille=document.createElement('div'); grille.className='boutons-grille';
  if(sau.pages.length) grille.appendChild(bouton('📖 Carnets ('+sau.pages.length+'/5)',()=>{ ongletJ='carnets'; ouvrirJournal(true); },'s'));
  grille.appendChild(bouton('✧ Boutique (◇ '+sau.pieces+')',()=>ouvrirBoutique(true),'s'));
  grille.appendChild(bouton('⌖ Chapitres',choixNiveaux,'s'));
  grille.appendChild(bouton('◌ Revoir l’intro',()=>cine(INTRO,titre),'s'));
  grille.appendChild(bouton('? Comment jouer',aide,'s'));
  grille.appendChild(bouton('⚙ Réglages',reglages,'s'));
  g.appendChild(grille);
  c.appendChild(g);
  $('menu').hidden=false; $('hud').hidden=true; $('haut').hidden=true; $('pad').hidden=true; $('journal').hidden=true; $('boutique').hidden=true;
  ecran='menu';
}
function aide(){
  menu('<h2>Comment jouer</h2><div class="basique"><div><b>◀ ▶ / A D</b><br>Courir et se faufiler</div><div><b>⤒ / Espace / W</b><br>Sauter (maintenir = plus haut)</div><div><b>💡 / L / E</b><br>Luciole : 10 s max, puis recharge</div><div><b>⚡ / Maj / K</b><br>Élan rapide pour franchir les pièges</div><div><b>F / ⚔</b><br>Frappe devant ; en l’air, ↓ / S + F (ou Saut + F en tombant) pour rebondir</div><div><b>Sauter sur les ennemis</b><br>Écrase les « inconscients » et les boss</div><div><b>🏮 & 🔓</b><br>Allume les lanternes et active les leviers</div><div><b>🐯 / T</b><br>Invoque le Tigre Blanc : brise les murs d’encre et repousse les gardes</div><div><b>F / ⚔ avec une arme spéciale</b><br>Utilise le Pinceau ou la Gomme achetés en boutique</div><div><b>¨ ´ ˆ & 📖</b><br>Ramasse les accents, pose-les sur les socles et retrouve les 5 carnets</div></div><p class="sous">Ramasse les pièces ◇ pour acheter armes, pouvoirs, bonus et nouveaux personnages (onglet Persos) dans la boutique. Le papillon montre le prochain objectif. Clavier : Échap pour la pause.</p>',[['Retour',titre,'s']],false,true);
}
function reglages(){
  const bts=[
    ['🔊 Son : '+(sau.son?'activé':'coupé'),()=>{ sau.son=!sau.son; muet=!sau.son; enregistrer(); appliquerMusiqueBg(); if(!muet){ audioPrendre(); bip(660,.15,'sine',.05); } reglages(); },'s'],
    ['🎵 Bande-son : '+(themeSon==='chiptune'?'Chiptune 8-bit':'Forever'),()=>{ themeSon=themeSon==='chiptune'?'forever':'chiptune'; appliquerMusiqueBg(); sfx('menu'); toast('🎵 '+(themeSon==='chiptune'?'Bande-son chiptune 8-bit':'Forever')+' activée','bonus'); reglages(); },'s'],
    ['📳 Secousse : '+(sau.secousse?'activée':'coupée'),()=>{ sau.secousse=!sau.secousse; enregistrer(); reglages(); },'s'],
    ['✨ Flashs / FX : '+(sau.eclairs?'activés':'réduits'),()=>{ sau.eclairs=!sau.eclairs; enregistrer(); reglages(); },'s'],
    ['🎮 Pad tactile : '+(sau.pad===1?'toujours':sau.pad===0?'jamais':'auto'),()=>{ sau.pad=sau.pad<0?1:sau.pad===1?0:-1; enregistrer(); reglages(); },'s'],
    ['🛡️ Mode doux : '+(sau.facile?'activé':'normal'),()=>{ sau.facile=!sau.facile; enregistrer(); reglages(); },'s'],
    ['◇ Sans pièges : '+(sau.sansPieges?'activé':'désactivé'),()=>{ sau.sansPieges=!sau.sansPieges; enregistrer(); reglages(); },'s'],
    ['Retour',titre,'s']
  ];
  menu('<h2>Réglages</h2><p class="sous">Le mode doux donne plus de vie et ralentit la consommation de la luciole. Sans pièges retire les pics, scies, chutes, feux, fléchettes et faux cadeaux, et annule les dégâts des fosses. Les ennemis et les boss restent présents. Musique : une bande-son chiptune 8-bit originale accompagne l’aventure, avec « Forever » de P-Square en alternative (bouton 🔊 pour couper/remettre le son).</p>',bts);
}
function choixNiveaux(){
  const totalScore=(sau.scores||[]).reduce((a,b)=>a+b,0);
  const carte=$('carte');
  if(carte) carte.classList.add('large');
  menuFinale=false;
  const c2=$('contenu-menu');
  c2.innerHTML=`<h2>Les quatorze chapitres</h2><p class="sous">Score total : ✦ ${totalScore} · Carnets : ${sau.pages.length}/5</p>`;
  [[1,'Tome I · Le Tigre Blanc'],[2,'Tome II · L’Effaceur des Noms']].forEach(([tome,titreTome])=>{
    const h=document.createElement('h3');
    h.className='tome-titre';
    h.textContent=titreTome;
    c2.appendChild(h);
    const grille=document.createElement('div');
    grille.className='grille-niveaux';
    NIVEAUX.forEach((d,i)=>{
      if((d.tome||1)!==tome) return;
      const ok=i<=sau.debloque;
      const btn=document.createElement('button');
      btn.type='button';
      btn.className='niveau-carte';
      btn.disabled=!ok;
      btn.innerHTML=`<span class="num">${ok?i+1:'🔒'}</span><div class="infos"><b>${d.nom}</b><small>${ok?d.quete:'Termine le chapitre précédent'}</small></div><span class="etoiles">${'★'.repeat(sau.etoiles[i]||0)}${'☆'.repeat(3-(sau.etoiles[i]||0))}</span>`;
      if(ok) btn.onclick=()=>{ audioPrendre(); bip(520,.08,'triangle',.04); presenter(i); };
      grille.appendChild(btn);
    });
    c2.appendChild(grille);
  });
  const g=document.createElement('div'); g.className='boutons';
  g.appendChild(bouton('Retour',titre,'s'));
  c2.appendChild(g);
  $('menu').hidden=false; $('hud').hidden=true; $('haut').hidden=true; $('pad').hidden=true; $('journal').hidden=true; $('boutique').hidden=true;
  ecran='menu';
}
function presenter(i){
  charger(i);
  const d=NIVEAUX[i];
  const tome=d.tome||1;
  const demarrer=()=>{ interfaceJeu(); if(i===0) toast('F : frappe · ↓ + F en l’air : rebond plongeant','bonus'); };
  menu(`<p class="sous">Chapitre ${i+1} sur ${NIVEAUX.length} · ${tome===2?'Tome II · Acte '+d.acte:'Tome I'}</p><h1>${d.nom}</h1><p>🎯 ${d.quete}</p>${d.noir?'<p class="sous">🌑 Salles sombres : la luciole n’éclaire pas plus de 10 secondes. Allume les lanternes, ou invoque le Tigre.</p>':''}<p class="sous">Missions bonus : ${d.missions.map(m=>m[0]).join(' · ')}</p>`,[['C’est parti !',demarrer],['Retour',titre,'s']]);
}
function pause(){
  if(ecran!=='jeu') return;
  toucheClavierReset();
  menu('<h2>Pause</h2><p class="sous">'+NIVEAUX[niv].nom+'</p>',[
    ['Reprendre',interfaceJeu],
    ['🐯 Cheat : boss Tigre Blanc (niveau 4)',cheatBossTigre,'s'],
    ['🧽 Cheat : boss Gomme-Censeure (niveau 6)',()=>cheatBoss('gomme-censeure'),'s'],
    ['✏️ Cheat : boss Correcteur (niveau 10)',()=>cheatBoss('correcteur'),'s'],
    ['🖋️ Cheat : boss Effaceur (niveau 13)',cheatBossEffaceur,'s'],
    ['📜 Journal des quêtes',()=>ouvrirJournal(false),'s'],
    ['🏪 Boutique (◇ '+sau.pieces+')',()=>ouvrirBoutique(false),'s'],
    ['Recommencer le niveau',()=>presenter(niv),'s'],
    ['Choisir un niveau',choixNiveaux,'s'],
    ['Menu principal',titre,'s']
  ]);
}
function cheatBoss(k){
  const niveau=NIVEAUX.findIndex(d=>d.boss===k);
  if(niveau<0) throw new Error('Boss introuvable : '+k);
  charger(niveau);
  const b=L.boss,porte=(L.d.long-15)*T;
  L.trema=L.total;
  L.ferme=true;
  b.actif=true;
  b.t=1.5;
  P.x=P.sur=porte+(k==='tigre'?130:100);
  P.y=SOL-P.h;
  P.vx=P.vy=0;
  P.sol=true;
  P.dir=1;
  P.pv=P.pvmax;
  P.inv=1.5;
  P.lum=P.lumMax;
  P.allume=true;
  L.drapeaux.forEach(f=>{ if(f.x<=P.x) f.pris=true; });
  $('toasts').innerHTML='';
  cam=porte;
  majHud(true);
  interfaceJeu();
}
const cheatBossTigre=()=>cheatBoss('tigre');
const cheatBossEffaceur=()=>cheatBoss('effaceur');
function perdu(){
  ecran='perdu'; P.pv=0; bip(300,.8,'sawtooth',.1,50); secouer(.4);
  menu('<h2>Perdu !</h2><p>Le Tigre rigole : « anais, anais... »</p>',[
    ['Reprendre au dernier drapeau',()=>{
      if(L.boss&&L.boss.actif){
        const t=L.trema,o=L.objets,f=L.drapeaux,la=L.lanternes,le=L.leviers,cp=P.cp,es=L.etoilePris,mu=L.murs,so=L.socles,ac=L.accents,pp=L.pagesPris,tj=L.tigreJauge,lt=L.leviersActifs,ll=L.lanternesAllumees;
        charger(niv,cp);
        L.trema=t; L.objets=o; L.drapeaux=f; L.lanternes=la; L.leviers=le; L.etoilePris=es;
        L.murs=mu; L.socles=so; L.accents=ac; L.pagesPris=pp; L.tigreJauge=tj;
        L.leviersActifs=lt; L.lanternesAllumees=ll;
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
  const pot=d.tome===2
    ?d.missions.every(m=>missionProgres(m[2])>=1)
    :(L.etoilePris&&(L.lanternes.length?L.lanternesAllumees===L.lanternes.length:true)&&(L.leviers.length?L.leviersActifs===L.leviers.length:true));
  if(pot) et++;
  et=Math.min(3,et);
  sau.scores[niv]=Math.max(sau.scores[niv]||0,score);
  sau.etoiles[niv]=Math.max(sau.etoiles[niv]||0,et);
  gagnePieces(100+et*50);
  if(niv<NIVEAUX.length-1){
    sau.debloque=Math.max(sau.debloque,niv+1); enregistrer();
    const suivant=niv+1;
    let label='▶ Niveau suivant',action=()=>presenter(suivant);
    if(niv===3){ label='▶ Commencer le Tome II'; action=()=>cine(SUITE_INTRO,()=>presenter(suivant)); }
    else if(niv===7){ label='▶ Fin de l’Acte I'; action=()=>cine(FIN_ACTE1,()=>presenter(suivant)); }
    else if(niv===9){ label='▶ Fin de l’Acte II'; action=()=>cine(FIN_ACTE2,()=>presenter(suivant)); }
    menu(`<h1>${'★'.repeat(et)}${'☆'.repeat(3-et)}</h1><h2>Niveau réussi !</h2><p>Score : ${score}</p><p class="sous">${d.nom} terminé · ${et} mission${et>1?'s':''} bonus réussie${et>1?'s':''}</p>`,
      [[label,action],['Rejouer',()=>presenter(niv),'s'],['Menu principal',titre,'s']]);
  } else {
    enregistrer();
    cine(FIN_TOME2,()=>menu('<h1>ANAÏS</h1><h2>Tome II terminé 👑</h2><canvas id="illustration-tigre-fin" class="illustration-tigre-fin" role="img" aria-label="Le Tigre Blanc"></canvas><h2>Joyeux Noël ANAÏS</h2><p>Le vrai coupable a retrouvé un nom : INCONNU.<br>Score final : ★ '+score+'</p><p class="sous">À suivre : Tome III — Les Mots Volés. 💛</p>',[['Rejouer',titre]],true));
  }
}

function presse(k,v){
  if(v&&!K[k]){
    if(k==='s') sautNeuf=true;
    if(k==='l') lumNeuf=true;
    if(k==='dash') dashNeuf=true;
    if(k==='tigre') tigreNeuf=true;
    if(k==='attaque') attaqueNeuf=true;
  }
  K[k]=v;
}
document.querySelectorAll('#pad button').forEach(b=>{
  const k=b.dataset.k;
  b.addEventListener('pointerdown',e=>{
    e.preventDefault(); audioPrendre();
    try{ b.setPointerCapture(e.pointerId); }catch(_){}
    padPointers.set(e.pointerId,{b,k});
    padComptes[k]=(padComptes[k]||0)+1;
    b.classList.add('on'); presse(k,true);
  });
  ['pointerup','pointercancel','lostpointercapture'].forEach(n=>b.addEventListener(n,e=>{
    const p=padPointers.get(e.pointerId);
    if(!p||p.b!==b) return;
    padPointers.delete(e.pointerId);
    if(--padComptes[k]<=0){ padComptes[k]=0; b.classList.remove('on'); presse(k,false); }
  }));
});
const TOUCHES={ArrowLeft:'g',KeyA:'g',ArrowRight:'d',KeyD:'d',ArrowUp:'s',Space:'s',KeyW:'s',ArrowDown:'bas',KeyS:'bas',KeyL:'l',KeyE:'l',ShiftLeft:'dash',ShiftRight:'dash',KeyK:'dash',KeyX:'dash',KeyT:'tigre',KeyC:'tigre',KeyF:'attaque',KeyJ:'attaque'};
window.addEventListener('keydown',e=>{
  audioPrendre();
  if(ecran==='cine'&&(e.code==='Space'||e.code==='Enter')){ e.preventDefault(); finCine(); return; }
  if(e.code==='Escape'){
    if(ecran==='jeu') pause();
    else if(ecran==='journal'){ $('journal').hidden=true; $('boutique').hidden=true; interfaceJeu(); }
    else if(ecran==='boutique'){ fermerBoutique(); }
    else if(ecran==='menu'&&L) pause();
    return;
  }
  if(ecran==='jeu'&&TOUCHES[e.code]){ e.preventDefault(); presse(TOUCHES[e.code],true); }
});
window.addEventListener('keyup',e=>{ if(TOUCHES[e.code]) presse(TOUCHES[e.code],false); });
document.addEventListener('pointerdown',()=>{ audioPrendre(); if(ecran==='cine') finCine(); });
$('passer').onclick=()=>{ audioPrendre(); finCine(); };
$('b-pause').onclick=pause;
$('b-son').onclick=()=>{ sau.son=!sau.son; muet=!sau.son; enregistrer(); appliquerMusiqueBg(); $('b-son').textContent=muet?'∅':'♫'; $('b-son').classList.toggle('éteint',muet); if(!muet){ audioPrendre(); bip(660,.15,'sine',.05); } };
$('b-secousse').onclick=()=>{ sau.secousse=!sau.secousse; enregistrer(); $('b-secousse').classList.toggle('éteint',!sau.secousse); };
$('b-quetes').onclick=()=>{ if(ecran!=='jeu') return; ongletJ='quetes'; ouvrirJournal(false); };
$('b-fermer-journal').onclick=()=>{ $('journal').hidden=true; $('boutique').hidden=true; if(journalRetour==='titre') titre(); else interfaceJeu(); };
$('b-boutique').onclick=()=>{ if(ecran!=='jeu') return; ouvrirBoutique(false); };
$('b-fermer-boutique').onclick=fermerBoutique;
$('b-son').textContent=muet?'∅':'♫';
$('b-son').classList.toggle('éteint',muet);
$('b-secousse').classList.toggle('éteint',!sau.secousse);

tactile=('ontouchstart' in window)||(window.matchMedia&&window.matchMedia('(pointer: coarse)').matches);
window.addEventListener('pointerdown',()=>{ audioPrendre(); },{once:true});
document.addEventListener('visibilitychange',()=>{ if(document.hidden&&ecran==='jeu') pause(); });

function gamepad(){
  const ps=navigator.getGamepads?navigator.getGamepads():[];
  const p=ps&&ps[0];
  if(!p||ecran!=='jeu') return;
  const ax=p.axes[0]||0;
  presse('g',ax<-.3||!!p.buttons[14]?.pressed);
  presse('d',ax>.3||!!p.buttons[15]?.pressed);
  presse('bas',(p.axes[1]||0)>.45||!!p.buttons[13]?.pressed);
  presse('s',!!p.buttons[0]?.pressed);
  presse('dash',!!p.buttons[1]?.pressed||!!p.buttons[5]?.pressed);
  presse('l',!!p.buttons[2]?.pressed||!!p.buttons[3]?.pressed);
  presse('tigre',!!p.buttons[4]?.pressed||!!p.buttons[7]?.pressed);
  presse('attaque',!!p.buttons[6]?.pressed);
}

function boucle(t){
  const dt=Math.min(.033,(t-der)/1000||0); der=t;
  hudT-=dt;
  majDuck(dt);
  appliquerMusiqueBg();
  if(ecran!=='pause'&&ecran!=='menu') temps+=dt;
  if(ecran==='cine'){
    scT+=dt;
    if(scT>=(scenes[sc]?.d||3)) avancerCine();
  }
  if(ecran==='jeu'){
    gamepad();
    if(gel>0) gel-=dt;
    else maj(dt);
  }
  if(ecran==='boutique') majApercuBoutique();
  fxAberration=Math.max(0,fxAberration-dt*1.9);
  fxFlash=Math.max(0,fxFlash-dt*3.2);
  const rageCible=(ecran==='jeu'&&L?.boss?.actif&&!L.boss.mort&&L.boss.pv<=L.boss.max/2)?(.32+.12*Math.sin(temps*6)):0;
  fxRage+=(rageCible-fxRage)*Math.min(1,dt*3);
  ondesChoc.forEach(o=>o.t+=dt);
  ondesChoc=ondesChoc.filter(o=>o.t<.45);
  secousse=Math.max(0,secousse-dt*1.8);
  const trauma=secousse*secousse;
  secX=trauma?(Math.random()-.5)*18*trauma:0;
  secY=trauma?(Math.random()-.5)*13*trauma:0;
  ptrX+=(ptrTX-ptrX)*Math.min(1,dt*4.5);
  ptrY+=(ptrTY-ptrY)*Math.min(1,dt*4.5);
  if(ecran==='cine') dessinCine();
  else if(L&&ecran!=='titre'&&ecran!=='menu'&&ecran!=='fin') dessinJeu();
  else {
    X.setTransform(1,0,0,1,0,0);
    X.clearRect(0,0,C.width,C.height);
    X.setTransform(S*dpr,0,0,S*dpr,secX*S*dpr,(OY+secY)*S*dpr);
    Rendu.dessinerMenu(X,{largeur:VW,hauteur:VH,oy:OY,temps,ptrX,ptrY,arme:sau.equipe,skin:sau.skin});
  }
  if(ecran==='menu'&&menuFinale) dessinerTigreFinal();
  if(postFX&&postFX.actif){
    const sh=ondesChoc.length?ondesChoc[ondesChoc.length-1]:null;
    const shock=sh?{x:(sh.x-cam)/VW,y:1-(sh.y+OY)/VH,r:sh.t*2.4,amp:sh.amp*(1-sh.t/.45)}:null;
    if(!postFX.rendre({temps,aberration:fxAberration,flash:fxFlash,rage:fxRage,vignette:(ecran==='jeu'||ecran==='cine')?.7:.5,shock})){
      postFX.actif=false; FX.hidden=true;
    }
  }
  requestAnimationFrame(boucle);
}
taille();
postFX=creerPostFX(C,FX);
FX.hidden=!(postFX&&postFX.actif);
$('charge-barre').style.width='100%';
$('charge-texte').textContent='Les illustrations prennent vie…';
$('chargement').hidden=true;
bgAudio=new Audio(MUSIQUES.chiptune); bgAudio.loop=true; bgAudio.preload='auto'; bgAudio.volume=.6; appliquerMusiqueBg();
cine(INTRO,titre);
requestAnimationFrame(boucle);
})();
