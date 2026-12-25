import * as THREE from 'three';
import { GLTFLoader } from './assets/vendor/GLTFLoader.js';
import { clone as cloneSkinned } from './assets/vendor/utils/SkeletonUtils.js';

const PX = 1 / 48;
const SOL = 320;
const HAUTEUR_JOUEUSE = 38 * PX;
const PIED_SUR_SOL = .065;
const gx = x => x * PX;
const gy = y => (SOL - y) * PX;
const hasard = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const coul = h => new THREE.Color(h);

const loader = new GLTFLoader();
const GLBS = {
  anais: 'assets/models/anais.glb',
  tigre: 'assets/models/tigre-anime.glb',
  papillon: 'assets/models/papillon.glb'
};
const modele = {};

function textureToile(fond, motifs, couleur, taille = 256) {
  const c = document.createElement('canvas');
  c.width = c.height = taille;
  const g = c.getContext('2d');
  g.fillStyle = fond;
  g.fillRect(0, 0, taille, taille);
  for (let i = 0; i < motifs; i++) {
    const x = hasard(i * 7 + taille) * taille;
    const y = hasard(i * 13 + 5) * taille;
    const r = 1 + hasard(i * 3 + 1) * 7;
    g.fillStyle = couleur(i);
    g.globalAlpha = .12 + hasard(i * 11) * .35;
    g.beginPath();
    g.ellipse(x, y, r, r * (.3 + hasard(i * 19)), hasard(i) * 6, 0, 7);
    g.fill();
  }
  g.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

function textureHalo() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 2, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(.25, 'rgba(255,245,200,.65)');
  gr.addColorStop(.6, 'rgba(255,220,120,.18)');
  gr.addColorStop(1, 'rgba(255,200,80,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function textureTexte(txt, col = '#ffffff', px = 64) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 96;
  const g = c.getContext('2d');
  g.font = `900 ${px}px Georgia,serif`;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = 7; g.lineJoin = 'round'; g.strokeStyle = '#111';
  g.strokeText(txt, 128, 48);
  g.fillStyle = col; g.fillText(txt, 128, 48);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const HALO = textureHalo();
const matHalo = (col, op = .8, taille = 1) => {
  const m = new THREE.SpriteMaterial({ map: HALO, color: col, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false });
  const s = new THREE.Sprite(m);
  s.scale.set(taille, taille, 1);
  return s;
};
const spriteTexte = (txt, col, taille = .9) => {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: textureTexte(txt, col), transparent: true, depthWrite: false }));
  s.scale.set(taille * 2.4, taille * .9, 1);
  return s;
};

const geom = {
  boite: new THREE.BoxGeometry(1, 1, 1),
  sphere: new THREE.SphereGeometry(1, 16, 12),
  cone: new THREE.ConeGeometry(1, 1, 10),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 12),
  disque: new THREE.CircleGeometry(1, 20),
  etoile: new THREE.OctahedronGeometry(1, 0)
};

class Acteur {
  constructor(gltf, { hauteur = 1, teinte = null, eclat = null } = {}) {
    this.root = new THREE.Group();
    this.modele = cloneSkinned(gltf.scene);
    const hauteurModele = new THREE.Box3().setFromObject(this.modele).getSize(new THREE.Vector3()).y;
    this.modele.scale.setScalar(HAUTEUR_JOUEUSE * hauteur / hauteurModele);
    this.root.add(this.modele);
    if (teinte || eclat) {
      this.modele.traverse(o => {
        if (!o.isMesh) return;
        o.material = o.material.clone();
        if (teinte) o.material.color.multiply(coul(teinte));
        if (eclat) { o.material.emissive = coul(eclat); o.material.emissiveIntensity = .75; }
      });
    }
    this.modele.traverse(o => {
      if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; }
    });
    this.mixer = new THREE.AnimationMixer(this.modele);
    this.actions = new Map(gltf.animations.map(c => [c.name, this.mixer.clipAction(c)]));
    this.actuelle = null;
    this.tour = 0;
    this.jouer('idle-a', 0, 1);
    this.mixer.update(0);
  }
  jouer(nom, fondu = .18, vit = 1) {
    const a = this.actions.get(nom);
    if (!a || a === this.actuelle) return;
    a.reset().setLoop(THREE.LoopRepeat, Infinity);
    a.enabled = true; a.setEffectiveWeight(1); a.timeScale = vit; a.play();
    if (this.actuelle) this.actuelle.crossFadeTo(a, fondu, false);
    this.actuelle = a;
  }
  face(dir, dt, immediat = false) {
    const but = dir >= 0 ? Math.PI / 2 : -Math.PI / 2;
    let d = ((but - this.tour + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    this.tour += d * (immediat ? 1 : Math.min(1, dt * 12));
    this.modele.rotation.y = this.tour;
  }
  maj(dt) { this.mixer.update(dt); }
}

export class Monde3D {
  constructor() {
    this.pret = false;
    this.scene = null;
    this.camera = null;
    this.rendu = null;
    this.niveau = null;
    this.acteurs = {};
    this.dyn = {};
    this.lumieres = {};
    this.theme = 'jardin';
    this.decorGroupes = [];
    this.vueW = 640; this.vueH = 360;
  }

  async precharger(surProgres) {
    const entrees = Object.entries(GLBS);
    let n = 0;
    await Promise.all(entrees.map(async ([k, url]) => {
      const g = await new Promise((res, rej) => loader.load(url, res, undefined, rej));
      modele[k] = g;
      n++;
      if (surProgres) surProgres(n / entrees.length);
    }));
    this.pret = true;
  }

  init(canvas) {
    this.rendu = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
    this.rendu.setPixelRatio(Math.min(1.5, window.devicePixelRatio || 1));
    this.rendu.shadowMap.enabled = true;
    this.rendu.shadowMap.type = THREE.PCFSoftShadowMap;
    this.rendu.toneMapping = THREE.ACESFilmicToneMapping;
    this.rendu.toneMappingExposure = 1.18;
    this.rendu.outputColorSpace = THREE.SRGBColorSpace;

    this.scene = new THREE.Scene();
    this.camera = new THREE.OrthographicCamera(-6, 6, 3.5, -3.5, .1, 160);
    this.camera.position.set(6, 3, 20);
    this.camera.lookAt(6, 3, 0);

    this.amb = new THREE.HemisphereLight('#ffe9c8', '#1d1a22', .75);
    this.scene.add(this.amb);
    this.clef = new THREE.DirectionalLight('#fff4d8', 2.2);
    this.clef.position.set(-7, 13, 12);
    this.clef.castShadow = true;
    this.clef.shadow.mapSize.set(1024, 1024);
    this.clef.shadow.camera.near = 1;
    this.clef.shadow.camera.far = 60;
    this.clef.shadow.camera.left = -12; this.clef.shadow.camera.right = 12;
    this.clef.shadow.camera.top = 10; this.clef.shadow.camera.bottom = -8;
    this.clef.shadow.bias = -.0006;
    this.scene.add(this.clef, this.clef.target);
    this.apport = new THREE.DirectionalLight('#9ec9ff', .7);
    this.apport.position.set(9, 5, 8);
    this.scene.add(this.apport);

    const bgGeo = new THREE.PlaneGeometry(240, 28);
    this.fondMat = new THREE.ShaderMaterial({
      uniforms: { haut: { value: coul('#2d2a12') }, bas: { value: coul('#0b0d09') } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: 'uniform vec3 haut; uniform vec3 bas; varying vec2 vUv; void main(){ gl_FragColor=vec4(mix(bas,haut,smoothstep(0.,1.,vUv.y)),1.); }',
      depthWrite: false
    });
    this.fond = new THREE.Mesh(bgGeo, this.fondMat);
    this.fond.position.z = -18;
    this.scene.add(this.fond);

    this.monde = new THREE.Group();
    this.scene.add(this.monde);

    this.textures = {
      sol: {
        jardin: textureToile('#2e2918', 800, i => ['#3d4a24', '#4b3f22', '#1c1b10', '#5c6b33'][i % 4]),
        grotte: textureToile('#1a202c', 800, i => ['#2a3547', '#111722', '#3a485f', '#0d1118'][i % 4]),
        temple: textureToile('#362b19', 800, i => ['#4a3a22', '#221a0f', '#5e4a2c', '#19130b'][i % 4]),
        repaire: textureToile('#291a12', 800, i => ['#3d2518', '#150c08', '#552f1c', '#0e0806'][i % 4])
      },
      pierre: textureToile('#8b8372', 400, i => ['#a69e8c', '#666052', '#c2baa7'][i % 3]),
      metal: textureToile('#7c8794', 300, i => ['#a9b4c0', '#4e5660', '#d0d8e0'][i % 3])
    };

    window.addEventListener('resize', () => this.taille());
    this.taille();
  }

  taille(W, H) {
    if (!this.rendu) return;
    W = W || window.innerWidth; H = H || window.innerHeight;
    const S = Math.min(H / 360, W / 420);
    this.vueW = W / S; this.vueH = H / S;
    this.oy = Math.max(0, (this.vueH - 360) * .42);
    this.rendu.setSize(W, H, false);
    const vw = this.vueW * PX, vh = this.vueH * PX;
    Object.assign(this.camera, { left: -vw / 2, right: vw / 2, top: vh / 2, bottom: -vh / 2 });
    this.camera.updateProjectionMatrix();
  }

  cameraSuivre(camPx, secX = 0, secY = 0) {
    const cx = (camPx + this.vueW / 2 + secX) * PX;
    const cy = (SOL - (this.vueH / 2 - this.oy) - secY) * PX;
    this.camera.position.set(cx, cy + .9, 20);
    this.camera.lookAt(cx, cy, 0);
    this.fond.position.x = cx;
    this.clef.position.set(cx - 7, cy + 11, 12);
    this.clef.target.position.set(cx, cy, 0);
    this.clef.target.updateMatrixWorld();
    this.centreX = cx; this.centreY = cy;
  }

  appliquerTheme(nom, noir) {
    const P = {
      jardin: { ciel: ['#3c3b1c', '#0b0d09'], brume: '#181a0d', amb: ['#ffe8b8', '#202818', .85], clef: '#fff1c4', apport: '#9ad2ff', dens: .008 },
      grotte: { ciel: ['#162133', '#03050a'], brume: '#070b12', amb: ['#a6c8ff', '#0b111c', .5], clef: '#c6e0ff', apport: '#5fa8ff', dens: .036 },
      temple: { ciel: ['#4d3718', '#0a0705'], brume: '#1b140a', amb: ['#ffd79a', '#241a0e', .8], clef: '#ffe0a0', apport: '#ffae5c', dens: .012 },
      repaire: { ciel: ['#3a1e0a', '#000000'], brume: '#120804', amb: ['#ffb877', '#1a0a06', .55], clef: '#ffca86', apport: '#ff7840', dens: .03 }
    }[nom] || {};
    this.theme = nom;
    this.fondMat.uniforms.haut.value = coul(P.ciel[0]);
    this.fondMat.uniforms.bas.value = coul(P.ciel[1]);
    this.scene.background = coul(P.brume);
    this.scene.fog = noir ? new THREE.FogExp2(P.brume, P.dens) : new THREE.FogExp2(P.brume, .004);
    if (P.amb) { this.amb.color = coul(P.amb[0]); this.amb.groundColor = coul(P.amb[1]); this.amb.intensity = P.amb[2]; }
    this.clef.color = coul(P.clef);
    this.apport.color = coul(P.apport);
    this.clef.intensity = noir ? 1.1 : 2.2;
    this.apport.intensity = noir ? .4 : .75;
  }

  vider() {
    while (this.monde.children.length) {
      const o = this.monde.children[this.monde.children.length - 1];
      this.monde.remove(o);
      o.traverse(n => {
        if (n.geometry && !Object.values(geom).includes(n.geometry)) n.geometry.dispose?.();
        if (n.material) {
          for (const m of [n.material].flat()) {
            if (m.map && m.map !== HALO && !Object.values(this.textures.sol).includes(m.map) && m.map !== this.textures.pierre && m.map !== this.textures.metal) m.map.dispose?.();
            m.dispose?.();
          }
        }
      });
    }
    this.acteurs = {}; this.dyn = {}; this.lumieres = {};
    this.decorGroupes = [];
  }

  boiteMat(w, h, d, mat, x, y, z = 0, ombre = true) {
    const m = new THREE.Mesh(geom.boite, mat);
    m.scale.set(w, h, d);
    m.position.set(x, y, z);
    m.castShadow = ombre; m.receiveShadow = true;
    return m;
  }

  construireDecor(d, longPx) {
    const L = longPx * PX;
    const th = d.theme;
    const solTex = this.textures.sol[th] || this.textures.sol.jardin;
    const matSol = new THREE.MeshStandardMaterial({ map: solTex, roughness: .92, metalness: .05 });
    const matBord = new THREE.MeshStandardMaterial({ color: th === 'grotte' ? '#7fd4ff' : th === 'repaire' ? '#ff9b3d' : '#ffe07a', emissive: th === 'grotte' ? '#4ab6ff' : '#ffae32', emissiveIntensity: .65, roughness: .4 });
    const matPierre = new THREE.MeshStandardMaterial({ map: this.textures.pierre, roughness: .9 });
    const matMetal = new THREE.MeshStandardMaterial({ map: this.textures.metal, roughness: .45, metalness: .65 });
    const matSombre = new THREE.MeshStandardMaterial({ color: '#15171c', roughness: 1 });
    this.mats = { matSol, matBord, matPierre, matMetal, matSombre };

    const mur = this.boiteMat(L + 20, 24, 1, matSombre, L / 2 + 2, 2, -4.5, false);
    mur.receiveShadow = true;
    this.monde.add(mur);

    const montMat = [
      new THREE.MeshStandardMaterial({ color: th === 'grotte' ? '#131a24' : th === 'temple' ? '#2b2111' : th === 'repaire' ? '#241409' : '#1d2312', roughness: 1 }),
      new THREE.MeshStandardMaterial({ color: th === 'grotte' ? '#0a0e15' : th === 'temple' ? '#1b150b' : th === 'repaire' ? '#150b06' : '#141a0c', roughness: 1 })
    ];
    [[.12, montMat[0], 190, 150, -11], [.28, montMat[1], 130, 95, -8]].forEach(([vit, mat, hPx, pasPx, z], couche) => {
      const g = new THREE.Group();
      const pas = pasPx * PX;
      for (let i = -3; i < L / pas + 4; i++) {
        const sommet = (SOL - hPx + Math.sin(i * 2.3 + couche) * 38) * PX;
        const sh = Math.max(.5, gy(0) - sommet);
        const tri = new THREE.Shape();
        tri.moveTo(-pas * .9, 0); tri.lineTo(0, sh); tri.lineTo(pas * .9, 0); tri.closePath();
        const geo = new THREE.ExtrudeGeometry(tri, { depth: 1.5, bevelEnabled: false });
        const m = new THREE.Mesh(geo, mat);
        m.position.set(i * pas, 0, z);
        g.add(m);
      }
      this.monde.add(g);
      this.decorGroupes.push([g, vit]);
    });

    const deco = new THREE.Group();
    if (th === 'jardin') {
      const tronc = new THREE.MeshStandardMaterial({ color: '#3a2b1b', roughness: 1 });
      const feuil = new THREE.MeshStandardMaterial({ color: '#1d3b1c', roughness: .9 });
      for (let x = 0; x < L; x += 1.9) {
        const h = 2.6 + hasard(x * 3) * 1.4;
        const t = new THREE.Mesh(geom.cyl, tronc);
        t.scale.set(.1, h, .1); t.position.set(x, h / 2, -3.2 - hasard(x) * 1.2);
        t.castShadow = true; deco.add(t);
        for (let k = 0; k < 3; k++) {
          const f = new THREE.Mesh(geom.sphere, feuil);
          f.scale.set(.8 + hasard(x + k) * .35, .35, .55);
          f.position.set(x + (k % 2 ? .45 : -.45), h - .35 - k * .55, -3.2);
          f.castShadow = true; deco.add(f);
        }
      }
    } else if (th === 'temple') {
      for (let x = 0; x < L; x += 3.1) {
        deco.add(this.boiteMat(.3, 4.3, .5, matPierre, x, 2.15, -3.4));
        deco.add(this.boiteMat(.8, .22, .8, matPierre, x, 4.35, -3.4));
        const torche = matHalo('#ffb03c', .75, 1.1);
        torche.position.set(x, 3.1, -3);
        deco.add(torche);
      }
    } else if (th === 'grotte') {
      const crist = new THREE.MeshStandardMaterial({ color: '#79d5ff', emissive: '#2e8fd6', emissiveIntensity: .5, roughness: .2, metalness: .3 });
      for (let x = 0; x < L; x += 1.25) {
        const h = 1.2 + hasard(x * 5) * 1.5;
        const c = new THREE.Mesh(geom.cone, crist);
        c.scale.set(.28, h, .28); c.rotation.x = Math.PI;
        c.position.set(x, gy(0) - h / 2, -3.6 - hasard(x * 2) * 1.2);
        deco.add(c);
        const bas = new THREE.Mesh(geom.cone, crist);
        bas.scale.set(.22, h * .6, .22);
        bas.position.set(x + .4, h * .3, -3.8);
        deco.add(bas);
      }
    } else {
      const roche = new THREE.MeshStandardMaterial({ color: '#100a07', roughness: 1 });
      for (let x = 0; x < L; x += 2.3) {
        const h = 2 + hasard(x * 9) * 2.4;
        const c = new THREE.Mesh(geom.cone, roche);
        c.scale.set(.9, h, .5);
        c.position.set(x, h / 2, -3.6);
        deco.add(c);
      }
      for (let x = 0; x < L; x += 3.5) {
        const g = matHalo('#ff6b2b', .35, 1.4);
        g.position.set(x, .5 + hasard(x) * 3, -2.8);
        deco.add(g);
      }
    }
    this.monde.add(deco);
    this.dyn.deco = deco;
  }

  preparerNiveau(L, P) {
    this.cineActeurs = null;
    this.menuActeurs = null;
    this.chargerNiveau(L, P);
  }

  chargerNiveau(L, P) {
    this.vider();
    const d = L.d;
    this.appliquerTheme(d.theme, d.noir);
    this.construireDecor(d, d.long * T32);
    const { matSol, matBord, matMetal, matPierre, matSombre } = this.mats;
    const gp = this.dyn;

    gp.sols = L.sols.map(s => {
      const w = s.w * PX, h = s.h * PX;
      const g = new THREE.Group();
      const tex = matSol.clone();
      tex.map = matSol.map.clone();
      tex.map.needsUpdate = true;
      tex.map.repeat.set(Math.max(1, w / 2.4), 1);
      const bloc = this.boiteMat(w, h, 3.2, tex, gx(s.x) + w / 2, -h / 2, 0);
      g.add(bloc);
      g.add(this.boiteMat(w, .09, 3.3, matBord, gx(s.x) + w / 2, .02, 0, false));
      this.monde.add(g);
      return g;
    });

    gp.plats = L.plats.map(p => {
      const w = p.w * PX, h = p.h * PX;
      const g = new THREE.Group();
      const mat = p.g === 2 ? matMetal : p.g ? matPierre : new THREE.MeshStandardMaterial({ color: '#c9a514', roughness: .45, metalness: .35 });
      g.add(this.boiteMat(w, h, 1.6, mat, 0, 0, 0));
      g.add(this.boiteMat(w, .06, 1.7, p.g === 2 ? matMetal : matBord, 0, h / 2, 0, false));
      g.position.set(gx(p.x) + w / 2, gy(p.y) - h / 2, 0);
      if (p.g) {
        const s = matHalo(p.g === 2 ? '#ffffff' : '#ffdf80', .55, 1.2);
        s.position.set(0, 0, .9);
        g.add(s);
      }
      this.monde.add(g);
      return g;
    });

    gp.portes = L.portes.map(o => {
      const h = o.h * PX;
      const g = new THREE.Group();
      g.add(this.boiteMat(.25, h, 1.2, matMetal, 0, 0, 0));
      const cadenas = matHalo('#ffd21f', .7, .6);
      cadenas.position.set(0, 0, .7);
      g.add(cadenas);
      g.position.set(gx(o.x) + .06, h / 2, 0);
      this.monde.add(g);
      return g;
    });

    gp.leviers = L.leviers.map(v => {
      const g = new THREE.Group();
      g.add(this.boiteMat(.22, .42, .4, matSombre, 0, .21, 0));
      const bras = new THREE.Group();
      bras.add(this.boiteMat(.08, .7, .08, matMetal, 0, .35, 0));
      const boule = new THREE.Mesh(geom.sphere, new THREE.MeshStandardMaterial({ color: '#ff5b3a', emissive: '#ff4422', emissiveIntensity: .7, roughness: .3 }));
      boule.scale.setScalar(.11);
      boule.position.y = .72;
      bras.add(boule);
      bras.position.y = .35;
      g.add(bras);
      const haloL = matHalo('#ff5b3a', .45, .8);
      haloL.position.set(0, .7, .4);
      g.add(haloL);
      g.position.set(gx(v.x), gy(v.y) - .8, .3);
      this.monde.add(g);
      return { g, bras, boule, haloL };
    });

    gp.lanternes = L.lanternes.map(a => {
      const g = new THREE.Group();
      g.add(this.boiteMat(.08, .5, .08, matMetal, 0, .25, 0));
      const cage = this.boiteMat(.32, .38, .32, new THREE.MeshStandardMaterial({ color: '#2a2d33', roughness: .6, metalness: .5 }), 0, .68, 0);
      g.add(cage);
      const flamme = new THREE.Mesh(geom.sphere, new THREE.MeshStandardMaterial({ color: '#ffd21f', emissive: '#ffae00', emissiveIntensity: 2, roughness: .2 }));
      flamme.scale.setScalar(.11);
      flamme.position.set(0, .68, .2);
      g.add(flamme);
      const lum = new THREE.PointLight('#ffc85a', 0, 5.5, 1.4);
      lum.position.set(0, .7, .6);
      g.add(lum);
      const h = matHalo('#ffd21f', 0, 2.2);
      h.position.set(0, .68, .25);
      g.add(h);
      g.position.set(gx(a.x), gy(a.y) - .9, .4);
      this.monde.add(g);
      return { g, flamme, lum, h };
    });

    gp.pics = d.pics.map(([x, w]) => {
      const g = new THREE.Group();
      g.add(this.boiteMat(w * PX, .09, .8, matMetal, 0, .04, 0));
      for (let i = 0; i < w * 3; i++) {
        const p = new THREE.Mesh(geom.cone, new THREE.MeshStandardMaterial({ color: '#dfe5ec', metalness: .8, roughness: .25 }));
        p.scale.set(.09, .3, .09);
        p.position.set((i + .5) * PX * (w * 3 / w) / 3 - w * PX / 2 + .08, .22, 0);
        g.add(p);
      }
      g.position.set(gx(x) + w * PX / 2, 0, .3);
      this.monde.add(g);
      return g;
    });

    gp.scies = d.scies.map(([x, y]) => {
      const disque = new THREE.Mesh(new THREE.CylinderGeometry(.38, .38, .1, 16), new THREE.MeshStandardMaterial({ color: '#cfd7df', metalness: .85, roughness: .25 }));
      disque.rotation.x = Math.PI / 2;
      disque.castShadow = true;
      const g = new THREE.Group();
      g.add(disque);
      for (let k = 0; k < 12; k++) {
        const dent = new THREE.Mesh(geom.cone, disque.material);
        dent.scale.set(.12, .18, .08);
        const a = k * Math.PI / 6;
        dent.position.set(Math.cos(a) * .4, Math.sin(a) * .4, 0);
        dent.rotation.z = a - Math.PI / 2;
        g.add(dent);
      }
      const lum = new THREE.PointLight('#ff6b4a', .35, 2.5);
      lum.position.z = .6;
      g.add(lum);
      this.monde.add(g);
      return g;
    });

    gp.feux = d.feux.map(x => {
      const g = new THREE.Group();
      g.add(this.boiteMat(.5, .14, .9, matSombre, 0, .07, 0));
      const fl = new THREE.Mesh(geom.cone, new THREE.MeshBasicMaterial({ color: '#ff9a1f', transparent: true, opacity: .9 }));
      fl.scale.set(.32, 1.5, .32); fl.position.y = .8;
      const fl2 = new THREE.Mesh(geom.cone, new THREE.MeshBasicMaterial({ color: '#fff08a', transparent: true, opacity: .9 }));
      fl2.scale.set(.18, 1, .18); fl2.position.y = .55;
      const h = matHalo('#ff8a00', .7, 2);
      h.position.y = .8;
      const lum = new THREE.PointLight('#ff8a2a', 0, 5);
      lum.position.set(0, .8, .6);
      g.add(fl, fl2, h, lum);
      g.position.set(gx(x) + .33, 0, .2);
      this.monde.add(g);
      return { g, fl, fl2, h, lum };
    });

    gp.chutes = L.chutes.map(c => {
      const g = new THREE.Group();
      const m = new THREE.Mesh(geom.cone, new THREE.MeshStandardMaterial({ color: '#b9c1cc', metalness: .7, roughness: .3 }));
      m.scale.set(.45, .72, .45); m.rotation.x = Math.PI;
      g.add(m, this.boiteMat(.35, .14, .35, matMetal, 0, -.3, 0));
      this.monde.add(g);
      return g;
    });

    gp.dards = L.dards.map(a => {
      const g = new THREE.Group();
      g.add(this.boiteMat(.22, .34, .3, matMetal, 0, 0, 0));
      this.monde.add(g);
      g.position.set(gx(a.x), gy(a.y), .3);
      return { g, bal: [] };
    });

    gp.drapeaux = L.drapeaux.map(f => {
      const g = new THREE.Group();
      g.add(this.boiteMat(.08, 1.15, .08, new THREE.MeshStandardMaterial({ color: '#e6e6e6', metalness: .7, roughness: .3 }), 0, .58, 0));
      const drap = this.boiteMat(.6, .38, .04, new THREE.MeshStandardMaterial({ color: '#666', emissive: '#ffd21f', emissiveIntensity: 0, roughness: .7 }), .32, 1, 0);
      const h = matHalo('#ffd21f', 0, 1.5);
      h.position.set(.15, 1, .3);
      g.add(drap, h);
      g.position.set(gx(f.x), 0, .3);
      this.monde.add(g);
      return { g, drap, h };
    });

    gp.objets = L.objets.map(o => {
      const g = new THREE.Group();
      const orMat = new THREE.MeshStandardMaterial({ color: '#ffd21f', emissive: '#ffae00', emissiveIntensity: 1.1, metalness: .7, roughness: .2 });
      let lumCol = '#ffd21f';
      if (o.k === 't') {
        for (const sx of [-.16, .16]) {
          const s = new THREE.Mesh(geom.sphere, orMat);
          s.scale.setScalar(.13); s.position.set(sx, .12, 0);
          g.add(s);
        }
        const arc = new THREE.Mesh(new THREE.TorusGeometry(.22, .035, 8, 18, Math.PI), orMat);
        arc.position.y = .1;
        g.add(arc);
      } else if (o.k === 'etoile') {
        const s = new THREE.Mesh(geom.etoile, new THREE.MeshStandardMaterial({ color: '#fff8c4', emissive: '#ffe066', emissiveIntensity: 1.4, metalness: .4, roughness: .2 }));
        s.scale.setScalar(.3); g.add(s);
        lumCol = '#fff6c0';
      } else {
        const col = { coeur: '#ff5b7d', plume: '#b8e8ff', bouclier: '#79d5ff', pollen: '#ffe066', piege: '#c47aff', encre: '#555577', inverse: '#79e8c0', vitesse: '#ffd21f', aimant: '#ff7d63', c: '#ffe066' }[o.k] || '#ffd21f';
        const mat = new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: .8, metalness: .3, roughness: .3 });
        const s = new THREE.Mesh(o.k === 'coeur' ? geom.sphere : o.k === 'plume' ? geom.cone : geom.etoile, mat);
        s.scale.setScalar(.22);
        g.add(s);
        lumCol = col;
      }
      const h = matHalo(lumCol, .8, 1.3);
      g.add(h);
      g.position.set(gx(o.x), gy(o.y), .4);
      this.monde.add(g);
      return g;
    });

    gp.ennemis = L.ennemis.map(e => {
      const a = new Acteur(modele.anais, { hauteur: .85, teinte: '#c0c9e8', eclat: '#546fbe' });
      const taille = new THREE.Box3().setFromObject(a.modele).getSize(new THREE.Vector3());
      a.modele.scale.set(
        a.modele.scale.x * .66 / taille.x,
        a.modele.scale.y,
        a.modele.scale.z * .66 / taille.z
      );
      a.jouer('zombie-walk', 0, 1.1);
      a.face(e.v > 0 ? 1 : -1, 0, true);
      const plaque = new THREE.Group();
      const cadre = new THREE.MeshStandardMaterial({ color: '#ffd21f', emissive: '#9b6800', emissiveIntensity: .8, roughness: .4, metalness: .25 });
      const fond = new THREE.MeshBasicMaterial({ color: '#10131a' });
      plaque.add(
        this.boiteMat(1.56, .62, .06, cadre, 0, 0, 0, false),
        this.boiteMat(1.44, .5, .05, fond, 0, 0, .05, false)
      );
      const mot = spriteTexte(e.mot, '#fff3b0', .54);
      mot.position.set(0, 0, .1);
      plaque.add(mot);
      plaque.position.set(0, .95, .45);
      a.root.add(plaque);
      a.mot = mot;
      a.plaque = plaque;
      this.monde.add(a.root);
      return a;
    });

    gp.hero = new Acteur(modele.anais, { hauteur: 1 });
    this.monde.add(gp.hero.root);
    gp.heroLum = new THREE.PointLight('#ffd98a', .4, 4);
    gp.heroLum.position.set(0, 1.2, .8);
    gp.hero.root.add(gp.heroLum);
    gp.luciole = matHalo('#ffe966', .9, .55);
    this.monde.add(gp.luciole);
    gp.lucioleLum = new THREE.PointLight('#ffdf6a', 0, 7, 1.3);
    this.monde.add(gp.lucioleLum);

    gp.papillon = this.creerPapillon();
    this.monde.add(gp.papillon.root);

    gp.tigre = null;
    gp.gomme = null;
    if (L.boss) {
      if (L.boss.k === 'tigre') gp.tigre = this.creerTigre(1.15);
      else gp.gomme = this.creerGomme();
    }
    if (!L.boss) {
      const x = (d.long - 2) * 32;
      const g = new THREE.Group();
      const mat = new THREE.MeshStandardMaterial({ color: '#fff4c4', emissive: '#ffd21f', emissiveIntensity: .5, roughness: .35 });
      g.add(this.boiteMat(.8, 1.6, .35, mat, 0, .8, 0));
      const dia = spriteTexte('¨', '#1a1408', .5);
      dia.position.set(0, .8, .3);
      g.add(dia, matHalo('#ffd21f', .5, 2.5));
      g.position.set(gx(x) + .25, 0, 0);
      this.monde.add(g);
      gp.sortie = g;
    }

    if (d.noir) {
      const amb = new THREE.PointLight('#2a4d7a', .35, 10);
      amb.position.set(gx(P.x), 2.5, 3);
      this.monde.add(amb);
      gp.ambNoir = amb;
    }
  }

  creerTigre(scale = 1) {
    const g = new THREE.Group();
    const t = modele.tigre.scene.clone(true);
    const bornes = new THREE.Box3().setFromObject(t);
    const dimensions = bornes.getSize(new THREE.Vector3());
    const echelle = 1.2 * scale / dimensions.y;
    t.scale.setScalar(echelle);
    t.position.y = -bornes.min.y * echelle;
    t.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; } });
    g.add(t);
    const h = matHalo('#fff3d0', .28, 3.4);
    h.position.y = 1;
    g.add(h);
    const lum = new THREE.PointLight('#ffe8b0', .7, 6);
    lum.position.set(0, 1.3, 1);
    g.add(lum);
    this.monde.add(g);
    return { g, t, h, lum, tour: 0, echelle, baseY: t.position.y };
  }

  animerTigre(tigre, temps, etat = 'attente', blesse = false) {
    const charge = etat === 'charge' || etat === 'saut';
    const rire = etat === 'rire';
    const prepare = etat === 'prepare' || etat === 'craie' || etat === 'ecrit';
    const sonne = etat === 'sonne' || etat === 'excuse' || etat === 'corrige';
    const phase = temps * (charge ? 15 : rire ? 9 : sonne ? 5 : 2.4);
    const pulsation = Math.sin(phase);
    const accroupi = prepare ? .12 : sonne ? .05 : 0;
    tigre.t.position.y = tigre.baseY + (charge || rire ? Math.abs(pulsation) * .06 : Math.sin(phase) * .012);
    tigre.t.scale.set(tigre.echelle, tigre.echelle * (1 - accroupi + pulsation * .008), tigre.echelle);
    tigre.t.rotation.x = prepare ? .08 : charge ? -.06 : sonne ? .04 + pulsation * .05 : rire ? pulsation * .11 : pulsation * .012;
    tigre.h.material.opacity = prepare ? .48 : sonne ? .8 : charge ? .36 + Math.abs(pulsation) * .28 : .28;
    tigre.lum.color.set(blesse ? '#ff7968' : prepare ? '#fff3d0' : '#ffe8b0');
    tigre.lum.intensity = blesse ? 1.6 : prepare ? 1.6 : charge ? .9 + Math.abs(pulsation) * .4 : sonne ? 1.2 : .7;
  }

  creerGomme() {
    const g = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color: '#f5f2e8', roughness: .6 });
    const rose = new THREE.MeshStandardMaterial({ color: '#ff8fa3', roughness: .55 });
    g.add(this.boiteMat(1.3, .9, .8, mat, 0, .9, 0));
    g.add(this.boiteMat(1.3, .4, .8, rose, 0, .25, 0));
    const mot = spriteTexte('ò ó', '#111', .55);
    mot.position.set(0, .95, .45);
    const mot2 = spriteTexte('GOMME', '#111', .35);
    mot2.position.set(0, .32, .45);
    g.add(mot, mot2, matHalo('#ff8fa3', .25, 2.8));
    this.monde.add(g);
    return { g, mot };
  }

  creerPapillon() {
    const root = new THREE.Group();
    const m = modele.papillon.scene.clone(true);
    m.scale.setScalar(.2);
    m.traverse(o => { if (o.isMesh) { o.castShadow = false; o.frustumCulled = false; } });
    root.add(m);
    root.add(matHalo('#ffd21f', .45, .8));
    return { root, m };
  }

  placerActeursCine(temps, scT, f) {
    this.menuActeurs = null;
    this.vider();
    this.appliquerTheme('jardin', false);
    this.construireDecor({ theme: 'jardin' }, 640);
    const { matSol, matBord } = this.mats;
    const gSol = this.boiteMat(16, 3, 3.2, matSol, 8, -1.5, 0);
    this.monde.add(gSol, this.boiteMat(16, .09, 3.3, matBord, 8, .02, 0, false));
    const mur = this.boiteMat(6.8, 2.6, .35, new THREE.MeshStandardMaterial({ color: '#2a2a2a', roughness: .9 }), 6.67, 2.2, -1.8);
    this.monde.add(mur);
    const cine = new THREE.Group();
    this.monde.add(cine);
    this.cineGroup = cine;
    const x = this.vueW * PX / 2, sol = PIED_SUR_SOL;

    const hero = new Acteur(modele.anais, { hauteur: 1.05 });
    const tig = this.creerTigre(1.05);
    tig.g.removeFromParent(); cine.add(tig.g);
    const pap = this.creerPapillon();
    cine.add(pap.root);
    const luc = matHalo('#ffe966', .9, .5);
    cine.add(luc);
    const lum = new THREE.PointLight('#ffd86a', 1.2, 7);
    cine.add(lum);
    const lucioles = [];
    for (let i = 0; i < 10; i++) {
      const l = matHalo('#ffe966', .8, .35);
      cine.add(l); lucioles.push(l);
    }
    const craie = matHalo('#ffd21f', .9, .9);
    cine.add(craie);
    cine.add(hero.root);
    this.cineActeurs = { hero, tig, pap, luc, lum, mur, x, sol, lucioles, craie };
    return this.cineActeurs;
  }

  syncCine(temps, scT, f, dt) {
    if (!this.cineActeurs) this.placerActeursCine(temps, scT, f);
    const { hero, tig, pap, luc, lum, mur, x, sol, lucioles, craie } = this.cineActeurs;
    const yH = sol, yT = sol;
    hero.root.visible = true; tig.g.visible = f !== 'calme'; pap.root.visible = true; luc.visible = true;
    hero.jouer('idle-a'); hero.face(1, 1);
    tig.g.position.set(x + 2, yT, .2);
    tig.t.rotation.y = -Math.PI / 2;
    this.animerTigre(tig, temps, f === 'fuite' ? 'charge' : f);
    hero.root.position.set(x - 3.4, yH, .2);
    pap.root.position.set(x + Math.sin(temps) * 1.1, sol + 1.8 + Math.cos(temps * 1.7) * .5, .7);
    luc.position.set(x - 3.7, yH + 2.2 + Math.sin(temps * 3) * .2, .7);
    lum.position.copy(luc.position);
    mur.visible = ['ecrit', 'rire', 'fuite', 'corrige'].includes(f);

    lucioles.forEach((l, i) => {
      l.visible = f === 'calme' || f === 'titre' || f === 'victoire';
      l.position.set(x - 4.5 + i * 1.1, yH + .8 + (i * .73) % 2.6 + Math.sin(temps + i) * .25, .8);
    });
    craie.visible = f === 'craie' || f === 'ecrit';
    if (craie.visible) {
      const progression = f === 'ecrit' ? Math.min(1, scT / 3) : 0;
      craie.position.set(x + 1.2 - progression * 2.4 + Math.sin(temps * 6) * .08, yT + 2.9, -1.2);
    }
    if (f === 'craie' || f === 'ecrit') {
      tig.g.position.set(x + 1.8, yT, .2);
      tig.t.rotation.y = -Math.PI / 2;
    }
    if (f === 'calme') {
      hero.root.position.set(x, yH, .2);
    } else if (f === 'fuite') {
      tig.t.rotation.y = Math.PI / 2;
      tig.g.position.set(Math.min(this.vueW * PX + 1, x + 2 + scT * 3), yT, .2);
      hero.jouer('jog', .15, 1.2);
      hero.root.position.set(Math.min(x, x - 3.4 + scT * 1.05), yH, .2);
    } else if (f === 'heros') {
      const hx = Math.min(x, -1 + scT * 2.3);
      hero.jouer('jog', .15, 1.1);
      hero.root.position.set(hx, yH, .2);
      luc.position.set(hx - .7, yH + 1.8 + Math.sin(temps * 4) * .15, .7);
      lum.position.copy(luc.position);
      pap.root.position.set(hx + 1, yH + 1.6, .7);
    } else if (f === 'titre' || f === 'victoire') {
      hero.jouer(f === 'victoire' ? 'cheer-two-arms' : 'idle-a');
      hero.root.position.set(x - 2.7, yH, .2);
      tig.g.position.set(x + 2.3, yT, .2);
      pap.root.position.set(x + Math.cos(temps) * 2, yH + 2 + Math.sin(temps * 1.4) * .8, .7);
    } else if (f === 'excuse') {
      hero.root.position.set(x - 1.9, yH, .2);
      tig.g.position.set(x + 1.5, yT, .2);
    } else if (f === 'corrige') {
      hero.root.position.set(x - 2.9, yH, .2);
      tig.g.position.set(x + 2.7, yT, .2);
    }
    pap.m.scale.y = .2 * (.6 + .4 * Math.abs(Math.sin(temps * 12)));
    hero.maj(dt);
    this.cameraSuivre(0);
    this.rendu.render(this.scene, this.camera);
  }

  syncMenu(temps, dt) {
    if (this.cineActeurs) {
      this.cineGroup?.removeFromParent();
      this.cineActeurs = null;
      this.vider();
    }
    if (!this.menuActeurs) {
      this.vider();
      this.appliquerTheme('jardin', false);
      this.construireDecor({ theme: 'jardin' }, 640);
      const { matSol, matBord } = this.mats;
      this.monde.add(this.boiteMat(16, 3, 3.2, matSol, 8, -1.5, 0), this.boiteMat(16, .09, 3.3, matBord, 8, .02, 0, false));
      const hero = new Acteur(modele.anais, { hauteur: 1.05 });
      const tig = this.creerTigre(1.05);
      const pap = this.creerPapillon();
      const luc = matHalo('#ffe966', .9, .5);
      this.monde.add(hero.root, pap.root, luc);
      const lum = new THREE.PointLight('#ffd86a', 1.2, 7);
      this.monde.add(lum);
      const lucioles = [];
      for (let i = 0; i < 8; i++) {
        const l = matHalo('#ffe966', .7, .3);
        this.monde.add(l); lucioles.push(l);
      }
      this.menuActeurs = { hero, tig, pap, luc, lum, lucioles };
    }
    const { hero, tig, pap, luc, lum, lucioles } = this.menuActeurs;
    const x = this.vueW * PX / 2;
    hero.jouer('idle-a');
    hero.face(1, 1);
    hero.root.position.set(x - 2.4, PIED_SUR_SOL, .3);
    tig.g.position.set(x + 2, PIED_SUR_SOL, .2);
    tig.t.rotation.y = -Math.PI / 2;
    pap.root.position.set(x - .8, 2 + Math.sin(temps * 1.6) * .4, .7);
    pap.m.scale.y = .2 * (.6 + .4 * Math.abs(Math.sin(temps * 12)));
    luc.position.set(x - 2.8, 2.2 + Math.sin(temps * 3) * .2, .7);
    lum.position.copy(luc.position);
    lucioles.forEach((l, i) => {
      l.position.set((i * 1.7 + temps * .25) % 12 + 1, .8 + (i * .73) % 2.8, .8);
    });
    this.animerTigre(tig, temps);
    hero.maj(dt);
    this.cameraSuivre(0);
    this.rendu.render(this.scene, this.camera);
  }

  syncJeu(dt, S) {
    if (this.menuActeurs) { this.menuActeurs = null; this.vider(); }
    const { L, P, cam, temps, secX, secY } = S;
    if (!this.dyn.hero) this.chargerNiveau(L, P);
    const g = this.dyn;

    this.cameraSuivre(cam, secX, secY);

    const hero = g.hero;
    hero.root.position.set(gx(P.x + P.w / 2), gy(P.y + P.h) + PIED_SUR_SOL, .25);
    hero.face(P.dir, dt);
    const vit = Math.abs(P.vx);
    if (P.dash > 0) hero.jouer('jog', .08, 1.8);
    else if (!P.sol) hero.jouer('jump-2', .12, 1);
    else if (vit > 110) hero.jouer('jog', .15, .9 + Math.min(.6, vit / 380));
    else if (vit > 18) hero.jouer('walk', .15, .9 + Math.min(.7, vit / 180));
    else hero.jouer('idle-a', .2, 1);
    hero.modele.rotation.z = P.dash > 0 ? -P.dir * .25 : 0;
    hero.root.visible = !(P.inv > 0 && Math.floor(temps * 16) % 2);
    hero.maj(dt);
    g.heroLum.intensity = P.allume ? 1.2 : .25;

    const lx = gx(P.x + P.w / 2 - P.dir * .45);
    const ly = gy(P.y - 4 + Math.sin(temps * 4) * .12);
    g.luciole.position.set(lx, ly, .85);
    g.luciole.scale.setScalar(P.allume ? .75 : .3 + P.lum / 30);
    g.lucioleLum.position.set(lx, ly, .95);
    g.lucioleLum.intensity = P.allume ? 2.2 : .4;
    if (g.ambNoir) g.ambNoir.position.set(lx, 2.4, 3);

    const but = L.objets.find(o => o.k === 't' && !o.pris) || L.objets.find(o => o.k === 'etoile' && !o.pris);
    const bx = but ? but.x : (L.boss ? L.boss.x + L.boss.w / 2 : (L.d.long - 2) * 32);
    const sens = Math.sign(bx - P.x) || 1;
    g.papillon.root.position.set(gx(P.x + P.w / 2 + sens * (1 + Math.sin(temps * 2) * .17)), gy(P.y - 10 + Math.sin(temps * 5) * .15), .9);
    g.papillon.root.rotation.y = sens > 0 ? .4 : -.4;
    g.papillon.m.scale.y = .2 * (.55 + .45 * Math.abs(Math.sin(temps * 12)));

    L.plats.forEach((p, i) => g.plats[i].position.set(gx(p.x) + p.w * PX / 2, gy(p.y) - p.h * PX / 2, 0));
    L.portes.forEach((o, i) => { g.portes[i].visible = !o.actif; });
    L.leviers.forEach((v, i) => {
      const e = g.leviers[i];
      e.bras.rotation.z = v.actif ? .65 : -.65;
      e.boule.material.color = coul(v.actif ? '#6ee7a8' : '#ff5b3a');
      e.boule.material.emissive = coul(v.actif ? '#30c878' : '#ff4422');
      e.haloL.material.color = coul(v.actif ? '#6ee7a8' : '#ff5b3a');
    });
    L.lanternes.forEach((a, i) => {
      const e = g.lanternes[i];
      e.lum.intensity = a.allume ? 2.4 + Math.sin(temps * 6 + i) * .2 : 0;
      e.h.material.opacity = a.allume ? .8 : 0;
      e.flamme.visible = a.allume;
    });
    L.chutes.forEach((c, i) => {
      const e = g.chutes[i];
      e.visible = c.etat !== 3;
      e.position.set(gx(c.x) + .33, gy(c.y) + .35, .3);
      e.rotation.z = c.etat === 2 ? Math.sin(temps * 25) * .15 : 0;
    });
    L.dards.forEach((a, i) => {
      const e = g.bal || g.dards[i];
      while (e.bal.length < a.bal.length) {
        const d = new THREE.Mesh(geom.cone, new THREE.MeshStandardMaterial({ color: '#dfe5ec', metalness: .8, roughness: .2 }));
        d.scale.set(.1, .32, .1); d.rotation.z = Math.PI / 2;
        this.monde.add(d); e.bal.push(d);
      }
      e.bal.forEach((m, k) => {
        const projectile = a.bal[k];
        m.visible = Boolean(projectile);
        if (!projectile) return;
        m.position.set(gx(projectile.x), gy(projectile.y), .5);
        m.rotation.z = projectile.vx > 0 ? -Math.PI / 2 : Math.PI / 2;
      });
    });
    L.drapeaux.forEach((f, i) => {
      const e = g.drapeaux[i];
      e.drap.material.color = coul(f.pris ? '#ffd21f' : '#666');
      e.drap.material.emissiveIntensity = f.pris ? .5 : 0;
      e.h.material.opacity = f.pris ? .6 : 0;
    });
    L.objets.forEach((o, i) => {
      const m = g.objets[i];
      m.visible = !o.pris;
      m.position.y = gy(o.y + Math.sin(temps * 3 + o.phase) * .1);
      m.rotation.y = temps * 1.2 + o.phase;
    });
    L.ennemis.forEach((e, i) => {
      const a = g.ennemis[i];
      a.root.visible = !e.mort;
      if (e.mort) return;
      a.root.position.set(gx(e.x + 22), gy(e.y + 22) + PIED_SUR_SOL, .2);
      a.face(e.v > 0 ? 1 : -1, dt);
      a.jouer('zombie-walk', .15, 1 + i * .08);
      a.maj(dt);
      a.plaque.position.y = .95 + Math.sin(temps * 4 + e.phase) * .035;
    });
    g.scies.forEach((s, i) => {
      const [x, y, a] = L.d.scies[i];
      s.position.set(gx(x) + Math.sin(temps * (1.6 + i * .2)) * a * PX, gy(y) + .33, .35);
      s.rotation.z = temps * 9;
    });
    g.feux.forEach((e, i) => {
      const t = (temps + i * .7) % 3;
      const on = t < 1.2;
      e.fl.visible = e.fl2.visible = on;
      e.lum.intensity = on ? 2 : 0;
      e.h.material.opacity = on ? .7 : 0;
      if (on) e.fl.scale.y = 1.3 + Math.sin(temps * 20 + i) * .25;
    });

    const b = L.boss;
    if (b && !b.mort && !(b.blesse > 0 && Math.floor(temps * 14) % 2)) {
      if (b.k === 'tigre' && g.tigre) {
        const tig = g.tigre;
        tig.g.visible = true;
        tig.g.position.set(gx(b.x + b.w / 2), gy(b.y + b.h) + PIED_SUR_SOL, .2);
        const vers = P.x < b.x + b.w / 2 ? -1 : 1;
        tig.tour += (((vers >= 0 ? Math.PI / 2 : -Math.PI / 2) - tig.tour + Math.PI * 3) % (Math.PI * 2) - Math.PI) * Math.min(1, dt * 10);
        tig.t.rotation.y = tig.tour;
        this.animerTigre(tig, temps, b.etat, b.blesse > 0);
      } else if (g.gomme) {
        g.gomme.g.visible = true;
        g.gomme.g.position.set(gx(b.x + b.w / 2), gy(b.y + b.h), .2);
        const sq = b.etat === 'charge' ? 1.15 : 1 + Math.sin(temps * 5) * .03;
        g.gomme.g.scale.set(1 / sq, sq, 1);
        g.gomme.mot.material.opacity = b.etat === 'sonne' ? .5 : 1;
      }
    } else {
      if (g.tigre) g.tigre.g.visible = false;
      if (g.gomme) g.gomme.g.visible = false;
    }
    if (g.sortie) g.sortie.children.forEach(c => { if (c.material?.emissive) c.material.emissiveIntensity = L.trema >= L.total ? 1.4 : .1; });

    this.rendu.render(this.scene, this.camera);
  }
}

const T32 = 32;
