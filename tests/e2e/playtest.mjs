import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const HOST = '127.0.0.1';
const PORT = 4173;
const BASE_URL = `http://${HOST}:${PORT}`;
const SCREENSHOT_DIR = path.resolve('qa-screenshots');

const EXPECTED_ASSETS = [
  'player_trainee',
  'npc_aura',
  'npc_mateo',
  'npc_valeria',
  'npc_sofia',
  'npc_carlos',
  'tileset_office',
  'props_states',
];

function startPreviewServer() {
  const viteBin = path.resolve('node_modules/vite/bin/vite.js');
  const child = spawn(
    process.execPath,
    [viteBin, 'preview', '--host', HOST, '--port', String(PORT), '--strictPort'],
    {
      stdio: ['ignore', 'pipe', 'pipe'],
      env: { ...process.env },
    },
  );

  let logs = '';
  child.stdout?.on('data', (chunk) => {
    logs += chunk.toString();
  });
  child.stderr?.on('data', (chunk) => {
    logs += chunk.toString();
  });

  return {
    child,
    getLogs: () => logs,
  };
}

async function waitForServer(url, timeoutMs = 15000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // Retry until ready
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Preview server at ${url} did not respond within ${timeoutMs}ms`);
}

function attachErrorListeners(page, label) {
  const consoleErrors = [];
  const pageErrors = [];
  const httpErrors = [];

  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      consoleErrors.push(`[${label}] console.error: ${msg.text()}`);
    }
  });
  page.on('pageerror', (err) => {
    pageErrors.push(`[${label}] pageerror: ${err.message}`);
  });
  page.on('response', (res) => {
    if (res.status() >= 400) {
      httpErrors.push(`[${label}] HTTP ${res.status()} ${res.url()}`);
    }
  });

  return { consoleErrors, pageErrors, httpErrors };
}

async function getDebugState(page) {
  return page.evaluate(() => {
    if (!window.__DEBUG_GAME__) {
      throw new Error('window.__DEBUG_GAME__ is not defined');
    }
    return window.__DEBUG_GAME__.getState();
  });
}

async function runDesktopPlaytest(browser) {
  console.log('--- Running Desktop Playtest (1280x720) ---');
  const context = await browser.newContext({
    viewport: { width: 1280, height: 720 },
    acceptDownloads: true,
  });
  const page = await context.newPage();
  const { consoleErrors, pageErrors, httpErrors } = attachErrorListeners(page, 'desktop');

  try {
    await page.goto(BASE_URL, { waitUntil: 'networkidle' });

    await page.waitForFunction(
      () =>
        Boolean(window.__DEBUG_GAME__) &&
        window.__DEBUG_GAME__.getState().assetsLoaded.length === 8,
      { timeout: 15000 },
    );

    const bootState = await getDebugState(page);
    assert.deepEqual(
      bootState.fallbackAssets,
      [],
      `Expected no fallback assets, got: ${JSON.stringify(bootState.fallbackAssets)}`,
    );
    for (const key of EXPECTED_ASSETS) {
      assert.ok(
        bootState.assetsLoaded.includes(key),
        `Missing expected loaded asset: ${key}`,
      );
    }
    assert.equal(bootState.phase, 'ONBOARDING');

    // Onboarding: verify Phaser does NOT swallow w/a/s/d/e in DOM input
    const nicknameInput = page.locator('#trainee-nickname');
    await nicknameInput.click();
    await page.keyboard.type('wasde', { delay: 15 });
    assert.equal(
      await nicknameInput.inputValue(),
      'wasde',
      'Input should receive w/a/s/d/e characters without Phaser capture',
    );
    await nicknameInput.fill('');
    await page.keyboard.type('Alex QA', { delay: 15 });
    assert.equal(await nicknameInput.inputValue(), 'Alex QA');

    await page.getByTestId('start-shift-btn').click();
    await page.waitForFunction(
      () => window.__DEBUG_GAME__.getState().phase === 'PLAYING',
    );

    const startState = await getDebugState(page);
    assert.equal(startState.phase, 'PLAYING');
    assert.equal(startState.currentBlock, 1);
    assert.equal(startState.activeScenarioIds.length, 3);
    assert.equal(startState.playerName, 'Alex QA');

    // Dismiss initial banner if visible after verifying it appeared
    const banner = page.getByTestId('block-transition-banner');
    await banner.waitFor({ state: 'visible', timeout: 5000 });
    await page.getByRole('button', { name: 'Cerrar aviso' }).click();

    // 3Cs: Real WASD movement (verify each direction moves the player)
    const holdKeyAndVerifyMove = async (key, axis, dirSign) => {
      const before = (await getDebugState(page)).playerPos;
      await page.keyboard.down(key);
      await page.waitForFunction(
        ({ prev, ax, sign }) => {
          const cur = window.__DEBUG_GAME__.getState().playerPos;
          return (cur[ax] - prev[ax]) * sign > 15;
        },
        { prev: before, ax: axis, sign: dirSign },
        { timeout: 3000 },
      );
      await page.keyboard.up(key);
      return (await getDebugState(page)).playerPos;
    };

    await holdKeyAndVerifyMove('KeyW', 'y', -1);
    await holdKeyAndVerifyMove('KeyD', 'x', 1);
    await holdKeyAndVerifyMove('KeyS', 'y', 1);
    const posAfterWasd = await holdKeyAndVerifyMove('KeyA', 'x', -1);

    assert.ok(
      posAfterWasd.x > 0 && posAfterWasd.x < 1280 && posAfterWasd.y > 0 && posAfterWasd.y < 768,
      `Player position out of world bounds: ${JSON.stringify(posAfterWasd)}`,
    );

    // 3Cs: Click on open floor to walk
    const canvasBox = await page.locator('canvas').boundingBox();
    assert.ok(canvasBox && canvasBox.width > 0 && canvasBox.height > 0, 'Canvas bounding box invalid');

    await page.mouse.click(
      canvasBox.x + canvasBox.width * 0.62,
      canvasBox.y + canvasBox.height * 0.56,
    );
    await page.waitForFunction(
      (prev) => {
        const cur = window.__DEBUG_GAME__.getState().playerPos;
        return Math.hypot(cur.x - prev.x, cur.y - prev.y) > 15;
      },
      posAfterWasd,
      { timeout: 4000 },
    );

    const afterFloorClickState = await getDebugState(page);
    assert.ok(afterFloorClickState.fps > 0, `Expected fps > 0, got ${afterFloorClickState.fps}`);
    console.log(`Desktop FPS: ${afterFloorClickState.fps}`);

    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '01-office-normal.png') });

    // Block 1 — Incident 1: station_gestion via [E] + verify input lock + trigger AURA trap (dominoFlag)
    const tpGestion = await page.evaluate(() =>
      window.__DEBUG_GAME__.teleportToStation('station_gestion'),
    );
    assert.equal(tpGestion, true, 'teleportToStation(station_gestion) failed');
    await page.waitForTimeout(250);

    const nearGestion = await getDebugState(page);
    assert.equal(nearGestion.nearestStationId, 'station_gestion');

    await page.keyboard.press('KeyE');
    await page.getByTestId('incident-modal').waitFor({ state: 'visible', timeout: 5000 });

    // Input lock check while modal is open
    const posBeforeModalLock = (await getDebugState(page)).playerPos;
    await page.keyboard.down('KeyW');
    await page.waitForTimeout(250);
    await page.keyboard.up('KeyW');
    await page.keyboard.down('KeyD');
    await page.waitForTimeout(250);
    await page.keyboard.up('KeyD');
    const posAfterModalLock = (await getDebugState(page)).playerPos;
    assert.deepEqual(
      posAfterModalLock,
      posBeforeModalLock,
      'Player must NOT move with WASD while IncidentModal is open',
    );

    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '02-incident-modal.png') });

    await page.getByTestId('choice-ia_blind_trust').click();
    const feedback1 = page.getByTestId('incident-feedback');
    await feedback1.waitFor({ state: 'visible' });
    assert.ok(
      (await feedback1.innerText())
        .toLowerCase()
        .includes('qué acabas de aprender sin darte cuenta'),
      'Learning note should be visible in feedback',
    );
    await page.getByTestId('continue-after-incident-btn').click();

    // Block 1 — Incident 2: station_datos via direct canvas click on station + IA critical audit
    await page.evaluate(() => window.__DEBUG_GAME__.teleportTo(512, 240));
    await page.waitForTimeout(700); // wait for smooth camera startFollow to settle

    const stateAtDatos = await getDebugState(page);
    const camScrollX = Math.max(0, Math.min(1280 - 960, stateAtDatos.playerPos.x - 480));
    const camScrollY = Math.max(0, Math.min(768 - 540, stateAtDatos.playerPos.y - 270));
    const datosPos = stateAtDatos.stationPositions.station_datos;
    const scaleX = canvasBox.width / 960;
    const scaleY = canvasBox.height / 540;
    const datosScreenX = canvasBox.x + (datosPos.x - camScrollX) * scaleX;
    const datosScreenY = canvasBox.y + (datosPos.y - camScrollY) * scaleY;

    await page.mouse.click(datosScreenX, datosScreenY);
    await page.getByTestId('incident-modal').waitFor({ state: 'visible', timeout: 6000 });

    await page.getByTestId('choice-ia_critical_audit').click();
    await page.getByTestId('incident-feedback').waitFor({ state: 'visible' });
    await page.getByTestId('continue-after-incident-btn').click();

    // Block 1 — Incident 3: station_ux via [E] + manual choice
    await page.evaluate(() => window.__DEBUG_GAME__.teleportToStation('station_ux'));
    await page.waitForTimeout(250);
    await page.keyboard.press('KeyE');
    await page.getByTestId('incident-modal').waitFor({ state: 'visible', timeout: 5000 });

    await page.getByTestId('choice-manual').click();
    await page.getByTestId('incident-feedback').waitFor({ state: 'visible' });
    await page.getByTestId('continue-after-incident-btn').click();

    // Transition to Block 2
    await page.waitForFunction(
      () => window.__DEBUG_GAME__.getState().currentBlock === 2,
      { timeout: 5000 },
    );
    const block2State = await getDebugState(page);
    assert.equal(block2State.currentBlock, 2);
    assert.equal(block2State.activeScenarioIds.length, 4);
    await page.getByTestId('block-transition-banner').waitFor({ state: 'visible', timeout: 5000 });
    await page.getByRole('button', { name: 'Cerrar aviso' }).click();

    // Dynamic state 1: Emergencia Austera
    await page.evaluate(() => window.__DEBUG_GAME__.triggerEvent('force_austerity'));
    await page.waitForTimeout(350);
    const austerityState = await getDebugState(page);
    assert.equal(austerityState.isAusterityMode, true);
    await page.getByTestId('badge-austerity').waitFor({ state: 'visible' });
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '03-austerity.png') });

    // Dynamic state 2: Overtime Pizza
    await page.evaluate(() => window.__DEBUG_GAME__.triggerEvent('force_overtime'));
    await page.waitForTimeout(350);
    const overtimeState = await getDebugState(page);
    assert.equal(overtimeState.isOvertimeMode, true);
    await page.getByTestId('badge-overtime').waitFor({ state: 'visible' });
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '04-overtime-pizza.png') });

    // Complete Block 2 -> Block 3 (Final Integrated Incident with dominoFlag)
    await page.evaluate(() =>
      window.__DEBUG_GAME__.triggerEvent('complete_current_block', 'ia_critical_audit'),
    );
    await page.waitForFunction(
      () => window.__DEBUG_GAME__.getState().currentBlock === 3,
      { timeout: 5000 },
    );
    const block3State = await getDebugState(page);
    assert.equal(block3State.currentBlock, 3);
    assert.equal(block3State.activeScenarioIds.length, 1);
    assert.ok(
      block3State.dominoFlags.includes('scope_creep_chaos'),
      `Expected dominoFlags to contain scope_creep_chaos, got ${JSON.stringify(block3State.dominoFlags)}`,
    );

    const closeBannerBtn = page.getByRole('button', { name: 'Cerrar aviso' });
    if (await closeBannerBtn.isVisible()) {
      await closeBannerBtn.click();
    }

    await page.evaluate(() => window.__DEBUG_GAME__.teleportToStation('station_aura'));
    await page.waitForTimeout(250);
    await page.keyboard.press('KeyE');
    await page.getByTestId('incident-modal').waitFor({ state: 'visible', timeout: 5000 });

    const dominoSection = page.getByTestId('final-domino-section');
    await dominoSection.waitFor({ state: 'visible' });
    assert.ok(
      (await dominoSection.innerText()).toLowerCase().includes('consecuencias acumuladas'),
      'Expected final domino section to reflect accumulated consequences',
    );

    await page.getByTestId('choice-ia_critical_audit').click();
    await page.getByTestId('incident-feedback').waitFor({ state: 'visible' });
    await page.getByTestId('continue-after-incident-btn').click();

    // Report Phase & RPG Card PNG Download
    await page.getByTestId('vocational-report-modal').waitFor({ state: 'visible', timeout: 5000 });
    const reportState = await getDebugState(page);
    assert.equal(reportState.phase, 'REPORT');

    const storedRaw = await page.evaluate(() => localStorage.getItem('chambabit_state_v1'));
    assert.ok(storedRaw, 'localStorage chambabit_state_v1 should exist');
    const storedJson = JSON.parse(storedRaw);
    assert.equal(storedJson.state.schemaVersion, 1);
    assert.equal(storedJson.state.phase, 'REPORT');

    await page.getByTestId('rpg-card').waitFor({ state: 'visible' });
    const reportText = (await page.getByTestId('vocational-report-modal').innerText()).toLowerCase();
    assert.ok(reportText.includes('afinidad en las 7 especialidades tech'));
    assert.ok(reportText.includes('tu perfil frente a la ia'));
    assert.ok(reportText.includes('qué acabas de aprender sin darte cuenta'));
    assert.ok(reportText.includes('top 2 afinidad natural'));
    assert.ok(reportText.includes('área ciega'));

    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '05-vocational-report.png') });

    const [download] = await Promise.all([
      page.waitForEvent('download', { timeout: 15000 }),
      page.getByTestId('download-rpg-png-btn').click(),
    ]);
    assert.ok(
      download.suggestedFilename().endsWith('.png'),
      `Expected PNG filename, got ${download.suggestedFilename()}`,
    );
    const downloadedPath = await download.path();
    assert.ok(downloadedPath, 'Download path should exist');
    const pngSize = fs.statSync(downloadedPath).size;
    assert.ok(pngSize > 1000, `Expected exported PNG > 1000 bytes, got ${pngSize}`);
    console.log(`RPG Card PNG downloaded: ${download.suggestedFilename()} (${pngSize} bytes)`);

    assert.deepEqual(consoleErrors, [], `Console errors found: ${consoleErrors.join(' | ')}`);
    assert.deepEqual(pageErrors, [], `Page errors found: ${pageErrors.join(' | ')}`);
    assert.deepEqual(httpErrors, [], `HTTP >= 400 errors found: ${httpErrors.join(' | ')}`);
  } finally {
    await context.close();
  }
}

async function runMobilePlaytest(browser) {
  console.log('--- Running Mobile Viewport Playtest (390x844) ---');
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  const page = await context.newPage();
  const { consoleErrors, pageErrors, httpErrors } = attachErrorListeners(page, 'mobile');

  try {
    await page.goto(BASE_URL, { waitUntil: 'networkidle' });
    await page.waitForFunction(
      () =>
        Boolean(window.__DEBUG_GAME__) &&
        window.__DEBUG_GAME__.getState().assetsLoaded.length === 8,
      { timeout: 15000 },
    );

    const onboardingOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    assert.equal(onboardingOverflow, false, 'Mobile onboarding has horizontal overflow');

    await page.locator('#trainee-nickname').fill('Mobile QA');
    await page.getByTestId('start-shift-btn').tap();

    await page.waitForFunction(
      () => window.__DEBUG_GAME__.getState().phase === 'PLAYING',
    );
    await page.waitForTimeout(450);

    const layoutCheck = await page.evaluate(() => {
      const canvas = document.querySelector('canvas');
      const hud = document.querySelector('[data-testid="hud-top-bar"]');
      const banner = document.querySelector('[data-testid="block-transition-banner"]');
      const tickets = document.querySelector('[data-testid="active-tickets-panel"]');
      return {
        docScrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
        canvasRect: canvas ? canvas.getBoundingClientRect().toJSON() : null,
        hudRect: hud ? hud.getBoundingClientRect().toJSON() : null,
        bannerRect: banner ? banner.getBoundingClientRect().toJSON() : null,
        ticketsRect: tickets ? tickets.getBoundingClientRect().toJSON() : null,
      };
    });

    assert.ok(
      layoutCheck.docScrollWidth <= layoutCheck.innerWidth,
      `Mobile horizontal overflow: scrollWidth=${layoutCheck.docScrollWidth} > innerWidth=${layoutCheck.innerWidth}`,
    );
    assert.ok(
      layoutCheck.canvasRect && layoutCheck.canvasRect.width <= 390 && layoutCheck.canvasRect.width > 200,
      `Unexpected mobile canvas width: ${JSON.stringify(layoutCheck.canvasRect)}`,
    );
    assert.ok(
      layoutCheck.hudRect && layoutCheck.hudRect.right <= 391,
      `Mobile HUD overflows right edge: ${JSON.stringify(layoutCheck.hudRect)}`,
    );
    assert.ok(
      layoutCheck.bannerRect &&
        layoutCheck.hudRect &&
        layoutCheck.bannerRect.top >= layoutCheck.hudRect.bottom - 1,
      `Mobile BlockTransitionBanner overlaps HudTopBar: banner=${JSON.stringify(layoutCheck.bannerRect)}, hud=${JSON.stringify(layoutCheck.hudRect)}`,
    );
    assert.ok(
      layoutCheck.ticketsRect && layoutCheck.ticketsRect.right <= 391,
      `Mobile tickets panel overflows right edge: ${JSON.stringify(layoutCheck.ticketsRect)}`,
    );

    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '06-mobile-office.png') });

    assert.deepEqual(consoleErrors, [], `Mobile console errors: ${consoleErrors.join(' | ')}`);
    assert.deepEqual(pageErrors, [], `Mobile page errors: ${pageErrors.join(' | ')}`);
    assert.deepEqual(httpErrors, [], `Mobile HTTP >= 400 errors: ${httpErrors.join(' | ')}`);
  } finally {
    await context.close();
  }
}

async function main() {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

  const server = startPreviewServer();
  let browser;

  try {
    await waitForServer(BASE_URL, 15000);
    browser = await chromium.launch({
      channel: 'chrome',
      headless: true,
      args: [
        '--use-gl=angle',
        '--use-angle=swiftshader',
        '--enable-webgl',
        '--ignore-gpu-blocklist',
      ],
    });

    await runDesktopPlaytest(browser);
    await runMobilePlaytest(browser);

    console.log('✅ All ChambaBit E2E Playtests PASSED!');
  } catch (err) {
    console.error('❌ E2E Playtest FAILED:', err);
    console.error('Server logs:\n', server.getLogs());
    process.exitCode = 1;
  } finally {
    if (browser) {
      await browser.close();
    }
    if (!server.child.killed) {
      server.child.kill();
    }
  }
}

main();
