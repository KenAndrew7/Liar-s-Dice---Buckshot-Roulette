import React, { useState, useEffect, useRef } from 'react';

// --- GAME CONSTANTS ---
const MAX_HEALTH = 5;
const CYLINDER_CAPACITY = 6;
const STARTING_DICE = 5;
const ITEM_TYPES = ['MAGNIFYING_GLASS', 'CIGARETTES', 'HANDCUFFS', 'LOADED_DIE', 'BURNER_PHONE', 'BEER', 'HANDSAW'];

const ITEM_DETAILS = {
  MAGNIFYING_GLASS: { name: 'Magnifying Glass', iconClass: 'uil-search', desc: 'Peek at one of the Dealer\'s dice.', color: 'text-blue-400', border: 'border-blue-900/50' },
  CIGARETTES: { name: 'Cigarettes', iconClass: 'uil-fire', desc: 'Restore one health.', color: 'text-orange-400', border: 'border-orange-900/50' },
  HANDCUFFS: { name: 'Handcuffs', iconClass: 'uil-padlock', desc: 'Force opponent to raise quantity next bid.', color: 'text-zinc-300', border: 'border-zinc-700/50' },
  LOADED_DIE: { name: 'Loaded Die', iconClass: 'uil-cube', desc: 'Flip one of your dice to a 6.', color: 'text-red-500', border: 'border-red-900/50' },
  BURNER_PHONE: { name: 'Burner Phone', iconClass: 'uil-mobile-android', desc: 'Check if the current chamber is live.', color: 'text-green-400', border: 'border-green-900/50' },
  BEER: { name: 'Cold Beer', iconClass: 'uil-glass', desc: 'Safely eject the current shell from the chamber.', color: 'text-yellow-500', border: 'border-yellow-900/50' },
  HANDSAW: { name: 'Handsaw', iconClass: 'uil-wrench', desc: 'Saw the barrel. Next live round deals double damage.', color: 'text-purple-500', border: 'border-purple-900/50' },
};

// --- AUDIO ENGINE ---
class SoundFX {
    constructor() {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    }
    playTone(freq, type, duration, vol = 0.5) {
        if(this.ctx.state === 'suspended') this.ctx.resume();
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        gain.gain.setValueAtTime(vol, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + duration);
        osc.start();
        osc.stop(this.ctx.currentTime + duration);
    }
    playNoise(duration, vol = 0.5) {
        if(this.ctx.state === 'suspended') this.ctx.resume();
        const bufferSize = this.ctx.sampleRate * duration;
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
        const noise = this.ctx.createBufferSource();
        noise.buffer = buffer;
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 2000;
        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(vol, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + duration);
        noise.connect(filter);
        filter.connect(gain);
        gain.connect(this.ctx.destination);
        noise.start();
    }
    bang() {
        this.playNoise(0.7, 1.5);
        this.playTone(80, 'sine', 1.0, 1.5); 
        setTimeout(() => this.playTone(7500, 'sine', 3.0, 0.05), 100); 
    }
    click() {
        this.playTone(1200, 'triangle', 0.05, 0.4); 
        setTimeout(() => this.playTone(800, 'square', 0.05, 0.2), 20); 
    }
    blankClick() {
        this.playTone(1500, 'triangle', 0.05, 0.6); 
        this.playTone(800, 'square', 0.1, 0.3); 
        this.playNoise(0.08, 0.5); 
    }
    spin() {
        let time = 0;
        for(let i = 0; i < 20; i++) {
            time += 20 + (i * 4); 
            setTimeout(() => this.playTone(900, 'square', 0.02, 0.1), time);
        }
    }
    clatter() {
        for(let i = 0; i < 12; i++) {
            setTimeout(() => {
                this.playTone(1000 + Math.random() * 800, 'triangle', 0.03, 0.1);
                this.playNoise(0.04, 0.05);
            }, Math.random() * 600); 
        }
    }
    raise() {
        this.playTone(150, 'triangle', 0.1, 0.6);
        setTimeout(() => this.playTone(100, 'sine', 0.2, 0.4), 50);
    }
    thud() {
        this.playTone(100, 'sine', 0.1, 0.8);
        this.playNoise(0.1, 0.2);
    }
    liar() {
        this.playTone(60, 'sawtooth', 0.8, 0.8);
        this.playNoise(0.2, 0.3);
    }
}
const sfx = new SoundFX();

// --- THREE.JS CONTROLLER ---
class SceneController {
  constructor() {
    this.initialized = false;
    this.tweens = [];
    this.diceMeshes = { player: [], dealer: [] };
    this.dealerQuestionMarks = [];
    this.materials = {};
  }

  init(container) {
    if (this.initialized) {
        container.innerHTML = '';
        container.appendChild(this.renderer.domElement);
        return;
    }
    const THREE = window.THREE;
    
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x020202);
    this.scene.fog = new THREE.FogExp2(0x020202, 0.04);

    this.camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
    this.camera.position.set(0, 8, 10);
    this.camera.lookAt(0, 0, 0);
    this.defaultCamPos = this.camera.position.clone();
    this.defaultCamRot = this.camera.rotation.clone();

    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputEncoding = THREE.sRGBEncoding;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    container.appendChild(this.renderer.domElement);

    const canvasEnv = document.createElement('canvas');
    canvasEnv.width = 512; canvasEnv.height = 256;
    const ctxEnv = canvasEnv.getContext('2d');
    ctxEnv.fillStyle = '#050505'; ctxEnv.fillRect(0,0,512,256);
    ctxEnv.fillStyle = '#ffffff'; ctxEnv.fillRect(200, 50, 112, 50);
    const envTexture = new THREE.CanvasTexture(canvasEnv);
    envTexture.mapping = THREE.EquirectangularReflectionMapping;
    this.scene.environment = envTexture;

    const ambient = new THREE.AmbientLight(0x222233, 0.1); 
    this.scene.add(ambient);

    this.spotLight = new THREE.SpotLight(0xffeedd, 1.8); 
    this.spotLight.position.set(0, 12, 0); 
    this.spotLight.angle = Math.PI / 4;
    this.spotLight.penumbra = 1.0; 
    this.spotLight.decay = 2.0;
    this.spotLight.distance = 30;
    this.spotLight.castShadow = true;
    this.spotLight.shadow.mapSize.width = 2048;
    this.spotLight.shadow.mapSize.height = 2048;
    this.spotLight.shadow.bias = -0.0005;
    this.scene.add(this.spotLight);

    this.flashLight = new THREE.PointLight(0xffaa00, 0, 15);
    this.flashLight.position.set(0, 2, 0);
    this.scene.add(this.flashLight);

    this.materials.table = new THREE.MeshStandardMaterial({ color: 0x050505, roughness: 1.0, metalness: 0.0 });
    this.materials.gunMetalDark = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.15, metalness: 0.9, envMapIntensity: 1.5 });
    this.materials.gunMetalLight = new THREE.MeshStandardMaterial({ color: 0x333333, roughness: 0.2, metalness: 0.9, envMapIntensity: 1.5 });
    this.materials.woodGrip = new THREE.MeshStandardMaterial({ color: 0x211108, roughness: 0.8, metalness: 0.1 });

    const tableGeo = new THREE.PlaneGeometry(100, 100);
    const table = new THREE.Mesh(tableGeo, this.materials.table);
    table.rotation.x = -Math.PI / 2;
    table.receiveShadow = true;
    this.scene.add(table);

    this.buildRevolver(THREE);
    this.buildDiceSystem(THREE);

    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    });

    this.initialized = true;
    this.animate();
  }

  buildRevolver(THREE) {
    this.revolverGroup = new THREE.Group();
    this.revolverGroup.position.set(0, 0.9, 0);
    this.revolverBaseY = 0.9;
    
    if (window.THREE.GLTFLoader) {
        const loader = new window.THREE.GLTFLoader();
        const sketchfabUrl = ""; 
        if (sketchfabUrl) {
            loader.load(sketchfabUrl, (gltf) => {
                const model = gltf.scene;
                model.scale.set(0.1, 0.1, 0.1); 
                this.revolverGroup.add(model);
                this.hasExternalModel = true;
            }, undefined, (e) => console.warn("GLTF Load failed, using procedural."));
        }
    }

    this.proceduralGun = new THREE.Group();

    const barrelGeo = new THREE.CylinderGeometry(0.11, 0.14, 1.8, 24);
    const barrel = new THREE.Mesh(barrelGeo, this.materials.gunMetalLight);
    barrel.rotation.z = Math.PI / 2;
    barrel.position.set(1.2, 0.35, 0);
    barrel.castShadow = true;
    this.proceduralGun.add(barrel);

    const lugGeo = new THREE.BoxGeometry(1.6, 0.12, 0.12);
    const lug = new THREE.Mesh(lugGeo, this.materials.gunMetalDark);
    lug.position.set(1.1, 0.24, 0);
    lug.castShadow = true;
    this.proceduralGun.add(lug);

    const ribGeo = new THREE.BoxGeometry(1.6, 0.05, 0.1);
    const rib = new THREE.Mesh(ribGeo, this.materials.gunMetalDark);
    rib.position.set(1.1, 0.47, 0);
    this.proceduralGun.add(rib);

    const frameGeo = new THREE.BoxGeometry(0.8, 0.6, 0.28);
    const frame = new THREE.Mesh(frameGeo, this.materials.gunMetalDark);
    frame.position.set(-0.4, 0.15, 0);
    frame.castShadow = true;
    this.proceduralGun.add(frame);

    const guardGeo = new THREE.TorusGeometry(0.2, 0.03, 8, 24, Math.PI);
    const guard = new THREE.Mesh(guardGeo, this.materials.gunMetalDark);
    guard.position.set(-0.1, 0.05, 0);
    guard.castShadow = true;
    this.proceduralGun.add(guard);

    const gripGeo = new THREE.BoxGeometry(0.35, 1.0, 0.22);
    const grip = new THREE.Mesh(gripGeo, this.materials.woodGrip);
    grip.position.set(-0.7, -0.3, 0);
    grip.rotation.z = -Math.PI / 6;
    grip.castShadow = true;
    this.proceduralGun.add(grip);

    const gripPanelGeo = new THREE.BoxGeometry(0.3, 0.9, 0.28);
    const gripPanel = new THREE.Mesh(gripPanelGeo, this.materials.gunMetalDark);
    gripPanel.position.set(-0.7, -0.3, 0);
    gripPanel.rotation.z = -Math.PI / 6;
    this.proceduralGun.add(gripPanel);

    this.cylinderArm = new THREE.Group();
    this.cylinderArm.position.set(0.3, 0.25, 0); 
    
    const cylGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.9, 32);
    this.cylinder = new THREE.Mesh(cylGeo, this.materials.gunMetalLight);
    this.cylinder.rotation.z = Math.PI / 2;
    this.cylinder.position.set(-0.1, 0, 0); 
    this.cylinder.castShadow = true;
    
    const holeGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.91, 12);
    const holeMat = new THREE.MeshBasicMaterial({ color: 0x000000 });
    for(let i=0; i<6; i++) {
        const hole = new THREE.Mesh(holeGeo, holeMat);
        const angle = (i / 6) * Math.PI * 2;
        hole.position.set(Math.cos(angle)*0.18, 0, Math.sin(angle)*0.18);
        this.cylinder.add(hole);
        
        const fluteGeo = new THREE.CylinderGeometry(0.06, 0.06, 0.9, 8);
        const flute = new THREE.Mesh(fluteGeo, this.materials.gunMetalDark);
        flute.position.set(Math.cos(angle + Math.PI/6)*0.32, 0, Math.sin(angle + Math.PI/6)*0.32);
        this.cylinder.add(flute);
    }
    
    this.cylinderArm.add(this.cylinder);
    this.proceduralGun.add(this.cylinderArm);

    this.hammerGroup = new THREE.Group();
    this.hammerGroup.position.set(-0.75, 0.4, 0); 
    const hammerGeo = new THREE.BoxGeometry(0.15, 0.25, 0.1);
    this.hammer = new THREE.Mesh(hammerGeo, this.materials.gunMetalLight);
    this.hammer.position.set(0, 0.1, 0);
    this.hammer.castShadow = true;
    this.hammerGroup.add(this.hammer);
    this.proceduralGun.add(this.hammerGroup);

    this.revolverGroup.add(this.proceduralGun);
    this.scene.add(this.revolverGroup);
  }

  buildDiceSystem(THREE) {
    this.diceTextures = [];
    for(let i=1; i<=6; i++) {
        const canvas = document.createElement('canvas');
        canvas.width = 256; canvas.height = 256;
        const ctx = canvas.getContext('2d');
        
        ctx.fillStyle = '#dcd4c6'; 
        ctx.fillRect(0, 0, 256, 256);
        ctx.fillStyle = '#111'; 
        const drawPip = (x, y) => { ctx.beginPath(); ctx.arc(x, y, 24, 0, Math.PI*2); ctx.fill(); };
        const center = 128, offset = 64;
        
        if(i===1 || i===3 || i===5) drawPip(center, center);
        if(i>1) { drawPip(center-offset, center-offset); drawPip(center+offset, center+offset); }
        if(i>3) { drawPip(center+offset, center-offset); drawPip(center-offset, center+offset); }
        if(i===6) { drawPip(center-offset, center); drawPip(center+offset, center); }

        const tex = new THREE.CanvasTexture(canvas);
        tex.anisotropy = this.renderer.capabilities.getMaxAnisotropy();
        this.diceTextures.push(tex);
    }

    const boxGeo = new THREE.BoxGeometry(0.6, 0.6, 0.6);

    const questionCanvas = document.createElement('canvas');
    questionCanvas.width = 128;
    questionCanvas.height = 128;
    const questionCtx = questionCanvas.getContext('2d');
    questionCtx.clearRect(0, 0, 128, 128);
    questionCtx.fillStyle = 'rgba(255,255,255,0.55)';
    questionCtx.font = 'bold 88px Georgia';
    questionCtx.textAlign = 'center';
    questionCtx.textBaseline = 'middle';
    questionCtx.fillText('?', 64, 66);
    const questionTexture = new THREE.CanvasTexture(questionCanvas);
    const questionMaterial = new THREE.SpriteMaterial({
      map: questionTexture,
      color: 0xbfc4d0,
      transparent: true,
      opacity: 0.2,
      depthWrite: false,
    });
    
    const createDie = () => {
        const matParams = { roughness: 0.6, metalness: 0.2, envMapIntensity: 0.5 }; 
        const materials = [
            new THREE.MeshStandardMaterial({ map: this.diceTextures[0], ...matParams }),
            new THREE.MeshStandardMaterial({ map: this.diceTextures[5], ...matParams }),
            new THREE.MeshStandardMaterial({ map: this.diceTextures[1], ...matParams }),
            new THREE.MeshStandardMaterial({ map: this.diceTextures[4], ...matParams }),
            new THREE.MeshStandardMaterial({ map: this.diceTextures[2], ...matParams }),
            new THREE.MeshStandardMaterial({ map: this.diceTextures[3], ...matParams }),
        ];
        const mesh = new THREE.Mesh(boxGeo, materials);
        mesh.castShadow = true; 
        mesh.receiveShadow = true;
        mesh.position.y = -10;
        this.scene.add(mesh);
        return mesh;
    };

    for(let i=0; i<5; i++) {
        this.diceMeshes.player.push(createDie());
        this.diceMeshes.dealer.push(createDie());
        const mark = new THREE.Sprite(questionMaterial.clone());
        mark.visible = false;
        mark.scale.set(0.45, 0.45, 0.45);
        this.scene.add(mark);
        this.dealerQuestionMarks.push(mark);
    }
  }

  setDealerQuestionMarksVisible(visible, count = 0) {
      this.dealerQuestionMarks.forEach((mark, i) => {
          mark.visible = visible && i < count;
      });
  }

  addTween(obj, prop, target, duration, easing = 'easeOutCubic', onComplete = null) {
      this.tweens.push({
          obj, prop, start: obj[prop], target, duration, 
          startTime: performance.now(), easing, onComplete
      });
  }

  tweenVector(obj, prop, targetVec, duration, easingOrOnComplete, onComplete) {
      let ease = 'easeOutCubic';
      let cb = onComplete;
      if (typeof easingOrOnComplete === 'function') cb = easingOrOnComplete;
      else if (typeof easingOrOnComplete === 'string') ease = easingOrOnComplete;

      this.addTween(obj[prop], 'x', targetVec.x, duration, ease);
      this.addTween(obj[prop], 'y', targetVec.y, duration, ease);
      this.addTween(obj[prop], 'z', targetVec.z, duration, ease, cb);
  }

  playReloadAnimation(onComplete) {
      const THREE = window.THREE;
      this.tweenVector(this.camera, 'position', new THREE.Vector3(2, 3.5, 3), 1000);
      this.tweenVector(this.camera, 'rotation', new THREE.Euler(-Math.PI/6, Math.PI/8, 0), 1000, () => {
          
          if(this.cylinderArm && !this.hasExternalModel) {
            this.addTween(this.cylinderArm.rotation, 'x', Math.PI/2.5, 500, 'easeOutBounce', () => {
                sfx.spin(); 
                this.addTween(this.cylinder.rotation, 'x', this.cylinder.rotation.x + Math.PI * 15, 2500, 'easeInOutCubic', () => {
                    this.addTween(this.cylinderArm.rotation, 'x', 0, 300, 'easeInCubic', () => {
                        sfx.click();
                        this.tweenVector(this.camera, 'position', this.defaultCamPos, 1000);
                        this.tweenVector(this.camera, 'rotation', this.defaultCamRot, 1000, onComplete);
                    });
                });
            });
          } else {
             setTimeout(() => {
                sfx.spin();
                setTimeout(() => {
                    sfx.click();
                    this.tweenVector(this.camera, 'position', this.defaultCamPos, 1000);
                    this.tweenVector(this.camera, 'rotation', this.defaultCamRot, 1000, onComplete);
                }, 2500);
             }, 500);
          }
      });
  }

  getRotationForFace(face) {
      const THREE = window.THREE;
      switch(face) {
          case 1: return new THREE.Euler(0, 0, Math.PI/2);
          case 6: return new THREE.Euler(0, 0, -Math.PI/2);
          case 2: return new THREE.Euler(0, 0, 0);
          case 5: return new THREE.Euler(Math.PI, 0, 0);
          case 3: return new THREE.Euler(-Math.PI/2, 0, 0);
          case 4: return new THREE.Euler(Math.PI/2, 0, 0);
          default: return new THREE.Euler(0,0,0);
      }
  }

  resetCamera() {
      const THREE = window.THREE;
      this.tweenVector(this.camera, 'position', this.defaultCamPos, 800, 'easeOutCubic');
      this.tweenVector(this.camera, 'rotation', this.defaultCamRot, 800, 'easeOutCubic');
      this.addTween(this.spotLight.color, 'r', 1.0, 800);
      this.addTween(this.spotLight.color, 'g', 0.93, 800); 
      this.addTween(this.spotLight.color, 'b', 0.86, 800);
      this.addTween(this.spotLight, 'intensity', 1.8, 800); 
  }

  playRaise() {
      const THREE = window.THREE;
      sfx.raise();
      sfx.thud();
      this.tweenVector(this.camera, 'position', new THREE.Vector3(0, 6.0, 7.5), 150, 'easeOutCubic', () => {
          this.tweenVector(this.camera, 'position', this.defaultCamPos, 500, 'easeOutCubic');
      });
      this.addTween(this.camera.rotation, 'z', (Math.random()-0.5)*0.06, 50, 'linear', () => {
         this.addTween(this.camera.rotation, 'z', 0, 150, 'easeOutCubic');
      });
      this.addTween(this.spotLight, 'intensity', 8, 100, 'easeOutCubic', () => {
          this.addTween(this.spotLight, 'intensity', 1.8, 500);
      });
  }

  playLiar() {
      const THREE = window.THREE;
      sfx.liar();
      this.tweenVector(this.camera, 'position', new THREE.Vector3(0, 4.0, 5.0), 300, 'easeOutBounce');
      this.tweenVector(this.camera, 'rotation', new THREE.Euler(-Math.PI/4, 0, 0), 300, 'easeOutCubic');
      this.addTween(this.spotLight.color, 'g', 0.05, 300);
      this.addTween(this.spotLight.color, 'b', 0.05, 300);
      this.addTween(this.spotLight, 'intensity', 5, 300);
  }

  playDiceRoll(playerVals, dealerVals) {
      this.resetCamera();
      const THREE = window.THREE;
      
      const rollSet = (meshes, vals, zOffset) => {
          meshes.forEach(m => m.position.y = -10);
          vals.forEach((val, i) => {
              const mesh = meshes[i];
              mesh.position.set((Math.random() - 0.5) * 4, 5, zOffset + (Math.random() - 0.5) * 2);
              mesh.rotation.set(Math.random()*Math.PI, Math.random()*Math.PI, Math.random()*Math.PI);
              
              const targetPos = new THREE.Vector3((i - vals.length/2)*1.2 + 0.6, 0.3, zOffset + (Math.random()*0.4 - 0.2));
              const targetRot = this.getRotationForFace(val);
              targetRot.y += (Math.random() - 0.5) * 0.5;

              this.tweenVector(mesh, 'position', targetPos, 800 + Math.random()*400, 'easeOutBounce');
              this.tweenVector(mesh, 'rotation', targetRot, 800 + Math.random()*400);
          });
      };

      sfx.clatter();
      rollSet(this.diceMeshes.player, playerVals, 3);
      rollSet(this.diceMeshes.dealer, dealerVals.map(()=>1), -3); 
      this.diceMeshes.dealer.forEach(m => m.material.forEach(mat => { mat.color.setHex(0x333333); })); 
  }

  revealDealerDice(dealerVals) {
      dealerVals.forEach((val, i) => {
          const mesh = this.diceMeshes.dealer[i];
          if (!mesh) return;
          mesh.material.forEach(mat => mat.color.setHex(0xffffff)); 
          const targetRot = this.getRotationForFace(val);
          this.tweenVector(mesh, 'rotation', targetRot, 500, 'easeOutBounce');
      });
  }

  playShoot(targetIsPlayer, isLive, onComplete) {
      const THREE = window.THREE;
      const targetPos = targetIsPlayer ? new THREE.Vector3(0, 3, 4.5) : new THREE.Vector3(0, 3, -3);
      const targetRot = targetIsPlayer ? new THREE.Euler(0, -Math.PI/2, 0) : new THREE.Euler(0, Math.PI/2, 0);
      const camTargetPos = targetIsPlayer ? new THREE.Vector3(0, 3.5, 7.5) : new THREE.Vector3(0, 6, 7);

      this.tweenVector(this.camera, 'position', camTargetPos, 800, 'easeOutCubic');
      this.tweenVector(this.revolverGroup, 'position', targetPos, 800);
      this.tweenVector(this.revolverGroup, 'rotation', targetRot, 800, () => {
          
          const fireAction = () => {
              if (isLive) {
                  sfx.bang(); 
                  const kickDir = targetIsPlayer ? -1.5 : 1.5;
                  const rotKick = targetIsPlayer ? Math.PI/4 : -Math.PI/4;

                  this.addTween(this.revolverGroup.position, 'z', targetPos.z + kickDir, 50, 'easeOutCubic', () => {
                      this.addTween(this.revolverGroup.position, 'z', targetPos.z, 600, 'easeOutCubic');
                  });
                  this.addTween(this.revolverGroup.position, 'y', targetPos.y + 1.2, 50, 'easeOutCubic', () => {
                      this.addTween(this.revolverGroup.position, 'y', targetPos.y, 600, 'easeOutCubic');
                  });
                  
                  const startRotZ = this.revolverGroup.rotation.z;
                  this.addTween(this.revolverGroup.rotation, 'z', startRotZ + rotKick, 50, 'easeOutCubic', () => {
                      this.addTween(this.revolverGroup.rotation, 'z', startRotZ, 600, 'easeOutCubic');
                  });

                  this.flashLight.intensity = 50; 
                  this.addTween(this.flashLight, 'intensity', 0, 200);
                  
                  const shake = setInterval(() => {
                      this.camera.position.x = camTargetPos.x + (Math.random()-0.5)*1.5;
                      this.camera.position.y = camTargetPos.y + (Math.random()-0.5)*1.5;
                  }, 16);
                  setTimeout(() => {
                      clearInterval(shake);
                      this.tweenVector(this.camera, 'position', camTargetPos, 300, 'easeOutCubic');
                  }, 400);
              } else {
                  sfx.blankClick(); 
              }
              
              setTimeout(() => {
                  this.tweenVector(this.camera, 'position', this.defaultCamPos, 1000, 'easeOutCubic');
                  this.tweenVector(this.revolverGroup, 'position', new THREE.Vector3(0, this.revolverBaseY, 0), 1000);
                  this.tweenVector(this.revolverGroup, 'rotation', new THREE.Euler(0, 0, 0), 1000, onComplete);
              }, 1200);
          };

          if (this.hammerGroup && !this.hasExternalModel) {
            this.addTween(this.hammerGroup.rotation, 'z', Math.PI/4, 400, 'easeOutCubic', () => {
                sfx.click();
                setTimeout(() => {
                    this.addTween(this.hammerGroup.rotation, 'z', 0, 30, 'linear', fireAction);
                }, 600);
            });
          } else {
             setTimeout(fireAction, 1000);
          }
      });
  }

  aimAtTarget(targetIsPlayer, onComplete) {
      const THREE = window.THREE;
      const targetPos = targetIsPlayer ? new THREE.Vector3(0, 3, 4.5) : new THREE.Vector3(0, 3, -3);
      const targetRot = targetIsPlayer ? new THREE.Euler(0, -Math.PI/2, 0) : new THREE.Euler(0, Math.PI/2, 0);
      const camTargetPos = targetIsPlayer ? new THREE.Vector3(0, 3.5, 7.5) : new THREE.Vector3(0, 6, 7);

      this.tweenVector(this.camera, 'position', camTargetPos, 700, 'easeOutCubic');
      this.tweenVector(this.revolverGroup, 'position', targetPos, 700);
      this.tweenVector(this.revolverGroup, 'rotation', targetRot, 700, onComplete);
  }

  ease(t, type) {
      if(type === 'easeOutCubic') return 1 - Math.pow(1 - t, 3);
      if(type === 'easeInOutCubic') return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      if(type === 'easeInCubic') return t * t * t;
      if(type === 'easeOutBounce') {
          const n1 = 7.5625, d1 = 2.75;
          if (t < 1 / d1) return n1 * t * t;
          else if (t < 2 / d1) return n1 * (t -= 1.5 / d1) * t + 0.75;
          else if (t < 2.5 / d1) return n1 * (t -= 2.25 / d1) * t + 0.9375;
          else return n1 * (t -= 2.625 / d1) * t + 0.984375;
      }
      return t;
  }

  animate() {
      requestAnimationFrame(() => this.animate());
      const now = performance.now();
      for (let i = this.tweens.length - 1; i >= 0; i--) {
          const tw = this.tweens[i];
          let progress = (now - tw.startTime) / tw.duration;
          if (progress >= 1) progress = 1;
          const eased = this.ease(progress, tw.easing);
          tw.obj[tw.prop] = tw.start + (tw.target - tw.start) * eased;
          if (progress === 1) {
              if (typeof tw.onComplete === 'function') tw.onComplete(); 
              this.tweens.splice(i, 1);
          }
      }

      if (this.revolverGroup && this.revolverGroup.position.y < 1.0 && this.revolverGroup.position.z === 0) {
          this.revolverGroup.position.y = this.revolverBaseY + Math.sin(now * 0.002) * 0.04;
          this.revolverGroup.rotation.z = Math.sin(now * 0.001) * 0.02;
      }
      this.dealerQuestionMarks.forEach((mark, i) => {
          const die = this.diceMeshes.dealer[i];
          if (!mark.visible || !die) return;
          mark.position.set(die.position.x, die.position.y + 0.62, die.position.z);
      });
      this.renderer.render(this.scene, this.camera);
  }
}
const gameRenderer = new SceneController();

// --- REACT APP ---
export default function App() {
  const containerRef = useRef(null);
  const [threeLoaded, setThreeLoaded] = useState(false);
  const createFighterState = () => ({ hp: MAX_HEALTH, diceCount: STARTING_DICE, dice: [], items: [] });

  const [gameState, setGameState] = useState('START'); 
  const [player, setPlayer] = useState(createFighterState);
  const [dealer, setDealer] = useState(createFighterState);
  const [cylinder, setCylinder] = useState([]); 
  const [chamberIndex, setChamberIndex] = useState(0);
  const [gunStats, setGunStats] = useState({ live: 0, blank: 0 }); 
  const [aiDifficulty, setAiDifficulty] = useState('NORMAL');
  const [devMode, setDevMode] = useState(false);
  const [bid, setBid] = useState({ qty: 0, face: 0, owner: null });
  const [playerInput, setPlayerInput] = useState({ qty: 1, face: 2 });
  const [logs, setLogs] = useState(["Sit down. Don't look away."]);
  
  const [dealerHandcuffed, setDealerHandcuffed] = useState(false);
  const [sawedOff, setSawedOff] = useState(false);
  const [shooter, setShooter] = useState(null);
  const [target, setTarget] = useState(null); 
  const [activeItem, setActiveItem] = useState(null);
  const [msgPopup, setMsgPopup] = useState("");

  const logsEndRef = useRef(null);
  const playerRef = useRef(player);
  const dealerRef = useRef(dealer);

  // --- Movable UI State ---
  const [bidPanelPos, setBidPanelPos] = useState({ x: window.innerWidth / 2 - 160, y: window.innerHeight / 2 - 150 });
  const [isDragging, setIsDragging] = useState(false);
  const dragRef = useRef({ startX: 0, startY: 0, initPosX: 0, initPosY: 0 });

  useEffect(() => {
    const uniconsLink = document.createElement('link');
    uniconsLink.rel = 'stylesheet';
    uniconsLink.href = 'https://unicons.iconscout.com/release/v4.0.8/css/line.css';
    document.head.appendChild(uniconsLink);

    if (window.THREE && window.THREE.GLTFLoader) { setThreeLoaded(true); return; }
    const script1 = document.createElement('script');
    script1.src = "https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js";
    script1.onload = () => {
        const script2 = document.createElement('script');
        script2.src = "https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/loaders/GLTFLoader.js";
        script2.onload = () => setThreeLoaded(true);
        document.head.appendChild(script2);
    };
    document.head.appendChild(script1);
  }, []);

  useEffect(() => {
    if (threeLoaded && containerRef.current) gameRenderer.init(containerRef.current);
  }, [threeLoaded]);

  useEffect(() => { playerRef.current = player; }, [player]);
  useEffect(() => { dealerRef.current = dealer; }, [dealer]);
  useEffect(() => logsEndRef.current?.scrollIntoView({ behavior: 'smooth' }), [logs]);
  const addLog = (msg) => setLogs(prev => [...prev, msg]);
  const showMsg = (msg) => { setMsgPopup(msg); setTimeout(()=>setMsgPopup(""), 3000); };

  const onPointerDown = (e) => {
    setIsDragging(true);
    dragRef.current = { startX: e.clientX, startY: e.clientY, initPosX: bidPanelPos.x, initPosY: bidPanelPos.y };
    e.target.setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e) => {
    if (!isDragging) return;
    setBidPanelPos({
        x: dragRef.current.initPosX + (e.clientX - dragRef.current.startX),
        y: dragRef.current.initPosY + (e.clientY - dragRef.current.startY)
    });
  };
  const onPointerUp = (e) => {
    setIsDragging(false);
    e.target.releasePointerCapture(e.pointerId);
  };

  const startGame = () => {
    if (sfx.ctx.state === 'suspended') sfx.ctx.resume();
    setPlayer(createFighterState());
    setDealer(createFighterState());
    setLogs([`The contract is sealed. ${aiDifficulty === 'HARD' ? 'Hard' : 'Normal'} dealer sits across from you.`]);
    setShooter(null);
    setTarget(null);
    setBidPanelPos({ x: window.innerWidth / 2 - 160, y: window.innerHeight / 2 - 150 });
    gameRenderer.resetCamera();
    startReloadPhase();
  };

  const startReloadPhase = () => {
    const currentPlayer = playerRef.current;
    const currentDealer = dealerRef.current;
    setGameState('RELOAD');
    setDealerHandcuffed(false);
    setSawedOff(false);
    setShooter(null);
    setTarget(null);

    const liveCount = Math.floor(Math.random() * (CYLINDER_CAPACITY - 1)) + 1;
    const blankCount = CYLINDER_CAPACITY - liveCount;
    let newCyl = Array(liveCount).fill('LIVE').concat(Array(blankCount).fill('BLANK'));
    newCyl.sort(() => Math.random() - 0.5); 
    setCylinder(newCyl);
    setChamberIndex(0);
    setGunStats({ live: liveCount, blank: blankCount });
    addLog(`--- RELOADING ---`);
    addLog(`Dealer inserts ${liveCount} LIVE, ${blankCount} BLANK.`);
    
    const numItems = Math.floor(Math.random() * 2) + 1;
    const pNewItems = [...currentPlayer.items];
    const dNewItems = [...currentDealer.items];
    for(let i=0; i<numItems; i++) {
        if(pNewItems.length < 8) pNewItems.push(ITEM_TYPES[Math.floor(Math.random() * ITEM_TYPES.length)]);
        if(dNewItems.length < 8) dNewItems.push(ITEM_TYPES[Math.floor(Math.random() * ITEM_TYPES.length)]);
    }

    setPlayer(p => ({ ...p, items: pNewItems }));
    setDealer(d => ({ ...d, items: dNewItems }));
    gameRenderer.playReloadAnimation(() => rollDice());
  };

  const rollDice = () => {
    const currentPlayer = playerRef.current;
    const currentDealer = dealerRef.current;
    setGameState('ROLL');
    setShooter(null);
    setTarget(null);
    setBid({ qty: 0, face: 0, owner: null });
    const pDice = Array.from({length: currentPlayer.diceCount}, () => Math.floor(Math.random()*6)+1).sort((a,b)=>a-b);
    const dDice = Array.from({length: currentDealer.diceCount}, () => Math.floor(Math.random()*6)+1).sort((a,b)=>a-b);
    setPlayer(p => ({ ...p, dice: pDice }));
    setDealer(d => ({ ...d, dice: dDice }));
    addLog("Dice are rolled.");
    gameRenderer.playDiceRoll(pDice, dDice);
    setTimeout(() => {
      setGameState('PLAYER_TURN');
      setPlayerInput({ qty: 1, face: 2 });
    }, 2000);
  };

  const maxBidQuantity = player.diceCount + dealer.diceCount;
  const countBidMatches = (face) => {
    const allDice = [...player.dice, ...dealer.dice];
    if (face === 1) return allDice.filter(d => d === 1).length;
    return allDice.filter(d => d === face || d === 1).length;
  };

  const getDealerKnownMatches = (counts, face) => face === 1 ? counts[1] : counts[face] + counts[1];
  const getPlayerFaceChance = (face) => face === 1 ? 1 / 6 : 1 / 3;

  const evaluateDealerBid = (counts, qty, face) => {
    const knownMatches = getDealerKnownMatches(counts, face);
    const baseExpected = knownMatches + player.diceCount * getPlayerFaceChance(face);
    const chamber = cylinder.slice(chamberIndex);
    const blanksLeft = chamber.filter(shell => shell === 'BLANK').length;
    const livesLeft = chamber.length - blanksLeft;
    const pressure = Math.max(0, (2 - dealer.hp) * 0.55) + Math.max(0, (2 - dealer.diceCount) * 0.25);
    const aggression = Math.max(0, (2 - player.hp) * 0.4) + Math.max(0, (2 - player.diceCount) * 0.2);
    const shellFear = chamber.length > 0 ? (livesLeft / chamber.length) * 0.35 : 0;
    const noise = aiDifficulty === 'NORMAL'
      ? (Math.random() - 0.5) * (0.9 + player.diceCount * 0.12)
      : (Math.random() - 0.5) * 0.18;
    const expectedTotal = baseExpected + noise;
    const slack = expectedTotal - qty;
    const certainty = baseExpected / Math.max(1, qty);
    const score =
      slack * 2.2 +
      knownMatches * 0.9 +
      certainty * 1.1 +
      aggression -
      pressure -
      shellFear -
      (face === 1 ? 0.2 : 0) -
      Math.max(0, qty - knownMatches - 1) * 0.22;

    return { knownMatches, expectedTotal, slack, certainty, score, impossible: qty > knownMatches + player.diceCount };
  };

  const buildDealerBidOptions = (counts) => {
    const options = [];
    for (let qty = 1; qty <= maxBidQuantity; qty++) {
      for (let face = 1; face <= 6; face++) {
        if (!isValidBid(qty, face)) continue;
        if (dealerHandcuffed && bid.qty > 0 && qty <= bid.qty) continue;
        options.push({ qty, face, ...evaluateDealerBid(counts, qty, face) });
      }
    }
    return options.sort((a, b) => b.score - a.score);
  };

  const chooseDealerTarget = () => {
    const chamber = cylinder.slice(chamberIndex);
    const totalLeft = chamber.length || CYLINDER_CAPACITY;
    const blanksLeft = chamber.filter(shell => shell === 'BLANK').length;
    const livesLeft = chamber.filter(shell => shell === 'LIVE').length;
    const blankRate = blanksLeft / totalLeft;
    const liveRate = livesLeft / totalLeft;
    const selfScore =
      blankRate * (1.8 + (dealer.hp < player.hp ? 0.8 : 0) + (dealer.diceCount < player.diceCount ? 0.4 : 0)) -
      liveRate * (2.3 + (dealer.hp <= 2 ? 1.3 : 0) + (dealer.diceCount <= 2 ? 0.7 : 0) + (sawedOff ? 0.9 : 0));
    const playerScore =
      liveRate * (2.4 + (player.hp <= 2 ? 1.1 : 0) + (player.diceCount <= 2 ? 0.7 : 0) + (sawedOff ? 0.8 : 0)) -
      blankRate * 0.65;
    const normalBias = aiDifficulty === 'NORMAL' ? 0.45 + (Math.random() - 0.5) * 1.6 : 0;
    return playerScore + normalBias >= selfScore ? 'PLAYER' : 'DEALER';
  };

  const isValidBid = (q, f) => {
    if (q > maxBidQuantity) return false;
    if (bid.qty === 0) return q >= 1 && f >= 1 && f <= 6;
    if (q > bid.qty) return f >= 1 && f <= 6;
    if (q === bid.qty) return f > bid.face && f <= 6;
    return false;
  };

  const submitBid = () => {
    if (!isValidBid(playerInput.qty, playerInput.face)) return;
    setBid({ qty: playerInput.qty, face: playerInput.face, owner: 'PLAYER' });
    addLog(`YOU bid: ${playerInput.qty}x [${playerInput.face}].`);
    gameRenderer.playRaise();
    setGameState('DEALER_TURN');
  };

  const callLiar = (caller) => {
    setGameState('REVEAL');
    const totalCount = countBidMatches(bid.face);
    const bidWasTrue = totalCount >= bid.qty;
    const winner = bidWasTrue ? bid.owner : caller;
    addLog(`${caller === 'PLAYER' ? 'YOU' : 'DEALER'} called LIAR!`);
    gameRenderer.playLiar();
    gameRenderer.revealDealerDice(dealer.dice);
    setTimeout(() => {
        addLog(`Total [${bid.face}] on table${bid.face === 1 ? '' : ' (ones wild)'}: ${totalCount}.`);
        addLog(`Bid was ${bidWasTrue ? 'TRUE' : 'FALSE'}. ${winner} controls the gun.`);
        setShooter(winner);
        setTarget(null);
        setTimeout(() => setGameState('AIM_SELECT'), 2500);
    }, 2000);
  };

  const confirmTarget = (nextTarget) => {
    setTarget(nextTarget);
    addLog(`${shooter === 'PLAYER' ? 'YOU' : 'DEALER'} aim at ${nextTarget}.`);
    gameRenderer.aimAtTarget(nextTarget === 'PLAYER', () => setGameState('SHOOT'));
  };

  const pullTrigger = () => {
    const isLive = cylinder[chamberIndex] === 'LIVE';
    const shooterIsPlayer = shooter === 'PLAYER';
    const targetIsPlayer = target === 'PLAYER';
    const selfInflictedBlank = !isLive && shooter === target;
    setGameState('SHOOTING_ANIMATION'); 
    const dmg = (isLive && sawedOff) ? 2 : (isLive ? 1 : 0);
    
    gameRenderer.playShoot(targetIsPlayer, isLive, () => {
        if (isLive) {
            addLog(`BANG. It was a LIVE round. (${dmg} Damage)`);
            if (targetIsPlayer) {
              setPlayer(p => {
                const nextHp = Math.max(0, p.hp - dmg);
                const nextDiceCount = Math.max(0, p.diceCount - dmg);
                return { ...p, hp: nextHp, diceCount: nextDiceCount, dice: p.dice.slice(0, nextDiceCount) };
              });
            } else {
              setDealer(d => {
                const nextHp = Math.max(0, d.hp - dmg);
                const nextDiceCount = Math.max(0, d.diceCount - dmg);
                return { ...d, hp: nextHp, diceCount: nextDiceCount, dice: d.dice.slice(0, nextDiceCount) };
              });
            }
        } else {
            addLog(`Click. Just a BLANK.`);
            if (selfInflictedBlank) addLog(`${shooterIsPlayer ? 'YOU' : 'DEALER'} keep control of gun.`);
        }
        setSawedOff(false); 

        setTimeout(() => {
            const curPlayerHp = targetIsPlayer && isLive ? Math.max(0, player.hp - dmg) : player.hp;
            const curDealerHp = !targetIsPlayer && isLive ? Math.max(0, dealer.hp - dmg) : dealer.hp;
            if (curPlayerHp <= 0 || curDealerHp <= 0) return setGameState('GAME_OVER');

            if (isLive) {
                addLog("Live hit. Cylinder resets.");
                return setTimeout(startReloadPhase, 1500);
            }

            const nextIdx = chamberIndex + 1;
            setChamberIndex(nextIdx);
            if (nextIdx >= CYLINDER_CAPACITY) {
                addLog("Cylinder is empty.");
                setTimeout(startReloadPhase, 1500);
            } else if (selfInflictedBlank) {
                setTarget(null);
                setTimeout(() => setGameState('AIM_SELECT'), 800);
            } else {
                rollDice();
            }
        }, 1500);
    });
  };

  useEffect(() => {
    if (gameState === 'DEALER_TURN') {
        const timer = setTimeout(executeDealerTurn, 1500 + Math.random() * 1500);
        return () => clearTimeout(timer);
    }
  }, [gameState]);

  const executeDealerTurn = () => {
    const counts = {1:0, 2:0, 3:0, 4:0, 5:0, 6:0};
    dealer.dice.forEach(d => counts[d]++);
    const options = buildDealerBidOptions(counts);
    const currentEval = bid.qty > 0 ? evaluateDealerBid(counts, bid.qty, bid.face) : null;
    const bestBid = options[0];

    if (bid.qty > 0) {
        const callScore =
          (currentEval.impossible ? 3.2 : 0) +
          (-currentEval.slack * 2.4) +
          (dealerHandcuffed ? 0.5 : 0) +
          (dealer.hp <= 2 ? 0.35 : 0) +
          (dealer.diceCount <= 2 ? 0.25 : 0);
        const bestRaiseScore = bestBid ? bestBid.score : -999;
        const threshold = aiDifficulty === 'HARD' ? 0.15 : 0.95;
        if (!bestBid || callScore > bestRaiseScore + threshold) return callLiar('DEALER');
    }

    if (!bestBid) return callLiar('DEALER');

    const chosenBid =
      aiDifficulty === 'NORMAL' && options.length > 1 && Math.random() < 0.28
        ? options[Math.min(options.length - 1, 1 + Math.floor(Math.random() * Math.min(2, options.length - 1)))]
        : bestBid;

    setBid({ qty: chosenBid.qty, face: chosenBid.face, owner: 'DEALER' });
    addLog(`DEALER bids: ${chosenBid.qty}x [${chosenBid.face}].`);
    gameRenderer.playRaise();
    setDealerHandcuffed(false);
    setGameState('PLAYER_TURN');
    
    let suggestQty = chosenBid.qty;
    let suggestFace = chosenBid.face + 1;
    if (suggestFace > 6) {
        suggestFace = 1;
        suggestQty = Math.min(maxBidQuantity, chosenBid.qty + 1);
    }
    setPlayerInput({ qty: suggestQty, face: suggestFace });
  };

  useEffect(() => {
    if (gameState !== 'AIM_SELECT' || shooter !== 'DEALER' || target) return;
    const timer = setTimeout(() => {
      const nextTarget = chooseDealerTarget();
      confirmTarget(nextTarget);
    }, 1400);
    return () => clearTimeout(timer);
  }, [gameState, shooter, target, dealer.hp, player.hp, dealer.diceCount, player.diceCount, cylinder, chamberIndex, sawedOff, aiDifficulty]);

  useEffect(() => {
    if (gameState !== 'SHOOT' || shooter !== 'DEALER') return;
    const timer = setTimeout(pullTrigger, 2000);
    return () => clearTimeout(timer);
  }, [gameState, shooter, target, chamberIndex, cylinder, sawedOff]);

  const handleItemUse = (index) => {
    if (gameState !== 'PLAYER_TURN' || activeItem) return;
    const item = player.items[index];
    
    if (item === 'CIGARETTES' && player.hp === MAX_HEALTH) return showMsg("Health is already full.");
    if (item === 'BEER' && chamberIndex >= CYLINDER_CAPACITY) return showMsg("Chamber is empty.");
    if (item === 'HANDSAW' && sawedOff) return showMsg("Barrel is already sawed off.");

    setPlayer(p => { const arr = [...p.items]; arr.splice(index, 1); return {...p, items: arr}; });
    addLog(`Used ${ITEM_DETAILS[item].name}.`);

    switch(item) {
        case 'MAGNIFYING_GLASS':
            showMsg("One of the dealer's dice is revealed to you.");
            addLog(`[GLIMPSE]: DEALER holds a [${dealer.dice[0]}].`);
            break;
        case 'CIGARETTES':
            setPlayer(p => {
              const nextHp = Math.min(MAX_HEALTH, p.hp + 1);
              return { ...p, hp: nextHp };
            });
            break;
        case 'HANDCUFFS':
            setDealerHandcuffed(true);
            showMsg("Dealer is cuffed. Must raise quantity.");
            break;
        case 'LOADED_DIE':
            setActiveItem('LOADED_DIE');
            showMsg("Select a die in your UI to change it to a 6.");
            break;
        case 'BURNER_PHONE':
            const isLivePhone = cylinder[chamberIndex] === 'LIVE';
            addLog(`[TEXT]: "Next chamber is ${isLivePhone ? 'LIVE' : 'BLANK'}."`);
            showMsg("You check the burner phone.");
            break;
        case 'BEER':
            const ejected = cylinder[chamberIndex];
            addLog(`Ejected a ${ejected} shell safely.`);
            showMsg(`Popped open a beer. Chamber racked.`);
            const nextIdx = chamberIndex + 1;
            setChamberIndex(nextIdx);
            if (nextIdx >= CYLINDER_CAPACITY) {
                setTimeout(startReloadPhase, 1500);
            }
            break;
        case 'HANDSAW':
            setSawedOff(true);
            addLog("The shotgun barrel was sawed off.");
            showMsg("Next shot deals double damage.");
            break;
    }
  };

  const handleDieClickUI = (idx) => {
      if (activeItem === 'LOADED_DIE') {
          setPlayer(p => {
              const newDice = [...p.dice];
              newDice[idx] = 6;
              gameRenderer.playDiceRoll(newDice, dealer.dice); 
              return { ...p, dice: newDice.sort((a,b) => a-b) };
          });
          setActiveItem(null);
          addLog("YOU slid a loaded die onto the table.");
      }
  };

  const renderDieFace = (val, mini = false) => {
      const dotBase = mini ? "w-1 h-1" : "w-1.5 h-1.5 md:w-2 md:h-2";
      const padBase = mini ? "p-0.5" : "p-1.5 md:p-2";
      const dot = <div className={`${dotBase} bg-current rounded-full shadow-[inset_0_1px_2px_rgba(0,0,0,0.3)]`} />;
      const empty = <div className={`${dotBase}`} />;
      
      let grid;
      switch(val) {
          case 1: grid = [empty, empty, empty, empty, dot, empty, empty, empty, empty]; break;
          case 2: grid = [empty, empty, dot, empty, empty, empty, dot, empty, empty]; break;
          case 3: grid = [empty, empty, dot, empty, dot, empty, dot, empty, empty]; break;
          case 4: grid = [dot, empty, dot, empty, empty, empty, dot, empty, dot]; break;
          case 5: grid = [dot, empty, dot, empty, dot, empty, dot, empty, dot]; break;
          case 6: grid = [dot, empty, dot, dot, empty, dot, dot, empty, dot]; break;
          default: grid = Array(9).fill(empty);
      }

      return (
          <div className={`grid grid-cols-3 grid-rows-3 w-full h-full ${padBase} place-items-center`}>
              {grid.map((g, i) => <React.Fragment key={i}>{g}</React.Fragment>)}
          </div>
      );
  };

  const formatLog = (text) => {
      const parts = text.split(/(\[\d\]|LIVE|BLANK|BANG|Click|LIAR|DEALER|YOU)/g);
      return parts.map((part, i) => {
          if (part.match(/\[(\d)\]/)) {
              const val = parseInt(part.replace(/\D/g, ''));
              return (
                  <span key={i} className="inline-flex w-4 h-4 align-middle mx-1 bg-[#dcd4c6] text-[#111111] rounded-sm items-center justify-center">
                      {renderDieFace(val, true)}
                  </span>
              );
          }
          if (part === 'LIVE' || part === 'BANG') return <span key={i} className="text-red-500 font-bold drop-shadow-[0_0_2px_rgba(220,38,38,0.5)]">{part}</span>;
          if (part === 'BLANK' || part === 'Click') return <span key={i} className="text-zinc-500 font-bold">{part}</span>;
          if (part === 'LIAR') return <span key={i} className="text-red-600 font-bold drop-shadow-[0_0_5px_rgba(220,38,38,0.8)]">{part}</span>;
          if (part === 'DEALER') return <span key={i} className="text-red-800 font-bold">{part}</span>;
          if (part === 'YOU') return <span key={i} className="text-blue-400 font-bold">{part}</span>;
          return <span key={i}>{part}</span>;
      });
  };

  const renderHP = (hp) => (
      <div className="flex gap-1">
          {Array.from({length: MAX_HEALTH}).map((_, i) => (
              <div key={i} className={`w-2 h-6 md:h-8 ${i < hp ? 'bg-red-600 shadow-[0_0_10px_rgba(220,38,38,0.8)]' : 'bg-zinc-900 border border-zinc-800'}`} />
          ))}
      </div>
  );

  useEffect(() => {
    gameRenderer.setDealerQuestionMarksVisible(!devMode && gameState !== 'REVEAL', dealer.diceCount);
  }, [devMode, gameState, dealer.diceCount]);

  return (
    <div className="relative w-full h-screen bg-[#020202] text-zinc-300 font-sans tracking-widest uppercase overflow-hidden select-none touch-none">
      
      <div ref={containerRef} className="absolute inset-0 z-0 pointer-events-none" />

      <div className="absolute inset-0 z-10 pointer-events-none bg-[radial-gradient(circle,transparent_40%,rgba(2,2,2,0.98)_100%)]" />
      <div className="absolute inset-0 z-10 pointer-events-none opacity-5 mix-blend-overlay bg-[linear-gradient(rgba(255,255,255,0)_50%,rgba(0,0,0,0.5)_50%)] bg-[length:100%_4px]" />
      
      {sawedOff && <div className="absolute inset-0 z-10 pointer-events-none shadow-[inset_0_0_100px_rgba(220,38,38,0.2)]" />}

      {msgPopup && (
          <div className="absolute top-1/4 left-1/2 -translate-x-1/2 z-50 text-white font-bold bg-black/80 px-6 py-2 border border-red-900/50 animate-pulse">
              {msgPopup}
          </div>
      )}

      {bid.qty > 0 && bid.owner === 'DEALER' && gameState !== 'REVEAL' && gameState !== 'SHOOT' && (
          <div className="absolute top-8 left-1/2 -translate-x-1/2 bg-black/90 border border-red-900/80 px-6 py-2 flex items-center gap-4 rounded shadow-[0_0_30px_rgba(220,38,38,0.2)] z-30 animate-pulse pointer-events-none">
              <span className="text-xs text-red-500 font-bold tracking-[0.2em]">DEALER'S BID</span>
              <div className="flex items-center gap-2">
                  <span className="text-2xl font-bold text-white">{bid.qty}x</span>
                  <div className="w-8 h-8 bg-[#dcd4c6] text-[#111] flex items-center justify-center rounded-sm shadow-inner">
                      {renderDieFace(bid.face)}
                  </div>
              </div>
          </div>
      )}

      {gameState === 'START' && (
          <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-black/80 backdrop-blur-sm">
              <h1 className="text-5xl md:text-7xl font-black text-white mb-2 tracking-[0.3em] drop-shadow-[0_0_20px_rgba(255,255,255,0.3)] text-center">BLIND SHELLS</h1>
              <p className="text-red-700 mb-6 tracking-[0.5em] text-sm text-center">NO WAY OUT BUT THROUGH</p>
              <div className="mb-10 flex flex-col items-center gap-3 pointer-events-auto">
                  <span className="text-[10px] text-zinc-500 font-bold tracking-[0.4em]">DIFFICULTY</span>
                  <div className="flex gap-3">
                      <button
                          onClick={() => setAiDifficulty('NORMAL')}
                          className={`px-6 py-3 border rounded-sm text-sm tracking-[0.2em] transition-all ${aiDifficulty === 'NORMAL' ? 'bg-white text-black border-white shadow-[0_0_25px_rgba(255,255,255,0.2)]' : 'border-zinc-700 text-zinc-400 hover:border-zinc-500 hover:text-white'}`}
                      >
                          NORMAL
                      </button>
                      <button
                          onClick={() => setAiDifficulty('HARD')}
                          className={`px-6 py-3 border rounded-sm text-sm tracking-[0.2em] transition-all ${aiDifficulty === 'HARD' ? 'bg-red-700 text-white border-red-500 shadow-[0_0_25px_rgba(220,38,38,0.25)]' : 'border-zinc-700 text-zinc-400 hover:border-red-700 hover:text-red-400'}`}
                      >
                          HARD
                      </button>
                  </div>
              </div>
              <button onClick={startGame} className="group px-12 py-4 bg-white text-black font-bold tracking-[0.2em] hover:bg-red-600 hover:text-white transition-all duration-500">
                 SIGN WAIVER
              </button>
          </div>
      )}

      {gameState === 'GAME_OVER' && (
          <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-black/95">
              <i className={`uil uil-skull text-7xl mb-8 ${player.hp <= 0 ? 'text-red-700' : 'text-white'}`}></i>
              <h1 className="text-4xl md:text-6xl font-bold tracking-[0.3em] mb-12 text-center">
                  {player.hp <= 0 ? "OBLIVION" : "SURVIVAL"}
              </h1>
              <button onClick={startGame} className="px-10 py-3 border border-zinc-700 text-zinc-400 hover:bg-white hover:text-black transition-all duration-300">
                 PLAY AGAIN
              </button>
          </div>
      )}

      {gameState !== 'START' && gameState !== 'GAME_OVER' && (
          <div className="absolute inset-0 z-20 flex flex-col justify-between p-4 md:p-8 pointer-events-none">
              
              <div className="flex justify-between items-start">
                  <div className="flex flex-col gap-3 pointer-events-auto">
                      <button
                          onClick={() => setDevMode(mode => !mode)}
                          className={`self-start px-3 py-2 border rounded-sm text-[10px] font-bold tracking-[0.25em] transition-all ${devMode ? 'border-emerald-500 bg-emerald-950/60 text-emerald-300' : 'border-zinc-700 bg-black/50 text-zinc-500 hover:border-zinc-500 hover:text-zinc-300'}`}
                      >
                          {devMode ? 'DEV MODE ON' : 'DEV MODE OFF'}
                      </button>
                      {devMode && (
                          <div className="w-[280px] bg-black/80 border border-emerald-900/70 rounded-md p-4 text-[10px] text-emerald-200 shadow-[0_0_24px_rgba(16,185,129,0.08)]">
                              <div className="mb-3 text-emerald-400 font-bold tracking-[0.35em]">DEBUG PANEL</div>
                              <div className="space-y-2 normal-case tracking-normal">
                                  <div><span className="text-emerald-500">difficulty:</span> {aiDifficulty.toLowerCase()}</div>
                                  <div><span className="text-emerald-500">dealer hp:</span> {dealer.hp}</div>
                                  <div><span className="text-emerald-500">dealer dice count:</span> {dealer.diceCount}</div>
                                  <div><span className="text-emerald-500">dealer dice:</span> {dealer.dice.length ? dealer.dice.join(', ') : 'none'}</div>
                                  <div><span className="text-emerald-500">player dice:</span> {player.dice.length ? player.dice.join(', ') : 'none'}</div>
                                  <div><span className="text-emerald-500">bid:</span> {bid.qty > 0 ? `${bid.qty} x ${bid.face} (${bid.owner?.toLowerCase()})` : 'none'}</div>
                                  <div><span className="text-emerald-500">gun:</span> {cylinder.length ? cylinder.join(', ') : 'empty'}</div>
                                  <div><span className="text-emerald-500">chamber index:</span> {chamberIndex}</div>
                                  <div><span className="text-emerald-500">shooter:</span> {shooter || 'none'}</div>
                                  <div><span className="text-emerald-500">target:</span> {target || 'none'}</div>
                                  <div><span className="text-emerald-500">state:</span> {gameState.toLowerCase()}</div>
                              </div>
                          </div>
                      )}
                      <div className="flex gap-4 items-center">
                          {renderHP(dealer.hp)}
                          <div className="flex flex-col">
                              <span className="text-red-800 font-bold tracking-[0.2em] text-lg drop-shadow-md">DEALER</span>
                              <span className="text-xs text-zinc-500 font-bold">{dealer.diceCount} DICE REMAINING</span>
                              {dealerHandcuffed && <span className="text-xs text-zinc-400 mt-1 flex items-center gap-1"><i className="uil uil-padlock"></i> CUFFED</span>}
                          </div>
                      </div>
                  </div>
              </div>

              <div className="flex justify-between items-center w-full relative">
                  <div className="hidden md:flex w-1/3 max-sm:hidden max-w-sm h-48 bg-gradient-to-t from-black/90 to-transparent flex-col justify-end p-4 text-[10px] md:text-xs text-zinc-400 pointer-events-auto overflow-hidden rounded-md border-b border-l border-zinc-800/50 shadow-[0_0_20px_rgba(0,0,0,0.8)]">
                      {logs.slice(-6).map((l, i) => <div key={i} className="mb-1 opacity-90 leading-relaxed">{'>'} {formatLog(l)}</div>)}
                      <div ref={logsEndRef} />
                  </div>

                  <div className="flex-1 flex justify-center">
                      {(gameState === 'RELOAD' || gameState === 'ROLL' || gameState === 'REVEAL') && (
                          <div className="text-xl md:text-3xl font-light text-white/50 tracking-[0.4em] animate-pulse drop-shadow-lg">
                              {gameState === 'RELOAD' && "CHAMBERING..."}
                              {gameState === 'ROLL' && "ROLLING..."}
                              {gameState === 'REVEAL' && "JUDGEMENT..."}
                          </div>
                      )}

                      {(gameState === 'PLAYER_TURN' || gameState === 'DEALER_TURN' || gameState === 'AIM_SELECT') && (
                          <div 
                              className="absolute flex flex-col w-[320px] bg-black/60 backdrop-blur-xl border border-zinc-700/80 rounded-lg shadow-[0_0_50px_rgba(0,0,0,0.9)] pointer-events-auto overflow-hidden"
                              style={{ left: bidPanelPos.x, top: bidPanelPos.y }}
                          >
                              <div 
                                  className={`w-full h-8 bg-zinc-900/80 flex items-center justify-center border-b border-zinc-800 touch-none ${isDragging ? 'cursor-grabbing bg-zinc-800' : 'cursor-grab hover:bg-zinc-800'}`}
                                  onPointerDown={onPointerDown}
                                  onPointerMove={onPointerMove}
                                  onPointerUp={onPointerUp}
                                  onPointerCancel={onPointerUp}
                              >
                                  <i className="uil uil-ellipsis-h text-zinc-500 pointer-events-none text-xl"></i>
                              </div>

                              <div className="p-6 flex flex-col items-center">
                                  <span className="text-[10px] text-zinc-400 mb-4 font-bold tracking-[0.3em]">
                                      {gameState === 'AIM_SELECT' ? 'CHOOSE TARGET' : 'YOUR NEXT BID'}
                                  </span>
                                  
                                  {gameState === 'PLAYER_TURN' ? (
                                      <div className="flex flex-col gap-4 w-full mt-2">
                                          <div className="flex gap-4">
                                              <div className="flex-1 flex flex-col gap-2">
                                                  <span className="text-[10px] text-zinc-400 font-bold tracking-[0.2em] text-center">QUANTITY</span>
                                                  <div className="flex-1 flex items-center justify-between bg-zinc-900/80 border border-zinc-700 p-2 rounded">
                                                      <button onClick={() => setPlayerInput(p => ({...p, qty: Math.max(1, p.qty - 1)}))} className="p-1 hover:bg-zinc-700 text-white rounded transition-colors"><i className="uil uil-angle-down text-xl"></i></button>
                                                      <span className="font-bold text-2xl text-white">{playerInput.qty}</span>
                                                      <button onClick={() => setPlayerInput(p => ({...p, qty: Math.min(maxBidQuantity, p.qty + 1)}))} className="p-1 hover:bg-zinc-700 text-white rounded transition-colors"><i className="uil uil-angle-up text-xl"></i></button>
                                                  </div>
                                              </div>
                                              <div className="flex-1 flex flex-col gap-2">
                                                  <span className="text-[10px] text-zinc-400 font-bold tracking-[0.2em] text-center">FACE VALUE</span>
                                                  <div className="flex-1 flex items-center justify-between bg-zinc-900/80 border border-zinc-700 p-2 rounded">
                                                      <button onClick={() => setPlayerInput(p => ({...p, face: Math.max(1, p.face - 1)}))} className="p-1 hover:bg-zinc-700 text-white rounded transition-colors"><i className="uil uil-angle-down text-xl"></i></button>
                                                      <div className="w-10 h-10 bg-[#dcd4c6] text-[#111111] flex items-center justify-center font-bold shadow-inner rounded-sm">{renderDieFace(playerInput.face)}</div>
                                                      <button onClick={() => setPlayerInput(p => ({...p, face: Math.min(6, p.face + 1)}))} className="p-1 hover:bg-zinc-700 text-white rounded transition-colors"><i className="uil uil-angle-up text-xl"></i></button>
                                                  </div>
                                              </div>
                                          </div>
                                          <div className="flex gap-2 mt-1">
                                              <button onClick={submitBid} disabled={!isValidBid(playerInput.qty, playerInput.face)} className="flex-1 py-3 bg-zinc-100 text-black font-bold hover:bg-white disabled:opacity-20 transition-all rounded shadow-md text-sm">RAISE</button>
                                              <button onClick={() => callLiar('PLAYER')} disabled={bid.qty === 0} className="flex-1 py-3 border border-red-900/50 text-red-500 hover:bg-red-950/40 disabled:opacity-20 transition-all rounded shadow-md text-sm">LIAR</button>
                                          </div>
                                      </div>
                                  ) : gameState === 'AIM_SELECT' ? (
                                      shooter === 'PLAYER' ? (
                                          <div className="flex flex-col gap-4 w-full mt-2">
                                              <div className="text-xs text-zinc-400 text-center tracking-[0.2em]">
                                                  YOU WON BID. PICK WHERE BARREL POINTS.
                                              </div>
                                              <div className="flex gap-2 mt-1">
                                                  <button onClick={() => confirmTarget('PLAYER')} className="flex-1 py-3 border border-zinc-700 text-zinc-100 hover:bg-zinc-800 transition-all rounded shadow-md text-sm">POINT AT YOU</button>
                                                  <button onClick={() => confirmTarget('DEALER')} className="flex-1 py-3 bg-zinc-100 text-black font-bold hover:bg-white transition-all rounded shadow-md text-sm">POINT AT DEALER</button>
                                              </div>
                                          </div>
                                      ) : (
                                          <div className="py-12 text-zinc-500 tracking-[0.2em] animate-pulse font-bold text-xs text-center w-full">DEALER CHOOSING TARGET...</div>
                                      )
                                  ) : (
                                      <div className="py-12 text-zinc-500 tracking-[0.2em] animate-pulse font-bold text-xs text-center w-full">AWAITING DEALER...</div>
                                  )}
                              </div>
                          </div>
                      )}

                      {gameState === 'SHOOT' && (
                          <div className="flex flex-col items-center gap-6 bg-black/90 border border-red-900/80 p-8 rounded-lg shadow-[0_0_50px_rgba(220,38,38,0.15)] pointer-events-auto">
                              <i className="uil uil-crosshairs text-5xl text-red-600 animate-spin-slow drop-shadow-[0_0_10px_rgba(220,38,38,0.8)]"></i>
                              <div className="text-xl text-white tracking-[0.3em] text-center font-bold flex flex-col gap-2">
                                  {shooter === 'PLAYER' ? 'YOU HOLD THE GUN' : 'DEALER HOLDS THE GUN'}
                                  <span className="text-xs text-zinc-400">{target === 'PLAYER' ? 'BARREL ON YOU' : 'BARREL ON DEALER'}</span>
                                  {sawedOff && <span className="text-xs text-red-500 bg-red-950/50 px-2 py-1 rounded border border-red-900">SAWED OFF - 2 DMG</span>}
                              </div>
                              {shooter === 'PLAYER' ? (
                                  <button onClick={pullTrigger} className="px-12 py-4 bg-red-700 text-white font-bold tracking-[0.2em] hover:bg-red-600 transition-colors mt-4 rounded-sm shadow-lg">
                                      PULL TRIGGER
                                  </button>
                              ) : (
                                  <div className="px-12 py-4 border border-zinc-800 text-zinc-500 font-bold tracking-[0.2em] mt-4 rounded-sm bg-zinc-900/50">
                                      AWAITING SHOT...
                                  </div>
                              )}
                          </div>
                      )}
                  </div>
                  
                  <div className="hidden md:flex w-1/3 justify-end">
                      <div className="text-right flex flex-col items-end bg-black/50 p-4 rounded-md border-r border-b border-zinc-800/50">
                          {sawedOff && <span className="text-[10px] text-red-500 mb-1 border border-red-900 bg-red-950/30 px-1 py-0.5 animate-pulse">SAWED OFF</span>}
                          <span className="text-xs text-zinc-400 mb-2 font-bold">CYLINDER CAPACITY</span>
                          <div className="flex gap-1 mb-2">
                              {Array.from({length: CYLINDER_CAPACITY}).map((_, i) => (
                                  <div key={i} className={`w-3 h-3 rounded-full border border-zinc-600 shadow-inner ${i < chamberIndex ? 'bg-zinc-800' : 'bg-zinc-300 shadow-[0_0_5px_rgba(255,255,255,0.5)]'}`} />
                              ))}
                          </div>
                          <span className="text-[10px] text-zinc-500 font-bold">KNOWN: {gunStats.live} LIVE / {gunStats.blank} BLANK</span>
                      </div>
                  </div>

              </div>

              <div className="flex justify-between items-end">
                  <div className="flex flex-col gap-2 pointer-events-auto bg-black/50 p-4 rounded-md border-l border-t border-zinc-800/50">
                      <span className="text-xs text-zinc-400 font-bold">YOUR DICE (UI REFERENCE)</span>
                      <div className="flex gap-2">
                          {player.dice.map((val, i) => (
                              <button 
                                  key={i} 
                                  onClick={() => handleDieClickUI(i)}
                                  className={`w-10 h-10 md:w-12 md:h-12 bg-[#dcd4c6] text-[#111111] flex items-center justify-center font-bold rounded-md shadow-lg transition-all
                                      ${activeItem === 'LOADED_DIE' ? 'cursor-pointer hover:bg-red-600 hover:text-white shadow-[0_0_15px_rgba(239,68,68,0.8)] -translate-y-1' : 'cursor-default'}
                                  `}
                              >
                                  {renderDieFace(val)}
                              </button>
                          ))}
                      </div>
                  </div>

                  <div className="flex flex-col items-end pointer-events-auto">
                      <div className="flex gap-3 mb-4">
                          {player.items.map((itemStr, i) => {
                              const item = ITEM_DETAILS[itemStr];
                              const isUsable = gameState === 'PLAYER_TURN' && !activeItem;
                              return (
                                  <button 
                                    key={i} 
                                    onClick={() => handleItemUse(i)} 
                                    disabled={!isUsable} 
                                    className={`relative w-12 h-12 md:w-14 md:h-14 flex items-center justify-center border bg-gradient-to-b from-zinc-800 to-black backdrop-blur transition-all group rounded-lg shadow-[0_5px_15px_rgba(0,0,0,0.5)]
                                          ${isUsable ? `${item.border} hover:border-white hover:-translate-y-1` : 'border-zinc-800 opacity-50 grayscale'}
                                      `}
                                  >
                                      <i className={`uil ${item.iconClass} text-2xl ${isUsable ? item.color : 'text-zinc-600 drop-shadow-none'} drop-shadow-md`}></i>
                                      
                                      <div className="absolute bottom-[115%] right-0 mb-2 w-52 bg-zinc-900 border border-zinc-700 text-[10px] text-zinc-300 p-3 opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity rounded shadow-2xl z-50">
                                          <strong className={`block mb-1 text-sm ${item.color}`}>{item.name}</strong>
                                          {item.desc}
                                      </div>
                                  </button>
                              )
                          })}
                      </div>

                      <div className="flex gap-4 items-center bg-black/50 p-4 rounded-md border-r border-t border-zinc-800/50">
                          <div className="flex flex-col text-right">
                              <span className="text-white font-bold tracking-[0.2em] text-lg drop-shadow-md">YOU</span>
                              <span className="text-xs text-zinc-500 font-bold">SUBJECT 01</span>
                          </div>
                          {renderHP(player.hp)}
                      </div>
                  </div>
              </div>

          </div>
      )}
    </div>
  );
}
