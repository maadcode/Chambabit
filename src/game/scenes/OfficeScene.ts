import Phaser from 'phaser';
import { sfx } from '../../audio/sfx';
import {
  FLOOR_GRID,
  LAMP_TILE_POSITIONS,
  MAP_COLS,
  MAP_ROWS,
  NPC_PLACEMENTS,
  OBJECT_GRID,
  PLAYER_SPAWN,
  resolveStationId,
  SERVER_RACK_TILES,
  SOLID_TILE_SET,
  STATION_PLACEMENTS,
  TABLE_PROP_SPOTS,
  TILE_SIZE,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  ZONE_LABELS,
} from '../../config/officeLayout';
import { getSpecialtyByStation, type StationId } from '../../config/specialties';
import { useGameStore } from '../../store/useGameStore';
import { clearActiveOfficeScene, setActiveOfficeScene } from '../debugBridge';

interface StationRuntimeNodes {
  stationId: StationId;
  ring: Phaser.GameObjects.Arc;
  marker: Phaser.GameObjects.Sprite;
  hitZone: Phaser.GameObjects.Zone;
}

interface ActiveParticle {
  sprite: Phaser.GameObjects.Sprite;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
}

const STATION_LIST = Object.values(STATION_PLACEMENTS);

export class OfficeScene extends Phaser.Scene {
  private player!: Phaser.Physics.Arcade.Sprite;
  private playerTag!: Phaser.GameObjects.Text;
  private colliders!: Phaser.Physics.Arcade.StaticGroup;

  private wasdKeys!: {
    up: Phaser.Input.Keyboard.Key;
    down: Phaser.Input.Keyboard.Key;
    left: Phaser.Input.Keyboard.Key;
    right: Phaser.Input.Keyboard.Key;
  };
  private cursors!: {
    up: Phaser.Input.Keyboard.Key;
    down: Phaser.Input.Keyboard.Key;
    left: Phaser.Input.Keyboard.Key;
    right: Phaser.Input.Keyboard.Key;
  };
  private interactKeys: Phaser.Input.Keyboard.Key[] = [];

  private readonly stationNodes = new Map<StationId, StationRuntimeNodes>();
  private auraNpcSprite: Phaser.GameObjects.Sprite | null = null;
  private auraGlow: Phaser.GameObjects.Image | null = null;
  private promptPill!: Phaser.GameObjects.Container;
  private promptText!: Phaser.GameObjects.Text;

  private austerityOverlay!: Phaser.GameObjects.Rectangle;
  private overtimeOverlay!: Phaser.GameObjects.Rectangle;
  private coldCoffeeSprites: Phaser.GameObjects.Sprite[] = [];
  private pizzaBoxSprites: Phaser.GameObjects.Sprite[] = [];
  private zzzBubbles: Phaser.GameObjects.Sprite[] = [];
  private lampHalos: Phaser.GameObjects.Image[] = [];
  private serverSparkSprites: Phaser.GameObjects.Sprite[] = [];

  private fxPool!: Phaser.GameObjects.Group;
  private readonly activeParticles: ActiveParticle[] = [];
  private serverSparkTimer = 0;

  private moveIndicator!: Phaser.GameObjects.Arc;
  private readonly moveTarget = new Phaser.Math.Vector2();
  private readonly tempVec = new Phaser.Math.Vector2();
  private hasMoveTarget = false;
  private pendingInteractStation: StationId | null = null;
  private lastFacing: 'down' | 'up' | 'left' | 'right' = 'down';
  private lastMovedCheckX: number = PLAYER_SPAWN.x;
  private lastMovedCheckY: number = PLAYER_SPAWN.y;
  private stallTimer = 0;

  private nearestActiveStationId: StationId | null = null;
  private lastPromptStationId: StationId | null = null;
  private lastPromptLabel = '';
  private prevResolvedCount = 0;
  private unsubscribeStore: (() => void) | null = null;
  private walkToStationListener: ((ev: Event) => void) | null = null;

  constructor() {
    super({ key: 'OfficeScene' });
  }

  create(): void {
    this.physics.world.setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    this.cameras.main.setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

    this.buildOfficeMap();
    this.buildZoneLabels();
    this.buildServerRackOverlays();
    this.buildPlayer();
    this.buildNpcsAndStations();
    this.buildDynamicStateProps();
    this.buildInteractionPrompt();
    this.buildFxPool();
    this.setupInputs();

    this.cameras.main.startFollow(this.player, true, 0.12, 0.12);

    this.prevResolvedCount = useGameStore.getState().resolvedScenarioIds.length;
    this.syncVisualStateWithStore();

    this.unsubscribeStore = useGameStore.subscribe((nextState, prevState) => {
      if (
        nextState.phase !== prevState.phase ||
        nextState.currentBlock !== prevState.currentBlock ||
        nextState.activeScenarioIds !== prevState.activeScenarioIds ||
        nextState.resolvedScenarioIds !== prevState.resolvedScenarioIds ||
        nextState.isAusterityMode !== prevState.isAusterityMode ||
        nextState.isOvertimeMode !== prevState.isOvertimeMode ||
        nextState.playerName !== prevState.playerName ||
        nextState.dominoFlags !== prevState.dominoFlags
      ) {
        this.syncVisualStateWithStore();
      }
    });

    this.walkToStationListener = (ev: Event) => {
      const customEv = ev as CustomEvent<{ stationId?: string }>;
      if (customEv.detail?.stationId) {
        const resolved = resolveStationId(customEv.detail.stationId);
        if (resolved) {
          this.walkToStation(resolved);
        }
      }
    };
    window.addEventListener('chambabit:walk-to-station', this.walkToStationListener);

    setActiveOfficeScene(this);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.cleanupScene();
    });
  }

  update(_time: number, delta: number): void {
    const dt = Math.min(delta, 100) / 1000;
    const state = useGameStore.getState();

    this.updateFxParticles(dt);
    const isStrained =
      state.isAusterityMode ||
      state.isOvertimeMode ||
      state.dominoFlags.length > 0 ||
      state.currentBlock === 3;
    this.serverSparkTimer += dt;
    if (this.serverSparkTimer >= (isStrained ? 0.95 : 1.85)) {
      this.serverSparkTimer = 0;
      const rack = SERVER_RACK_TILES[Math.floor(Math.random() * SERVER_RACK_TILES.length)];
      this.spawnFxBurst(rack.col * TILE_SIZE + 16, rack.row * TILE_SIZE + 12, isStrained ? 2 : 1);
    }

    if (this.lampHalos.length > 0 && state.isOvertimeMode) {
      const pulse = 0.38 + 0.08 * Math.sin(this.time.now * 0.004);
      for (const halo of this.lampHalos) {
        halo.setAlpha(pulse);
      }
    }

    if (this.auraGlow) {
      const auraPulse = isStrained
        ? 0.34 + 0.1 * Math.sin(this.time.now * 0.006)
        : 0.2 + 0.05 * Math.sin(this.time.now * 0.003);
      this.auraGlow.setAlpha(auraPulse);
    }

    const body = this.player.body as Phaser.Physics.Arcade.Body;
    const isInputLocked =
      state.phase !== 'PLAYING' ||
      state.activeIncidentId !== null ||
      state.isHelpOpen ||
      this.isDomInputFocused();

    if (this.input.keyboard) {
      if (isInputLocked && this.input.keyboard.enabled) {
        this.input.keyboard.resetKeys();
      }
      this.input.keyboard.enabled = !isInputLocked;
    }

    if (isInputLocked) {
      body.setVelocity(0, 0);
      this.hasMoveTarget = false;
      this.pendingInteractStation = null;
      this.moveIndicator.setVisible(false);
      this.playIdleAnimation();
      this.updatePromptVisibility(false);
      this.updatePlayerTagPosition();
      return;
    }

    let vx = 0;
    let vy = 0;

    if (this.wasdKeys && this.cursors) {
      if (this.wasdKeys.left.isDown || this.cursors.left.isDown) vx -= 1;
      if (this.wasdKeys.right.isDown || this.cursors.right.isDown) vx += 1;
      if (this.wasdKeys.up.isDown || this.cursors.up.isDown) vy -= 1;
      if (this.wasdKeys.down.isDown || this.cursors.down.isDown) vy += 1;
    }

    const speed = 175;

    if (vx !== 0 || vy !== 0) {
      this.hasMoveTarget = false;
      this.pendingInteractStation = null;
      this.moveIndicator.setVisible(false);

      this.tempVec.set(vx, vy).normalize().scale(speed);
      body.setVelocity(this.tempVec.x, this.tempVec.y);
      this.playWalkAnimation(this.tempVec.x, this.tempVec.y);
      sfx.play('sfx_step');
    } else if (this.hasMoveTarget) {
      this.tempVec.set(this.moveTarget.x - this.player.x, this.moveTarget.y - this.player.y);
      const dist = this.tempVec.length();

      if (dist <= 14) {
        body.setVelocity(0, 0);
        this.hasMoveTarget = false;
        this.moveIndicator.setVisible(false);
        this.playIdleAnimation();

        if (this.pendingInteractStation) {
          const target = this.pendingInteractStation;
          this.pendingInteractStation = null;
          useGameStore.getState().openIncident(target);
        }
      } else {
        this.tempVec.normalize().scale(speed);
        body.setVelocity(this.tempVec.x, this.tempVec.y);
        this.playWalkAnimation(this.tempVec.x, this.tempVec.y);
        sfx.play('sfx_step');

        const movedDist = Math.hypot(
          this.player.x - this.lastMovedCheckX,
          this.player.y - this.lastMovedCheckY,
        );
        if (movedDist < 0.75) {
          this.stallTimer += dt;
          if (this.stallTimer > 0.45) {
            body.setVelocity(0, 0);
            this.hasMoveTarget = false;
            this.moveIndicator.setVisible(false);
            this.stallTimer = 0;

            if (this.pendingInteractStation) {
              const station = STATION_PLACEMENTS[this.pendingInteractStation];
              const dToStation = Math.hypot(
                this.player.x - station.x,
                this.player.y - station.y,
              );
              const pending = this.pendingInteractStation;
              this.pendingInteractStation = null;
              if (dToStation <= station.interactRadius * 1.25) {
                useGameStore.getState().openIncident(pending);
              }
            }
          }
        } else {
          this.stallTimer = 0;
          this.lastMovedCheckX = this.player.x;
          this.lastMovedCheckY = this.player.y;
        }
      }
    } else {
      body.setVelocity(0, 0);
      this.playIdleAnimation();
    }

    this.player.setDepth(10 + this.player.y * 0.01);
    this.updatePlayerTagPosition();
    this.updateNearestStationPrompt();
  }

  public walkToStation(stationId: StationId): boolean {
    const placement = STATION_PLACEMENTS[stationId];
    if (!placement) return false;
    this.pendingInteractStation = stationId;
    this.moveTarget.set(placement.standX, placement.standY);
    this.hasMoveTarget = true;
    this.stallTimer = 0;
    this.lastMovedCheckX = this.player.x;
    this.lastMovedCheckY = this.player.y;
    this.moveIndicator.setPosition(placement.standX, placement.standY).setVisible(true);
    return true;
  }

  public teleportToStation(stationOrSpecialty: string): boolean {
    const stationId = resolveStationId(stationOrSpecialty);
    if (!stationId) return false;
    const placement = STATION_PLACEMENTS[stationId];
    return this.teleportTo(placement.standX, placement.standY);
  }

  public teleportTo(x: number, y: number): boolean {
    if (!this.player) return false;
    const clampedX = Phaser.Math.Clamp(x, 32, WORLD_WIDTH - 32);
    const clampedY = Phaser.Math.Clamp(y, 32, WORLD_HEIGHT - 32);
    this.player.setPosition(clampedX, clampedY);
    this.player.setDepth(10 + clampedY * 0.01);
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    body.setVelocity(0, 0);
    body.reset(clampedX, clampedY);
    this.hasMoveTarget = false;
    this.pendingInteractStation = null;
    this.moveIndicator.setVisible(false);
    this.updatePlayerTagPosition();
    this.updateNearestStationPrompt();
    return true;
  }

  public interactWithNearest(): boolean {
    this.updateNearestStationPrompt();
    if (!this.nearestActiveStationId) return false;
    return useGameStore.getState().openIncident(this.nearestActiveStationId);
  }

  public getPlayerPosition(): { x: number; y: number } {
    return {
      x: Math.round(this.player?.x ?? PLAYER_SPAWN.x),
      y: Math.round(this.player?.y ?? PLAYER_SPAWN.y),
    };
  }

  public getNearestActiveStationId(): StationId | null {
    return this.nearestActiveStationId;
  }

  private buildOfficeMap(): void {
    const floorMap = this.make.tilemap({
      data: FLOOR_GRID,
      tileWidth: TILE_SIZE,
      tileHeight: TILE_SIZE,
    });
    const floorTileset = floorMap.addTilesetImage('tileset_office', 'tileset_office', TILE_SIZE, TILE_SIZE);
    if (floorTileset) {
      const floorLayer = floorMap.createLayer(0, floorTileset, 0, 0);
      floorLayer?.setDepth(0);
    }

    const objMap = this.make.tilemap({
      data: OBJECT_GRID,
      tileWidth: TILE_SIZE,
      tileHeight: TILE_SIZE,
    });
    const objTileset = objMap.addTilesetImage('tileset_office', 'tileset_office', TILE_SIZE, TILE_SIZE);
    if (objTileset) {
      const objLayer = objMap.createLayer(0, objTileset, 0, 0);
      objLayer?.setDepth(4);
    }

    this.colliders = this.physics.add.staticGroup();

    // Greedy 2D rectangle merging so walls and vertical partitions have zero internal seams
    const visited: boolean[][] = Array.from({ length: MAP_ROWS }, () =>
      Array<boolean>(MAP_COLS).fill(false),
    );

    for (let r = 0; r < MAP_ROWS; r++) {
      for (let c = 0; c < MAP_COLS; c++) {
        if (visited[r][c] || !SOLID_TILE_SET.has(OBJECT_GRID[r][c])) {
          continue;
        }

        let runCols = 1;
        while (
          c + runCols < MAP_COLS &&
          !visited[r][c + runCols] &&
          SOLID_TILE_SET.has(OBJECT_GRID[r][c + runCols])
        ) {
          runCols++;
        }

        let runRows = 1;
        outer: while (r + runRows < MAP_ROWS) {
          for (let cc = c; cc < c + runCols; cc++) {
            if (visited[r + runRows][cc] || !SOLID_TILE_SET.has(OBJECT_GRID[r + runRows][cc])) {
              break outer;
            }
          }
          runRows++;
        }

        for (let rr = r; rr < r + runRows; rr++) {
          for (let cc = c; cc < c + runCols; cc++) {
            visited[rr][cc] = true;
          }
        }

        const width = runCols * TILE_SIZE;
        const height = runRows * TILE_SIZE;
        const cx = c * TILE_SIZE + width / 2;
        const cy = r * TILE_SIZE + height / 2;

        const block = this.add.rectangle(cx, cy, width, height, 0x000000, 0);
        this.colliders.add(block);
      }
    }
  }

  private buildZoneLabels(): void {
    for (const label of ZONE_LABELS) {
      this.add
        .text(label.x, label.y, label.text, {
          fontFamily: 'monospace',
          fontSize: '10px',
          fontStyle: 'bold',
          color: label.color,
          backgroundColor: 'rgba(15, 23, 42, 0.72)',
          padding: { left: 6, right: 6, top: 2, bottom: 2 },
        })
        .setOrigin(0.5)
        .setDepth(2);
    }
  }

  private buildServerRackOverlays(): void {
    for (let i = 0; i < SERVER_RACK_TILES.length; i++) {
      const rack = SERVER_RACK_TILES[i];
      const rx = rack.col * TILE_SIZE + 16;
      const ry = rack.row * TILE_SIZE + 16;

      const sprite = this.add
        .sprite(rx, ry, 'tileset_office', 16)
        .setDepth(5);
      if (this.anims.exists('server_rack_blink')) {
        sprite.play('server_rack_blink');
      }

      if (i % 2 === 0) {
        const spark = this.add
          .sprite(rx, ry - 8, 'props_states', 10)
          .setDepth(20)
          .setScale(0.85)
          .setVisible(false);
        if (this.anims.exists('fx_server_spark')) {
          spark.play('fx_server_spark');
        }
        this.serverSparkSprites.push(spark);
      }
    }
  }

  private buildPlayer(): void {
    this.player = this.physics.add
      .sprite(PLAYER_SPAWN.x, PLAYER_SPAWN.y, 'player_trainee', 0)
      .setOrigin(0.5, 0.85)
      .setDepth(10 + PLAYER_SPAWN.y * 0.01)
      .setCollideWorldBounds(true);

    const body = this.player.body as Phaser.Physics.Arcade.Body;
    body.setSize(16, 14);
    body.setOffset(8, 32);

    this.physics.add.collider(this.player, this.colliders);

    this.playerTag = this.add
      .text(this.player.x, this.player.y - 44, useGameStore.getState().playerName, {
        fontFamily: 'sans-serif',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#f8fafc',
        backgroundColor: 'rgba(15, 23, 42, 0.82)',
        padding: { left: 6, right: 6, top: 2, bottom: 2 },
      })
      .setOrigin(0.5)
      .setDepth(25);

    this.moveIndicator = this.add
      .circle(PLAYER_SPAWN.x, PLAYER_SPAWN.y, 10, 0x22d3ee, 0.25)
      .setStrokeStyle(2, 0x22d3ee, 0.85)
      .setDepth(3)
      .setVisible(false);
  }

  private buildNpcsAndStations(): void {
    for (const npc of NPC_PLACEMENTS) {
      const sprite = this.add
        .sprite(npc.x, npc.y, npc.id, 0)
        .setOrigin(0.5, 0.85)
        .setDepth(10 + npc.y * 0.01);

      if (this.anims.exists(npc.animKey)) {
        sprite.play(npc.animKey);
      }
      if (npc.id === 'npc_aura') {
        this.auraNpcSprite = sprite;
        this.auraGlow = this.add
          .image(npc.x, npc.y - 12, 'lamp_halo')
          .setDepth(9)
          .setTint(0x22d3ee)
          .setBlendMode(Phaser.BlendModes.ADD)
          .setScale(1.15)
          .setAlpha(0.22);
      }

      this.add
        .text(npc.x, npc.y + 6, npc.name, {
          fontFamily: 'sans-serif',
          fontSize: '10px',
          fontStyle: 'bold',
          color: '#e2e8f0',
          backgroundColor: 'rgba(15, 23, 42, 0.78)',
          padding: { left: 4, right: 4, top: 1, bottom: 1 },
        })
        .setOrigin(0.5)
        .setDepth(19);
    }

    for (const station of STATION_LIST) {
      const ringColor = Phaser.Display.Color.HexStringToColor(station.accentHex).color;
      const ring = this.add
        .circle(station.standX, station.standY, 20, ringColor, 0.14)
        .setStrokeStyle(2, ringColor, 0.7)
        .setDepth(3)
        .setVisible(false);

      const marker = this.add
        .sprite(station.x, station.y - 38, 'props_states', 0)
        .setDepth(22)
        .setVisible(false);

      const hitZone = this.add
        .zone(station.x, station.y, 68, 68)
        .setInteractive({ useHandCursor: true })
        .setDepth(24);

      hitZone.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
        pointer.event?.stopPropagation();
        sfx.unlock();
        const state = useGameStore.getState();
        if (state.phase !== 'PLAYING' || state.activeIncidentId !== null || state.isHelpOpen) {
          return;
        }
        const active = state.getActiveScenarioForStation(station.id);
        if (!active) {
          // Allow walking toward any station even if resolved
          this.pendingInteractStation = null;
          this.moveTarget.set(station.standX, station.standY);
          this.hasMoveTarget = true;
          this.stallTimer = 0;
          this.lastMovedCheckX = this.player.x;
          this.lastMovedCheckY = this.player.y;
          this.moveIndicator.setPosition(station.standX, station.standY).setVisible(true);
          return;
        }
        this.walkToStation(station.id);
      });

      this.stationNodes.set(station.id, {
        stationId: station.id,
        ring,
        marker,
        hitZone,
      });
    }
  }

  private buildDynamicStateProps(): void {
    this.austerityOverlay = this.add
      .rectangle(0, 0, 960, 540, 0x1e3a5f, 0.28)
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(85)
      .setVisible(false);

    this.overtimeOverlay = this.add
      .rectangle(0, 0, 960, 540, 0x090d26, 0.44)
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(86)
      .setVisible(false);

    for (const lamp of LAMP_TILE_POSITIONS) {
      const halo = this.add
        .image(lamp.col * TILE_SIZE + 16, lamp.row * TILE_SIZE + 12, 'lamp_halo')
        .setDepth(87)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setAlpha(0.14)
        .setVisible(true);
      this.lampHalos.push(halo);
    }

    for (const spot of TABLE_PROP_SPOTS) {
      const propDepth = 10 + spot.y * 0.01;
      const coffee = this.add
        .sprite(spot.x - 8, spot.y - 6, 'props_states', 4)
        .setDepth(propDepth)
        .setScale(0.75)
        .setVisible(false);
      if (this.anims.exists('prop_cold_coffee')) {
        coffee.play('prop_cold_coffee');
      }
      this.coldCoffeeSprites.push(coffee);

      const pizza = this.add
        .sprite(spot.x + 8, spot.y - 4, 'props_states', 6)
        .setDepth(propDepth)
        .setScale(0.85)
        .setVisible(false);
      if (this.anims.exists('prop_pizza_box')) {
        pizza.play('prop_pizza_box');
      }
      this.pizzaBoxSprites.push(pizza);
    }

    for (const npc of NPC_PLACEMENTS) {
      if (!npc.isHuman) continue;
      const zzz = this.add
        .sprite(npc.x + 14, npc.y - 44, 'props_states', 8)
        .setDepth(23)
        .setScale(0.85)
        .setVisible(false);
      if (this.anims.exists('bubble_zzz')) {
        zzz.play('bubble_zzz');
      }
      this.zzzBubbles.push(zzz);
    }
  }

  private buildInteractionPrompt(): void {
    const bg = this.add
      .rectangle(0, 0, 220, 26, 0x0f172a, 0.92)
      .setStrokeStyle(1.5, 0x22d3ee, 0.95);
    this.promptText = this.add
      .text(0, 0, '[E] Hablar', {
        fontFamily: 'sans-serif',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#ecfeff',
      })
      .setOrigin(0.5);

    this.promptPill = this.add
      .container(0, 0, [bg, this.promptText])
      .setDepth(30)
      .setVisible(false);
  }

  private buildFxPool(): void {
    this.fxPool = this.add.group({
      maxSize: 32,
    });

    for (let i = 0; i < 32; i++) {
      const sprite = this.add
        .sprite(-100, -100, 'fx_spark_particle')
        .setDepth(28)
        .setActive(false)
        .setVisible(false);
      this.fxPool.add(sprite);
    }
  }

  private spawnFxBurst(x: number, y: number, count: number): void {
    for (let i = 0; i < count; i++) {
      if (this.activeParticles.length >= 32) break;
      const sprite = this.fxPool.getFirstDead(false) as Phaser.GameObjects.Sprite | null;
      if (!sprite) break;

      const angle = Math.random() * Math.PI * 2;
      const speed = 24 + Math.random() * 44;
      sprite
        .setPosition(x, y)
        .setScale(0.9 + Math.random() * 0.5)
        .setAlpha(1)
        .setActive(true)
        .setVisible(true);

      this.activeParticles.push({
        sprite,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 18,
        life: 0,
        maxLife: 0.55 + Math.random() * 0.35,
      });
    }
  }

  private updateFxParticles(dt: number): void {
    for (let i = this.activeParticles.length - 1; i >= 0; i--) {
      const p = this.activeParticles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.fxPool.killAndHide(p.sprite);
        this.activeParticles.splice(i, 1);
        continue;
      }
      p.sprite.x += p.vx * dt;
      p.sprite.y += p.vy * dt;
      p.sprite.setAlpha(1 - p.life / p.maxLife);
    }
  }

  private isDomInputFocused(): boolean {
    if (typeof document === 'undefined') return false;
    const activeEl = document.activeElement;
    if (!activeEl) return false;
    const tag = activeEl.tagName;
    return (
      tag === 'INPUT' ||
      tag === 'TEXTAREA' ||
      tag === 'SELECT' ||
      (activeEl as HTMLElement).isContentEditable
    );
  }

  private setupInputs(): void {
    const keyboard = this.input.keyboard;
    if (keyboard) {
      this.wasdKeys = keyboard.addKeys(
        {
          up: Phaser.Input.Keyboard.KeyCodes.W,
          down: Phaser.Input.Keyboard.KeyCodes.S,
          left: Phaser.Input.Keyboard.KeyCodes.A,
          right: Phaser.Input.Keyboard.KeyCodes.D,
        },
        false,
        false,
      ) as typeof this.wasdKeys;

      this.cursors = keyboard.addKeys(
        {
          up: Phaser.Input.Keyboard.KeyCodes.UP,
          down: Phaser.Input.Keyboard.KeyCodes.DOWN,
          left: Phaser.Input.Keyboard.KeyCodes.LEFT,
          right: Phaser.Input.Keyboard.KeyCodes.RIGHT,
        },
        false,
        false,
      ) as typeof this.cursors;

      const keyE = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.E, false, false);
      const keySpace = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE, false, false);
      const keyEnter = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER, false, false);
      this.interactKeys = [keyE, keySpace, keyEnter];
      keyboard.clearCaptures();

      for (const k of this.interactKeys) {
        k.on('down', () => {
          if (this.isDomInputFocused()) {
            return;
          }
          sfx.unlock();
          const state = useGameStore.getState();
          if (state.phase !== 'PLAYING' || state.activeIncidentId !== null || state.isHelpOpen) {
            return;
          }
          this.interactWithNearest();
        });
      }
    }

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer, currentlyOver: Phaser.GameObjects.GameObject[]) => {
      sfx.unlock();
      const state = useGameStore.getState();
      if (state.phase !== 'PLAYING' || state.activeIncidentId !== null || state.isHelpOpen) {
        return;
      }
      if (currentlyOver.length > 0) {
        return;
      }

      const worldX = Phaser.Math.Clamp(pointer.worldX, 32, WORLD_WIDTH - 32);
      const worldY = Phaser.Math.Clamp(pointer.worldY, 32, WORLD_HEIGHT - 32);
      this.pendingInteractStation = null;
      this.moveTarget.set(worldX, worldY);
      this.hasMoveTarget = true;
      this.stallTimer = 0;
      this.lastMovedCheckX = this.player.x;
      this.lastMovedCheckY = this.player.y;
      this.moveIndicator.setPosition(worldX, worldY).setVisible(true);
    });
  }

  private syncVisualStateWithStore(): void {
    const state = useGameStore.getState();

    this.playerTag.setText(state.playerName);
    this.austerityOverlay.setVisible(state.isAusterityMode);
    this.overtimeOverlay.setVisible(state.isOvertimeMode);

    const isStrained =
      state.isAusterityMode ||
      state.isOvertimeMode ||
      state.dominoFlags.length > 0 ||
      state.currentBlock === 3;

    for (const coffee of this.coldCoffeeSprites) {
      coffee.setVisible(state.isAusterityMode);
    }
    for (const pizza of this.pizzaBoxSprites) {
      pizza.setVisible(state.isOvertimeMode);
    }
    for (const zzz of this.zzzBubbles) {
      zzz.setVisible(state.isOvertimeMode);
    }
    for (const halo of this.lampHalos) {
      if (state.isOvertimeMode) {
        halo.setVisible(true).setAlpha(0.38);
      } else if (state.isAusterityMode) {
        halo.setVisible(false);
      } else {
        halo.setVisible(true).setAlpha(0.14);
      }
    }
    for (const spark of this.serverSparkSprites) {
      spark.setVisible(isStrained);
    }

    if (this.auraNpcSprite) {
      const auraAlert =
        state.currentBlock === 3 || state.isAusterityMode || state.dominoFlags.length > 0;
      const targetAnim = auraAlert ? 'aura_alert' : 'aura_idle';
      if (
        this.anims.exists(targetAnim) &&
        this.auraNpcSprite.anims.currentAnim?.key !== targetAnim
      ) {
        this.auraNpcSprite.play(targetAnim);
      }
      if (this.auraGlow) {
        this.auraGlow.setTint(auraAlert ? 0xf59e0b : 0x22d3ee);
      }
    }

    for (const station of STATION_LIST) {
      const nodes = this.stationNodes.get(station.id);
      if (!nodes) continue;

      const activeScenario = state.getActiveScenarioForStation(station.id);
      const spec = getSpecialtyByStation(station.id);
      const drawnScenario = spec
        ? state.drawnScenarios[spec.id]
        : state.finalScenario;
      const isResolved = drawnScenario
        ? state.resolvedScenarioIds.includes(drawnScenario.id)
        : false;

      if (activeScenario) {
        nodes.ring.setVisible(true);
        nodes.marker.setVisible(true);
        if (
          this.anims.exists('marker_alert') &&
          nodes.marker.anims.currentAnim?.key !== 'marker_alert'
        ) {
          nodes.marker.play('marker_alert');
        }
      } else if (isResolved) {
        nodes.ring.setVisible(false);
        nodes.marker.setVisible(true);
        if (
          this.anims.exists('marker_done') &&
          nodes.marker.anims.currentAnim?.key !== 'marker_done'
        ) {
          nodes.marker.play('marker_done');
        }
      } else {
        nodes.ring.setVisible(false);
        nodes.marker.setVisible(false);
      }
    }

    if (state.resolvedScenarioIds.length > this.prevResolvedCount) {
      this.spawnFxBurst(this.player.x, this.player.y - 16, 12);
    }
    this.prevResolvedCount = state.resolvedScenarioIds.length;
  }

  private updateNearestStationPrompt(): void {
    const state = useGameStore.getState();
    let bestId: StationId | null = null;
    let bestDist = Infinity;
    let bestLabel = '';

    for (const station of STATION_LIST) {
      const active = state.getActiveScenarioForStation(station.id);
      if (!active) continue;

      const d = Math.hypot(this.player.x - station.x, this.player.y - station.y);
      if (d <= station.interactRadius && d < bestDist) {
        bestDist = d;
        bestId = station.id;
        bestLabel = `[E] ${active.npcName} · ${station.label}`;
      }
    }

    this.nearestActiveStationId = bestId;
    if (bestId) {
      if (bestId !== this.lastPromptStationId || bestLabel !== this.lastPromptLabel) {
        const station = STATION_PLACEMENTS[bestId];
        this.promptText.setText(bestLabel);
        const bg = this.promptPill.list[0] as Phaser.GameObjects.Rectangle;
        bg.setSize(Math.max(160, this.promptText.width + 20), 26);
        bg.updateDisplayOrigin();
        this.promptPill.setPosition(station.x, station.y - 62);
        this.lastPromptStationId = bestId;
        this.lastPromptLabel = bestLabel;
      }
      this.updatePromptVisibility(true);
    } else {
      this.lastPromptStationId = null;
      this.lastPromptLabel = '';
      this.updatePromptVisibility(false);
    }
  }

  private updatePromptVisibility(visible: boolean): void {
    if (this.promptPill && this.promptPill.visible !== visible) {
      this.promptPill.setVisible(visible);
    }
  }

  private updatePlayerTagPosition(): void {
    if (this.playerTag && this.player) {
      this.playerTag.setPosition(this.player.x, this.player.y - 44);
    }
  }

  private playWalkAnimation(vx: number, vy: number): void {
    if (Math.abs(vx) > Math.abs(vy)) {
      this.lastFacing = vx < 0 ? 'left' : 'right';
    } else {
      this.lastFacing = vy < 0 ? 'up' : 'down';
    }
    const animKey = `player_walk_${this.lastFacing}`;
    if (
      this.anims.exists(animKey) &&
      this.player.anims.currentAnim?.key !== animKey
    ) {
      this.player.play(animKey);
    }
  }

  private playIdleAnimation(): void {
    const animKey = `player_idle_${this.lastFacing}`;
    if (
      this.anims.exists(animKey) &&
      this.player.anims.currentAnim?.key !== animKey
    ) {
      this.player.play(animKey);
    }
  }

  private cleanupScene(): void {
    if (this.unsubscribeStore) {
      this.unsubscribeStore();
      this.unsubscribeStore = null;
    }
    if (this.walkToStationListener) {
      window.removeEventListener('chambabit:walk-to-station', this.walkToStationListener);
      this.walkToStationListener = null;
    }
    for (const k of this.interactKeys) {
      k.removeAllListeners();
    }
    if (this.input.keyboard) {
      this.input.keyboard.enabled = true;
    }
    this.input.removeAllListeners();
    this.stationNodes.clear();
    this.lampHalos.length = 0;
    this.coldCoffeeSprites.length = 0;
    this.pizzaBoxSprites.length = 0;
    this.zzzBubbles.length = 0;
    this.serverSparkSprites.length = 0;
    this.activeParticles.length = 0;
    this.nearestActiveStationId = null;
    this.lastPromptStationId = null;
    this.lastPromptLabel = '';
    this.auraNpcSprite = null;
    this.auraGlow = null;
    clearActiveOfficeScene();
  }
}
