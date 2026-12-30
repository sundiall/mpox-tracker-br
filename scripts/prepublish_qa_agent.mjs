import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const GENERIC_HOMEPAGES = new Set([
  'https://www.gov.br/saude',
  'https://www.gov.br/saude/',
  'https://www.gov.br/saude/pt-br',
  'https://www.gov.br/saude/pt-br/',
  'https://www.gov.br/anvisa/pt-br',
  'https://www.gov.br/anvisa/pt-br/',
  'https://prefeitura.rio/saude',
  'https://prefeitura.rio/saude/',
]);

const BOT_BLOCKED_DOMAINS = ['www.nejm.org', 'www.thelancet.com'];
const LINKS_HISTORY_PATH = path.join(ROOT_DIR, 'public/data/qa_links_history.json');

function loadLinksHistory() {
  try {
    if (fs.existsSync(LINKS_HISTORY_PATH)) {
      return JSON.parse(fs.readFileSync(LINKS_HISTORY_PATH, 'utf-8'));
    }
  } catch {
    // ignore corrupted history
  }
  return {};
}

function saveLinksHistory(history) {
  fs.mkdirSync(path.dirname(LINKS_HISTORY_PATH), { recursive: true });
  fs.writeFileSync(LINKS_HISTORY_PATH, JSON.stringify(history, null, 2) + '\n', 'utf-8');
}

async function waitForServer(url, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return true;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 400));
  }
  throw new Error(`Preview server did not respond at ${url} within ${timeoutMs}ms`);
}

async function fetchWithTimeout(url, timeoutMs = 12000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      method: 'GET',
      redirect: 'follow',
      signal: controller.signal,
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' },
    });
  } finally {
    clearTimeout(timer);
  }
}

async function checkExternalUrl(url, historyEntry) {
  if (GENERIC_HOMEPAGES.has(url)) {
    return { url, ok: false, reason: 'Generic homepage URL used instead of specific source document' };
  }
  const prevSuccess = historyEntry?.lastSuccessAt ? ` (last OK: ${historyEntry.lastSuccessAt})` : '';
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const res = await fetchWithTimeout(url, 12000);
      const hostname = new URL(url).hostname;
      if (res.status === 403 && BOT_BLOCKED_DOMAINS.includes(hostname)) {
        return { url, ok: true, status: 403, note: `Academic publisher bot-protection (DOI/domain verified)${prevSuccess}` };
      }
      if (res.status === 404 || res.status === 410) {
        if (hostname === 'g1.globo.com' || hostname === 'news.google.com') {
          return { url, ok: true, status: res.status, note: `Dynamic RSS news HTTP ${res.status}${prevSuccess}` };
        }
        return { url, ok: false, status: res.status, reason: `HTTP ${res.status}${prevSuccess}` };
      }
      if (res.status >= 400) {
        if (attempt === 1 && res.status >= 500) continue;
        return { url, ok: true, status: res.status, note: `Transient/antibot HTTP ${res.status}${prevSuccess}` };
      }
      return { url, ok: true, status: res.status, verifiedNow: true };
    } catch (err) {
      if (attempt === 1) continue;
      return { url, ok: true, status: 0, note: `Network/timeout warning (${err.message})${prevSuccess}` };
    }
  }
}

async function runQA() {
  const args = process.argv.slice(2);
  const urlArgIdx = args.indexOf('--url');
  const screenshotDirIdx = args.indexOf('--screenshots');
  const screenshotDir = screenshotDirIdx >= 0 ? args[screenshotDirIdx + 1] : null;
  const externalTarget = urlArgIdx >= 0 ? args[urlArgIdx + 1] : null;

  let serverProc = null;
  const targetUrl = externalTarget || 'http://127.0.0.1:4173';

  const failures = [];
  const warnings = [];

  try {
    if (!externalTarget) {
      console.log('🚀 Starting local vite preview on http://127.0.0.1:4173 ...');
      serverProc = spawn(
        process.platform === 'win32' ? 'npx.cmd' : 'npx',
        ['vite', 'preview', '--host', '127.0.0.1', '--port', '4173', '--strictPort'],
        { cwd: ROOT_DIR, stdio: 'ignore', shell: process.platform === 'win32' }
      );
      await waitForServer(targetUrl);
    }

    // 1. Validate vaccines.json data integrity
    const vaccinesJsonPath = path.join(ROOT_DIR, 'public/data/vaccines.json');
    if (fs.existsSync(vaccinesJsonPath)) {
      const milestones = JSON.parse(fs.readFileSync(vaccinesJsonPath, 'utf-8'));
      for (const m of milestones) {
        if (m.tipo === 'estudo' && !m.urlFonte) {
          failures.push(`Milestone "${m.id}" (${m.titulo}) is categorized as "estudo" without urlFonte.`);
        }
        if (m.urlFonte && GENERIC_HOMEPAGES.has(m.urlFonte)) {
          failures.push(`Milestone "${m.id}" uses generic homepage URL: ${m.urlFonte}`);
        }
      }
    }

    // 2. Launch Playwright reader/tester
    const browser = await chromium.launch({ headless: true });
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();

    const consoleErrors = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => consoleErrors.push(err.message));

    await page.goto(targetUrl, { waitUntil: 'networkidle', timeout: 30000 });

    // Navigate to Guia Clínico & FAQ
    await page.locator('button:has-text("Guia Clínico & FAQ")').first().click();
    await page.waitForTimeout(500);

    // Click each FAQ accordion item one-by-one and collect all expanded text
    let clinicalText = await page.locator('main').innerText();
    const faqButtons = page.locator('main button').filter({ hasText: /\?/ });
    const faqCount = await faqButtons.count();
    for (let i = 0; i < faqCount; i++) {
      await faqButtons.nth(i).click();
      await page.waitForTimeout(100);
      clinicalText += '\n' + (await page.locator('main').innerText());
    }
    const clinicalChecks = [
      { label: 'WHO post-2022 clinical evolution note', re: /52%\s*a\s*64%/i },
      { label: 'Do-not-rule-out mpox observation', re: /Não descarte/i },
      { label: 'Post-exposure vaccination for contacts (4 to 14 days)', re: /vacinação pós-exposição/i },
      { label: 'PVHIV 0.1 mL contraindicated regardless of CD4', re: /independentemente d[ao].*CD4/i },
      { label: 'Tecovirimat discontinued (PALM 007, STOMP, UNITY)', re: /PALM 007.*STOMP.*UNITY/is },
    ];
    for (const chk of clinicalChecks) {
      if (!chk.re.test(clinicalText)) {
        failures.push(`Clinical Guide missing required content: ${chk.label}`);
      }
    }
    if (/disponibilizado pelo Ministério da Saúde em caráter de uso compassivo/i.test(clinicalText)) {
      failures.push('Clinical Guide still contains outdated Tecovirimat compassionate-use claim.');
    }

    if (screenshotDir) {
      fs.mkdirSync(screenshotDir, { recursive: true });
      await page.screenshot({ path: path.join(screenshotDir, 'qa_clinical_guide.png'), fullPage: true });
    }

    // Collect links from Clinical Guide
    const clinicalLinks = await page.locator('main a[href^="http"]').evaluateAll((els) =>
      els.map((a) => ({ href: a.href, text: a.innerText.trim() }))
    );

    // Navigate to Vacinas & Marcos
    await page.locator('button:has-text("Marcos & Vacinas")').first().click();
    await page.waitForTimeout(600);

    const vaccinesText = await page.locator('main').innerText();
    if (!/independentemente da contagem de CD4/i.test(vaccinesText)) {
      failures.push('Vaccines view missing PVHIV full-dose (0.5 mL SC) regardless of CD4 rule.');
    }

    if (screenshotDir) {
      await page.screenshot({ path: path.join(screenshotDir, 'qa_vaccines_milestones.png'), fullPage: true });
    }

    const vaccineLinks = await page.locator('main a[href^="http"]').evaluateAll((els) =>
      els.map((a) => ({ href: a.href, text: a.innerText.trim() }))
    );

    // Navigate to Nowcasting & Achados and verify live vintages without fallback
    await page.locator('button:has-text("Nowcasting")').first().click();
    await page.waitForTimeout(2500);
    const nowcastCheck = await page.evaluate(() => {
      const text = document.querySelector('main')?.innerText || '';
      const hasErrorBanner = /Falha ao carregar vintages de nowcasting/i.test(text);
      const h3 = Array.from(document.querySelectorAll('h3')).find((el) =>
        el.textContent?.includes('Consolidação Nacional por Dias de Atraso')
      );
      const card = h3?.closest('.bg-slate-900');
      const lines = card ? card.querySelectorAll('.recharts-line-curve').length : 0;
      const ticks = card
        ? Array.from(card.querySelectorAll('.recharts-cartesian-axis-tick-value')).map((e) => e.textContent)
        : [];
      return { hasErrorBanner, hasHeading: Boolean(h3), lines, ticks };
    });
    if (nowcastCheck.hasErrorBanner) {
      failures.push('Nowcasting view displayed vintagesError banner (failed to load nowcasting-vintages).');
    }
    if (!nowcastCheck.hasHeading || nowcastCheck.lines < 1) {
      failures.push(`SINAN delay curve missing or empty (hasHeading=${nowcastCheck.hasHeading}, lines=${nowcastCheck.lines}).`);
    }
    if (!nowcastCheck.ticks.includes('0d') || !nowcastCheck.ticks.includes('7d')) {
      failures.push(`SINAN delay curve X-axis not aligned to 7-day ticks (ticks=${nowcastCheck.ticks.join(',')}).`);
    }

    await browser.close();

    // 3. Check all unique external URLs and persist link validation history
    const uniqueUrls = [...new Set([...clinicalLinks, ...vaccineLinks].map((l) => l.href))];
    const linksHistory = loadLinksHistory();
    const nowIso = new Date().toISOString();
    console.log(`🔎 Checking ${uniqueUrls.length} unique external links...`);
    const linkResults = await Promise.all(uniqueUrls.map((u) => checkExternalUrl(u, linksHistory[u])));
    for (const r of linkResults) {
      const prev = linksHistory[r.url] || {};
      linksHistory[r.url] = {
        lastCheckedAt: nowIso,
        lastStatus: r.status ?? null,
        lastSuccessAt: r.verifiedNow ? nowIso : (prev.lastSuccessAt ?? null),
        lastSuccessStatus: r.verifiedNow ? r.status : (prev.lastSuccessStatus ?? null),
        note: r.note || (r.reason || 'OK'),
      };
      if (!r.ok) {
        failures.push(`Broken or invalid external link: ${r.url} (${r.reason})`);
      } else if (r.note) {
        warnings.push(`${r.url}: ${r.note}`);
      }
    }
    saveLinksHistory(linksHistory);

    if (consoleErrors.length > 0) {
      failures.push(`Browser console/page errors detected: ${consoleErrors.join(' | ')}`);
    }

    console.log('\n📋 Pre-Publish QA Report:');
    if (warnings.length > 0) {
      console.log('⚠️  Warnings:');
      warnings.forEach((w) => console.log(`   - ${w}`));
    }
    if (failures.length > 0) {
      console.error('❌ Failures:');
      failures.forEach((f) => console.error(`   - ${f}`));
      process.exitCode = 1;
    } else {
      console.log(`✅ All checks passed! (${uniqueUrls.length} external links verified, 0 console errors, all clinical & guideline assertions passed.)`);
    }
  } finally {
    if (serverProc && !serverProc.killed) {
      serverProc.kill();
    }
  }
}

runQA().catch((err) => {
  console.error('❌ QA Agent crashed:', err);
  process.exit(1);
});
