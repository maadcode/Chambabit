import Phaser from 'phaser';
import assetManifest from '../../../asset-manifest.json';

interface ManifestSpritesheet {
  key: string;
  type: string;
  path: string;
  frameWidth?: number;
  frameHeight?: number;
  grid?: { cols: number; rows: number };
  animations?: Array<{
    key: string;
    start: number;
    end: number;
    frameRate: number;
    repeat: number;
  }>;
}

export class BootScene extends Phaser.Scene {
  private readonly failedKeys = new Set<string>();

  constructor() {
    super({ key: 'BootScene' });
  }

  preload(): void {
    this.load.on('loaderror', (file: Phaser.Loader.File) => {
      this.failedKeys.add(file.key);
    });

    for (const rawEntry of assetManifest.assets as unknown as ManifestSpritesheet[]) {
      if (rawEntry.type !== 'spritesheet') {
        continue;
      }
      const fw = rawEntry.frameWidth ?? 32;
      const fh = rawEntry.frameHeight ?? 32;
      const assetUrl = rawEntry.path.startsWith('/') ? rawEntry.path : `/${rawEntry.path}`;
      this.load.spritesheet(rawEntry.key, assetUrl, {
        frameWidth: fw,
        frameHeight: fh,
      });
    }
  }

  create(): void {
    const loadedKeys: string[] = [];
    const fallbackKeys: string[] = [];

    for (const rawEntry of assetManifest.assets as unknown as ManifestSpritesheet[]) {
      if (rawEntry.type !== 'spritesheet') {
        continue;
      }

      const needsFallback =
        this.failedKeys.has(rawEntry.key) || !this.textures.exists(rawEntry.key);

      if (needsFallback) {
        if (this.textures.exists(rawEntry.key)) {
          this.textures.remove(rawEntry.key);
        }
        this.generateGreyboxSpritesheet(rawEntry);
        fallbackKeys.push(rawEntry.key);
      }

      loadedKeys.push(rawEntry.key);

      if (rawEntry.animations && this.textures.exists(rawEntry.key)) {
        const tex = this.textures.get(rawEntry.key);
        const frameCount = Math.max(1, tex.frameTotal - 1);
        for (const anim of rawEntry.animations) {
          if (this.anims.exists(anim.key)) {
            continue;
          }
          const start = Math.min(anim.start, frameCount - 1);
          const end = Math.min(anim.end, frameCount - 1);
          this.anims.create({
            key: anim.key,
            frames: this.anims.generateFrameNumbers(rawEntry.key, { start, end }),
            frameRate: anim.frameRate,
            repeat: anim.repeat,
          });
        }
      }
    }

    this.ensureAuxiliaryTextures();

    this.registry.set('assetsLoaded', loadedKeys);
    this.registry.set('fallbackAssets', fallbackKeys);

    this.scene.start('OfficeScene');
  }

  private ensureAuxiliaryTextures(): void {
    if (!this.textures.exists('lamp_halo')) {
      const halo = this.textures.createCanvas('lamp_halo', 96, 96);
      if (halo) {
        const ctx = halo.getContext();
        const grad = ctx.createRadialGradient(48, 48, 4, 48, 48, 48);
        grad.addColorStop(0, 'rgba(253, 224, 71, 0.72)');
        grad.addColorStop(0.45, 'rgba(245, 158, 11, 0.34)');
        grad.addColorStop(1, 'rgba(245, 158, 11, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 96, 96);
        halo.refresh();
      }
    }

    if (!this.textures.exists('fx_spark_particle')) {
      const spark = this.textures.createCanvas('fx_spark_particle', 12, 12);
      if (spark) {
        const ctx = spark.getContext();
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(4, 1, 4, 10);
        ctx.fillRect(1, 4, 10, 4);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(4, 4, 4, 4);
        spark.refresh();
      }
    }
  }

  private generateGreyboxSpritesheet(entry: ManifestSpritesheet): void {
    const fw = entry.frameWidth ?? 32;
    const fh = entry.frameHeight ?? 32;
    const cols = entry.grid?.cols ?? 4;
    const rows = entry.grid?.rows ?? 1;

    const tex = this.textures.createCanvas(entry.key, cols * fw, rows * fh);
    if (!tex) return;

    const ctx = tex.getContext();
    ctx.clearRect(0, 0, cols * fw, rows * fh);

    if (entry.key === 'tileset_office') {
      this.drawTilesetFallback(ctx, fw, fh, cols, rows);
    } else if (entry.key === 'props_states') {
      this.drawPropsFallback(ctx, fw, fh, cols, rows);
    } else if (entry.key === 'npc_aura') {
      this.drawAuraFallback(ctx, fw, fh, cols, rows);
    } else {
      this.drawCharacterFallback(ctx, entry.key, fw, fh, cols, rows);
    }

    tex.refresh();

    let frameIdx = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        tex.add(frameIdx, 0, c * fw, r * fh, fw, fh);
        frameIdx++;
      }
    }
  }

  private drawTilesetFallback(
    ctx: CanvasRenderingContext2D,
    fw: number,
    fh: number,
    cols: number,
    rows: number,
  ): void {
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const idx = r * cols + c;
        const ox = c * fw;
        const oy = r * fh;

        switch (idx) {
          case 0: // Madera cálida
            ctx.fillStyle = '#8b5e3c';
            ctx.fillRect(ox, oy, fw, fh);
            ctx.fillStyle = '#7c5233';
            ctx.fillRect(ox, oy + 7, fw, 2);
            ctx.fillRect(ox, oy + 23, fw, 2);
            ctx.fillStyle = '#9c6b45';
            ctx.fillRect(ox + 14, oy, 2, 16);
            ctx.fillRect(ox + 26, oy + 16, 2, 16);
            break;
          case 1: // Alfombra tech
            ctx.fillStyle = '#28354d';
            ctx.fillRect(ox, oy, fw, fh);
            ctx.fillStyle = '#31415e';
            ctx.fillRect(ox + 2, oy + 2, 28, 28);
            ctx.fillStyle = '#3b4e70';
            ctx.fillRect(ox + 4, oy + 4, 2, 2);
            ctx.fillRect(ox + 20, oy + 20, 2, 2);
            break;
          case 2: // Piso técnico servidores
            ctx.fillStyle = '#182230';
            ctx.fillRect(ox, oy, fw, fh);
            ctx.strokeStyle = '#29384d';
            ctx.lineWidth = 2;
            ctx.strokeRect(ox + 1, oy + 1, fw - 2, fh - 2);
            ctx.fillStyle = '#0ea5e9';
            ctx.fillRect(ox + 14, oy + 14, 4, 4);
            break;
          case 3: // Sala de juntas AURA
            ctx.fillStyle = '#1d3a4a';
            ctx.fillRect(ox, oy, fw, fh);
            ctx.fillStyle = '#23495c';
            ctx.fillRect(ox + 2, oy + 2, fw - 4, fh - 4);
            break;
          case 4: // Muro frontal con zócalo
            ctx.fillStyle = '#e2e8f0';
            ctx.fillRect(ox, oy, fw, fh);
            ctx.fillStyle = '#334155';
            ctx.fillRect(ox, oy, fw, 6);
            ctx.fillRect(ox, oy + fh - 6, fw, 6);
            break;
          case 5: // Muro lateral/divisor gris
            ctx.fillStyle = '#334155';
            ctx.fillRect(ox, oy, fw, fh);
            ctx.fillStyle = '#475569';
            ctx.fillRect(ox + 2, oy + 2, fw - 4, 10);
            ctx.fillStyle = '#1e293b';
            ctx.fillRect(ox, oy + fh - 4, fw, 4);
            break;
          case 6: // Muro con ventanal luminoso
            ctx.fillStyle = '#334155';
            ctx.fillRect(ox, oy, fw, fh);
            ctx.fillStyle = '#38bdf8';
            ctx.fillRect(ox + 3, oy + 6, fw - 6, 18);
            ctx.fillStyle = '#bae6fd';
            ctx.fillRect(ox + 6, oy + 9, 8, 4);
            break;
          case 7: // Mampara de cristal divisor
            ctx.fillStyle = '#1e293b';
            ctx.fillRect(ox, oy + 12, fw, 8);
            ctx.fillStyle = 'rgba(103, 232, 249, 0.55)';
            ctx.fillRect(ox + 1, oy + 4, fw - 2, 20);
            break;
          case 8: // Marco/umbral de puerta (transitable)
            ctx.fillStyle = '#8b5e3c';
            ctx.fillRect(ox + 4, oy, fw - 8, fh);
            ctx.fillStyle = '#475569';
            ctx.fillRect(ox, oy, 4, fh);
            ctx.fillRect(ox + fw - 4, oy, 4, fh);
            break;
          case 9:
          case 10:
          case 11:
          case 12:
          case 13:
          case 14: { // Escritorios con monitores
            ctx.fillStyle = '#b45309';
            ctx.fillRect(ox + 2, oy + 6, fw - 4, fh - 8);
            ctx.fillStyle = '#d97706';
            ctx.fillRect(ox + 4, oy + 8, fw - 8, fh - 14);
            ctx.fillStyle = '#0f172a';
            ctx.fillRect(ox + 7, oy + 6, 18, 12);
            const screenColors = ['#38bdf8', '#22d3ee', '#f472b6', '#34d399', '#818cf8', '#f87171'];
            ctx.fillStyle = screenColors[idx - 9] ?? '#38bdf8';
            ctx.fillRect(ox + 9, oy + 8, 14, 8);
            break;
          }
          case 15: // Silla
            ctx.fillStyle = '#334155';
            ctx.fillRect(ox + 8, oy + 8, 16, 16);
            ctx.fillStyle = '#475569';
            ctx.fillRect(ox + 10, oy + 10, 12, 10);
            break;
          case 16:
          case 17: // Server racks con LEDs
            ctx.fillStyle = '#0f172a';
            ctx.fillRect(ox + 4, oy + 2, fw - 8, fh - 4);
            ctx.fillStyle = '#1e293b';
            ctx.fillRect(ox + 6, oy + 4, fw - 12, fh - 8);
            ctx.fillStyle = idx === 16 ? '#22d3ee' : '#34d399';
            ctx.fillRect(ox + 8, oy + 8, 4, 3);
            ctx.fillRect(ox + 8, oy + 15, 4, 3);
            ctx.fillStyle = idx === 16 ? '#f59e0b' : '#38bdf8';
            ctx.fillRect(ox + 16, oy + 8, 6, 3);
            ctx.fillRect(ox + 16, oy + 22, 6, 3);
            break;
          case 18: // Pizarra Scrum
            ctx.fillStyle = '#e2e8f0';
            ctx.fillRect(ox + 2, oy + 4, fw - 4, fh - 10);
            ctx.fillStyle = '#f59e0b';
            ctx.fillRect(ox + 5, oy + 8, 6, 5);
            ctx.fillStyle = '#38bdf8';
            ctx.fillRect(ox + 13, oy + 8, 6, 5);
            ctx.fillStyle = '#34d399';
            ctx.fillRect(ox + 21, oy + 15, 6, 5);
            break;
          case 19: // Cafetera
            ctx.fillStyle = '#78350f';
            ctx.fillRect(ox + 4, oy + 6, fw - 8, fh - 8);
            ctx.fillStyle = '#1e293b';
            ctx.fillRect(ox + 8, oy + 4, 16, 16);
            ctx.fillStyle = '#ef4444';
            ctx.fillRect(ox + 18, oy + 6, 3, 3);
            break;
          case 20: // Planta
            ctx.fillStyle = '#9a3412';
            ctx.fillRect(ox + 10, oy + 18, 12, 10);
            ctx.fillStyle = '#16a34a';
            ctx.fillRect(ox + 6, oy + 6, 20, 14);
            ctx.fillStyle = '#4ade80';
            ctx.fillRect(ox + 10, oy + 4, 12, 10);
            break;
          case 21: // Mesa de juntas
            ctx.fillStyle = '#92400e';
            ctx.fillRect(ox + 1, oy + 2, fw - 2, fh - 4);
            ctx.fillStyle = '#b45309';
            ctx.fillRect(ox + 3, oy + 4, fw - 6, fh - 8);
            break;
          case 22: // Lounge sofa
            ctx.fillStyle = '#7c3aed';
            ctx.fillRect(ox + 2, oy + 6, fw - 4, fh - 8);
            ctx.fillStyle = '#8b5cf6';
            ctx.fillRect(ox + 4, oy + 10, fw - 8, fh - 14);
            break;
          case 23: // Lámpara de escritorio
            ctx.fillStyle = '#92400e';
            ctx.fillRect(ox + 4, oy + 10, fw - 8, fh - 12);
            ctx.fillStyle = '#facc15';
            ctx.fillRect(ox + 10, oy + 4, 12, 10);
            ctx.fillStyle = '#fef08a';
            ctx.fillRect(ox + 12, oy + 6, 8, 6);
            break;
          case 26: // Tapete oscuro
            ctx.fillStyle = '#1e293b';
            ctx.fillRect(ox + 3, oy + 4, fw - 6, fh - 8);
            ctx.strokeStyle = '#f59e0b';
            ctx.strokeRect(ox + 4, oy + 5, fw - 8, fh - 10);
            break;
          case 27: // Flecha suelo
            ctx.fillStyle = '#38bdf8';
            ctx.fillRect(ox + 13, oy + 10, 6, 14);
            ctx.fillRect(ox + 10, oy + 8, 12, 5);
            break;
          case 28: // Franja precaución
            ctx.fillStyle = '#f59e0b';
            ctx.fillRect(ox, oy + 2, fw, 4);
            ctx.fillRect(ox, oy + fh - 6, fw, 4);
            break;
          case 29: // Canaleta cables
            ctx.fillStyle = '#0f172a';
            ctx.fillRect(ox + 12, oy, 8, fh);
            ctx.fillStyle = '#06b6d4';
            ctx.fillRect(ox + 15, oy, 2, fh);
            break;
          case 30: // Dispensador de agua
            ctx.fillStyle = '#e2e8f0';
            ctx.fillRect(ox + 8, oy + 12, 16, 16);
            ctx.fillStyle = '#38bdf8';
            ctx.fillRect(ox + 10, oy + 4, 12, 9);
            break;
          case 31: // Archivador metálico
            ctx.fillStyle = '#64748b';
            ctx.fillRect(ox + 5, oy + 6, 22, 22);
            ctx.fillStyle = '#94a3b8';
            ctx.fillRect(ox + 7, oy + 8, 18, 8);
            ctx.fillRect(ox + 7, oy + 18, 18, 8);
            break;
          default:
            ctx.fillStyle = '#334155';
            ctx.fillRect(ox + 8, oy + 8, 16, 16);
            break;
        }
      }
    }
  }

  private drawPropsFallback(
    ctx: CanvasRenderingContext2D,
    fw: number,
    fh: number,
    cols: number,
    rows: number,
  ): void {
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const idx = r * cols + c;
        const ox = c * fw;
        const oy = r * fh;

        if (idx <= 1) {
          // Marcador !
          const bob = idx === 1 ? -2 : 0;
          ctx.fillStyle = '#f59e0b';
          ctx.fillRect(ox + 8, oy + 4 + bob, 16, 22);
          ctx.fillStyle = '#fef3c7';
          ctx.fillRect(ox + 14, oy + 7 + bob, 4, 10);
          ctx.fillRect(ox + 14, oy + 19 + bob, 4, 4);
        } else if (idx <= 3) {
          // Check ✓
          ctx.fillStyle = '#10b981';
          ctx.fillRect(ox + 8, oy + 6, 16, 16);
          ctx.fillStyle = '#ecfdf5';
          ctx.fillRect(ox + 11, oy + 14, 4, 4);
          ctx.fillRect(ox + 15, oy + 10, 6, 4);
        } else if (idx <= 5) {
          // Taza café frío
          ctx.fillStyle = '#e2e8f0';
          ctx.fillRect(ox + 9, oy + 10, 14, 14);
          ctx.fillStyle = '#38bdf8';
          ctx.fillRect(ox + 11, oy + 12, 10, 4);
          ctx.fillStyle = '#94a3b8';
          ctx.fillRect(ox + 14, oy + 5 + (idx === 5 ? -1 : 0), 4, 3);
        } else if (idx <= 7) {
          // Caja pizza
          ctx.fillStyle = '#f8fafc';
          ctx.fillRect(ox + 4, oy + 8, 24, 16);
          ctx.fillStyle = '#ef4444';
          ctx.fillRect(ox + 8, oy + 11, 16, 10);
          ctx.fillStyle = '#facc15';
          ctx.fillRect(ox + 11, oy + 13, 10, 6);
        } else if (idx <= 9) {
          // Burbuja Zzz
          const shift = idx === 9 ? -2 : 0;
          ctx.fillStyle = '#e0f2fe';
          ctx.fillRect(ox + 4, oy + 6 + shift, 24, 16);
          ctx.fillStyle = '#0284c7';
          ctx.font = 'bold 11px monospace';
          ctx.fillText('Zzz', ox + 6, oy + 18 + shift);
        } else {
          // Chispas servidor
          ctx.fillStyle = idx === 10 ? '#fde047' : '#38bdf8';
          ctx.fillRect(ox + 14, oy + 4, 4, 24);
          ctx.fillRect(ox + 4, oy + 14, 24, 4);
        }
      }
    }
  }

  private drawAuraFallback(
    ctx: CanvasRenderingContext2D,
    fw: number,
    fh: number,
    cols: number,
    rows: number,
  ): void {
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const ox = c * fw;
        const oy = r * fh;
        const isAlert = r === 1;
        const primary = isAlert ? '#f59e0b' : '#22d3ee';
        const glow = isAlert ? 'rgba(245, 158, 11, 0.32)' : 'rgba(34, 211, 238, 0.32)';
        const pulse = c % 2 === 0 ? 0 : 2;

        ctx.fillStyle = '#1e293b';
        ctx.fillRect(ox + 8, oy + 32, 32, 12);
        ctx.fillStyle = glow;
        ctx.fillRect(ox + 10 - pulse, oy + 6 - pulse, 28 + pulse * 2, 26);
        ctx.fillStyle = primary;
        ctx.fillRect(ox + 15, oy + 10, 18, 18);
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(ox + 19, oy + 16, 4, 4);
        ctx.fillRect(ox + 25, oy + 16, 4, 4);
      }
    }
  }

  private drawCharacterFallback(
    ctx: CanvasRenderingContext2D,
    key: string,
    fw: number,
    fh: number,
    cols: number,
    rows: number,
  ): void {
    const palette: Record<string, { shirt: string; hair: string; accent: string }> = {
      player_trainee: { shirt: '#06b6d4', hair: '#1e293b', accent: '#fde047' },
      npc_mateo: { shirt: '#4f46e5', hair: '#334155', accent: '#f8fafc' },
      npc_valeria: { shirt: '#10b981', hair: '#7c2d12', accent: '#fef08a' },
      npc_sofia: { shirt: '#ec4899', hair: '#4c1d95', accent: '#fbcfe8' },
      npc_carlos: { shirt: '#f59e0b', hair: '#0f172a', accent: '#38bdf8' },
    };

    const colors = palette[key] ?? palette.player_trainee;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const ox = c * fw;
        const oy = r * fh;
        const step = c % 2 === 1 ? -1 : 0;

        // Shadow
        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        ctx.fillRect(ox + 8, oy + 41, 16, 4);
        // Legs
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(ox + 10, oy + 33 + (c === 1 ? -2 : 0), 5, 9);
        ctx.fillRect(ox + 17, oy + 33 + (c === 3 ? -2 : 0), 5, 9);
        // Body
        ctx.fillStyle = colors.shirt;
        ctx.fillRect(ox + 8, oy + 20 + step, 16, 14);
        // Trainee fotocheck badge
        ctx.fillStyle = colors.accent;
        ctx.fillRect(ox + 18, oy + 24 + step, 4, 5);
        // Head
        ctx.fillStyle = '#fed7aa';
        ctx.fillRect(ox + 9, oy + 8 + step, 14, 12);
        // Hair
        ctx.fillStyle = colors.hair;
        ctx.fillRect(ox + 8, oy + 5 + step, 16, 5);
        // Eyes (unless facing up: row 1 or 5)
        const facingUp = key === 'player_trainee' && (r === 1 || r === 5);
        if (!facingUp) {
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(ox + 12, oy + 14 + step, 2, 3);
          ctx.fillRect(ox + 18, oy + 14 + step, 2, 3);
        }
      }
    }
  }
}
