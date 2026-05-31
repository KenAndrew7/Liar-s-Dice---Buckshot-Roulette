import { sfx } from './audio.js';

export class SceneController {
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
    canvasEnv.width = 512;
    canvasEnv.height = 256;
    const ctxEnv = canvasEnv.getContext('2d');
    ctxEnv.fillStyle = '#050505';
    ctxEnv.fillRect(0, 0, 512, 256);
    ctxEnv.fillStyle = '#ffffff';
    ctxEnv.fillRect(200, 50, 112, 50);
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
    for (let i = 0; i < 6; i += 1) {
      const hole = new THREE.Mesh(holeGeo, holeMat);
      const angle = (i / 6) * Math.PI * 2;
      hole.position.set(Math.cos(angle) * 0.18, 0, Math.sin(angle) * 0.18);
      this.cylinder.add(hole);

      const fluteGeo = new THREE.CylinderGeometry(0.06, 0.06, 0.9, 8);
      const flute = new THREE.Mesh(fluteGeo, this.materials.gunMetalDark);
      flute.position.set(Math.cos(angle + Math.PI / 6) * 0.32, 0, Math.sin(angle + Math.PI / 6) * 0.32);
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
    for (let i = 1; i <= 6; i += 1) {
      const canvas = document.createElement('canvas');
      canvas.width = 256;
      canvas.height = 256;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#dcd4c6';
      ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = '#111';
      const drawPip = (x, y) => {
        ctx.beginPath();
        ctx.arc(x, y, 24, 0, Math.PI * 2);
        ctx.fill();
      };
      const center = 128;
      const offset = 64;

      if (i === 1 || i === 3 || i === 5) {
        drawPip(center, center);
      }
      if (i > 1) {
        drawPip(center - offset, center - offset);
        drawPip(center + offset, center + offset);
      }
      if (i > 3) {
        drawPip(center + offset, center - offset);
        drawPip(center - offset, center + offset);
      }
      if (i === 6) {
        drawPip(center - offset, center);
        drawPip(center + offset, center);
      }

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

    for (let i = 0; i < 5; i += 1) {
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
      obj,
      prop,
      start: obj[prop],
      target,
      duration,
      startTime: performance.now(),
      easing,
      onComplete,
    });
  }

  tweenVector(obj, prop, targetVec, duration, easingOrOnComplete, onComplete) {
    let ease = 'easeOutCubic';
    let cb = onComplete;
    if (typeof easingOrOnComplete === 'function') {
      cb = easingOrOnComplete;
    } else if (typeof easingOrOnComplete === 'string') {
      ease = easingOrOnComplete;
    }

    this.addTween(obj[prop], 'x', targetVec.x, duration, ease);
    this.addTween(obj[prop], 'y', targetVec.y, duration, ease);
    this.addTween(obj[prop], 'z', targetVec.z, duration, ease, cb);
  }

  playReloadAnimation(onComplete) {
    const THREE = window.THREE;
    this.tweenVector(this.camera, 'position', new THREE.Vector3(2, 3.5, 3), 1000);
    this.tweenVector(this.camera, 'rotation', new THREE.Euler(-Math.PI / 6, Math.PI / 8, 0), 1000, () => {
      this.addTween(this.cylinderArm.rotation, 'x', Math.PI / 2.5, 500, 'easeOutBounce', () => {
        sfx.spin();
        this.addTween(this.cylinder.rotation, 'x', this.cylinder.rotation.x + Math.PI * 15, 2500, 'easeInOutCubic', () => {
          this.addTween(this.cylinderArm.rotation, 'x', 0, 300, 'easeInCubic', () => {
            sfx.click();
            this.tweenVector(this.camera, 'position', this.defaultCamPos, 1000);
            this.tweenVector(this.camera, 'rotation', this.defaultCamRot, 1000, onComplete);
          });
        });
      });
    });
  }

  getRotationForFace(face) {
    const THREE = window.THREE;
    switch (face) {
      case 1:
        return new THREE.Euler(0, 0, Math.PI / 2);
      case 6:
        return new THREE.Euler(0, 0, -Math.PI / 2);
      case 2:
        return new THREE.Euler(0, 0, 0);
      case 5:
        return new THREE.Euler(Math.PI, 0, 0);
      case 3:
        return new THREE.Euler(-Math.PI / 2, 0, 0);
      case 4:
        return new THREE.Euler(Math.PI / 2, 0, 0);
      default:
        return new THREE.Euler(0, 0, 0);
    }
  }

  resetCamera() {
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
    this.addTween(this.camera.rotation, 'z', (Math.random() - 0.5) * 0.06, 50, 'linear', () => {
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
    this.tweenVector(this.camera, 'rotation', new THREE.Euler(-Math.PI / 4, 0, 0), 300, 'easeOutCubic');
    this.addTween(this.spotLight.color, 'g', 0.05, 300);
    this.addTween(this.spotLight.color, 'b', 0.05, 300);
    this.addTween(this.spotLight, 'intensity', 5, 300);
  }

  playDiceRoll(playerVals, dealerVals) {
    this.resetCamera();
    const THREE = window.THREE;

    const rollSet = (meshes, vals, zOffset) => {
      meshes.forEach((mesh) => {
        mesh.position.y = -10;
      });

      vals.forEach((val, i) => {
        const mesh = meshes[i];
        mesh.position.set((Math.random() - 0.5) * 4, 5, zOffset + (Math.random() - 0.5) * 2);
        mesh.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);

        const targetPos = new THREE.Vector3((i - vals.length / 2) * 1.2 + 0.6, 0.3, zOffset + (Math.random() * 0.4 - 0.2));
        const targetRot = this.getRotationForFace(val);
        targetRot.y += (Math.random() - 0.5) * 0.5;

        this.tweenVector(mesh, 'position', targetPos, 800 + Math.random() * 400, 'easeOutBounce');
        this.tweenVector(mesh, 'rotation', targetRot, 800 + Math.random() * 400);
      });
    };

    sfx.clatter();
    rollSet(this.diceMeshes.player, playerVals, 3);
    rollSet(this.diceMeshes.dealer, dealerVals.map(() => 1), -3);
    this.diceMeshes.dealer.forEach((mesh) => {
      mesh.material.forEach((material) => {
        material.color.setHex(0x333333);
      });
    });
  }

  revealDealerDice(dealerVals) {
    dealerVals.forEach((val, i) => {
      const mesh = this.diceMeshes.dealer[i];
      if (!mesh) {
        return;
      }
      mesh.material.forEach((material) => material.color.setHex(0xffffff));
      const targetRot = this.getRotationForFace(val);
      this.tweenVector(mesh, 'rotation', targetRot, 500, 'easeOutBounce');
    });
  }

  playShoot(targetIsPlayer, isLive, onComplete) {
    const THREE = window.THREE;
    const targetPos = targetIsPlayer ? new THREE.Vector3(0, 3, 4.5) : new THREE.Vector3(0, 3, -3);
    const targetRot = targetIsPlayer ? new THREE.Euler(0, -Math.PI / 2, 0) : new THREE.Euler(0, Math.PI / 2, 0);
    const camTargetPos = targetIsPlayer ? new THREE.Vector3(0, 3.5, 7.5) : new THREE.Vector3(0, 6, 7);

    this.tweenVector(this.camera, 'position', camTargetPos, 800, 'easeOutCubic');
    this.tweenVector(this.revolverGroup, 'position', targetPos, 800);
    this.tweenVector(this.revolverGroup, 'rotation', targetRot, 800, () => {
      const fireAction = () => {
        if (isLive) {
          sfx.bang();
          const kickDir = targetIsPlayer ? -1.5 : 1.5;
          const rotKick = targetIsPlayer ? Math.PI / 4 : -Math.PI / 4;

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
            this.camera.position.x = camTargetPos.x + (Math.random() - 0.5) * 1.5;
            this.camera.position.y = camTargetPos.y + (Math.random() - 0.5) * 1.5;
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

      this.addTween(this.hammerGroup.rotation, 'z', Math.PI / 4, 400, 'easeOutCubic', () => {
        sfx.click();
        setTimeout(() => {
          this.addTween(this.hammerGroup.rotation, 'z', 0, 30, 'linear', fireAction);
        }, 600);
      });
    });
  }

  aimAtTarget(targetIsPlayer, onComplete) {
    const THREE = window.THREE;
    const targetPos = targetIsPlayer ? new THREE.Vector3(0, 3, 4.5) : new THREE.Vector3(0, 3, -3);
    const targetRot = targetIsPlayer ? new THREE.Euler(0, -Math.PI / 2, 0) : new THREE.Euler(0, Math.PI / 2, 0);
    const camTargetPos = targetIsPlayer ? new THREE.Vector3(0, 3.5, 7.5) : new THREE.Vector3(0, 6, 7);

    this.tweenVector(this.camera, 'position', camTargetPos, 700, 'easeOutCubic');
    this.tweenVector(this.revolverGroup, 'position', targetPos, 700);
    this.tweenVector(this.revolverGroup, 'rotation', targetRot, 700, onComplete);
  }

  ease(t, type) {
    if (type === 'easeOutCubic') {
      return 1 - (1 - t) ** 3;
    }
    if (type === 'easeInOutCubic') {
      return t < 0.5 ? 4 * t * t * t : 1 - ((-2 * t + 2) ** 3) / 2;
    }
    if (type === 'easeInCubic') {
      return t * t * t;
    }
    if (type === 'easeOutBounce') {
      const n1 = 7.5625;
      const d1 = 2.75;
      if (t < 1 / d1) {
        return n1 * t * t;
      }
      if (t < 2 / d1) {
        const nextT = t - 1.5 / d1;
        return n1 * nextT * nextT + 0.75;
      }
      if (t < 2.5 / d1) {
        const nextT = t - 2.25 / d1;
        return n1 * nextT * nextT + 0.9375;
      }
      const nextT = t - 2.625 / d1;
      return n1 * nextT * nextT + 0.984375;
    }
    return t;
  }

  animate() {
    requestAnimationFrame(() => this.animate());
    const now = performance.now();
    for (let i = this.tweens.length - 1; i >= 0; i -= 1) {
      const tween = this.tweens[i];
      let progress = (now - tween.startTime) / tween.duration;
      if (progress >= 1) {
        progress = 1;
      }
      const eased = this.ease(progress, tween.easing);
      tween.obj[tween.prop] = tween.start + (tween.target - tween.start) * eased;
      if (progress === 1) {
        if (typeof tween.onComplete === 'function') {
          tween.onComplete();
        }
        this.tweens.splice(i, 1);
      }
    }

    if (this.revolverGroup && this.revolverGroup.position.y < 1.0 && this.revolverGroup.position.z === 0) {
      this.revolverGroup.position.y = this.revolverBaseY + Math.sin(now * 0.002) * 0.04;
      this.revolverGroup.rotation.z = Math.sin(now * 0.001) * 0.02;
    }

    this.dealerQuestionMarks.forEach((mark, i) => {
      const die = this.diceMeshes.dealer[i];
      if (!mark.visible || !die) {
        return;
      }
      mark.position.set(die.position.x, die.position.y + 0.62, die.position.z);
    });

    this.renderer.render(this.scene, this.camera);
  }
}

export const gameRenderer = new SceneController();
