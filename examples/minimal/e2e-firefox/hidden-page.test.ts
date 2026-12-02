// The hidden-page rows of docs/camera.md (#143) for Firefox on a computer: the camera and the
// microphone while another tab of the same window is in front, and once the page is back. A page
// Playwright opens itself (`context.newPage()`) gets a window of its own and stays `visible`, so
// the app opens the other tab from a link, as a person would; that one hides it.
import { expect, test } from '@playwright/test';
import { serveStatic, type StaticServer } from '@xcwds/testing/playwright';
import { fileURLToPath } from 'node:url';
import { readWatch, startWatch } from '../e2e/probes.js';

const build = fileURLToPath(new URL('../build', import.meta.url));
let server: StaticServer;

test.beforeAll(async () => {
	server = await serveStatic(build);
});
test.afterAll(() => server.close());

test('Firefox keeps the camera and microphone going in a hidden tab, as docs/camera.md says', async ({
	page,
	context
}) => {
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
	await page.waitForTimeout(2000);
	const later = await page.evaluate(readWatch);
	expect(later.visibility).toBe('hidden');
	expect(later.tracks).toEqual(['audio live', 'video live']);
	expect(later.frames - hidden.frames).toBeGreaterThan(10);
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
