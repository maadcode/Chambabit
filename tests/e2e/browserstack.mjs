import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { chromium, firefox, webkit } from 'playwright';

const BASE_URL = (process.env.BASE_URL || 'https://chambabit.netlify.app').replace(/\/$/, '');
const BS_USERNAME = process.env.BROWSERSTACK_USERNAME?.trim();
const BS_ACCESS_KEY = process.env.BROWSERSTACK_ACCESS_KEY?.trim();
const SCREENSHOT_DIR = path.resolve('qa-screenshots/browserstack');

if (!BS_USERNAME || !BS_ACCESS_KEY) {
  console.error('❌ Faltan credenciales de BrowserStack.');
  console.error('Configura tus variables de entorno antes de ejecutar:');
  console.error('  PowerShell:');
  console.error('    $env:BROWSERSTACK_USERNAME = "tu_usuario"');
  console.error('    $env:BROWSERSTACK_ACCESS_KEY = "tu_access_key"');
  console.error('    pnpm run test:browserstack');
  process.exit(1);
}

const playwrightPkg = JSON.parse(
  fs.readFileSync(path.resolve('node_modules/playwright/package.json'), 'utf8'),
);
const PLAYWRIGHT_VERSION = playwrightPkg.version;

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

const MATRIX = [
  {
    id: 'chrome-win11-1366x768',
    label: 'Chrome (Win 11)',
    engine: chromium,
    viewport: { width: 1366, height: 768 },
    caps: {
      browser: 'chrome',
      browser_version: 'latest',
      os: 'Windows',
      os_version: '11',
    },
  },
  {
    id: 'edge-win11-1440x900',
    label: 'Edge (Win 11)',
    engine: chromium,
    viewport: { width: 1440, height: 900 },
    caps: {
      browser: 'edge',
      browser_version: 'latest',
      os: 'Windows',
      os_version: '11',
    },
  },
  {
    id: 'firefox-win11-1920x1080',
    label: 'Firefox (Win 11)',
    engine: firefox,
    viewport: { width: 1920, height: 1080 },
    caps: {
      browser: 'playwright-firefox',
      browser_version: 'latest',
      os: 'Windows',
      os_version: '11',
    },
  },
  {
    id: 'webkit-macos-1440x900',
    label: 'WebKit / Safari (macOS)',
    engine: webkit,
    viewport: { width: 1440, height: 900 },
    caps: {
      browser: 'playwright-webkit',
      browser_version: 'latest',
      os: 'OS X',
      os_version: 'Sequoia',
    },
  },
];

async function setSessionStatus(page, status, reason) {
  try {
    const payload = JSON.stringify({
      action: 'setSessionStatus',
      arguments: {
        status,
        reason: String(reason).slice(0, 250),
      },
    });
    await page.evaluate(() => {}, `browserstack_executor: ${payload}`);
  } catch {
    // Ignore executor errors if the page already closed
  }
}

async function getDebugState(page) {
  return page.evaluate(() => {
    if (!window.__DEBUG_GAME__) {
      throw new Error('window.__DEBUG_GAME__ is not defined');
    }
    return window.__DEBUG_GAME__.getState();
  });
}

async function runTarget(target, buildName) {
  const fullCaps = {
    ...target.caps,
    name: `ChambaBit QA — ${target.label} (${target.viewport.width}x${target.viewport.height})`,
    build: buildName,
    'browserstack.username': BS_USERNAME,
    'browserstack.accessKey': BS_ACCESS_KEY,
    'client.playwrightVersion': PLAYWRIGHT_VERSION,
  };

  const wsEndpoint = `wss://cdp.browserstack.com/playwright?caps=${encodeURIComponent(
    JSON.stringify(fullCaps),
  )}`;

  console.log(`\n▶ [${target.label}] Conectando a BrowserStack (${target.viewport.width}x${target.viewport.height})...`);
  const browser = await target.engine.connect({ wsEndpoint, timeout: 60000 });
  const context = await browser.newContext({
    viewport: target.viewport,
    acceptDownloads: true,
  });
  const page = await context.newPage();

  const consoleErrors = [];
  const pageErrors = [];
  const httpErrors = [];

  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      consoleErrors.push(msg.text());
    }
  });
  page.on('pageerror', (err) => {
    pageErrors.push(err.message);
  });
  page.on('response', (res) => {
    if (res.status() >= 400 && !res.url().includes('favicon.ico')) {
      httpErrors.push(`HTTP ${res.status()} ${res.url()}`);
    }
  });

  const result = {
    label: target.label,
    resolution: `${target.viewport.width}×${target.viewport.height}`,
    consoleOk: false,
    responsiveOk: false,
    pngOk: false,
    fps: 0,
    status: 'FAIL',
    notes: '',
  };

  try {
    // 1. Verify robots.txt
    const robotsRes = await page.request.get(`${BASE_URL}/robots.txt`);
    assert.equal(robotsRes.status(), 200, `Expected /robots.txt 200, got ${robotsRes.status()}`);
    const robotsText = await robotsRes.text();
    assert.ok(robotsText.includes('User-agent:'), 'Expected valid robots.txt content');

    // 2. Load production app and wait for all 8 assets
    await page.goto(BASE_URL, { waitUntil: 'networkidle', timeout: 45000 });
    await page.waitForFunction(
      () =>
        Boolean(window.__DEBUG_GAME__) &&
        window.__DEBUG_GAME__.getState().assetsLoaded.length === 8,
      { timeout: 30000 },
    );

    const bootState = await getDebugState(page);
    assert.deepEqual(bootState.fallbackAssets, [], `Fallback assets found: ${JSON.stringify(bootState.fallbackAssets)}`);
    for (const assetKey of EXPECTED_ASSETS) {
      assert.ok(bootState.assetsLoaded.includes(assetKey), `Missing asset: ${assetKey}`);
    }

    // 3. Onboarding + keyboard capture test
    const nicknameInput = page.locator('#trainee-nickname');
    await nicknameInput.click();
    await nicknameInput.fill('QA Cloud');
    await page.getByTestId('start-shift-btn').click();
    await page.waitForFunction(() => window.__DEBUG_GAME__.getState().phase === 'PLAYING', {
      timeout: 15000,
    });

    // 4. Responsive check: no horizontal overflow & banner/HUD not overlapping
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 2,
    );
    assert.equal(hasOverflow, false, 'Detected horizontal overflow on PLAYING screen');

    const banner = page.getByTestId('block-transition-banner');
    if (await banner.isVisible()) {
      const hudBox = await page.getByTestId('hud-top-bar').boundingBox();
      const bannerBox = await banner.boundingBox();
      if (hudBox && bannerBox) {
        assert.ok(
          hudBox.y + hudBox.height <= bannerBox.y + 4,
          `HUD overlaps transition banner: HUD bottom=${hudBox.y + hudBox.height}, banner top=${bannerBox.y}`,
        );
      }
      await page.getByRole('button', { name: 'Cerrar aviso' }).click();
    }
    result.responsiveOk = true;

    // 5. Canvas & WASD movement
    const canvasBox = await page.locator('canvas').boundingBox();
    assert.ok(canvasBox && canvasBox.width > 300 && canvasBox.height > 200, 'Invalid Phaser canvas size');

    const posBefore = (await getDebugState(page)).playerPos;
    await page.keyboard.down('KeyD');
    await page.waitForFunction(
      (prev) => window.__DEBUG_GAME__.getState().playerPos.x - prev.x > 12,
      posBefore,
      { timeout: 5000 },
    );
    await page.keyboard.up('KeyD');

    const playState = await getDebugState(page);
    result.fps = Math.round(playState.fps || 0);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, `${target.id}-01-office.png`) });

    // 6. Lazy-loaded IncidentModal via [E]
    await page.evaluate(() => window.__DEBUG_GAME__.teleportToStation('station_gestion'));
    await page.waitForTimeout(300);
    await page.keyboard.press('KeyE');
    await page.getByTestId('incident-modal').waitFor({ state: 'visible', timeout: 10000 });
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, `${target.id}-02-incident.png`) });
    await page.getByTestId('choice-ia_critical_audit').click();
    await page.getByTestId('incident-feedback').waitFor({ state: 'visible', timeout: 10000 });
    await page.getByTestId('continue-after-incident-btn').click();

    // 7. Complete shift & verify lazy-loaded VocationalReportModal + RPG Card PNG download
    await page.evaluate(() => {
      window.__DEBUG_GAME__.triggerEvent('complete_current_block', 'ia_critical_audit');
      window.__DEBUG_GAME__.triggerEvent('complete_current_block', 'ia_critical_audit');
      window.__DEBUG_GAME__.triggerEvent('complete_current_block', 'ia_critical_audit');
    });

    await page.getByTestId('vocational-report-modal').waitFor({ state: 'visible', timeout: 15000 });
    await page.getByTestId('rpg-card').waitFor({ state: 'visible', timeout: 10000 });
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, `${target.id}-03-report.png`) });

    const [download] = await Promise.all([
      page.waitForEvent('download', { timeout: 20000 }),
      page.getByTestId('download-rpg-png-btn').click(),
    ]);
    assert.ok(download.suggestedFilename().endsWith('.png'), `Unexpected download filename: ${download.suggestedFilename()}`);
    const localPngPath = path.join(SCREENSHOT_DIR, `${target.id}-rpg-card.png`);
    await download.saveAs(localPngPath);
    const bytes = fs.statSync(localPngPath).size;
    assert.ok(bytes > 1000, `PNG too small: ${bytes} bytes`);
    result.pngOk = true;

    // 8. Zero console/page/HTTP errors
    assert.deepEqual(consoleErrors, [], `Console errors: ${consoleErrors.join(' | ')}`);
    assert.deepEqual(pageErrors, [], `Page errors: ${pageErrors.join(' | ')}`);
    assert.deepEqual(httpErrors, [], `HTTP errors: ${httpErrors.join(' | ')}`);
    result.consoleOk = true;

    result.status = 'PASS';
    result.notes = `FPS ~${result.fps}`;
    await setSessionStatus(page, 'passed', `All checks passed (FPS ~${result.fps})`);
    console.log(`✅ [${target.label}] PASS (FPS ~${result.fps})`);
  } catch (err) {
    result.notes = err instanceof Error ? err.message : String(err);
    await setSessionStatus(page, 'failed', result.notes);
    console.error(`❌ [${target.label}] FAIL: ${result.notes}`);
  } finally {
    await context.close();
    await browser.close();
  }

  return result;
}

async function main() {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
  const buildName = `ChambaBit Ticket 07 QA (${new Date().toISOString().slice(0, 16).replace('T', ' ')})`;
  console.log(`🚀 Iniciando matriz BrowserStack Automate contra ${BASE_URL}`);
  console.log(`   Playwright client: v${PLAYWRIGHT_VERSION} | Build: ${buildName}`);

  const results = [];
  for (const target of MATRIX) {
    results.push(await runTarget(target, buildName));
  }

  console.log('\n================ RESUMEN PARA NOTION (TICKET 07) ================');
  console.log('| Navegador / OS | Resolución | Carga y Consola | HUD / Responsive | Descarga PNG RPG | Resultado |');
  console.log('| :--- | :--- | :---: | :---: | :---: | :--- |');
  for (const r of results) {
    console.log(
      `| ${r.label} | \`${r.resolution}\` | ${r.consoleOk ? '✅' : '❌'} | ${r.responsiveOk ? '✅' : '❌'} | ${r.pngOk ? '✅' : '❌'} | ${r.status === 'PASS' ? `✅ PASS (${r.notes})` : `❌ FAIL (${r.notes})`} |`,
    );
  }
  console.log(`\n📸 Screenshots guardados en: ${SCREENSHOT_DIR}`);

  const failed = results.filter((r) => r.status !== 'PASS');
  if (failed.length > 0) {
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error('❌ Error fatal en BrowserStack runner:', err);
  process.exit(1);
});
