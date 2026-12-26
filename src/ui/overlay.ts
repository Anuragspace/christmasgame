import {
  BRIDGE_XS,
  CLUES,
  ClueDef,
  GAZEBO_POS,
  GenderChoice,
  HOUSES,
  MALL_POS,
  MORNING_NOTE,
  PARKED_CARS,
  POND_POS,
  RIVER_HALF_W,
  RIVER_Z,
  ROAD_WIDTH,
  SANTA_LETTER,
  SIDEWALK_WIDTH,
  STREETS,
  WELL_POS,
} from '../world/worldData';

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export interface TouchInputState {
  forward: number;
  right: number;
}

export interface OverlayCallbacks {
  onSelectGender: (gender: GenderChoice) => void;
  onStart: (gender: GenderChoice, playerName: string) => void;
  onInteractClick: () => void;
  onBikeClick: () => void;
  onToggleMute: () => boolean;
  onCycleQuality: () => string;
  onSantaChuckle: () => void;
  onContinueExploring: () => void;
  onRestart: () => void;
}

export class GameOverlay {
  private root: HTMLElement;
  private cb: OverlayCallbacks;
  private selectedGender: GenderChoice = 'girl';
  private playerName = '';

  private curtain: HTMLDivElement;
  private titleEl: HTMLDivElement;
  private hudEl: HTMLDivElement;
  private compassTrack: HTMLDivElement;
  private compassNodes: Array<{ el: HTMLSpanElement; deg: number }> = [];
  private lastHeadingDeg = -999;
  private lastClueCount = -1;
  private lastObjective = '';
  private lastStreet = '';
  private lastInteractKey = '';
  private lastInteractText: string | null = null;
  private clueBadgeText: HTMLSpanElement;
  private objectiveEl: HTMLDivElement;
  private streetEl: HTMLDivElement;
  private controlsHintEl: HTMLDivElement;
  private interactEl: HTMLButtonElement;
  private interactKeyEl: HTMLSpanElement;
  private interactLabel: HTMLSpanElement;
  private toastEl: HTMLDivElement;
  private muteBtn: HTMLButtonElement;
  private modalHost: HTMLDivElement;
  public readonly touchInput: TouchInputState = { forward: 0, right: 0 };
  private toastTimer: number | null = null;
  private activeModal: 'none' | 'clue' | 'journal' | 'map' | 'letter' | 'morning' | 'unbox' = 'none';
  private latestFoundIds: Set<string> = new Set();
  private latestPlayer = { x: 0, z: 35.8, yaw: Math.PI };

  constructor(root: HTMLElement, cb: OverlayCallbacks) {
    this.root = root;
    this.cb = cb;

    this.curtain = document.createElement('div');
    this.curtain.className = 'fade-curtain';
    this.root.appendChild(this.curtain);

    this.titleEl = this.buildTitleScreen();
    this.root.appendChild(this.titleEl);

    const hud = this.buildHUD();
    this.hudEl = hud.el;
    this.compassTrack = hud.compassTrack;
    this.clueBadgeText = hud.clueBadgeText;
    this.objectiveEl = hud.objectiveEl;
    this.streetEl = hud.streetEl;
    this.controlsHintEl = hud.controlsHintEl;
    this.interactEl = hud.interactEl;
    this.interactKeyEl = hud.interactKeyEl;
    this.interactLabel = hud.interactLabel;
    this.muteBtn = hud.muteBtn;
    this.root.appendChild(this.hudEl);

    const dirs: Array<[string, number, boolean]> = [
      ['N', 0, true],
      ['NE', 45, false],
      ['E', 90, false],
      ['SE', 135, false],
      ['S', 180, false],
      ['SW', 225, false],
      ['W', 270, false],
      ['NW', 315, false],
    ];
    for (const [label, deg, isN] of dirs) {
      const span = document.createElement('span');
      span.className = `compass-mark ${isN ? 'north' : ''}`;
      span.textContent = label;
      span.style.display = 'none';
      this.compassTrack.appendChild(span);
      this.compassNodes.push({ el: span, deg });
    }

    this.toastEl = document.createElement('div');
    this.toastEl.className = 'toast';
    this.root.appendChild(this.toastEl);

    this.modalHost = document.createElement('div');
    this.root.appendChild(this.modalHost);
  }

  private buildTitleScreen(): HTMLDivElement {
    const screen = document.createElement('div');
    screen.className = 'title-screen';
    screen.innerHTML = `
      <div class="title-card">
        <div class="title-ornament">❄ ✦ ❄</div>
        <div class="title-kicker">Starlight Locality · Merry Christmas</div>
        <h1 class="title-heading">Find Your Santa</h1>
        <p class="title-sub">Follow the lanterns, gather the clues, unwrap your gift.</p>
        <div class="choice-label">Select Character</div>
        <div class="gender-grid">
          <button type="button" class="gender-btn selected" data-gender="girl">
            <span class="traveler-icon" aria-hidden="true">
              <svg viewBox="0 0 48 48" width="38" height="38">
                <circle cx="24" cy="22" r="11" fill="#4c2f22"/>
                <circle cx="24" cy="22" r="8.5" fill="#f2cab0"/>
                <path d="M15 20c0-6 4-10 9-10s9 4 9 10c-2-2-6-3-9-3s-7 1-9 3z" fill="#4c2f22"/>
                <circle cx="14.5" cy="22" r="3.4" fill="#f3e8d6"/>
                <circle cx="33.5" cy="22" r="3.4" fill="#f3e8d6"/>
                <path d="M14.5 21a10 10 0 0 1 19 0" fill="none" stroke="#d88392" stroke-width="2.2"/>
                <circle cx="21" cy="22" r="1.3" fill="#2d1e17"/>
                <circle cx="27" cy="22" r="1.3" fill="#2d1e17"/>
                <path d="M21 26q3 2.5 6 0" fill="none" stroke="#be5d68" stroke-width="1.3" stroke-linecap="round"/>
                <path d="M15 41l4-9h10l4 9z" fill="#7a639c"/>
                <rect x="18" y="31" width="12" height="3.5" rx="1.7" fill="#d88392"/>
              </svg>
            </span>
            <strong>Girl</strong>
            <span>Lavender coat</span>
          </button>
          <button type="button" class="gender-btn" data-gender="boy">
            <span class="traveler-icon" aria-hidden="true">
              <svg viewBox="0 0 48 48" width="38" height="38">
                <circle cx="24" cy="23" r="8.5" fill="#ecc2a2"/>
                <path d="M15 20c0-7 4-11 9-11s9 4 9 11z" fill="#d9cfc0"/>
                <rect x="14.5" y="18" width="19" height="4" rx="2" fill="#245863"/>
                <circle cx="21" cy="24" r="1.3" fill="#242024"/>
                <circle cx="27" cy="24" r="1.3" fill="#242024"/>
                <path d="M21.5 27.5q2.5 2 5 0" fill="none" stroke="#8c4c48" stroke-width="1.3" stroke-linecap="round"/>
                <path d="M15 41l4-9h10l4 9z" fill="#245863"/>
                <rect x="18" y="31" width="12" height="3.5" rx="1.7" fill="#c85c3a"/>
              </svg>
            </span>
            <strong>Boy</strong>
            <span>Teal parka</span>
          </button>
        </div>
        <div class="name-input-wrap">
          <input type="text" class="name-input" maxlength="28" placeholder="Your name (optional)" />
        </div>
        <button type="button" class="primary-btn" id="start-btn">Begin Walk</button>
      </div>
    `;

    const buttons = screen.querySelectorAll<HTMLButtonElement>('.gender-btn');
    buttons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const g = (btn.dataset.gender === 'boy' ? 'boy' : 'girl') as GenderChoice;
        this.selectedGender = g;
        buttons.forEach((b) => b.classList.toggle('selected', b === btn));
        this.cb.onSelectGender(g);
      });
    });

    const input = screen.querySelector<HTMLInputElement>('.name-input')!;
    input.addEventListener('input', () => {
      this.playerName = input.value.trim();
    });

    screen.querySelector('#start-btn')!.addEventListener('click', () => {
      this.cb.onStart(this.selectedGender, this.playerName);
    });

    return screen;
  }

  private buildHUD() {
    const el = document.createElement('div');
    el.className = 'hud';
    el.innerHTML = `
      <div class="compass-bar">
        <div class="compass-needle"></div>
        <div class="compass-track"></div>
      </div>
      <div class="hud-top-left">
        <div class="clue-badge"><span class="dot"></span><span id="clue-count">Clues 0 / ${CLUES.length}</span></div>
        <div class="objective-pill" id="objective-pill">Inspect the glowing tree near the south entrance gate.</div>
      </div>
      <div class="hud-top-right">
        <button type="button" class="icon-btn" id="btn-journal">Journal (J)</button>
        <button type="button" class="icon-btn" id="btn-map">Map (M)</button>
        <button type="button" class="icon-btn" id="btn-quality">High</button>
        <button type="button" class="icon-btn" id="btn-mute">Sound On</button>
      </div>
      <button type="button" class="interact-prompt" id="interact-prompt">
        <span class="key-cap" id="interact-key">E</span><span id="interact-label">Inspect Clue</span>
      </button>
      <div class="controls-hint" id="controls-hint"><b>WASD</b> Move &middot; <b>Shift</b> Jog &middot; <b>E</b> Interact</div>
      <div class="street-pill" id="street-pill">Starlight Way</div>
      <div class="touch-controls" id="touch-controls">
        <div class="touch-pad">
          <div></div>
          <button type="button" class="touch-btn" data-dir="up" aria-label="Forward">▲</button>
          <div></div>
          <button type="button" class="touch-btn" data-dir="left" aria-label="Left">◀</button>
          <div></div>
          <button type="button" class="touch-btn" data-dir="right" aria-label="Right">▶</button>
          <div></div>
          <button type="button" class="touch-btn" data-dir="down" aria-label="Back">▼</button>
          <div></div>
        </div>
        <div class="touch-actions">
          <button type="button" class="touch-action-btn" id="touch-interact">Act</button>
          <button type="button" class="touch-action-btn" id="touch-bike">Bike</button>
        </div>
      </div>
    `;

    el.querySelectorAll<HTMLButtonElement>('.touch-btn').forEach((btn) => {
      const dir = btn.dataset.dir;
      const set = (on: boolean) => {
        if (dir === 'up') this.touchInput.forward = on ? 1 : 0;
        if (dir === 'down') this.touchInput.forward = on ? -1 : 0;
        if (dir === 'left') this.touchInput.right = on ? -1 : 0;
        if (dir === 'right') this.touchInput.right = on ? 1 : 0;
      };
      btn.addEventListener('pointerdown', (ev) => {
        ev.preventDefault();
        set(true);
      });
      btn.addEventListener('pointerup', () => set(false));
      btn.addEventListener('pointercancel', () => set(false));
      btn.addEventListener('pointerleave', () => set(false));
    });
    el.querySelector('#touch-interact')!.addEventListener('click', () => this.cb.onInteractClick());
    el.querySelector('#touch-bike')!.addEventListener('click', () => this.cb.onBikeClick());

    el.querySelector('#btn-journal')!.addEventListener('click', () => this.toggleJournal());
    el.querySelector('#btn-map')!.addEventListener('click', () => this.toggleMap());
    const qualityBtn = el.querySelector<HTMLButtonElement>('#btn-quality')!;
    qualityBtn.addEventListener('click', () => {
      qualityBtn.textContent = this.cb.onCycleQuality();
    });
    const muteBtn = el.querySelector<HTMLButtonElement>('#btn-mute')!;
    muteBtn.addEventListener('click', () => {
      const muted = this.cb.onToggleMute();
      muteBtn.textContent = muted ? 'Muted' : 'Sound On';
    });
    const interactEl = el.querySelector<HTMLButtonElement>('#interact-prompt')!;
    interactEl.addEventListener('click', () => this.cb.onInteractClick());

    return {
      el,
      compassTrack: el.querySelector<HTMLDivElement>('.compass-track')!,
      clueBadgeText: el.querySelector<HTMLSpanElement>('#clue-count')!,
      objectiveEl: el.querySelector<HTMLDivElement>('#objective-pill')!,
      streetEl: el.querySelector<HTMLDivElement>('#street-pill')!,
      controlsHintEl: el.querySelector<HTMLDivElement>('#controls-hint')!,
      interactEl,
      interactKeyEl: el.querySelector<HTMLSpanElement>('#interact-key')!,
      interactLabel: el.querySelector<HTMLSpanElement>('#interact-label')!,
      muteBtn,
    };
  }

  public isModalOpen(): boolean {
    return this.activeModal !== 'none';
  }

  public showGameHUD() {
    this.titleEl.classList.add('hidden');
    this.hudEl.classList.add('visible');
  }

  public showTitle() {
    this.closeModal();
    this.hudEl.classList.remove('visible');
    this.titleEl.classList.remove('hidden');
  }

  public setMutedLabel(muted: boolean) {
    this.muteBtn.textContent = muted ? 'Muted' : 'Sound On';
  }

  public setQualityLabel(label: string) {
    const btn = this.hudEl.querySelector<HTMLButtonElement>('#btn-quality');
    if (btn) btn.textContent = label;
  }

  public async transition(midAction: () => void) {
    this.curtain.classList.add('active');
    await new Promise((r) => window.setTimeout(r, 640));
    midAction();
    await new Promise((r) => window.setTimeout(r, 120));
    this.curtain.classList.remove('active');
  }

  public updateCompass(cameraYaw: number) {
    // Camera looks toward (-sin(yaw), 0, -cos(yaw)); 0 deg = North (-Z)
    const headingDeg = (((-cameraYaw * 180) / Math.PI) % 360 + 360) % 360;
    if (Math.abs(headingDeg - this.lastHeadingDeg) < 0.25) return;
    this.lastHeadingDeg = headingDeg;
    for (const node of this.compassNodes) {
      let diff = node.deg - headingDeg;
      while (diff > 180) diff -= 360;
      while (diff < -180) diff += 360;
      if (Math.abs(diff) <= 95) {
        const pct = 50 + (diff / 95) * 48;
        node.el.style.display = 'block';
        node.el.style.left = `${pct}%`;
      } else {
        node.el.style.display = 'none';
      }
    }
  }

  public setBikeDiscovered(riding: boolean, discovered = true) {
    if (!discovered) {
      this.controlsHintEl.innerHTML = '<b>WASD</b> Move &middot; <b>Shift</b> Jog &middot; <b>E</b> Interact';
      return;
    }
    this.controlsHintEl.innerHTML = riding
      ? '<b>WASD</b> Steer &middot; <b>Shift</b> Faster &middot; <b>B</b> Bell &middot; <b>F</b> Dismount'
      : '<b>WASD</b> Move &middot; <b>Shift</b> Jog &middot; <b>E</b> Interact &middot; <b>F</b> Bike';
  }

  public setDrivingHint(driving: boolean, bikeDiscovered: boolean) {
    if (driving) {
      this.controlsHintEl.innerHTML =
        '<b>WASD</b> Drive &middot; <b>Space</b> Handbrake &middot; <b>C</b> Exit Car';
      return;
    }
    this.setBikeDiscovered(false, bikeDiscovered);
  }

  public updateHUD(params: {
    foundIds: Set<string>;
    objective: string;
    streetName: string;
    interactText: string | null;
    interactKey?: string;
    playerX: number;
    playerZ: number;
    playerYaw: number;
  }) {
    // Zero per-frame Set allocation: reference read directly + dirty-check DOM writes
    this.latestFoundIds = params.foundIds;
    this.latestPlayer.x = params.playerX;
    this.latestPlayer.z = params.playerZ;
    this.latestPlayer.yaw = params.playerYaw;

    if (params.foundIds.size !== this.lastClueCount) {
      this.lastClueCount = params.foundIds.size;
      this.clueBadgeText.textContent = `Clues ${this.lastClueCount} / ${CLUES.length}`;
    }
    if (params.objective !== this.lastObjective) {
      this.lastObjective = params.objective;
      this.objectiveEl.textContent = params.objective;
    }
    if (params.streetName !== this.lastStreet) {
      this.lastStreet = params.streetName;
      this.streetEl.textContent = params.streetName;
    }

    const nextKey = params.interactKey ?? 'E';
    const nextText = params.interactText && this.activeModal === 'none' ? params.interactText : null;
    if (nextText !== this.lastInteractText || nextKey !== this.lastInteractKey) {
      this.lastInteractText = nextText;
      this.lastInteractKey = nextKey;
      if (nextText) {
        this.interactKeyEl.textContent = nextKey;
        this.interactLabel.textContent = nextText;
        this.interactEl.classList.add('visible');
      } else {
        this.interactEl.classList.remove('visible');
      }
    }
  }

  public showToast(message: string, durationMs = 4600) {
    this.toastEl.textContent = message;
    this.toastEl.classList.add('visible');
    if (this.toastTimer !== null) window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => {
      this.toastEl.classList.remove('visible');
      this.toastTimer = null;
    }, durationMs);
  }

  public showMorningNote() {
    this.activeModal = 'morning';
    const safeName = escapeHtml(this.playerName);
    const greeting = safeName ? `Merry Christmas, ${safeName}!` : MORNING_NOTE.title;
    this.modalHost.innerHTML = `
      <div class="modal-backdrop">
        <div class="parchment-card morning-theme">
          <div class="eyebrow">${escapeHtml(MORNING_NOTE.eyebrow)}</div>
          <h2>${greeting}</h2>
          <p>${escapeHtml(MORNING_NOTE.text)}</p>
          <button type="button" class="primary-btn" id="close-morning-btn">Step Out</button>
        </div>
      </div>
    `;
    this.modalHost.querySelector('#close-morning-btn')!.addEventListener('click', () => this.closeModal());
  }

  public showInteractiveGift() {
    this.activeModal = 'unbox';
    let step = 0;
    const render = () => {
      const boxClass = step === 0 ? 'css-gift' : step === 1 ? 'css-gift untied' : 'css-gift opened';
      const btnText =
        step === 0
          ? 'Pull the Ribbon'
          : step === 1
            ? 'Open the Box'
            : 'Read Your Letter';
      const quip =
        step === 0
          ? 'Santa smiles: "Go on, pull that golden ribbon."'
          : step === 1
            ? 'Something bright is glowing inside.'
            : '"Whoa, those sparkles nearly hit my beard! Ho ho ho, Merry Christmas!"';

      this.modalHost.innerHTML = `
        <div class="modal-backdrop">
          <div class="unbox-card">
            <div class="eyebrow" style="color:#e8c474;font-size:10.5px;font-weight:700;letter-spacing:0.2em;text-transform:uppercase;">
              Santa’s Gift
            </div>
            <h2 style="font-family:var(--serif);font-size:31px;margin:4px 0 4px;color:#fff8ea;">A Holiday Surprise</h2>
            <div class="gift-stage" id="gift-stage">
              <div class="${boxClass}" id="gift-box-click">
                <div class="css-gift-lid"></div>
                <div class="css-gift-bow">🎀</div>
              </div>
            </div>
            <div class="santa-quip">${quip}</div>
            <button type="button" class="primary-btn" id="unbox-next-btn">${btnText}</button>
          </div>
        </div>
      `;

      const triggerConfetti = () => {
        const stage = this.modalHost.querySelector('#gift-stage')!;
        const colors = ['#e5bf5c', '#c73640', '#2d7a57', '#fff4d4', '#f29e4c'];
        for (let i = 0; i < 28; i++) {
          const piece = document.createElement('span');
          piece.className = 'confetti-piece';
          const angle = (i / 28) * Math.PI * 2 + Math.random() * 0.2;
          const dist = 75 + Math.random() * 115;
          piece.style.background = colors[i % colors.length];
          piece.style.setProperty('--dx', `${Math.cos(angle) * dist}px`);
          piece.style.setProperty('--dy', `${Math.sin(angle) * dist - 25}px`);
          piece.style.setProperty('--rot', `${Math.floor(Math.random() * 540)}deg`);
          stage.appendChild(piece);
        }
      };

      const advance = () => {
        if (step === 0) {
          step = 1;
          render();
        } else if (step === 1) {
          step = 2;
          this.cb.onSantaChuckle();
          render();
          triggerConfetti();
        } else {
          this.showLetter();
        }
      };

      this.modalHost.querySelector('#unbox-next-btn')!.addEventListener('click', advance);
      this.modalHost.querySelector('#gift-box-click')!.addEventListener('click', advance);
    };
    render();
  }

  public showClueCard(clue: ClueDef) {
    this.activeModal = 'clue';
    this.modalHost.innerHTML = `
      <div class="modal-backdrop">
        <div class="parchment-card">
          <div class="wax-seal">${clue.step}</div>
          <div class="eyebrow">Clue ${clue.step} of ${CLUES.length} · ${clue.locationLabel}</div>
          <h2>${clue.title}</h2>
          <p>${clue.text}</p>
          <button type="button" class="primary-btn" id="close-clue-btn">${clue.ctaLabel}</button>
        </div>
      </div>
    `;
    this.modalHost.querySelector('#close-clue-btn')!.addEventListener('click', () => this.closeModal());
  }

  public toggleJournal() {
    if (this.activeModal === 'journal') {
      this.closeModal();
      return;
    }
    this.activeModal = 'journal';
    const found = CLUES.filter((c) => this.latestFoundIds.has(c.id));
    const body =
      found.length === 0
        ? '<p style="color:#b6c2d6;font-size:13.5px;line-height:1.6;">No clues collected yet. Begin by inspecting the glowing pine tree right beside the south entrance gate on Starlight Way.</p>'
        : found
            .map(
              (c) => `
            <div class="clue-entry">
              <h3>Clue ${c.step}: ${c.title}</h3>
              <div class="meta">${c.locationLabel}</div>
              <p>${c.text}</p>
            </div>
          `
            )
            .join('');

    this.modalHost.innerHTML = `
      <div class="modal-backdrop">
        <div class="journal-panel">
          <div class="panel-header">
            <h2>Clue Journal</h2>
            <button type="button" class="secondary-btn" id="close-modal">Close</button>
          </div>
          ${body}
        </div>
      </div>
    `;
    this.modalHost.querySelector('#close-modal')!.addEventListener('click', () => this.closeModal());
  }

  public toggleMap() {
    if (this.activeModal === 'map') {
      this.closeModal();
      return;
    }
    this.activeModal = 'map';
    const scale = (v: number) => 220 + v * 2.28; // Maps [-82, 82] cleanly into [33, 407]

    const streetBars = STREETS.map((s) => {
      if (s.axis === 'x') {
        const y = scale(s.coord);
        return `<line x1="${scale(s.min)}" y1="${y}" x2="${scale(s.max)}" y2="${y}" stroke="#2e3b59" stroke-width="14" stroke-linecap="square" />`;
      }
      const x = scale(s.coord);
      return `<line x1="${x}" y1="${scale(s.min)}" x2="${x}" y2="${scale(s.max)}" stroke="#2e3b59" stroke-width="14" stroke-linecap="square" />`;
    }).join('');

    // Starlight River East-West ribbon + 5 illuminated arched bridge decks
    const riverY = scale(RIVER_Z - RIVER_HALF_W);
    const riverH = RIVER_HALF_W * 2 * 2.28;
    const riverSvg = `<rect x="34" y="${riverY}" width="372" height="${riverH}" fill="#245d8c" opacity="0.9" />`;
    const bridgesSvg = BRIDGE_XS.map((bx) => {
      const bw = (ROAD_WIDTH + SIDEWALK_WIDTH * 2) * 2.28 * 0.72;
      return `<rect x="${scale(bx) - bw / 2}" y="${riverY - 2}" width="${bw}" height="${riverH + 4}" rx="2" fill="#3a4c6e" stroke="#f0c878" stroke-width="1.2" />`;
    }).join('');

    const streetLabels = `
      <g font-family="Plus Jakarta Sans" font-size="8" font-weight="600" text-anchor="middle">
        <rect x="190" y="${scale(-68) - 6}" width="60" height="12" rx="3" fill="#142034" fill-opacity="0.88" />
        <text x="220" y="${scale(-68) + 3}" fill="#dce6f5">North Ring</text>
        <rect x="155" y="${scale(-42) - 6}" width="54" height="12" rx="3" fill="#142034" fill-opacity="0.88" />
        <text x="182" y="${scale(-42) + 3}" fill="#dce6f5">Bell Ct</text>
        <rect x="255" y="${scale(0) - 6}" width="54" height="12" rx="3" fill="#142034" fill-opacity="0.88" />
        <text x="282" y="${scale(0) + 3}" fill="#dce6f5">Holly Ave</text>
        <rect x="152" y="${scale(32) - 6}" width="56" height="12" rx="3" fill="#142034" fill-opacity="0.88" />
        <text x="180" y="${scale(32) + 3}" fill="#dce6f5">Maple Ln</text>
        <rect x="190" y="${scale(68) - 6}" width="60" height="12" rx="3" fill="#142034" fill-opacity="0.88" />
        <text x="220" y="${scale(68) + 3}" fill="#dce6f5">South Ring</text>
      </g>
    `;

    const houseRects = HOUSES.map((h) => {
      const x = scale(h.x);
      const y = scale(h.z);
      const textCol = h.number === '18' || h.number === '43' ? '#1f1a16' : '#fff6e8';
      return `
        <g>
          <rect x="${x - 10}" y="${y - 8.5}" width="20" height="17" rx="3" fill="${h.wallColor}" stroke="#f0e7d8" stroke-opacity="0.5" stroke-width="1" />
          <text x="${x}" y="${y + 3}" text-anchor="middle" fill="${textCol}" font-size="7.5" font-weight="700">${h.number}</text>
        </g>
      `;
    }).join('');

    const carDots = PARKED_CARS.map((c) => {
      const cx = scale(c.x);
      const cy = scale(c.z);
      if (c.isYellowHero) {
        return `<rect x="${cx - 6}" y="${cy - 3.5}" width="12" height="7" rx="1.8" fill="#e6b42c" stroke="#fff" stroke-width="1" />`;
      }
      return `<rect x="${cx - 4}" y="${cy - 2.5}" width="8" height="5" rx="1.4" fill="${c.bodyColor}" stroke="#cbd5e1" stroke-opacity="0.7" stroke-width="0.7" />`;
    }).join('');

    const clueDots = CLUES.filter((c) => this.latestFoundIds.has(c.id))
      .map((c) => `<circle cx="${scale(c.x)}" cy="${scale(c.z)}" r="4.5" fill="#e4be73" />`)
      .join('');

    const px = scale(this.latestPlayer.x);
    const py = scale(this.latestPlayer.z);
    const rotDeg = (-this.latestPlayer.yaw * 180) / Math.PI + 180;

    this.modalHost.innerHTML = `
      <div class="modal-backdrop">
        <div class="map-panel">
          <div class="panel-header">
            <h2>Starlight Metro Map</h2>
            <button type="button" class="secondary-btn" id="close-modal">Close</button>
          </div>
          <svg viewBox="0 0 440 440" class="map-svg">
            <rect x="20" y="20" width="400" height="400" rx="16" fill="#141730" stroke="#e4be73" stroke-opacity="0.35" stroke-width="2" />
            <text x="220" y="34" text-anchor="middle" fill="#e4be73" font-size="11" font-weight="700">N</text>
            <text x="220" y="414" text-anchor="middle" fill="#cbd7ea" font-size="10" font-weight="600">S</text>
            <text x="408" y="224" text-anchor="middle" fill="#9fb0cb" font-size="10">E</text>
            <text x="32" y="224" text-anchor="middle" fill="#9fb0cb" font-size="10">W</text>
            ${riverSvg}
            ${streetBars}
            ${bridgesSvg}
            <circle cx="220" cy="220" r="18" fill="#3a4c68" stroke="#e4be73" stroke-width="1.3" />
            <text x="220" y="223" text-anchor="middle" fill="#f7e2a8" font-size="6.8" font-weight="700">PLAZA</text>
            <rect x="${scale(MALL_POS.x) - 18}" y="${scale(MALL_POS.z) - 8}" width="36" height="16" rx="3" fill="#46285f" stroke="#f06aab" stroke-width="1.2" />
            <text x="${scale(MALL_POS.x)}" y="${scale(MALL_POS.z) + 2.5}" text-anchor="middle" fill="#ffe49e" font-size="5.8" font-weight="700">MALL</text>
            <circle cx="${scale(POND_POS.x)}" cy="${scale(POND_POS.z)}" r="15" fill="#46729c" stroke="#9fc5ea" stroke-width="1.2" />
            <text x="${scale(POND_POS.x)}" y="${scale(POND_POS.z) + 2.5}" text-anchor="middle" fill="#eaf4ff" font-size="5.8" font-weight="700">POND</text>
            <circle cx="${scale(GAZEBO_POS.x)}" cy="${scale(GAZEBO_POS.z)}" r="12" fill="#7c4e32" stroke="#f0cd84" stroke-width="1.2" />
            <text x="${scale(GAZEBO_POS.x)}" y="${scale(GAZEBO_POS.z) + 2}" text-anchor="middle" fill="#fff3d6" font-size="5" font-weight="700">GAZ</text>
            <circle cx="${scale(WELL_POS.x)}" cy="${scale(WELL_POS.z)}" r="10" fill="#345c4b" stroke="#8ad4ad" stroke-width="1.2" />
            <text x="${scale(WELL_POS.x)}" y="${scale(WELL_POS.z) + 2}" text-anchor="middle" fill="#e6fff0" font-size="5" font-weight="700">WELL</text>
            ${houseRects}
            ${streetLabels}
            ${carDots}
            ${clueDots}
            <g transform="translate(${px}, ${py}) rotate(${rotDeg})">
              <polygon points="0,-8 5,6 0,3.5 -5,6" fill="#ff6d6a" stroke="#fff" stroke-width="1.4" />
            </g>
          </svg>
          <p style="margin-top:10px;font-size:11.5px;color:#b6c2d6;text-align:center;">
            #2 Home &middot; River &amp; 5 Bridges &middot; Holiday Mall &middot; Red arrow = You
          </p>
        </div>
      </div>
    `;
    this.modalHost.querySelector('#close-modal')!.addEventListener('click', () => this.closeModal());
  }

  public showLetter() {
    this.activeModal = 'letter';
    const safeName = escapeHtml(this.playerName);
    const salutation = safeName ? `Dearest ${safeName},` : SANTA_LETTER.salutation;
    const rawSalutation = this.playerName ? `Dearest ${this.playerName},` : SANTA_LETTER.salutation;
    const paras = SANTA_LETTER.paragraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join('');
    const plainText = `${rawSalutation}\n\n${SANTA_LETTER.paragraphs.join('\n\n')}\n\n${SANTA_LETTER.closing}\n\n${SANTA_LETTER.signature}`;

    this.modalHost.innerHTML = `
      <div class="modal-backdrop">
        <div class="letter-card">
          <div class="letter-header">
            <div style="font-size:13px;letter-spacing:0.4em;color:#f0cf82;margin-bottom:4px;">❄ ✦ ❄</div>
            <div class="eyebrow">A Gift From Santa</div>
            <h2>For Your Coming Days</h2>
          </div>
          <div class="letter-body">
            <p>${salutation}</p>
            ${paras}
            <p>${SANTA_LETTER.closing}</p>
            <div class="letter-sig">${SANTA_LETTER.signature}</div>
          </div>
          <div class="letter-actions">
            <button type="button" id="copy-letter-btn">Copy</button>
            <button type="button" id="explore-btn">Explore</button>
            <button type="button" class="accent" id="replay-btn">Play Again</button>
          </div>
        </div>
      </div>
    `;

    this.modalHost.querySelector('#copy-letter-btn')!.addEventListener('click', async (ev) => {
      const btn = ev.currentTarget as HTMLButtonElement;
      try {
        await navigator.clipboard.writeText(plainText);
        btn.textContent = 'Copied!';
      } catch {
        btn.textContent = 'Ready to read';
      }
    });
    this.modalHost.querySelector('#explore-btn')!.addEventListener('click', () => {
      this.closeModal();
      this.cb.onContinueExploring();
    });
    this.modalHost.querySelector('#replay-btn')!.addEventListener('click', () => {
      this.closeModal();
      this.cb.onRestart();
    });
  }

  public closeModal() {
    this.activeModal = 'none';
    this.modalHost.innerHTML = '';
  }
}
