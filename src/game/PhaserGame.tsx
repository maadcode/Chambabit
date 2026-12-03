import { useEffect, useRef } from 'react';
import Phaser from 'phaser';
import { createPhaserConfig } from './config';
import { registerPhaserGame, unregisterPhaserGame } from './debugBridge';

export function PhaserGame() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const gameInstanceRef = useRef<Phaser.Game | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || gameInstanceRef.current) {
      return;
    }

    const game = new Phaser.Game(createPhaserConfig(container));
    gameInstanceRef.current = game;
    registerPhaserGame(game);

    return () => {
      unregisterPhaserGame();
      game.destroy(true);
      gameInstanceRef.current = null;
    };
  }, []);

  return (
    <div
      ref={containerRef}
      data-testid="phaser-canvas-container"
      className="h-full w-full touch-none overflow-hidden bg-slate-950"
    />
  );
}
