// Run against in-memory fixtures only. The production entry points do not import this harness.
const { build } = require('esbuild');
const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');

async function run() {
  const fixture = `
    export const supabase = {
      auth: {
        getUser: async () => ({data: {user: {id: 'fixture-owner'}}}),
        resetPasswordForEmail: async () => ({error: {status: 429}}),
        updateUser: async () => ({error: null})
      },
      from: () => ({upsert: async row => {window.rows.set(row.id, row); return {error: null};}})
    };
  `;
  const entry = `
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import { EstimateEditor } from './src/components/estimate-editor';
    import { EstimateReport } from './src/components/estimate-report';
    import { SavedEditor } from './src/components/saved-editor';
    import { restoreEstimate } from './src/lib/saved-estimate';
    import { LanguageProvider } from './src/components/language-provider';
    import Forgot from './src/app/(auth)/forgot-password/page';
    import Reset from './src/app/(auth)/reset-password/page';
    import Visualizer from './src/app/(app)/visualizer/page';
    window.rows = new Map();
    const root = createRoot(document.getElementById('root'));
    window.show = (page) => {
      const row = [...window.rows.values()][0];
      const snapshot = row && restoreEstimate(row);
      const screens = {
        editor: <EstimateEditor />, saved: row && <SavedEditor id={row.id} snapshot={snapshot} />,
        report: <EstimateReport snapshot={snapshot} />, forgot: <Forgot />, reset: <Reset />, visual: <Visualizer />
      };
      root.render(<LanguageProvider key={page}>{screens[page]}</LanguageProvider>);
    };
    window.show('editor');
  `;
  const bundle = await build({ stdin: {contents: entry, loader: 'jsx', resolveDir: process.cwd()},
    jsx: 'automatic', bundle: true, write: false, define: {'process.env.NODE_ENV': '"production"'},
    plugins: [{name: 'fixture', setup(b) {
      b.onResolve({filter: /^(@\/lib\/supabase|next\/link)$/}, args => ({path: args.path, namespace: 'fixture'}));
      b.onLoad({filter: /.*/, namespace: 'fixture'}, args => ({contents: args.path === 'next/link'
        ? "import React from 'react';export default function Link(props){return React.createElement('a',props);}" : fixture,
        resolveDir: process.cwd()}));
    }}] });
  const server = http.createServer((req,res) => {
    if (req.url === '/app.js') {res.setHeader('Content-Type','application/javascript');res.end(bundle.outputFiles[0].contents);}
    else if (req.url === '/style.css') {res.setHeader('Content-Type','text/css');res.end(fs.readFileSync(process.env.REVIEW_CSS));}
    else res.end('<html lang="en"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="/style.css"><body><div id="root"></div><script src="/app.js"></script></body></html>');
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  let browser;
  try {
    browser = await chromium.launch({executablePath: process.env.CHROME_BIN || '/usr/bin/google-chrome',
      args: ['--enable-unsafe-swiftshader']});
    const page = await browser.newPage({viewport: {width: 360, height: 800}, reducedMotion: 'reduce'});
    page.setDefaultTimeout(12000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto('http://127.0.0.1:' + server.address().port);
    const widthFits = () => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
    await page.getByLabel('Project name').fill('Fixture house');
    await page.getByLabel(/Target cost per sq ft/).fill('2200.25');
    await page.getByRole('button', { name: 'Save estimate' }).click();
    await page.getByText('Estimate saved to your workspace.').waitFor();
    await page.getByRole('button', { name: 'Save estimate' }).click();
    assert.equal(await page.evaluate(() => window.rows.size), 1);
    assert.ok(await widthFits(), 'editor width at 360px');
    await page.evaluate(() => window.show('saved'));
    await page.getByLabel('Project name').waitFor();
    assert.equal(await page.getByLabel('Project name').inputValue(), 'Fixture house');
    await page.evaluate(() => {localStorage.setItem('buildspace-locale','hi');window.show('report');});
    await page.getByRole('heading', {name:'Estimate summary and exports'}).waitFor();
    await page.getByText('₹22,00,250', {exact:true}).waitFor();
    assert.ok(await widthFits(), 'report width at 360px');
    const downloaded = page.waitForEvent('download');
    await page.getByRole('button', {name:'Export CSV'}).click();
    const stream = await (await downloaded).createReadStream();
    const chunks = [];
    for await (const chunk of stream) chunks.push(chunk);
    assert.equal(Buffer.concat(chunks).toString().split('\r\n').length, 14);
    await page.evaluate(() => window.show('saved'));
    await page.locator('p[lang="hi"]').first().waitFor();
    assert.equal(await page.locator('p[lang="hi"]').count(), 13);
    assert.equal(await page.locator('html').getAttribute('lang'), 'hi');
    await page.evaluate(() => window.show('forgot'));
    await page.getByLabel('Email').fill('fixture@example.invalid');
    await page.getByRole('button', {name:'Send reset link'}).click();
    await page.getByRole('alert').filter({hasText:'sending limit'}).waitFor();
    await page.evaluate(() => window.show('reset'));
    await page.getByLabel('New password',{exact:true}).fill('fictional-password');
    await page.getByLabel('Confirm new password').fill('fictional-password');
    await page.getByRole('button',{name:'Update password'}).click();
    await page.getByRole('status').filter({hasText:'Your password has been updated'}).waitFor();
    await page.evaluate(() => window.show('visual'));
    await page.getByRole('heading',{name:'3D reference house'}).waitFor();
    await page.locator('canvas').waitFor();
    assert.ok(await widthFits(), 'visualizer width at 360px');
    assert.deepEqual(errors, []);
    console.log('Browser fixtures passed: mobile estimate, repeat save, reopen, report, CSV download, Hindi, recovery forms and Visualizer canvas.');
  } finally {
    if (browser) await browser.close();
    server.close();
  }
}
run().catch(error => {console.error(error);process.exitCode = 1;});
