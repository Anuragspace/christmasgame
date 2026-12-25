import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import './ui/styles.css';
import { createTextureBundle } from './world/textures';
import { buildExteriorWorld } from './world/buildExterior';
import { buildInteriorWorld } from './world/buildInterior';
import { buildPlayerHomeWorld } from './world/buildPlayerHome';
import { createPlayerController } from './entities/player';
import { createBicycleEntity } from './entities/bicycle';
import { NEIGHBOR_PALETTES, createNeighborActor } from './entities/neighbors';
import { createClueSystem } from './systems/clues';
import { createExteriorParticles, createInteriorEmbers } from './systems/particles';
import { SoundEngine } from './systems/audio';
import { GameOverlay } from './ui/overlay';
import {
  BIKE_SPAWN,
  CLUES,
  GenderChoice,
  PLAYER_HOME,
  SANTA_HOUSE,
  STREETS,
  getExteriorGroundHeight,
} from './world/worldData';

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
const uiRoot = document.getElementById('ui-root') as HTMLElement;

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance',
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;
renderer.outputColorSpace = THREE.SRGBColorSpace;

// Slightly higher near plane (0.35) strengthens depth-buffer precision => flicker-free!
const camera = new THREE.PerspectiveCamera(56, window.innerWidth / window.innerHeight, 0.35, 240);

// ---- Selective Post-Processing Bloom (threshold > 1.0 so ONLY emissive lights bloom, snow stays crisp!) ----
const composer = new EffectComposer(renderer);
const renderPass = new RenderPass(new THREE.Scene(), camera);
const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  0.24, // gentle warm halo strength
  0.34, // soft tight radius
  1.06  // strictly above snow & walls (<= 0.9), only bright fairy bulbs/lanterns/stars glow!
);
const outputPass = new OutputPass();
composer.addPass(renderPass);
composer.addPass(bloomPass);
composer.addPass(outputPass);

// Clean production build: zero FPS/Geo/Tex telemetry overlay displayed!

// Handle WebGL context loss / restore gracefully
let contextLost = false;
const lostOverlay = document.createElement('div');
lostOverlay.className = 'context-lost';
lostOverlay.style.display = 'none';
lostOverlay.textContent = 'Graphics context paused. Restoring your holiday walk...';
document.body.appendChild(lostOverlay);
canvas.addEventListener('webglcontextlost', (e) => {
  e.preventDefault();
  contextLost = true;
  lostOverlay.style.display = 'flex';
});
canvas.addEventListener('webglcontextrestored', () => {
  contextLost = false;
  lostOverlay.style.display = 'none';
});

// ---- Build World & Systems ----
const textures = createTextureBundle(renderer);
const exterior = buildExteriorWorld(textures);
const interior = buildInteriorWorld(textures);
const playerHome = buildPlayerHomeWorld(textures);
const clueSystem = createClueSystem(exterior.scene);
const exteriorParticles = createExteriorParticles(exterior.scene, exterior.chimneySources);
const interiorEmbers = createInteriorEmbers(interior.scene);
const audio = new SoundEngine();

const player = createPlayerController('girl');
const bike = createBicycleEntity(BIKE_SPAWN.x, BIKE_SPAWN.z, BIKE_SPAWN.rotY);
// Bicycle starts hidden until the neighborhood cyclist rides it into Central Plaza and parks it!
bike.group.visible = false;
exterior.scene.add(bike.group);

// Friendly neighborhood cyclist who lives in #24:
// rides in -> parks -> WAITS for you to come close -> talks -> slowly walks home -> opens door -> enters -> closes door!
const bikeIntroRider = createNeighborActor(NEIGHBOR_PALETTES[1]);
bikeIntroRider.group.visible = false;
exterior.scene.add(bikeIntroRider.group);

type BikeIntroState =
  | 'waiting'
  | 'riding'
  | 'waiting_for_player'
  | 'talking'
  | 'walking_home'
  | 'opening_door'
  | 'entering_home'
  | 'closing_door'
  | 'done';
let bikeIntroState: BikeIntroState = 'waiting';
let bikeIntroTime = 0;
let bikeIntroWpIdx = 0;
let house24OwnerHome = false;
let bikeUnlocked = false;
let riderDoorOpenAmt = 0;

const bikeRideStart = new THREE.Vector3(-13.5, 0.095, 6.45);
const bikeParkPos = new THREE.Vector3(BIKE_SPAWN.x, 0.145, BIKE_SPAWN.z);
const riderWaypoints: THREE.Vector3[] = [
  new THREE.Vector3(6.8, 0.055, 2.2), // Clear curve around plaza tree & SE bench
  new THREE.Vector3(12.2, 0.095, -2.5), // Cross Holly Avenue gently
  new THREE.Vector3(13.0, 0.06, -5.8), // Base of #24 walkway
  new THREE.Vector3(13.0, 0.2, -7.65), // Front step of #24
  new THREE.Vector3(13.0, 0.42, -8.55), // Raised wooden porch right outside #24 door
];
const riderInsideDoorPos = new THREE.Vector3(13.0, 0.42, -10.15);
const riderPos = new THREE.Vector3();

// Start player inside their cozy home (#2) on load
player.teleport(playerHome.spawnPos.x, playerHome.spawnPos.z, playerHome.spawnPos.rotY);
playerHome.scene.add(player.root);

// ---- Game State ----
type Mode = 'title' | 'home' | 'exterior' | 'interior';
let mode: Mode = 'title';
let readMorningNote = false;
let giftOpened = false;
let transitioning = false;
let tabHidden = false;
let pendingKnockTimer: number | null = null;
// Smooth camera focus when a neighbor opens their door to greet you!
let doorFocusTimer = 0;
const doorFocusPos = new THREE.Vector3();
const doorFocusLook = new THREE.Vector3();

function clearPendingKnock() {
  if (pendingKnockTimer !== null) {
    window.clearTimeout(pendingKnockTimer);
    pendingKnockTimer = null;
  }
}

document.addEventListener('visibilitychange', () => {
  tabHidden = document.hidden;
  if (!tabHidden) {
    clock.getDelta(); // Flush accumulated elapsed delta while tab was backgrounded
  }
});

// Smooth dynamic follow camera (auto-orients gently behind turning movement!)
let camYaw = 0;
let camPitch = 0.24;
let camDistance = 7.4;
let manualOrbitTimer = 0;
const currentCamPos = new THREE.Vector3(0, 6, 44);
const currentLookAt = new THREE.Vector3(0, 1.8, 22);
// Pre-allocated scratch vectors for zero per-frame GC allocations
const desiredOffset = new THREE.Vector3();
const targetLook = new THREE.Vector3();
const desiredCam = new THREE.Vector3();

const keys = new Set<string>();
let isDragging = false;
let lastPointerX = 0;
let lastPointerY = 0;

interface ActiveInteraction {
  key?: string;
  label: string;
  run: () => void;
}
let currentInteraction: ActiveInteraction | null = null;

function getNearestStreetName(x: number, z: number): string {
  if (mode === 'home') return 'Your Home (#2)';
  if (mode === 'interior') return "Santa's Living Room";
  if (Math.hypot(x, z) < 8.5) return 'Central Plaza';
  if (Math.hypot(x + 39.5, z - 36.5) < 10) return 'Frozen Wishing Pond';
  if (Math.hypot(x - 39.2, z + 37.2) < 9) return 'Carol Gazebo';
  let best = 'Starlight Way';
  let bestDist = Infinity;
  for (const st of STREETS) {
    const dist = st.axis === 'x' ? Math.abs(z - st.coord) : Math.abs(x - st.coord);
    if (dist < bestDist) {
      bestDist = dist;
      best = st.name;
    }
  }
  return best;
}

function computeObjectiveText(): string {
  if (mode === 'home') {
    return readMorningNote
      ? 'Step through the front door (press E) to begin.'
      : 'Read the Morning Note on your desk (press E).';
  }
  if (mode === 'interior') {
    if (!interior.isSequenceStarted()) {
      return 'Walk forward toward the crackling fireplace.';
    }
    if (!interior.isGiftReady()) {
      return 'Santa is coming to greet you...';
    }
    return giftOpened
      ? 'Merry Christmas! Enjoy the room or head back outside.'
      : 'Step up to the glowing gift and press E to unwrap.';
  }
  const active = clueSystem.getActiveClue();
  if (active) {
    if (active.step === 1) {
      return 'Find Clue 1 at the glowing entrance tree by the south gate.';
    }
    const prev = CLUES[active.step - 2];
    return `Clue ${active.step}: ${prev.shortHint}`;
  }
  return `Knock on #${SANTA_HOUSE.number} ${SANTA_HOUSE.name} (north side of Bell Court).`;
}

function toggleBikeMount() {
  if (mode !== 'exterior' || transitioning || overlay.isModalOpen() || !bikeUnlocked) return;
  if (player.isRiding) {
    player.setRiding(false);
    bike.isMounted = false;
    const dropX = player.position.x + Math.cos(player.yaw) * 0.95;
    const dropZ = player.position.z - Math.sin(player.yaw) * 0.95;
    player.root.remove(bike.group);
    exterior.scene.add(bike.group);
    bike.placeAt(dropX, dropZ, player.yaw);
    bike.group.position.y = getExteriorGroundHeight(dropX, dropZ);
    overlay.setBikeDiscovered(false, true);
    overlay.showToast('Parked your bicycle.', 2200);
  } else {
    const dist = Math.hypot(player.position.x - bike.position.x, player.position.z - bike.position.z);
    if (dist < 2.8) {
      exterior.scene.remove(bike.group);
      bike.group.position.set(0, 0, 0);
      bike.group.rotation.set(0, 0, 0);
      player.root.add(bike.group);
      player.setRiding(true);
      bike.isMounted = true;
      overlay.setBikeDiscovered(true);
      audio.playBikeBell();
      overlay.showToast('Enjoy the ride! Press B for Bell · F to dismount.', 3000);
    }
  }
}

function findCurrentInteraction(): ActiveInteraction | null {
  if (mode === 'title' || transitioning) return null;

  if (mode === 'home') {
    if (
      Math.hypot(player.position.x - playerHome.notePos.x, player.position.z - playerHome.notePos.z) <
      2.65
    ) {
      return {
        label: readMorningNote ? 'Re-read Morning Note' : 'Read Morning Note',
        run: () => {
          readMorningNote = true;
          audio.playClueChime(1);
          overlay.showMorningNote();
        },
      };
    }
    if (
      Math.hypot(player.position.x - playerHome.doorPos.x, player.position.z - playerHome.doorPos.z) <
      2.3
    ) {
      return {
        label: 'Step Outside to Maple Lane',
        run: () => void exitPlayerHome(),
      };
    }
    return null;
  }

  if (mode === 'interior') {
    const distGift = Math.hypot(
      player.position.x - interior.giftPos.x,
      player.position.z - interior.giftPos.z
    );
    const distSanta = Math.hypot(
      player.position.x - interior.santaPos.x,
      player.position.z - interior.santaPos.z
    );
    if (interior.isGiftReady() && (distGift < 3.2 || distSanta < 3.6)) {
      return {
        label: giftOpened ? 'Read Letter Again' : 'Unwrap Santa’s Gift!',
        run: () => {
          audio.playGiftOpen();
          if (giftOpened) {
            overlay.showLetter();
          } else {
            giftOpened = true;
            overlay.showInteractiveGift();
          }
        },
      };
    }
    if (player.position.z > 5.0 && Math.abs(player.position.x) < 2.0) {
      return {
        label: 'Step Back Outside',
        run: () => void exitSantaHouse(),
      };
    }
    return null;
  }

  // Exterior: strict priority so UI never overrides! Active Clue -> House Door -> Discovered Bike
  const nearClue = clueSystem.getNearestInteractableClue(player.position.x, player.position.z, 3.1);
  if (nearClue) {
    return {
      label: `Inspect Clue ${nearClue.step}: ${nearClue.title}`,
      run: () => {
        const collected = clueSystem.collect(nearClue.id);
        if (collected) {
          audio.playClueChime(collected.step);
          // Reveal Santa's candy-cane walkway ONLY once Clue 5 is discovered!
          if (collected.step >= 5) {
            exterior.setSantaCandyVisible(true);
          }
          overlay.showClueCard(collected);
        }
      },
    };
  }

  let nearestDoor: (typeof exterior.doorZones)[number] | null = null;
  let minDist = 2.95;
  for (const dz of exterior.doorZones) {
    const d = Math.hypot(dz.x - player.position.x, dz.z - player.position.z);
    if (d < minDist) {
      minDist = d;
      nearestDoor = dz;
    }
  }
  if (nearestDoor) {
    const house = nearestDoor.house;
    if (house.isPlayerHome) {
      return {
        label: 'Enter Your Home (#2)',
        run: () => {
          if (player.isRiding) toggleBikeMount();
          void enterPlayerHome();
        },
      };
    }
    return {
      label: `Knock on #${house.number} ${house.name}`,
      run: () => {
        if (player.isRiding) toggleBikeMount();
        player.triggerKnock();
        audio.playDoorKnock();
        if (house.isSantaHouse) {
          if (!clueSystem.isAllCluesFound()) {
            const left = CLUES.length - clueSystem.foundIds.size;
            clearPendingKnock();
            pendingKnockTimer = window.setTimeout(() => {
              pendingKnockTimer = null;
              audio.playWrongDoor();
              overlay.showToast(
                `No answer yet. Follow the remaining ${left} clue${left === 1 ? '' : 's'} first!`,
                4400
              );
            }, 340);
          } else {
            void enterSantaHouse();
          }
        } else if (house.id === 'h_ne' && !house24OwnerHome) {
          // Single-owner edge case: #24 is locked & empty until the cyclist finishes walking home inside!
          clearPendingKnock();
          pendingKnockTimer = window.setTimeout(() => {
            pendingKnockTimer = null;
            audio.playWrongDoor();
            overlay.showToast('Nobody is home right now. Looks like the owner is out on a ride!', 4200);
          }, 340);
        } else {
          clearPendingKnock();
          const rig = exterior.triggerHouseDoorGreeting(house.id);
          if (rig) {
            // Shift camera smoothly to a warm close-up framing the open glowing doorway & neighbor!
            doorFocusTimer = 3.6;
            doorFocusLook.copy(rig.porchCenter);
            doorFocusPos
              .copy(rig.porchCenter)
              .addScaledVector(rig.outwardDir, 4.9)
              .add(new THREE.Vector3(rig.outwardDir.z * 1.4, 1.05, -rig.outwardDir.x * 1.4));
          }
          pendingKnockTimer = window.setTimeout(() => {
            pendingKnockTimer = null;
            audio.playDoorLatch();
            overlay.showToast(house.wrongDoorLine, 4400);
          }, 380);
        }
      },
    };
  }

  if (
    !player.isRiding &&
    bikeUnlocked &&
    bike.group.visible &&
    Math.hypot(player.position.x - bike.position.x, player.position.z - bike.position.z) < 2.6
  ) {
    return {
      key: 'F',
      label: 'Ride Bicycle',
      run: () => toggleBikeMount(),
    };
  }

  return null;
}

async function exitPlayerHome() {
  if (transitioning) return;
  transitioning = true;
  audio.playDoorLatch();
  await overlay.transition(() => {
    playerHome.scene.remove(player.root);
    exterior.scene.add(player.root);
    player.teleport(PLAYER_HOME.x, PLAYER_HOME.z - 6.6, Math.PI);
    mode = 'exterior';
    // Position camera cleanly OUT on Maple Lane facing South-West (zero wall occlusion!)
    camYaw = Math.PI * 0.88;
    camPitch = 0.26;
    camDistance = 7.2;
    manualOrbitTimer = 0;
    currentCamPos.set(PLAYER_HOME.x + 2.6, 3.6, PLAYER_HOME.z - 13.0);
    currentLookAt.set(PLAYER_HOME.x, 1.5, PLAYER_HOME.z - 6.2);
  });
  transitioning = false;
  overlay.showToast('Follow Maple Lane east to the south entrance tree.', 3800);
}

async function enterPlayerHome() {
  if (transitioning) return;
  transitioning = true;
  audio.playDoorLatch();
  await overlay.transition(() => {
    exterior.scene.remove(player.root);
    playerHome.scene.add(player.root);
    player.teleport(0, 3.1, Math.PI);
    mode = 'home';
    camYaw = 0;
    camPitch = 0.24;
    camDistance = 5.2;
  });
  transitioning = false;
}

async function enterSantaHouse() {
  if (transitioning) return;
  transitioning = true;
  audio.playSantaDoorEnter();
  overlay.showToast('The crimson door swings warmly open...', 2200);
  await overlay.transition(() => {
    exterior.scene.remove(player.root);
    interior.scene.add(player.root);
    interior.prepareForEntry();
    player.teleport(interior.spawnPos.x, interior.spawnPos.z, interior.spawnPos.rotY);
    mode = 'interior';
    camYaw = 0;
    camPitch = 0.14;
    camDistance = 5.8;
    audio.setInteriorMode(true);
    // Warm eye-level hero framing showcasing the hearth AND tall Christmas tree on the right!
    currentCamPos.set(-0.35, 2.35, 6.75);
    currentLookAt.set(0.75, 1.9, -3.4);
  });
  transitioning = false;
  overlay.showToast('Step forward into the room.', 3400);
}

async function exitSantaHouse() {
  if (transitioning) return;
  transitioning = true;
  audio.playDoorLatch();
  await overlay.transition(() => {
    interior.scene.remove(player.root);
    exterior.scene.add(player.root);
    player.teleport(SANTA_HOUSE.x, -32.6, 0);
    mode = 'exterior';
    // Position camera cleanly OUT on Bell Court (south of #18) facing North — zero wall occlusion!
    camYaw = 0;
    camPitch = 0.25;
    camDistance = 7.2;
    manualOrbitTimer = 0;
    currentCamPos.set(SANTA_HOUSE.x, 3.6, -25.4);
    currentLookAt.set(SANTA_HOUSE.x, 1.6, -32.8);
    audio.setInteriorMode(false);
  });
  transitioning = false;
}

function resetGame() {
  clearPendingKnock();
  doorFocusTimer = 0;
  clueSystem.reset();
  exterior.setSantaCandyVisible(false);
  exterior.resetDynamicNeighbors();
  bikeIntroState = 'waiting';
  bikeIntroTime = 0;
  bikeIntroWpIdx = 0;
  house24OwnerHome = false;
  bikeUnlocked = false;
  riderDoorOpenAmt = 0;
  exterior.setDoorManualOpen('h_ne', 0);
  bike.group.visible = false;
  bikeIntroRider.group.visible = false;
  giftOpened = false;
  readMorningNote = false;
  if (player.isRiding) toggleBikeMount();
  bike.placeAt(BIKE_SPAWN.x, BIKE_SPAWN.z, BIKE_SPAWN.rotY);
  if (mode === 'interior') interior.scene.remove(player.root);
  if (mode === 'exterior') exterior.scene.remove(player.root);
  playerHome.scene.add(player.root);
  audio.setInteriorMode(false);
  player.teleport(playerHome.spawnPos.x, playerHome.spawnPos.z, playerHome.spawnPos.rotY);
  mode = 'home';
  camYaw = 0;
  camPitch = 0.24;
  camDistance = 5.4;
  overlay.setBikeDiscovered(false, false);
  overlay.showToast('Merry Christmas! Check the note on your desk.', 3600);
}

const overlay = new GameOverlay(uiRoot, {
  onSelectGender: (gender: GenderChoice) => {
    player.setGender(gender);
  },
  onStart: (gender: GenderChoice) => {
    audio.unlock();
    audio.playStartWelcome();
    player.setGender(gender);
    mode = 'home';
    camYaw = 0;
    camPitch = 0.24;
    camDistance = 5.4;
    currentCamPos.set(-0.2, 2.8, 4.1);
    currentLookAt.set(0.3, 1.3, -2.5);
    overlay.showGameHUD();
    overlay.showToast('Merry Christmas! Check the note on your desk.', 3800);
  },
  onInteractClick: () => {
    if (currentInteraction && !overlay.isModalOpen()) currentInteraction.run();
  },
  onBikeClick: () => {
    toggleBikeMount();
  },
  onToggleMute: () => {
    audio.unlock();
    return audio.toggleMute();
  },
  onSantaChuckle: () => {
    audio.playSantaChuckle();
  },
  onContinueExploring: () => {
    if (mode === 'interior') {
      overlay.showToast('Walk south to the crimson door to ride back out in the snow.', 4400);
    }
  },
  onRestart: () => resetGame(),
});

// ---- Input Listeners ----
window.addEventListener('keydown', (e) => {
  if (e.target instanceof HTMLInputElement) return;
  const code = e.code;
  keys.add(code);

  if (mode === 'title') return;
  if (code === 'Escape') {
    overlay.closeModal();
    return;
  }
  if (code === 'KeyJ') {
    overlay.toggleJournal();
    return;
  }
  if (code === 'KeyM') {
    overlay.toggleMap();
    return;
  }
  if (code === 'KeyF') {
    toggleBikeMount();
    return;
  }
  if (code === 'KeyB' && player.isRiding) {
    audio.playBikeBell();
    return;
  }
  if (code === 'KeyE' && !overlay.isModalOpen() && currentInteraction) {
    currentInteraction.run();
  }
});

window.addEventListener('keyup', (e) => keys.delete(e.code));

canvas.addEventListener('pointerdown', (e) => {
  if (mode === 'title' || overlay.isModalOpen()) return;
  isDragging = true;
  manualOrbitTimer = 2.6;
  lastPointerX = e.clientX;
  lastPointerY = e.clientY;
});

window.addEventListener('pointermove', (e) => {
  if (!isDragging || mode === 'title' || overlay.isModalOpen()) return;
  const dx = e.clientX - lastPointerX;
  const dy = e.clientY - lastPointerY;
  lastPointerX = e.clientX;
  lastPointerY = e.clientY;
  manualOrbitTimer = 2.6;
  camYaw -= dx * 0.0055;
  camPitch = Math.max(0.08, Math.min(0.82, camPitch + dy * 0.0045));
});

window.addEventListener('pointerup', () => {
  isDragging = false;
});

canvas.addEventListener(
  'wheel',
  (e) => {
    if (mode === 'title' || overlay.isModalOpen()) return;
    e.preventDefault();
    const minD = mode === 'exterior' ? 4.4 : 3.4;
    const maxD = mode === 'exterior' ? 14.0 : 9.2;
    camDistance = Math.max(minD, Math.min(maxD, camDistance + e.deltaY * 0.005));
  },
  { passive: false }
);

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  composer.setSize(window.innerWidth, window.innerHeight);
  bloomPass.resolution.set(window.innerWidth, window.innerHeight);
});

// ---- Main Animation Loop ----
const clock = new THREE.Clock();
let elapsed = 0;

function tick() {
  requestAnimationFrame(tick);
  if (contextLost || tabHidden) return;
  const dt = Math.min(clock.getDelta(), 0.05);
  elapsed += dt;

  if (mode === 'title' || mode === 'exterior') {
    exterior.update(
      elapsed,
      dt,
      mode === 'exterior' ? player.position : undefined,
      (msg) => {
        if (!overlay.isModalOpen() && doorFocusTimer <= 0) {
          overlay.showToast(msg, 3200);
        }
      }
    );
    clueSystem.update(elapsed);
    // Realistic Cyclist Storyline:
    // rides in -> dismounts -> waits patiently -> greets YOU up close -> slowly walks home -> opens #24 door -> enters -> closes!
    if (mode === 'exterior' && bikeIntroState !== 'done') {
      if (bikeIntroState === 'waiting') {
        if (Math.hypot(player.position.x, player.position.z) < 17.5) {
          bikeIntroState = 'riding';
          bikeIntroTime = 0;
          bike.group.visible = true;
          bikeIntroRider.group.visible = true;
          bike.placeAt(bikeRideStart.x, bikeRideStart.z, Math.PI / 2);
          riderPos.copy(bikeRideStart);
          bikeIntroRider.group.position.set(riderPos.x, 0.095, riderPos.z);
          bikeIntroRider.group.rotation.y = Math.PI / 2;
        }
      } else if (bikeIntroState === 'riding') {
        bikeIntroTime += dt;
        const duration = 4.2;
        const p = Math.min(1, bikeIntroTime / duration);
        // Smooth ease-in-out acceleration & braking curve
        const ease = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
        const speedNow = Math.sin(p * Math.PI) * 5.2;
        const x = THREE.MathUtils.lerp(bikeRideStart.x, bikeParkPos.x, ease);
        const z = THREE.MathUtils.lerp(bikeRideStart.z, bikeParkPos.z, ease);
        const gy = getExteriorGroundHeight(x, z);
        bike.group.position.set(x, gy, z);
        bike.group.rotation.y = Math.PI / 2;
        bike.setSpin(speedNow, dt, 0);
        bikeIntroRider.group.position.set(x, gy, z);
        bikeIntroRider.group.rotation.y = Math.PI / 2;
        bikeIntroRider.setRide(speedNow, elapsed);
        if (p >= 1) {
          bikeIntroState = 'waiting_for_player';
          bikeIntroTime = 0;
          bike.placeAt(bikeParkPos.x, bikeParkPos.z, Math.PI / 2);
          bike.group.position.y = getExteriorGroundHeight(bikeParkPos.x, bikeParkPos.z);
          riderPos.set(bikeParkPos.x - 0.92, getExteriorGroundHeight(bikeParkPos.x - 0.92, bikeParkPos.z), bikeParkPos.z);
          bikeIntroRider.group.position.copy(riderPos);
          bikeIntroRider.setIdle(elapsed);
          audio.playBikeBell();
        }
      } else if (bikeIntroState === 'waiting_for_player') {
        // Patiently stands beside his bike, smoothly turning to watch you as you approach!
        const dx = player.position.x - riderPos.x;
        const dz = player.position.z - riderPos.z;
        const dist = Math.hypot(dx, dz);
        const targetYaw = Math.atan2(dx, dz);
        let diff = targetYaw - bikeIntroRider.group.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        bikeIntroRider.group.rotation.y += diff * Math.min(1, dt * 4.0);
        bikeIntroRider.setIdle(elapsed);
        if (dist < 4.4) {
          bikeIntroState = 'talking';
          bikeIntroTime = 0;
          audio.playStartWelcome();
          overlay.showToast('Neighbor: "Hey! You can use my bicycle if you want. Merry Christmas!"', 4200);
        }
      } else if (bikeIntroState === 'talking') {
        bikeIntroTime += dt;
        const dx = player.position.x - riderPos.x;
        const dz = player.position.z - riderPos.z;
        bikeIntroRider.group.rotation.y = Math.atan2(dx, dz);
        bikeIntroRider.setWave(true, elapsed);
        if (bikeIntroTime >= 2.8) {
          bikeIntroState = 'walking_home';
          bikeIntroTime = 0;
          bikeIntroWpIdx = 0;
          bikeUnlocked = true; // Bicycle is now warmly gifted for you to ride!
          bikeIntroRider.setWave(false, elapsed);
        }
      } else if (bikeIntroState === 'walking_home') {
        // Real slow natural walking with leg/arm swing & exact ground/porch elevation!
        const wp = riderWaypoints[bikeIntroWpIdx];
        const dx = wp.x - riderPos.x;
        const dz = wp.z - riderPos.z;
        const dist = Math.hypot(dx, dz);
        const walkSpeed = 2.05; // Unhurried realistic evening stroll
        if (dist > 0.14) {
          const step = Math.min(dist, walkSpeed * dt);
          riderPos.x += (dx / dist) * step;
          riderPos.z += (dz / dist) * step;
          const targetYaw = Math.atan2(dx, dz);
          let diff = targetYaw - bikeIntroRider.group.rotation.y;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          bikeIntroRider.group.rotation.y += diff * Math.min(1, dt * 6.5);
          const gy = getExteriorGroundHeight(riderPos.x, riderPos.z);
          riderPos.y += (gy - riderPos.y) * Math.min(1, dt * 14);
          bikeIntroRider.group.position.copy(riderPos);
          bikeIntroRider.setWalk(true, elapsed, walkSpeed);
        } else {
          bikeIntroWpIdx++;
          if (bikeIntroWpIdx >= riderWaypoints.length) {
            bikeIntroState = 'opening_door';
            bikeIntroTime = 0;
            bikeIntroRider.setWalk(false, elapsed);
          }
        }
      } else if (bikeIntroState === 'opening_door') {
        bikeIntroTime += dt;
        // Turn gently to face #24's front door (-Z) & reach to open it
        let diff = Math.PI - bikeIntroRider.group.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        bikeIntroRider.group.rotation.y += diff * Math.min(1, dt * 6.0);
        bikeIntroRider.setIdle(elapsed);
        riderDoorOpenAmt = Math.min(1, riderDoorOpenAmt + dt * 1.45);
        exterior.setDoorManualOpen('h_ne', riderDoorOpenAmt);
        if (riderDoorOpenAmt >= 1) {
          audio.playDoorLatch();
          bikeIntroState = 'entering_home';
          bikeIntroTime = 0;
        }
      } else if (bikeIntroState === 'entering_home') {
        // Walk calmly inside the open glowing doorway!
        const dz = riderInsideDoorPos.z - riderPos.z;
        if (Math.abs(dz) > 0.08) {
          const step = Math.min(Math.abs(dz), 1.5 * dt);
          riderPos.z += Math.sign(dz) * step;
          bikeIntroRider.group.position.set(riderPos.x, 0.42, riderPos.z);
          bikeIntroRider.setWalk(true, elapsed, 1.5);
        } else {
          bikeIntroRider.group.visible = false;
          bikeIntroState = 'closing_door';
          bikeIntroTime = 0;
        }
      } else if (bikeIntroState === 'closing_door') {
        riderDoorOpenAmt = Math.max(0, riderDoorOpenAmt - dt * 1.4);
        exterior.setDoorManualOpen('h_ne', riderDoorOpenAmt);
        if (riderDoorOpenAmt <= 0) {
          audio.playDoorLatch();
          house24OwnerHome = true; // NOW #24's single owner is genuinely home inside!
          bikeIntroState = 'done';
        }
      }
    }
    exteriorParticles.update(
      dt,
      elapsed,
      player.position,
      mode === 'exterior' && player.isMoving && !overlay.isModalOpen(),
      player.isJogging || player.isRiding
    );
  }
  if (mode === 'home') playerHome.update(elapsed);
  const locked = overlay.isModalOpen() || transitioning;
  if (mode === 'interior') {
    // Walk-in trigger: Santa stays playfully tucked behind the tree until you step forward!
    if (!interior.isSequenceStarted() && !locked && player.position.z < 2.2) {
      interior.triggerEntranceSequence(
        () => {
          audio.playSantaChuckle();
          overlay.showToast('Santa: "Welcome to my home! You discovered me!"', 3400);
        },
        () => {
          audio.playMagicReveal();
          overlay.showToast('A magical gift appears before you! Press E to unwrap.', 4200);
        }
      );
    }
    interior.update(elapsed, dt);
    interiorEmbers.update(dt);
  }

  if (mode === 'title') {
    const drift = Math.sin(elapsed * 0.14) * 4.5;
    camera.position.set(drift, 5.4 + Math.sin(elapsed * 0.22) * 0.35, 38.5);
    camera.lookAt(0, 2.5, 4);
    renderPass.scene = exterior.scene;
    composer.render();
    return;
  }

  const keyFwd =
    (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) -
    (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0);
  const keyRight =
    (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) -
    (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
  const forward = locked ? 0 : keyFwd !== 0 ? keyFwd : overlay.touchInput.forward;
  const right = locked ? 0 : keyRight !== 0 ? keyRight : overlay.touchInput.right;
  const jog = keys.has('ShiftLeft') || keys.has('ShiftRight');

  const activeColliders =
    mode === 'home' ? playerHome.colliders : mode === 'interior' ? interior.colliders : exterior.colliders;
  const activeBounds =
    mode === 'home'
      ? { minX: -4.5, maxX: 4.5, minZ: -3.9, maxZ: 3.9 }
      : mode === 'interior'
        ? { minX: -7.6, maxX: 7.6, minZ: -6.2, maxZ: 6.2 }
        : undefined;

  const activeCircleColliders = mode === 'exterior' ? exterior.circleColliders : [];
  const groundFn = mode === 'exterior' ? getExteriorGroundHeight : undefined;
  player.update(dt, { forward, right, jog }, camYaw, activeColliders, activeCircleColliders, activeBounds, groundFn);

  if (player.isRiding) {
    bike.setSpin(player.currentSpeed, dt, player.steerAngle);
  } else {
    audio.playFootstep(dt, !locked && player.isMoving, player.isJogging);
  }

  // Smooth auto-follow camera when turning left/right along streets (only when not manually dragging!)
  manualOrbitTimer = Math.max(0, manualOrbitTimer - dt);
  if (mode === 'exterior' && manualOrbitTimer <= 0 && !locked && player.isMoving && Math.abs(right) > 0) {
    const targetCamYaw = player.yaw + Math.PI;
    let diff = targetCamYaw - camYaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    camYaw += diff * Math.min(1, dt * 1.45);
  }

  const rideDistBonus = player.isRiding ? 1.8 : 0;
  const effDist = camDistance + rideDistBonus;
  desiredOffset.set(
    Math.sin(camYaw) * Math.cos(camPitch) * effDist,
    Math.sin(camPitch) * effDist + (mode === 'exterior' ? 1.5 : 0.9),
    Math.cos(camYaw) * Math.cos(camPitch) * effDist
  );
  targetLook.set(
    player.position.x,
    player.position.y + (mode === 'interior' ? 1.75 : 1.55),
    player.position.z
  );
  desiredCam.copy(targetLook).add(desiredOffset);

  if (mode === 'home') {
    desiredCam.x = Math.max(-4.6, Math.min(4.6, desiredCam.x));
    desiredCam.y = Math.max(1.2, Math.min(3.2, desiredCam.y));
    desiredCam.z = Math.max(-4.1, Math.min(4.1, desiredCam.z));
  } else if (mode === 'interior') {
    desiredCam.x = Math.max(-7.8, Math.min(7.8, desiredCam.x));
    desiredCam.y = Math.max(1.4, Math.min(4.7, desiredCam.y));
    desiredCam.z = Math.max(-6.4, Math.min(6.7, desiredCam.z));
  } else {
    desiredCam.y = Math.max(1.15, desiredCam.y);
    // Soft exterior house-box camera avoidance so camera never clips inside a building wall/roof
    for (const c of exterior.colliders) {
      if (!c.tag || !c.tag.startsWith('h_')) continue;
      if (
        desiredCam.x > c.minX - 0.55 &&
        desiredCam.x < c.maxX + 0.55 &&
        desiredCam.z > c.minZ - 0.55 &&
        desiredCam.z < c.maxZ + 0.55 &&
        desiredCam.y < 8.2
      ) {
        desiredCam.y = 8.4;
      }
    }
  }

  const smooth = 1 - Math.exp(-8 * dt);
  if (mode === 'exterior' && doorFocusTimer > 0 && !overlay.isModalOpen()) {
    doorFocusTimer = Math.max(0, doorFocusTimer - dt);
    const focusSmooth = 1 - Math.exp(-4.8 * dt);
    currentCamPos.lerp(doorFocusPos, focusSmooth);
    currentLookAt.lerp(doorFocusLook, focusSmooth);
  } else if (mode === 'exterior' && bikeIntroState === 'talking' && !overlay.isModalOpen()) {
    // Cozy conversation framing showing you, the friendly cyclist & his flower-basket bike!
    const focusSmooth = 1 - Math.exp(-3.6 * dt);
    doorFocusLook.set(
      (player.position.x + riderPos.x) * 0.5,
      1.35,
      (player.position.z + riderPos.z) * 0.5
    );
    doorFocusPos.set(doorFocusLook.x - 1.2, 2.9, doorFocusLook.z + 6.4);
    currentCamPos.lerp(doorFocusPos, focusSmooth);
    currentLookAt.lerp(doorFocusLook, focusSmooth);
  } else {
    currentCamPos.lerp(desiredCam, smooth);
    currentLookAt.lerp(targetLook, smooth);
  }
  camera.position.copy(currentCamPos);
  camera.lookAt(currentLookAt);

  currentInteraction = findCurrentInteraction();
  overlay.updateCompass(camYaw);
  overlay.updateHUD({
    foundIds: clueSystem.foundIds,
    objective: computeObjectiveText(),
    streetName: getNearestStreetName(player.position.x, player.position.z),
    interactText: currentInteraction ? currentInteraction.label : null,
    interactKey: currentInteraction?.key ?? 'E',
    playerX: player.position.x,
    playerZ: player.position.z,
    playerYaw: player.yaw,
  });

  const activeScene = mode === 'home' ? playerHome.scene : mode === 'interior' ? interior.scene : exterior.scene;
  renderPass.scene = activeScene;
  composer.render();
}

tick();
