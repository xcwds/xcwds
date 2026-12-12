// The hidden-page rows of docs/camera.md (#143) for Chromium on a computer: the camera and the
// microphone while another tab of the same window is in front, and once the page is back.
// Playwright keeps every page it attaches to `visible`, because it turns on focus emulation for
// it, and another debugging session can't turn that off (since Playwright 1.66 even with
// `connectOverCDP`'s `noDefaults`). So this test starts Chromium itself and drives the page over
// the DevTools protocol directly, without Playwright attaching to it; the other tab is opened by
// clicking a link, as a person would, and goes to the front of the same window.
import { expect, test, chromium } from '@playwright/test';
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
let cdp: Cdp | undefined;

test.beforeAll(async () => {
	server = await serveStatic(build);
	profile = await mkdtemp(join(tmpdir(), 'xcwds-hidden-page-'));
});
test.afterAll(async () => {
	cdp?.close();
	// Chromium and its helper processes write the profile until they exit, so it goes after them.
	if (chrome && chrome.exitCode === null && chrome.signalCode === null) {
		const exited = new Promise((done) => chrome!.once('exit', done));
		chrome.kill();
		await exited;
	}
	await server.close();
	await rm(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
});

/** A bare DevTools protocol connection to the browser. */
class Cdp {
	#ws: WebSocket;
	#id = 0;
	#pending = new Map<number, { done: (v: unknown) => void; fail: (e: Error) => void }>();

	private constructor(ws: WebSocket) {
		this.#ws = ws;
		ws.addEventListener('message', (event) => {
			const message = JSON.parse(String(event.data));
			const call = this.#pending.get(message.id);
			if (!call) return;
			this.#pending.delete(message.id);
			if (message.error) call.fail(new Error(`${message.error.message} (${message.error.code})`));
			else call.done(message.result);
		});
	}

	static async open(endpoint: string): Promise<Cdp> {
		const ws = new WebSocket(endpoint);
		await new Promise((done, fail) => {
			ws.addEventListener('open', done, { once: true });
			ws.addEventListener('error', () => fail(new Error(`Can't reach ${endpoint}`)), {
				once: true
			});
		});
		return new Cdp(ws);
	}

	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	send(method: string, params: object = {}, sessionId?: string): Promise<any> {
		const id = ++this.#id;
		this.#ws.send(JSON.stringify({ id, method, params, sessionId }));
		return new Promise((done, fail) => this.#pending.set(id, { done, fail }));
	}

	async pages(): Promise<string[]> {
		const { targetInfos } = await this.send('Target.getTargets');
		return targetInfos
			.filter((t: { type: string }) => t.type === 'page')
			.map((t: { targetId: string }) => t.targetId);
	}

	/** Attaches to a page target, for evaluating in it. */
	async tab(targetId: string): Promise<Tab> {
		const { sessionId } = await this.send('Target.attachToTarget', { targetId, flatten: true });
		return new Tab(this, targetId, sessionId);
	}

	close() {
		this.#ws.close();
	}
}

class Tab {
	constructor(
		readonly cdp: Cdp,
		readonly targetId: string,
		readonly sessionId: string
	) {}

	/** Runs a self-contained function in the page and returns its JSON value. */
	async evaluate<T, A = undefined>(fn: (arg: A) => T | Promise<T>, arg?: A): Promise<T> {
		const { result, exceptionDetails } = await this.cdp.send(
			'Runtime.evaluate',
			{
				expression: `(${fn})(${JSON.stringify(arg)})`,
				awaitPromise: true,
				returnByValue: true
			},
			this.sessionId
		);
		if (exceptionDetails) {
			throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
		}
		return result.value as T;
	}

	async goto(url: string) {
		await this.cdp.send('Page.navigate', { url }, this.sessionId);
		await expect
			.poll(() => this.evaluate(() => [location.href, document.readyState]))
			.toEqual([url, 'complete']);
	}

	/** A real mouse click, which counts as the person's own gesture. */
	async click(x: number, y: number) {
		for (const type of ['mousePressed', 'mouseReleased']) {
			await this.cdp.send(
				'Input.dispatchMouseEvent',
				{ type, x, y, button: 'left', clickCount: 1 },
				this.sessionId
			);
		}
	}
}

/** Chromium with the fake camera and microphone, answering their prompt with Allow. */
async function launch(): Promise<Cdp> {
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
	return Cdp.open(endpoint);
}

test('Chromium keeps the camera and microphone going in a hidden tab, as docs/camera.md says', async () => {
	cdp = await launch();
	const [first] = await cdp.pages();
	const page = await cdp.tab(first);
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
	await page.click(20, 20);
	await expect.poll(async () => (await cdp!.pages()).length).toBe(2);
	const other = (await cdp.pages()).find((id) => id !== first)!;
	await expect.poll(() => page.evaluate(() => document.visibilityState)).toBe('hidden');

	const hidden = await page.evaluate(readWatch);
	const delivered = await page.evaluate(deliveredFrames);
	// `null` means this Chromium has no `MediaStreamTrack.stats`, not that the camera stopped.
	expect(delivered, 'MediaStreamTrack.stats.deliveredFrames').toEqual(expect.any(Number));
	await new Promise((done) => setTimeout(done, 2000));
	const later = await page.evaluate(readWatch);
	expect(later.visibility).toBe('hidden');
	expect(later.tracks).toEqual(['audio live', 'video live']);
	// The camera keeps delivering frames, but a hidden tab paints none of them.
	expect((await page.evaluate(deliveredFrames))! - delivered!).toBeGreaterThan(10);
	expect(later.frames - hidden.frames).toBeLessThanOrEqual(1);
	expect(later.chunks - hidden.chunks).toBeGreaterThan(2);

	await cdp.send('Target.closeTarget', { targetId: other });
	await expect.poll(() => page.evaluate(() => document.visibilityState)).toBe('visible');
	const back = await page.evaluate(readWatch);
	expect(back.tracks).toEqual(['audio live', 'video live']);
	// Nothing muted or ended the tracks: only the page's visibility changed.
	expect(back.log).toEqual(['hidden', 'visible']);
	await expect
		.poll(() => page.evaluate(readWatch).then((w) => w.frames))
		.toBeGreaterThan(back.frames);
});
