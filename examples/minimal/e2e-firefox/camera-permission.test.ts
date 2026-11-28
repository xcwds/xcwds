// The "Permission remembered" cell of docs/camera.md (#143) for Firefox on a computer, as
// e2e/camera-permission.test.ts does for Chromium: Firefox is closed and launched again on the
// same profile, as a person quits and reopens it. The rest of this suite turns the camera prompt
// off (`media.navigator.permission.disabled`), so these launches leave it on. A headless Firefox
// shows a prompt no one can answer, so the answers go into the profile's `permissions.sqlite`
// while Firefox is closed, the way Firefox stores an Allow or Block with "Remember this decision".
import { expect, test, firefox, type BrowserContext } from '@playwright/test';
import { serveStatic, type StaticServer } from '@xcwds/testing/playwright';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { probePermission } from '../e2e/probes.js';

const build = fileURLToPath(new URL('../build', import.meta.url));
// Each port is its own site: one allowed, one blocked, and one never answered.
let allowed: StaticServer;
let blocked: StaticServer;
let other: StaticServer;
let profile: string;

test.beforeAll(async () => {
	[allowed, blocked, other] = await Promise.all([
		serveStatic(build),
		serveStatic(build),
		serveStatic(build)
	]);
});
test.afterAll(() => Promise.all([allowed.close(), blocked.close(), other.close()]));
test.beforeEach(async () => {
	profile = await mkdtemp(join(tmpdir(), 'xcwds-camera-permission-'));
});
test.afterEach(() => rm(profile, { recursive: true, force: true }));

/** Firefox on `profile`, with the fake camera and its prompt on. */
function launch(): Promise<BrowserContext> {
	return firefox.launchPersistentContext(profile, {
		channel: 'moz-firefox',
		executablePath: process.env.FIREFOX_PATH || undefined,
		firefoxUserPrefs: { 'media.navigator.streams.fake': true }
	});
}

async function probe(context: BrowserContext, server: StaticServer) {
	const page = await context.newPage();
	await page.goto(server.url('/'));
	const result = await page.evaluate(probePermission, 3000);
	await page.close();
	return result;
}

const origin = (server: StaticServer) => new URL(server.url('/')).origin;

/** The profile's camera answers by site (`permission` 1 is Allow, 2 is Block). */
function stored(): Record<string, number> {
	const db = new DatabaseSync(join(profile, 'permissions.sqlite'));
	const rows = db
		.prepare("SELECT origin, permission FROM moz_perms WHERE type = 'camera'")
		.all() as { origin: string; permission: number }[];
	db.close();
	return Object.fromEntries(rows.map((row) => [row.origin, row.permission]));
}

test('Firefox keeps a remembered camera answer per site after a relaunch, as docs/camera.md says', async () => {
	test.setTimeout(90_000);
	// A first launch creates the profile, and a site Firefox has to ask gets no answer.
	let context = await launch();
	expect(await probe(context, other)).toEqual({ state: 'prompt', camera: 'no answer' });
	await context.close();
	expect(stored()).toEqual({});

	// Then the answers go in while Firefox is closed (expireType 0 is "never expires").
	const db = new DatabaseSync(join(profile, 'permissions.sqlite'));
	const insert = db.prepare(
		`INSERT INTO moz_perms (origin, type, permission, expireType, expireTime, modificationTime)
		 VALUES (?, 'camera', ?, 0, 0, ?)`
	);
	insert.run(origin(allowed), 1, Date.now());
	insert.run(origin(blocked), 2, Date.now());
	db.close();

	// Two relaunches: the answers hold, and Firefox keeps them in the profile.
	for (let launches = 0; launches < 2; launches++) {
		context = await launch();
		expect(await probe(context, allowed)).toEqual({ state: 'granted', camera: 'opened' });
		expect(await probe(context, blocked)).toEqual({ state: 'denied', camera: 'NotAllowedError' });
		expect(await probe(context, other)).toEqual({ state: 'prompt', camera: 'no answer' });
		await context.close();
		expect(stored()).toEqual({ [origin(allowed)]: 1, [origin(blocked)]: 2 });
	}
});
