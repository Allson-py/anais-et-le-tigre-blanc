import { Rendu2D, calculerVue } from './renderer2d.js';

(() => {
'use strict';
const $=id=>document.getElementById(id);
const Rendu=new Rendu2D();
const C=$('jeu'), X=C.getContext('2d');
const nuit=document.createElement('canvas'), N=nuit.getContext('2d');
const T=32, SOL=320, J='#ffd21f';
let W=0,H=0,S=1,VW=640,VH=360,OY=0,dpr=1,secX=0,secY=0;
let tactile=false;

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
    if(bgAudio&&bgAudio.paused&&sau.musiquePerso) appliquerMusiqueBg();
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
let bgAudio=null,bgObjUrl=null,bgNom='';
function idbMusique(mode,valeur){
  return new Promise((res,rej)=>{
    try{
      const rq=indexedDB.open('anais-musique',1);
      rq.onupgradeneeded=()=>{ rq.result.createObjectStore('fichiers'); };
      rq.onerror=()=>rej(rq.error);
      rq.onsuccess=()=>{
        const db=rq.result,tx=db.transaction('fichiers',mode==='get'?'readonly':'readwrite'),st=tx.objectStore('fichiers');
        const r=mode==='get'?st.get('bg'):st.put(valeur,'bg');
        r.onsuccess=()=>{ res(r.result); db.close(); };
        r.onerror=()=>{ rej(r.error); db.close(); };
      };
    }catch(e){ rej(e); }
  });
}
function appliquerMusiqueBg(){
  if(!bgAudio||!sau.musiquePerso) return;
  if(!sau.son||muet){ bgAudio.pause(); return; }
  bgAudio.play().catch(()=>{});
}
function creerBg(src,nom){
  if(bgAudio){ bgAudio.pause(); }
  bgAudio=new Audio(src); bgAudio.loop=true; bgAudio.preload='auto'; bgAudio.volume=.55;
  bgAudio.addEventListener('error',()=>{ toast('🎵 Lecture impossible de ce fichier audio','malus'); });
  bgNom=nom||'Musique MP3';
  appliquerMusiqueBg();
  if(ecran==='menu'&&!$('menu').hidden&&$('contenu-menu').querySelector('h2')?.textContent==='Réglages') reglages();
}
async function chargerMusiqueLocale(){
  try{
    const blob=await idbMusique('get');
    if(blob instanceof Blob){
      if(bgObjUrl) URL.revokeObjectURL(bgObjUrl);
      bgObjUrl=URL.createObjectURL(blob);
      creerBg(bgObjUrl,localStorage.getItem('anais-musique-nom')||'MP3 perso');
      return true;
    }
  }catch(e){}
  try{
    const r=await fetch('assets/musiques/forever.mp3',{method:'HEAD'});
    if(r.ok){ creerBg('assets/musiques/forever.mp3','Forever'); return true; }
  }catch(e){}
  return false;
}
function importerMusique(){
  const inp=$('input-musique');
  inp.value='';
  inp.click();
}
$('input-musique').addEventListener('change',async()=>{
  const f=$('input-musique').files&&$('input-musique').files[0];
  if(!f) return;
  try{ await idbMusique('put',f); }catch(e){}
  try{ localStorage.setItem('anais-musique-nom',f.name); }catch(e){}
  if(bgObjUrl) URL.revokeObjectURL(bgObjUrl);
  bgObjUrl=URL.createObjectURL(f);
  sau.musiquePerso=true; enregistrer();
  creerBg(bgObjUrl,f.name);
  toast('🎵 Musique de fond : '+f.name,'bonus');
  if(ecran==='menu') reglages();
});
async function basculerMusiquePerso(){
  sau.musiquePerso=!sau.musiquePerso;
  enregistrer();
  if(sau.musiquePerso){
    if(!bgAudio){
      const ok=await chargerMusiqueLocale();
      if(!ok){ sau.musiquePerso=false; enregistrer(); toast('🎵 Ajoute un MP3 via « Importer un MP3 » ou assets/musiques/forever.mp3','malus'); }
    } else appliquerMusiqueBg();
  } else if(bgAudio) bgAudio.pause();
  if(ecran==='menu') reglages();
}

function musique(dt){
  if(muet||!ac||ecran!=='jeu'||sau.musiquePerso) return;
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
  objets:[['accent',24,6,'¨'],['accent',52,6,'´'],['t',10,9],['t',48,9],['t',76,9],['t',96,9],['pollen',12,9],['pollen',46,9],['pollen',76,9],['coeur',58,6],['plume',84,9],['etoile',104,6]],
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
  nom:'Le Cœur de l’Encre',quete:'Affronte l’Effaceur au cœur du Livre',long:105,noir:true,tome:2,acte:3,theme:'encre',
  ciel:['#13111f','#010104'],sols:[[0,16],[20,40],[44,70],[74,105]],
  p:[[16,9,4],[40,9,4],[70,9,4],[28,7,3],[56,7,3],[88,8,3]],
  murs:[[50,6,2,4,'tigre'],[78,6,2,4,'tigre']],pics:[[26,2],[60,2]],scies:[],chutes:[],feux:[30,64],
  dards:[[52,6,1,1.8,'e1'],[80,6,-1,1.8,'e2']],leviers:[[46,9,'e1'],[74,9,'e2']],portes:[[48,'e1',4],[76,'e2',4]],
  lanternes:[[10,9],[44,9],[76,9]],ennemis:[[24,38],[52,68]],
  objets:[['t',10,9],['t',46,9],['t',72,9],['t',96,9],['pollen',10,9],['pollen',44,9],['pollen',76,9],['coeur',56,6],['bouclier',86,9],['etoile',102,6]],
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
  {id:'craie',cat:'armes',nom:'Craie d’or',prix:0,max:1,desc:'L’arme d’origine : écrase les inconscients en sautant.'},
  {id:'pinceau',cat:'armes',nom:'Pinceau d’encre',prix:120,max:1,desc:'Touche F / ⚔ : lance un trait d’encre qui étourdit et blesse les boss.'},
  {id:'gomme',cat:'armes',nom:'Gomme effaceuse',prix:220,max:1,desc:'Efface les projectiles autour de toi et dissipe les ennemis proches.'},
  {id:'plume',cat:'armes',nom:'Plume de corbeau',prix:320,max:1,desc:'Maintiens Saut en l’air pour piquer et écraser tout sur ton passage.'},
  {id:'lyre',cat:'armes',nom:'Lyre des Noms',prix:500,max:1,desc:'Tigre plus long, recharge rapide · pièces doublées sur les boss.'},
  {id:'vie',cat:'pouvoirs',nom:'Cœur de cire',prix:150,max:3,desc:'+25 vie maximum par niveau (jusqu’à 3).'},
  {id:'luciole',cat:'pouvoirs',nom:'Bocal à lucioles',prix:120,max:3,desc:'+4 s d’éclairage par niveau (jusqu’à 3).'},
  {id:'collier',cat:'pouvoirs',nom:'Collier du Tigre',prix:200,max:2,desc:'+4 s de jauge et +1 s d’invocation par niveau.'},
  {id:'aimant',cat:'pouvoirs',nom:'Aimant d’or',prix:180,max:1,desc:'Attire pièces et trémas en permanence.'},
  {id:'bouclier',cat:'pouvoirs',nom:'Écu d’encre',prix:250,max:1,desc:'Un bouclier au début de chaque niveau et à chaque drapeau.'},
  {id:'bonus-pieces',cat:'bonus',nom:'Bourse dorée',prix:90,max:1,desc:'+50 % de pièces partout.'},
  {id:'bonus-score',cat:'bonus',nom:'Étoile filante',prix:110,max:1,desc:'+25 % de score partout.'},
  {id:'bonus-trema',cat:'bonus',nom:'Tréma guide',prix:140,max:1,desc:'Chaque tréma rapporte le double de pièces.'},
  {id:'bonus-reprise',cat:'bonus',nom:'Fil d’Ariane',prix:160,max:1,desc:'Drapeau automatique à 30 % et 60 % du niveau.'}
];
const SAUVE_CLE='anais-save-v3',SAUVE_ANCIENNE='anais-save-v2';
let sau={
  debloque:0,scores:[],etoiles:[],pages:[],pieces:0,achats:['craie'],equipe:'craie',niv:{},musiquePerso:true,
  son:true,secousse:true,pad:-1,facile:false,sansPieges:false
};
try{
  const o=JSON.parse(localStorage.getItem(SAUVE_CLE)||'null')||JSON.parse(localStorage.getItem(SAUVE_ANCIENNE)||'null');
  if(o&&typeof o==='object') sau={...sau,...o};
}catch(e){}
sau.scores=Array.from({length:NIVEAUX.length},(_,i)=>Number(sau.scores?.[i])||0);
sau.etoiles=Array.from({length:NIVEAUX.length},(_,i)=>Number(sau.etoiles?.[i])||0);
sau.pages=Array.isArray(sau.pages)?sau.pages.filter(p=>Number.isInteger(p)&&p>=0&&p<5):[];
sau.pieces=Math.max(0,Number(sau.pieces)||0);
sau.achats=Array.isArray(sau.achats)?[...new Set(['craie',...sau.achats.filter(id=>BOUTIQUE.some(b=>b.id===id))])]:['craie'];
sau.niv=sau.niv&&typeof sau.niv==='object'?sau.niv:{};
for(const b of BOUTIQUE) if(b.max>1) sau.niv[b.id]=Math.min(b.max,Math.max(0,Number(sau.niv[b.id])||0));
if(!sau.achats.includes(sau.equipe)) sau.equipe='craie';
sau.debloque=Math.min(NIVEAUX.length-1,Math.max(0,Number(sau.debloque)||0));
const enregistrer=()=>{ try{ localStorage.setItem(SAUVE_CLE,JSON.stringify(sau)); }catch(e){} };
try{ if(!localStorage.getItem(SAUVE_CLE)) enregistrer(); }catch(e){}
muet=!sau.son;
const possede=id=>sau.achats.includes(id);
const prixItem=b=>b.prix+(b.max>1?(sau.niv[b.id]||0)*Math.round(b.prix*.5):0);
function gagnePieces(n,x,y){
  let v=Math.max(0,Math.round(n*(possede('bonus-pieces')?1.5:1)));
  if(v>0){ sau.pieces+=v; enregistrer(); if(x!==undefined) point('+'+v+' ◇',x,y,'#ffd21f'); }
  return v;
}

let ecran='intro',niv=0,L=null,P=null,cam=0,temps=0,score=0,parts=[],textes=[],flashes=[],secousse=0,gel=0,menuFinale=false;
const K={g:false,d:false,s:false,l:false,dash:false,tigre:false,attaque:false};
let sautNeuf=false,lumNeuf=false,dashNeuf=false,tigreNeuf=false,attaqueNeuf=false,der=0,hudT=0,combo=0,comboT=0;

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
    accents:[],pagesPris:0,tigreMax:10+4*(sau.niv.collier||0),tigreJauge:10+4*(sau.niv.collier||0),
    tigreDuree:2.5+(sau.niv.collier||0)+(sau.equipe==='lyre'?1.25:0),
    tigreRecharge:sau.equipe==='lyre'?1.8:1,tigreT:0,piecesRamassees:0,cpAuto:{},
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
  const pvmax=(sau.facile?130:100)+25*(sau.niv.vie||0),lumMax=10+4*(sau.niv.luciole||0);
  P={x:40,y:SOL-40,w:18,h:38,vx:0,vy:0,sol:null,dir:1,pv:pvmax,pvmax,
    inv:0,plume:0,bouclier:possede('bouclier'),encre:0,inverse:0,vitesse:0,aimant:0,lum:lumMax,lumMax,allume:false,
    double:false,coyote:0,tampon:0,dash:0,dashCD:0,attaqueCD:0,plonge:false,images:[],pas:0,atterri:0};
  if(cpX){ P.x=P.sur=cpX; P.y=SOL-60; cam=Math.max(0,cpX-VW*.4); }
  else { P.sur=40; cam=0; }
  parts=[]; textes=[]; flashes=[]; combo=0; comboT=0;
  majHud(true);
  if(d.tome===2&&i===4) setTimeout(()=>{ if(ecran==='jeu'&&niv===i) toast('🐯 Touche T pour invoquer le Tigre Blanc !'); },900);
}

function dire(t,x=P.x,y=P.y-22){ textes.push({t,x,y,v:1.8}); }
function toast(t,cls=''){ const e=document.createElement('div'); e.className='toast '+cls; e.textContent=t; $('toasts').appendChild(e); setTimeout(()=>e.remove(),2800); }
function eclat(x,y,col,n=14,vit=1){ for(let i=0;i<n;i++){ const a=Math.random()*7,v=rand(40,150)*vit; parts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-55,v:rand(.45,.9),col,r:rand(2,4)}); } }
function poussiere(x,y,n=5){ for(let i=0;i<n;i++) parts.push({x,y,vx:rand(-60,60),vy:rand(-45,-10),v:rand(.25,.5),col:'#ffffff55',r:rand(2,4)}); }
function secouer(f){ if(sau.secousse) secousse=Math.max(secousse,f); }
function point(lbl,x,y,col=J){ textes.push({t:lbl,x,y,v:1.2,col}); }
function ajouteScore(n){ const v=Math.round(n*(possede('bonus-score')?1.25:1)); score+=v; combo=n>=100?combo+1:combo; comboT=2.5; }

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
  if(P.attaqueCD>0) P.attaqueCD-=dt;
  if(attaqueNeuf){
    attaqueNeuf=false;
    if(sau.equipe==='pinceau'&&P.attaqueCD<=0){
      P.attaqueCD=1.1;
      L.proj.push({x:P.x+9+P.dir*18,y:P.y+19,vx:P.dir*440,vy:0,m:'—',arme:true});
      bip(520,.14,'triangle',.05,240); eclat(P.x+9+P.dir*18,P.y+19,'#b9d8e2',8,.6);
    } else if(sau.equipe==='gomme'&&P.attaqueCD<=0){
      P.attaqueCD=1.6;
      L.proj=L.proj.filter(q=>Math.abs(q.x-(P.x+9))>180);
      L.ennemis.forEach(e=>{
        if(e.mort||Math.abs(e.x+22-(P.x+9))>95||Math.abs(e.y-P.y)>65) return;
        e.mort=true; ajouteScore(150); gagnePieces(25,e.x+22,e.y-12); eclat(e.x+22,e.y,'#e8e4dc',18); point('EFFACÉ !',e.x,e.y-8);
      });
      eclat(P.x+9,P.y+19,'#e8e4dc',26,1.1); bip(300,.2,'sine',.06,120); secouer(.15);
    }
  }
  if(sau.equipe==='gomme') L.proj=L.proj.filter(q=>!(Math.hypot(q.x-(P.x+9),q.y-(P.y+19))<58));
  P.plonge=sau.equipe==='plume'&&!P.sol&&K.s&&P.vy>60;
  if(tigreNeuf){
    tigreNeuf=false;
    if(L.tigreT<=0&&L.tigreJauge>=3){
      L.tigreT=L.tigreDuree; L.tigreJauge=Math.max(0,L.tigreJauge-3);
      eclat(P.x+9,P.y+19,'#f3e5c4',28,1.2); bip(280,.3,'sawtooth',.07,620); secouer(.2);
      toast('🐯 Tigre Blanc invoqué !','bonus'); dire('Je suis là, Anaïs !',P.x-20,P.y-26);
    } else { dire('Le Tigre reprend son souffle...'); toast('🐯 Tigre en attente','malus'); }
  }
  if(L.tigreT>0){
    L.tigreT-=dt;
    L.tigreJauge=Math.min(L.tigreMax,L.tigreJauge+dt*.9*L.tigreRecharge);
    L.murs.forEach(m=>{
      if(m.brise||!touche(P,m.x-80,m.y-20,m.w+160,m.h+40)) return;
      m.brise=true; eclat(m.x+m.w/2,m.y+m.h/2,'#c9a8e8',30,1.2); ajouteScore(250); gagnePieces(40,m.x+m.w/2,m.y);
      toast('💥 Mur d’encre brisé !','bonus'); secouer(.25); bip(140,.25,'sawtooth',.07,70);
    });
    L.ennemis.forEach(e=>{
      if(e.mort||Math.abs(e.x+22-(P.x-P.dir*30))>95||Math.abs(e.y-P.y)>75) return;
      e.mort=true; ajouteScore(150); gagnePieces(25,e.x+22,e.y-8); eclat(e.x+22,e.y,J,18); point('EFFACÉ !',e.x,e.y-8);
    });
    L.proj=L.proj.filter(q=>!(Math.abs(q.x-(P.x-P.dir*30))<65&&Math.abs(q.y-(P.y+19))<65));
    if(L.boss&&L.boss.actif&&!L.boss.mort&&L.boss.etat!=='sonne'&&Math.abs(L.boss.x-(P.x-P.dir*30))<95){
      L.boss.etat='sonne'; L.boss.t=1.4; L.boss.vx=0; secouer(.3);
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
    const prog=P.x/(d.long*T);
    [0.3,0.6].forEach((p,k)=>{ if(prog>=p&&!L.cpAuto[k]){ L.cpAuto[k]=1; P.sur=P.x; P.bouclier=possede('bouclier'); toast('🧵 Fil d’Ariane : chemin marqué','bonus'); } });
  }

  L.lanternes.forEach(a=>{
    if(!a.allume&&P.allume&&Math.hypot(P.x+9-a.x,P.y+19-a.y)<46){
      a.allume=true; L.lanternesAllumees++; ajouteScore(300); gagnePieces(30,a.x,a.y-14);
      eclat(a.x,a.y,J,26,1.2); bip(660,.35,'sine',.07,1320);
      toast('🏮 Lanterne allumée (+300)','bonus');
    }
  });
  L.leviers.forEach(v=>{
    if(!v.actif&&Math.abs(P.x+9-v.x)<26&&Math.abs(P.y+19-v.y)<44){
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
    if(touche(P,e.x,e.y,44,22)){
      if((P.vy>60||P.plonge)&&P.y+P.h<e.y+18){
        e.mort=true; P.vy=-440; P.double=true; ajouteScore(100+combo*20); gagnePieces(25,e.x+22,e.y-8);
        eclat(e.x+22,e.y,J,18); point('INCONSCIENT !',e.x,e.y-8);
        bip(200,.15,'square',.07,500); secouer(.15);
      } else blesser(15,true);
    }
  });
  L.objets.forEach(o=>{
    if(o.pris) return;
    let ox=o.x,oy=o.y+Math.sin(temps*3+o.phase)*4;
    if((o.k==='t'||o.k==='c'||o.k==='etoile'||o.k==='accent'||o.k==='page'||o.k==='piece')&&(P.aimant>0||possede('aimant'))){
      const dd=Math.hypot(P.x+9-ox,P.y+19-oy);
      if(dd<(possede('aimant')?150:160)){ ox+=(P.x+9-ox)*.12; oy+=(P.y+19-oy)*.12; }
    }
    if(Math.hypot(P.x+9-ox,P.y+19-oy)<20||touche(P,ox-12,oy-12,24,24)){
      o.pris=true;
      const malus=o.k==='piege'||o.k==='encre'||o.k==='inverse';
      eclat(ox,oy,o.k==='piece'?'#ffd21f':malus?'#888':J,16); bip(700,.15,'triangle',.08,1300);
      if(o.k==='piece'){ L.piecesRamassees++; gagnePieces(10,ox,oy-8); }
      else if(o.k==='t'){ L.trema++; ajouteScore(500); gagnePieces(possede('bonus-trema')?100:50,ox,oy-10); dire('Tréma '+L.trema+'/'+L.total+' !'); toast('¨ Tréma '+L.trema+'/'+L.total,'bonus'); }
      else if(o.k==='c'){ ajouteScore(200); gagnePieces(15,ox,oy); point('+200',ox,oy); }
      else if(o.k==='etoile'){ L.etoilePris=true; ajouteScore(1000); gagnePieces(200,ox,oy-10); eclat(ox,oy,'#fff',36,1.4); toast('⭐ Étoile secrète ! (+1000)','bonus'); bip(900,.4,'sine',.07,1600); }
      else if(o.k==='coeur'){ P.pv=Math.min(P.pvmax,P.pv+35); dire('+ vie'); toast('❤ +35 vie','bonus'); }
      else if(o.k==='plume'){ P.plume=20; toast('🪶 Double saut 20 s','bonus'); }
      else if(o.k==='bouclier'){ P.bouclier=true; toast('🛡️ Bouclier','bonus'); }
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
      if(possede('bouclier')) P.bouclier=true;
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

function blesserBoss(b,vers){
  b.pv--; b.blesse=1; ajouteScore(300); gagnePieces(sau.equipe==='lyre'?60:35,b.x+b.w/2,b.y); secouer(.35); gel=.06;
  eclat(b.x+b.w/2,b.y,J,28,1.3); point('INCONSCIENT !',b.x,b.y-10);
  bip(150,.3,'square',.1,600);
  if(b.pv<=0){
    b.mort=true; L.proj=[]; L.gagne=true; ajouteScore(2000); gagnePieces(sau.equipe==='lyre'?300:150,b.x+b.w/2,b.y+20);
    eclat(b.x+b.w/2,b.y+20,'#fff',70,1.6); secouer(.5);
    toast(b.k==='effaceur'?'🖋️ « Mon nom… »':'✨ Corrigé !','bonus');
    setTimeout(()=>{ if(ecran==='jeu') gagne(); },1200);
  } else {
    if(b.k==='effaceur'&&b.phase===1&&b.pv<=b.max/2){
      b.phase=2; b.t=.6; secouer(.4); eclat(b.x+b.w/2,b.y+30,'#a77de0',44,1.4);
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
      if(L.trema<L.total){ P.x=g+60; if(!textes.length) dire('Il manque des trémas !'); return; }
      b.actif=true; L.ferme=true; secouer(.35);
      toast(BOSS_CFG[b.k]?.phrase||'🧽 La Gomme veut tout effacer !','malus');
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
       const mot=b.k==='tigre'?'anais':b.k==='correcteur'?'✕':b.k==='effaceur'?(b.phase===2?'—':'¨'):b.k==='gomme-censeure'?'·':'▰';
       for(let i=0;i<(rage?3:2);i++) L.proj.push({x:b.x+b.w/2,y:b.y+20,vx:vers*(150+i*55),vy:-220-i*60,m:mot});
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
    if(q.arme){
      if(touche({x:q.x-8,y:q.y-8,w:16,h:16},b.x,b.y,b.w,b.h)){
        q.fini=true;
        if(b.blesse<=0) blesserBoss(b,vers);
      }
      return;
    }
    if(touche(P,q.x-12,q.y-8,24,16)){
      blesser(14,true); q.fini=true;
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
  Rendu.dessinerJeu(X,{L,P,cam,temps,largeur:VW,hauteur:VH,oy:OY});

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

  if(P.allume&&Math.random()<.5) parts.push({x:P.x+9-P.dir*22,y:P.y-6,vx:rand(-12,12),vy:rand(-16,-4),v:.45,col:'#ffe966',r:1.5});
  L.proj.forEach(q=>ecrit(q.m,q.x-cam,q.y+5,q.onde?22:q.arme?18:15,q.arme?'#ffd21f':q.onde?J:'#fff'));
  parts.forEach(q=>{ X.globalAlpha=Math.min(1,q.v*2); rond(q.x-cam,q.y,q.r,q.col); });
  X.globalAlpha=1;
  textes.forEach(t=>ecrit(t.t,Math.max(90,Math.min(VW-90,t.x-cam)),Math.max(70,t.y),14,t.col||J));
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
    $('boss-nom').textContent={gomme:'LA GOMME',tigre:'TIGRE BLANC','gomme-censeure':'LA GOMME-CENSEURE',correcteur:'LE CORRECTEUR',effaceur:L.boss.phase===2?'INCONNU':'L’EFFACEUR'}[L.boss.k]||'LA GOMME';
    $('boss-remplissage').style.width=(L.boss.pv/L.boss.max*100)+'%';
  } else bb.hidden=true;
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
  else if(cle==='boss') v=L.boss&&L.boss.mort?1:0;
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
function acheter(id){
  const b=BOUTIQUE.find(x=>x.id===id);
  if(!b) return;
  const lvl=b.max>1?(sau.niv[b.id]||0):(possede(id)?1:0);
  if(lvl>=b.max){
    if(b.cat==='armes'){
      sau.equipe=id; enregistrer(); bip(660,.15,'sine',.05);
      toast('⚔ '+b.nom+' équipée','bonus'); boutique();
    }
    return;
  }
  const prix=prixItem(b);
  if(sau.pieces<prix){ toast('◇ Il manque '+(prix-sau.pieces)+' pièces','malus'); bip(180,.2,'sawtooth'); return; }
  sau.pieces-=prix;
  if(b.max>1){
    sau.niv[b.id]=(sau.niv[b.id]||0)+1;
    if(sau.niv[b.id]>=b.max) sau.achats.push(id);
  } else sau.achats.push(id);
  if(b.cat==='armes') sau.equipe=id;
  if(P){
    if(id==='vie'){ P.pvmax+=25; P.pv+=25; }
    if(id==='luciole'){ P.lumMax+=4; P.lum+=4; }
    if(id==='collier'){ L.tigreMax+=4; L.tigreJauge+=4; L.tigreDuree+=1; }
    if(id==='lyre'){ L.tigreDuree+=1.25; L.tigreRecharge=1.8; }
    if(id==='bouclier') P.bouclier=true;
  }
  enregistrer(); bip(880,.22,'triangle',.06,1320);
  toast('◇ '+b.nom+(b.max>1?' · niv. '+sau.niv[b.id]:' acquis !'),'bonus');
  boutique();
}
let ongletB='armes',boutiqueRetour='titre';
function boutique(){
  $('pieces-boutique').textContent='◇ '+sau.pieces+' pièces';
  document.querySelectorAll('#onglets-boutique button').forEach(b=>b.classList.toggle('actif',b.dataset.onglet===ongletB));
  const liste=BOUTIQUE.filter(b=>b.cat===ongletB);
  $('boutique-contenu').innerHTML=liste.map(b=>{
    const lvl=b.max>1?(sau.niv[b.id]||0):(possede(b.id)?1:0);
    const prix=prixItem(b);
    const equipe=sau.equipe===b.id;
    const max=lvl>=b.max;
    const act='max'+(equipe?' equipe':'');
    let etat;
    if(equipe) etat='Équipée ✓';
    else if(b.cat==='armes'&&max) etat='Équiper';
    else if(max) etat='Au maximum ✓';
    else etat='◇ '+prix;
    return `<div class="qbloc ${act}"><h3>${b.nom}${b.max>1?' <small>niv. '+lvl+'/'+b.max+'</small>':''}</h3><p>${b.desc}</p><button class="boutique-acheter" data-acheter="${b.id}" ${equipe||(max&&b.cat!=='armes')?'disabled':''}>${etat}</button></div>`;
  }).join('');
}
document.querySelectorAll('#onglets-boutique button').forEach(b=>{
  b.onclick=()=>{ ongletB=b.dataset.onglet; boutique(); bip(520,.08,'sine',.03); };
});
$('boutique-contenu').addEventListener('click',e=>{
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
  boite(x-w/2,58*echelle,w,h,'#151923'); boite(x-w/2+7*echelle,65*echelle,w-14*echelle,h-14*echelle,'#0b0d13');
  X.strokeStyle='#c8c7c0'; X.lineWidth=1.5*echelle; X.strokeRect(x-w/2+3*echelle,61*echelle,w-6*echelle,h-6*echelle);
  X.strokeStyle='#7f919d'; X.lineWidth=1*echelle;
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
    halo(ix,yy,22*echelle,'#a6ddec88'); rond(ix-7*echelle,yy,5*echelle,'#eaf7f5'); rond(ix+7*echelle,yy,5*echelle,'#eaf7f5');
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
function menu(contenu,boutons,finale=false){
  menuFinale=finale;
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
  $('pad').hidden=!(tactile||sau.pad===1);
  ecran='jeu';
}
function toucheClavierReset(){ K.g=K.d=K.s=K.l=K.dash=K.tigre=K.attaque=false; }
function titre(){
  $('cadre').hidden=false;
  const bts=[['▶ Nouvelle aventure',()=>{ score=0; cine(INTRO,()=>presenter(0)); }]];
  if(sau.debloque>0) bts.push(['Continuer · Niveau '+(sau.debloque+1),()=>presenter(sau.debloque),'s']);
  if(sau.debloque>=4) bts.push(['▶ Rejouer le Tome II',()=>cine(SUITE_INTRO,()=>presenter(4)),'s']);
  if(sau.pages.length) bts.push(['📖 Carnets ('+sau.pages.length+'/5)',()=>{ ongletJ='carnets'; ouvrirJournal(true); },'s']);
  bts.push(['🏪 Boutique (◇ '+sau.pieces+')',()=>ouvrirBoutique(true),'s']);
  bts.push(['◌ Revoir l’intro',()=>cine(INTRO,titre),'s']);
  bts.push(['⌖ Choisir un niveau',choixNiveaux,'s']);
  bts.push(['? Comment jouer',aide,'s']);
  bts.push(['⚙ Réglages',reglages,'s']);
  menu('<h1>Anaïs<br>et le Tigre Blanc</h1><p>Il a écrit ton prénom en minuscule, sans tréma.<br>Mais le vrai coupable rôde dans le Livre des Noms…</p><p class="credits">Tome I & Tome II · Illustrations 2D originales · pensé pour le mobile</p>',bts);
}
function aide(){
  menu('<h2>Comment jouer</h2><div class="basique"><div><b>◀ ▶ / A D</b><br>Courir et se faufiler</div><div><b>⤒ / Espace / W</b><br>Sauter (maintenir = plus haut)</div><div><b>💡 / L / E</b><br>Luciole : 10 s max, puis recharge</div><div><b>⚡ / Maj / K</b><br>Élan rapide pour franchir les pièges</div><div><b>Sauter sur les ennemis</b><br>Écrase les « inconscients » et les boss</div><div><b>🏮 & 🔓</b><br>Allume les lanternes et active les leviers</div><div><b>🐯 / T</b><br>Invoque le Tigre Blanc : brise les murs d’encre et repousse les gardes</div><div><b>F / ⚔</b><br>Utilise l’arme achetée en boutique (Pinceau, Gomme…)</div><div><b>¨ ´ ˆ & 📖</b><br>Ramasse les accents, pose-les sur les socles et retrouve les 5 carnets</div></div><p class="sous">Ramasse les pièces ◇ pour acheter armes, pouvoirs et bonus dans la boutique. Le papillon montre le prochain objectif. Clavier : Échap pour la pause.</p>',[['Retour',titre,'s']]);
}
function reglages(){
  const bts=[
    ['🔊 Son : '+(sau.son?'activé':'coupé'),()=>{ sau.son=!sau.son; muet=!sau.son; enregistrer(); appliquerMusiqueBg(); if(!muet){ audioPrendre(); bip(660,.15,'sine',.05); } reglages(); },'s'],
    ['🎵 Musique de fond : '+(sau.musiquePerso?(bgNom||'MP3'):'mélodie du jeu'),basculerMusiquePerso,'s'],
    ['📂 Importer un MP3 (ex. Forever)',importerMusique,'s'],
    ['📳 Secousse : '+(sau.secousse?'activée':'coupée'),()=>{ sau.secousse=!sau.secousse; enregistrer(); reglages(); },'s'],
    ['🎮 Pad tactile : '+(sau.pad===1?'toujours':sau.pad===0?'jamais':'auto'),()=>{ sau.pad=sau.pad<0?1:sau.pad===1?0:-1; enregistrer(); reglages(); },'s'],
    ['🛡️ Mode doux : '+(sau.facile?'activé':'normal'),()=>{ sau.facile=!sau.facile; enregistrer(); reglages(); },'s'],
    ['◇ Sans pièges : '+(sau.sansPieges?'activé':'désactivé'),()=>{ sau.sansPieges=!sau.sansPieges; enregistrer(); reglages(); },'s'],
    ['Retour',titre,'s']
  ];
  menu('<h2>Réglages</h2><p class="sous">Le mode doux donne plus de vie et ralentit la consommation de la luciole. Sans pièges retire les pics, scies, chutes, feux, fléchettes et faux cadeaux, et annule les dégâts des fosses. Les ennemis et les boss restent présents. Musique : « Importer un MP3 » choisit un fichier de ton appareil (gardé dans ce navigateur) et le joue en boucle en fond ; sinon place un fichier assets/musiques/forever.mp3 dans le projet.</p>',bts);
}
function choixNiveaux(){
  const c=(sau.scores||[]).reduce((a,b)=>a+b,0);
  let html='<h2>Les quatorze chapitres</h2>';
  [[1,'Tome I · Le Tigre Blanc'],[2,'Tome II · L’Effaceur des Noms']].forEach(([tome,titreTome])=>{
    html+=`<h3 class="sous" style="margin:10px 0 6px">${titreTome}</h3><div class="grille-niveaux">`;
    NIVEAUX.forEach((d,i)=>{
      if((d.tome||1)!==tome) return;
      const ok=i<=sau.debloque;
      html+=`<div class="niveau-carte"><span class="num">${ok?i+1:'🔒'}</span><div class="infos"><b>${d.nom}</b><small>${ok?d.quete:'Termine le niveau précédent'}</small></div><span class="etoiles">${'★'.repeat(sau.etoiles[i]||0)}${'☆'.repeat(3-(sau.etoiles[i]||0))}</span></div>`;
    });
    html+='</div>';
  });
  html+=`<p class="sous">Score total : ★ ${c} · Carnets : ${sau.pages.length}/5</p>`;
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
  $('menu').hidden=false; $('hud').hidden=true; $('haut').hidden=true; $('pad').hidden=true; $('journal').hidden=true; $('boutique').hidden=true;
  ecran='menu';
}
function presenter(i){
  charger(i);
  const d=NIVEAUX[i];
  const tome=d.tome||1;
  menu(`<p class="sous">Chapitre ${i+1} sur ${NIVEAUX.length} · ${tome===2?'Tome II · Acte '+d.acte:'Tome I'}</p><h1>${d.nom}</h1><p>🎯 ${d.quete}</p>${d.noir?'<p class="sous">🌑 Salles sombres : la luciole n’éclaire pas plus de 10 secondes. Allume les lanternes, ou invoque le Tigre.</p>':''}<p class="sous">Missions bonus : ${d.missions.map(m=>m[0]).join(' · ')}</p>`,[['C’est parti !',interfaceJeu],['Retour',titre,'s']]);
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
    b.classList.add('on'); presse(k,true);
  });
  ['pointerup','pointercancel','lostpointercapture'].forEach(n=>b.addEventListener(n,()=>{ b.classList.remove('on'); presse(k,false); }));
});
const TOUCHES={ArrowLeft:'g',KeyA:'g',ArrowRight:'d',KeyD:'d',ArrowUp:'s',Space:'s',KeyW:'s',KeyL:'l',KeyE:'l',ShiftLeft:'dash',ShiftRight:'dash',KeyK:'dash',KeyX:'dash',KeyT:'tigre',KeyC:'tigre',KeyF:'attaque',KeyJ:'attaque'};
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
C.addEventListener('pointerdown',()=>{ audioPrendre(); if(ecran==='cine') finCine(); });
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
  presse('s',!!p.buttons[0]?.pressed);
  presse('dash',!!p.buttons[1]?.pressed||!!p.buttons[5]?.pressed);
  presse('l',!!p.buttons[2]?.pressed||!!p.buttons[3]?.pressed);
  presse('tigre',!!p.buttons[4]?.pressed||!!p.buttons[7]?.pressed);
  presse('attaque',!!p.buttons[6]?.pressed);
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
  if(ecran==='cine') dessinCine();
  else if(L&&ecran!=='titre'&&ecran!=='menu'&&ecran!=='fin') dessinJeu();
  else {
    X.setTransform(1,0,0,1,0,0);
    X.clearRect(0,0,C.width,C.height);
    X.setTransform(S*dpr,0,0,S*dpr,secX*S*dpr,(OY+secY)*S*dpr);
    Rendu.dessinerMenu(X,{largeur:VW,hauteur:VH,oy:OY,temps});
  }
  if(ecran==='menu'&&menuFinale) dessinerTigreFinal();
  requestAnimationFrame(boucle);
}
taille();
$('charge-barre').style.width='100%';
$('charge-texte').textContent='Les illustrations prennent vie…';
$('chargement').hidden=true;
if(sau.musiquePerso) chargerMusiqueLocale();
cine(INTRO,titre);
requestAnimationFrame(boucle);
})();
