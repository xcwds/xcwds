import { createBlobs, memoryBlobs } from '@xcwds/core';
import { describe, expect, it, vi } from 'vitest';
import {
	DEFAULT_TIMESLICE,
	MESSAGES,
	audioConstraints,
	onAndroid,
	createRecorder,
	type MediaRecorderLike,
	type RecorderEnv
} from './recorder.js';
import { createRecordings } from './recordings.js';

const TYPE = 'audio/webm;codecs=opus';

class FakeTrack {
	stopped = false;
	muted = false;
	onended: (() => void) | null = null;
	onmute: (() => void) | null = null;
	stop() {
		this.stopped = true;
	}
	/** As Safari does when the page is hidden: the track stays live but captures nothing. */
	mute() {
		this.muted = true;
		this.onmute?.();
	}
}

class FakeStream {
	track = new FakeTrack();
	getTracks() {
		return [this.track];
	}
	getAudioTracks() {
		return [this.track];
	}
}

/** Records nothing on its own: tests feed it with `say`. */
class FakeRecorder implements MediaRecorderLike {
	static last: FakeRecorder | null = null;
	static supported = [TYPE];
	static isTypeSupported(type: string) {
		return FakeRecorder.supported.includes(type);
	}
	state: 'inactive' | 'recording' | 'paused' = 'inactive';
	timeslice: number | undefined;
	mimeType: string;
	ondataavailable: ((event: { data: Blob }) => void) | null = null;
	onstop: (() => void) | null = null;
	onerror: ((event: unknown) => void) | null = null;
	/** What's been said since the last chunk. */
	pending = '';
	constructor(
		public stream: FakeStream,
		options?: { mimeType?: string }
	) {
		this.mimeType = options?.mimeType ?? 'audio/mp4';
		FakeRecorder.last = this;
	}
	start(timeslice?: number) {
		this.timeslice = timeslice;
		this.state = 'recording';
	}
	pause() {
		this.state = 'paused';
	}
	resume() {
		this.state = 'recording';
	}
	stop() {
		this.state = 'inactive';
		// As browsers do: the last chunk, then `stop`, asynchronously.
		queueMicrotask(() => {
			this.flush();
			this.onstop?.();
		});
	}
	say(words: string) {
		if (this.state === 'recording') this.pending += words;
	}
	/** A timeslice passed. */
	flush() {
		const data = new Blob([this.pending], { type: this.mimeType });
		this.pending = '';
		this.ondataavailable?.({ data });
	}
}

function setup(env: Partial<RecorderEnv> = {}) {
	const blobs = createBlobs({ backend: memoryBlobs() });
	const recordings = createRecordings(blobs.scope('recorder'), {}, { locks: null });
	let clock = 1000;
	let hidden = false;
	const stream = new FakeStream();
	const getUserMedia = vi.fn(async () => stream as unknown as MediaStream);
	const recorder = createRecorder(
		recordings,
		{},
		{
			media: { getUserMedia },
			MediaRecorder: FakeRecorder as never,
			AudioContext: null,
			secure: true,
			now: () => clock,
			hidden: () => hidden,
			...env
		}
	);
	return {
		recordings,
		recorder,
		stream,
		getUserMedia,
		tick: (ms: number) => (clock += ms),
		hide: () => (hidden = true),
		media: () => FakeRecorder.last!
	};
}

const text = async (blob: Blob) => new TextDecoder().decode(await blob.arrayBuffer());
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('the recorder', () => {
	it('records in chunks, pauses, and saves one recording on stop', async () => {
		const s = setup();
		expect(await s.recorder.start()).toBe('recording');
		expect(s.getUserMedia).toHaveBeenCalledWith({ audio: true });
		const media = s.media();
		expect(media.mimeType).toBe(TYPE);
		expect(media.timeslice).toBe(DEFAULT_TIMESLICE);
		expect(s.recorder.busy).toBe(true);

		media.say('Buy eggs, ');
		s.tick(3000);
		media.flush();
		expect(s.recorder.elapsed()).toBe(3000);
		s.recorder.pause();
		expect(s.recorder.state).toBe('paused');
		media.say('(not this) ');
		s.tick(10_000);
		expect(s.recorder.elapsed()).toBe(3000);
		s.recorder.resume();
		media.say('milk and bread.');
		s.tick(2000);

		const result = await s.recorder.stop('Groceries');
		expect(result?.ok).toBe(true);
		expect(s.recorder.state).toBe('idle');
		expect(s.recorder.busy).toBe(false);
		expect(s.stream.track.stopped).toBe(true);
		const [saved] = await s.recordings.list();
		expect(saved).toMatchObject({
			name: 'Groceries',
			duration: 5000,
			recordedAt: 1000,
			type: TYPE
		});
		expect(await text((await s.recordings.get(saved!.id))!.blob)).toBe('Buy eggs, milk and bread.');
	});

	it('asks for the voice processing options given, and the default otherwise', () => {
		expect(audioConstraints({})).toEqual({ audio: true });
		expect(audioConstraints({ noiseSuppression: false, echoCancellation: true })).toEqual({
			audio: { noiseSuppression: false, echoCancellation: true }
		});
	});

	it('lets the browser pick a format when it supports none of ours', async () => {
		FakeRecorder.supported = [];
		try {
			const s = setup();
			await s.recorder.start();
			s.media().say('hello');
			const result = await s.recorder.stop();
			expect(result?.ok).toBe(true);
			expect((await s.recordings.list())[0]?.type).toBe('audio/mp4');
		} finally {
			FakeRecorder.supported = [TYPE];
		}
	});

	it('throws a discarded recording away', async () => {
		const s = setup();
		await s.recorder.start();
		s.media().say('never mind');
		s.media().flush();
		await s.recorder.discard();
		expect(s.recorder.state).toBe('idle');
		expect(await s.recordings.list()).toEqual([]);
		expect(s.stream.track.stopped).toBe(true);
	});

	describe('when the microphone goes away', () => {
		it('saves what was recorded and says why', async () => {
			const s = setup();
			await s.recorder.start();
			s.media().say('half a thought');
			s.stream.track.onended?.();
			await settle();
			await settle();
			expect(s.recorder.state).toBe('idle');
			expect(s.recorder.notice).toBe(MESSAGES.ended);
			expect(await text((await s.recordings.get((await s.recordings.list())[0]!.id))!.blob)).toBe(
				'half a thought'
			);
			// The next recording clears it.
			await s.recorder.start();
			expect(s.recorder.notice).toBe('');
		});

		it("says the browser stops it in the background, where that's what happened", async () => {
			const s = setup();
			await s.recorder.start();
			s.media().say('walking');
			s.hide();
			s.stream.track.onended?.();
			await settle();
			await settle();
			expect(s.recorder.notice).toBe(MESSAGES.background);
			expect(await s.recordings.list()).toHaveLength(1);
		});

		it('treats a mute as the microphone going away (Safari mutes a hidden page)', async () => {
			const s = setup();
			await s.recorder.start();
			s.media().say('on the way');
			s.hide();
			s.stream.track.mute();
			await settle();
			await settle();
			expect(s.recorder.state).toBe('idle');
			expect(s.recorder.notice).toBe(MESSAGES.background);
			expect(s.stream.track.stopped).toBe(true);
			expect(await text((await s.recordings.get((await s.recordings.list())[0]!.id))!.blob)).toBe(
				'on the way'
			);
		});

		it('says the microphone was turned off when muted with the page shown', async () => {
			const s = setup();
			await s.recorder.start();
			s.media().say('hold on');
			s.stream.track.mute();
			await settle();
			await settle();
			expect(s.recorder.notice).toBe(MESSAGES.ended);
			expect(await s.recordings.list()).toHaveLength(1);
		});

		it('keeps a paused take through a mute, and saves it instead of resuming into silence', async () => {
			const s = setup();
			await s.recorder.start();
			s.media().say('first half');
			s.recorder.pause();
			s.stream.track.mute();
			await settle();
			expect(s.recorder.state).toBe('paused');
			expect(s.recorder.notice).toBe('');
			s.recorder.resume();
			await settle();
			await settle();
			expect(s.recorder.state).toBe('idle');
			expect(s.recorder.notice).toBe(MESSAGES.ended);
			expect(await s.recordings.list()).toHaveLength(1);
		});

		it('resumes a paused take once the microphone is unmuted', async () => {
			const s = setup();
			await s.recorder.start();
			s.recorder.pause();
			s.stream.track.mute();
			s.stream.track.muted = false;
			s.recorder.resume();
			expect(s.recorder.state).toBe('recording');
		});

		it('stops at once when the microphone is muted as it starts', async () => {
			const s = setup();
			s.stream.track.muted = true;
			s.hide();
			await s.recorder.start();
			await settle();
			await settle();
			expect(s.recorder.state).toBe('idle');
			expect(s.recorder.notice).toBe(MESSAGES.background);
			expect(s.stream.track.stopped).toBe(true);
		});

		describe('where the system silences a hidden page without telling the track (#387)', () => {
			/** A browser on Android: the page's visibility, and the listeners told when it changes. */
			function android(silent = true) {
				let hidden = false;
				const listeners = new Set<() => void>();
				const s = setup({
					hidden: () => hidden,
					silentWhenHidden: () => silent,
					onVisibility: (listener) => {
						listeners.add(listener);
						return () => listeners.delete(listener);
					}
				});
				const set = (value: boolean) => {
					hidden = value;
					for (const l of [...listeners]) l();
				};
				return { ...s, listeners, hide: () => set(true), show: () => set(false) };
			}

			it('stops and saves the take when the page is hidden', async () => {
				const s = android();
				await s.recorder.start();
				s.media().say('before the switch');
				s.hide();
				await settle();
				await settle();
				expect(s.recorder.state).toBe('idle');
				expect(s.recorder.notice).toBe(MESSAGES.background);
				expect(s.stream.track.stopped).toBe(true);
				expect(s.listeners.size).toBe(0);
				expect(await text((await s.recordings.get((await s.recordings.list())[0]!.id))!.blob)).toBe(
					'before the switch'
				);
			});

			it('keeps a paused take through a hidden page, and resumes it once shown', async () => {
				const s = android();
				await s.recorder.start();
				s.recorder.pause();
				s.hide();
				s.show();
				expect(s.recorder.state).toBe('paused');
				s.recorder.resume();
				expect(s.recorder.state).toBe('recording');
				expect(s.recorder.notice).toBe('');
			});

			it('stops at once when the page is hidden as recording starts', async () => {
				const s = android();
				s.hide();
				expect(await s.recorder.start()).toBe('idle');
				await settle();
				await settle();
				expect(s.recorder.notice).toBe(MESSAGES.background);
				expect(s.listeners.size).toBe(0);
			});

			it('stops listening when the take is stopped', async () => {
				const s = android();
				await s.recorder.start();
				expect(s.listeners.size).toBe(1);
				await s.recorder.stop();
				expect(s.listeners.size).toBe(0);
			});

			it('keeps recording through a hidden page in other browsers', async () => {
				const s = android(false);
				await s.recorder.start();
				s.hide();
				await settle();
				expect(s.recorder.state).toBe('recording');
				expect(s.listeners.size).toBe(0);
			});
		});

		it('saves what was recorded when the recorder fails', async () => {
			const s = setup();
			await s.recorder.start();
			s.media().say('so far');
			s.media().onerror?.(new Error('boom'));
			await settle();
			await settle();
			expect(s.recorder.notice).toBe(MESSAGES.broke);
			expect(await s.recordings.list()).toHaveLength(1);
		});
	});

	it('says why when something else stops it', async () => {
		const s = setup();
		expect(await s.recorder.interrupt(MESSAGES.locked)).toBeUndefined();
		expect(s.recorder.notice).toBe('');
		await s.recorder.start();
		s.media().say('cut short');
		const result = await s.recorder.interrupt(MESSAGES.locked);
		expect(result?.ok).toBe(true);
		expect(s.recorder.state).toBe('idle');
		expect(s.recorder.notice).toBe(MESSAGES.locked);
		expect(await s.recordings.list()).toHaveLength(1);
	});

	it('tells browsers on Android from other browsers (#387, #390)', () => {
		const chrome =
			'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36';
		expect(onAndroid({ userAgent: chrome })).toBe(true);
		expect(onAndroid({ userAgent: chrome, userAgentData: { platform: 'Android' } })).toBe(true);
		// "Desktop site" in Chrome for Android: the page asked for a computer's layout.
		expect(onAndroid({ userAgent: chrome, userAgentData: { platform: 'Linux' } })).toBe(false);
		// Firefox for Android has no `userAgentData`, and its user-agent string names no Chrome.
		expect(
			onAndroid({
				userAgent: 'Mozilla/5.0 (Android 14; Mobile; rv:146.0) Gecko/146.0 Firefox/146.0'
			})
		).toBe(true);
		// Firefox for Android on a tablet.
		expect(
			onAndroid({
				userAgent: 'Mozilla/5.0 (Android 14; Tablet; rv:146.0) Gecko/146.0 Firefox/146.0'
			})
		).toBe(true);
		// "Desktop site" in Firefox for Android describes Linux, as on a computer.
		expect(
			onAndroid({
				userAgent: 'Mozilla/5.0 (X11; Linux x86_64; rv:146.0) Gecko/20100101 Firefox/146.0'
			})
		).toBe(false);
		expect(
			onAndroid({
				userAgent:
					'Mozilla/5.0 (iPhone; CPU iPhone OS 18_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/143.0 Mobile/15E148 Safari/604.1'
			})
		).toBe(false);
		expect(
			onAndroid({
				userAgent:
					'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36',
				userAgentData: { platform: 'Linux' }
			})
		).toBe(false);
		expect(onAndroid({ userAgent: 'Node.js/22' })).toBe(false);
		expect(onAndroid(undefined)).toBe(false);
	});

	describe("can't start", () => {
		it('on an insecure page or without the APIs', async () => {
			expect(await setup({ secure: false }).recorder.start()).toBe('unavailable');
			const none = setup({ MediaRecorder: undefined as never, media: {} as never });
			// Fall back to the real globals, which Node lacks.
			expect(await none.recorder.start()).toBe('unavailable');
			expect(none.recorder.error).toBe(MESSAGES.unsupported);
		});

		it('when the microphone is refused, missing or busy', async () => {
			const cases: [string, string, string][] = [
				['NotAllowedError', 'denied', MESSAGES.denied],
				['NotFoundError', 'unavailable', MESSAGES.notFound],
				['NotReadableError', 'error', MESSAGES.busy],
				['TypeError', 'error', MESSAGES.failed]
			];
			for (const [name, state, message] of cases) {
				const s = setup({
					media: {
						getUserMedia: async () => {
							throw Object.assign(new Error(name), { name });
						}
					}
				});
				expect(await s.recorder.start()).toBe(state);
				expect(s.recorder.error).toBe(message);
			}
		});

		it('and lets go of a microphone granted after it was stopped', async () => {
			let grant!: (stream: MediaStream) => void;
			const stream = new FakeStream();
			const s = setup({
				media: { getUserMedia: () => new Promise<MediaStream>((r) => (grant = r)) }
			});
			const starting = s.recorder.start();
			expect(s.recorder.state).toBe('asking');
			expect(await s.recorder.stop()).toBeUndefined();
			grant(stream as unknown as MediaStream);
			expect(await starting).toBe('idle');
			expect(stream.track.stopped).toBe(true);
		});
	});

	it('reports a level from the analyser while recording', async () => {
		class FakeAudio {
			closed = false;
			createMediaStreamSource() {
				return { connect: () => undefined };
			}
			createAnalyser() {
				return {
					fftSize: 0,
					getFloatTimeDomainData(array: Float32Array) {
						array.fill(0.1);
					}
				};
			}
			async close() {
				this.closed = true;
			}
		}
		const s = setup({ AudioContext: FakeAudio as never });
		expect(s.recorder.level()).toBe(0);
		await s.recorder.start();
		// 0.1 is -20 dB.
		expect(s.recorder.level()).toBeCloseTo(2 / 3);
		s.recorder.pause();
		expect(s.recorder.level()).toBe(0);
	});

	it('tells listeners about each change', async () => {
		const s = setup();
		const seen: string[] = [];
		const stop = s.recorder.onChange(() => seen.push(s.recorder.state));
		await s.recorder.start();
		s.recorder.pause();
		s.recorder.resume();
		await s.recorder.stop();
		stop();
		await s.recorder.start();
		expect(seen).toEqual(['asking', 'recording', 'paused', 'recording', 'idle', 'idle']);
	});
});
