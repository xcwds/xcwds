// The hidden-page rows of docs/camera.md (#143) for Chromium on a computer: the camera and the
// microphone while another tab of the same window is in front, and once the page is back.
// A browser Playwright launches keeps every page `visible`, because it turns on focus emulation
// for each page it attaches to, and another debugging session can't turn that off. So this test
// starts Chromium itself and attaches with `noDefaults`, which leaves the default context's pages
// alone; the other tab is opened from a link, as a person would, and goes to the front of the
// same window.
import { expect, test, chromium, type Browser } from '@playwright/test';
import { serveStatic, type StaticServer } from '@xcwds/testing/playwright';
import { spawn, type ChildProcess } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deliveredFrames, readWatch, startWatch } from './probes.js';

const build = fileURLToPath(new URL('../build', import.meta.url));
let server: StaticServer;
let profile: string;
let chrome: ChildProcess | undefined;
let browser: Browser | undefined;

test.beforeAll(async () => {
	server = await serveStatic(build);
	profile = await mkdtemp(join(tmpdir(), 'xcwds-hidden-page-'));
});
test.afterAll(async () => {
	await browser?.close().catch(() => {});
	// Chromium and its helper processes write the profile until they exit, so it goes after them.
	if (chrome && chrome.exitCode === null && chrome.signalCode === null) {
		const exited = new Promise((done) => chrome!.once('exit', done));
		chrome.kill();
		await exited;
	}
	await server.close();
	await rm(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
});

/** Chromium with the fake camera and microphone, answering their prompt with Allow. */
async function launch(): Promise<Browser> {
	chrome = spawn(
		process.env.CHROMIUM_PATH || chromium.executablePath(),
		[
			'--headless',
			'--no-sandbox',
			'--disable-gpu',
			'--no-first-run',
			'--no-default-browser-check',
			'--remote-debugging-port=0',
			`--user-data-dir=${profile}`,
			'--use-fake-device-for-media-stream',
			'--use-fake-ui-for-media-stream',
			'about:blank'
		],
		{ stdio: ['ignore', 'ignore', 'pipe'] }
	);
	const endpoint = await new Promise<string>((done, fail) => {
		let output = '';
		chrome!.stderr!.on('data', (data) => {
			output += data;
			const found = output.match(/DevTools listening on (ws:\S+)/);
			if (found) done(found[1]);
		});
		chrome!.on('exit', (code) => fail(new Error(`Chromium exited (${code}):\n${output}`)));
	});
	return chromium.connectOverCDP(endpoint, { noDefaults: true });
}

test('Chromium keeps the camera and microphone going in a hidden tab, as docs/camera.md says', async () => {
	browser = await launch();
	const context = browser.contexts()[0];
	const page = context.pages()[0] ?? (await context.newPage());
	await page.goto(server.url('/'));
	expect(await page.evaluate(startWatch)).toBe('visible');
	await expect.poll(() => page.evaluate(readWatch).then((w) => w.frames)).toBeGreaterThan(0);

	// A link at the top of everything, so the app's own chrome can't take the click.
	await page.evaluate((href) => {
		const link = Object.assign(document.createElement('a'), { href, target: '_blank' });
		link.id = 'other-tab';
		link.textContent = 'Other tab';
		link.style.cssText = 'position:fixed;top:0;left:0;z-index:2147483647;padding:1rem';
		document.body.append(link);
	}, server.url('/'));
	const opened = context.waitForEvent('page');
	await page.click('#other-tab');
	const other = await opened;
	await other.waitForLoadState();
	await expect.poll(() => page.evaluate(() => document.visibilityState)).toBe('hidden');

	const hidden = await page.evaluate(readWatch);
	const delivered = await page.evaluate(deliveredFrames);
	// `null` means this Chromium has no `MediaStreamTrack.stats`, not that the camera stopped.
	expect(delivered, 'MediaStreamTrack.stats.deliveredFrames').toEqual(expect.any(Number));
	await page.waitForTimeout(2000);
	const later = await page.evaluate(readWatch);
	expect(later.visibility).toBe('hidden');
	expect(later.tracks).toEqual(['audio live', 'video live']);
	// The camera keeps delivering frames, but a hidden tab paints none of them.
	expect((await page.evaluate(deliveredFrames))! - delivered!).toBeGreaterThan(10);
	expect(later.frames - hidden.frames).toBeLessThanOrEqual(1);
	expect(later.chunks - hidden.chunks).toBeGreaterThan(2);

	await other.close();
	await expect.poll(() => page.evaluate(() => document.visibilityState)).toBe('visible');
	const back = await page.evaluate(readWatch);
	expect(back.tracks).toEqual(['audio live', 'video live']);
	// Nothing muted or ended the tracks: only the page's visibility changed.
	expect(back.log).toEqual(['hidden', 'visible']);
	await expect
		.poll(() => page.evaluate(readWatch).then((w) => w.frames))
		.toBeGreaterThan(back.frames);
});
