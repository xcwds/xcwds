// The probes behind docs/camera.md's ✅ cells (#143), shared by the Chromium checks in
// camera-support.test.ts and camera-switch.test.ts and the Firefox ones in e2e-firefox/. Each
// runs in the page through `page.evaluate`, so it must not use anything from outside its own
// body.

/** What @xcwds/plugin-camera relies on, from the browser's (fake) camera. */
export async function probeCamera() {
	const size = (track: MediaStreamTrack) => {
		const { width, height } = track.getSettings();
		return `${width}x${height}`;
	};
	const plain = await navigator.mediaDevices.getUserMedia({ video: true });
	const track = plain.getVideoTracks()[0]!;
	const caps = track.getCapabilities() as MediaTrackCapabilities & Record<string, unknown>;
	const constrained = typeof track.applyConstraints === 'function';
	const plainSize = size(track);
	track.stop();

	const large = await navigator.mediaDevices.getUserMedia({
		video: { width: { ideal: 4096 }, height: { ideal: 4096 } }
	});
	const big = large.getVideoTracks()[0]!;
	const largest = size(big);
	const capture = 'ImageCapture' in window;
	let photo = '';
	let frame = 0;
	if (capture) {
		// Not in TypeScript's DOM types.
		type Capture = {
			getPhotoCapabilities(): Promise<unknown>;
			takePhoto(): Promise<Blob>;
			grabFrame(): Promise<ImageBitmap>;
		};
		const { ImageCapture } = window as unknown as {
			ImageCapture: new (track: MediaStreamTrack) => Capture;
		};
		const camera = new ImageCapture(big);
		await camera.getPhotoCapabilities();
		photo = (await camera.takePhoto()).type;
		frame = (await camera.grabFrame()).width;
	}
	big.stop();

	const canvas = document.createElement('canvas');
	canvas.width = canvas.height = 4;
	const blobType = (type: string) =>
		new Promise<string | undefined>((done) => canvas.toBlob((blob) => done(blob?.type), type));
	let oriented = true;
	try {
		await createImageBitmap(canvas, { imageOrientation: 'from-image' });
	} catch {
		oriented = false;
	}
	return {
		plainSize,
		largest,
		constrained,
		facing: caps.facingMode ?? [],
		// Pan, tilt and zoom: the controls the camera reports, in the docs' order.
		ptz: ['zoom', 'pan', 'tilt'].filter((control) => control in caps),
		torch: 'torch' in caps,
		focus: 'focusMode' in caps && 'exposureMode' in caps,
		capture,
		photo,
		frame,
		barcode: 'BarcodeDetector' in window,
		oriented,
		offscreen: typeof OffscreenCanvas === 'function',
		jpeg: await blobType('image/jpeg'),
		webp: await blobType('image/webp'),
		persist: await probePersist(),
		share: typeof navigator.share === 'function'
	};

	// What `navigator.storage.persist()` answers on a site the browser has never seen: granted or
	// refused, or `no answer` when it's still waiting after 3 seconds (a prompt the test can't see).
	// Declared inside probeCamera, which must not use anything from outside its own body.
	async function probePersist() {
		if (typeof navigator.storage?.persist !== 'function') return 'missing';
		const answer = await Promise.race([
			navigator.storage.persist().then((granted) => (granted ? 'granted' : 'refused')),
			new Promise<string>((done) => setTimeout(() => done('no answer'), 3000))
		]);
		const state = await navigator.permissions.query({ name: 'persistent-storage' }).then(
			(status) => status.state,
			() => 'unknown'
		);
		return `${answer}, ${state}`;
	}
}

/** What @xcwds/plugin-recorder relies on, from the browser's (fake) microphone (#150). */
export async function probeRecorder() {
	const stream = await navigator.mediaDevices.getUserMedia({
		audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false }
	});
	const track = stream.getAudioTracks()[0]!;
	const { echoCancellation, noiseSuppression, autoGainControl } = track.getSettings();
	const records = (type: string) => MediaRecorder.isTypeSupported(type);
	// Chunks every `timeslice`, joined into one file the page can play.
	const recorder = new MediaRecorder(stream, { mimeType: 'audio/webm;codecs=opus' });
	const chunks: Blob[] = [];
	recorder.ondataavailable = (event) => chunks.push(event.data);
	recorder.start(250);
	await new Promise((done) => setTimeout(done, 1200));
	await new Promise((done) => {
		recorder.onstop = done;
		recorder.stop();
	});
	track.stop();
	const audio = new Audio(URL.createObjectURL(new Blob(chunks, { type: recorder.mimeType })));
	const plays = await new Promise<boolean>((done) => {
		audio.onloadedmetadata = () => done(true);
		audio.onerror = () => done(false);
	});
	const canPlay = (type: string) => audio.canPlayType(type);
	return {
		processing: [echoCancellation, noiseSuppression, autoGainControl],
		webm: records('audio/webm;codecs=opus'),
		ogg: records('audio/ogg;codecs=opus'),
		mp4: records('audio/mp4'),
		chunks: chunks.length > 1,
		plays,
		playsWebm: canPlay('audio/webm; codecs="opus"'),
		playsOgg: canPlay('audio/ogg; codecs="opus"'),
		playsMp4Aac: canPlay('audio/mp4; codecs="mp4a.40.2"'),
		wakeLock: 'wakeLock' in navigator,
		locks: 'locks' in navigator,
		share: typeof navigator.share === 'function'
	};
}

/**
 * Whether a second camera opens without a new prompt: the first camera, then another one by
 * `deviceId`. Run it with the camera permission granted and no fake prompt UI, so a camera the
 * grant doesn't cover is refused rather than allowed (#143). Each result is `opened` or the
 * error's name.
 */
export async function probeSwitch() {
	let id = '';
	const open = async (video: MediaTrackConstraints | true) => {
		try {
			const stream = await navigator.mediaDevices.getUserMedia({ video });
			id = stream.getVideoTracks()[0]!.getSettings().deviceId ?? '';
			for (const track of stream.getTracks()) track.stop();
			return 'opened';
		} catch (e) {
			return (e as Error).name;
		}
	};
	const first = await open(true);
	const firstId = id;
	const cameras = (await navigator.mediaDevices.enumerateDevices()).filter(
		(d) => d.kind === 'videoinput'
	);
	const other = cameras.find((c) => c.deviceId && c.deviceId !== firstId)?.deviceId;
	const second = other ? await open({ deviceId: { exact: other } }) : 'no other camera';
	return {
		cameras: cameras.length,
		first,
		second,
		different: second === 'opened' && id !== firstId
	};
}

/**
 * Pan, tilt and zoom when the page asks for them (`pan`/`tilt`/`zoom: true`), and the camera's
 * pan-tilt-zoom permission. Chromium reports them only once the site has that permission, and then
 * to every stream, asked for or not; without it, even a camera that has them reports none.
 */
export async function probePtz() {
	let permission: string;
	try {
		const descriptor = { name: 'camera', panTiltZoom: true } as unknown as PermissionDescriptor;
		permission = (await navigator.permissions.query(descriptor)).state;
	} catch (e) {
		permission = (e as Error).name;
	}
	const video = { pan: true, tilt: true, zoom: true } as MediaTrackConstraints;
	const stream = await navigator.mediaDevices.getUserMedia({ video });
	const track = stream.getVideoTracks()[0]!;
	const caps = track.getCapabilities() as MediaTrackCapabilities & Record<string, unknown>;
	const controls = ['zoom', 'pan', 'tilt'].filter((control) => control in caps);
	track.stop();
	return { permission, controls };
}

/**
 * The site's camera permission, then whether the camera opens. A headless Chromium refuses a
 * camera it would have to ask for, so `opened` means the site already had a grant. A headless
 * Firefox shows a prompt no one can answer instead, so after `wait` milliseconds `camera` is
 * `no answer` (pass `wait` there; Chromium never needs it).
 */
export async function probePermission(wait?: number) {
	const state = (await navigator.permissions.query({ name: 'camera' as PermissionName })).state;
	const open = navigator.mediaDevices.getUserMedia({ video: true }).then(
		(stream) => {
			for (const track of stream.getTracks()) track.stop();
			return 'opened';
		},
		(e: Error) => e.name
	);
	const timeout =
		wait === undefined
			? []
			: [new Promise<string>((done) => setTimeout(() => done('no answer'), wait))];
	const camera = await Promise.race([open, ...timeout]);
	return { state, camera };
}

type Watch = { log: string[]; frames: number; chunks: number; tracks: MediaStreamTrack[] };

/**
 * Starts the camera and the microphone and keeps count while the page is hidden (#143): video
 * frames shown, recorder chunks with data, and each visibility change and track `mute`, `unmute`
 * or `ended`. Read the counts with `readWatch`.
 */
export async function startWatch() {
	const watch: Watch = { log: [], frames: 0, chunks: 0, tracks: [] };
	(window as unknown as { watch: Watch }).watch = watch;
	document.addEventListener('visibilitychange', () => watch.log.push(document.visibilityState));
	const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
	watch.tracks = stream.getTracks();
	for (const track of watch.tracks) {
		for (const type of ['mute', 'unmute', 'ended']) {
			track.addEventListener(type, () => watch.log.push(`${track.kind} ${type}`));
		}
	}
	const video = document.createElement('video');
	video.muted = true;
	video.srcObject = new MediaStream(stream.getVideoTracks());
	document.body.append(video);
	await video.play();
	const frame = () => {
		watch.frames++;
		video.requestVideoFrameCallback(frame);
	};
	video.requestVideoFrameCallback(frame);
	const recorder = new MediaRecorder(new MediaStream(stream.getAudioTracks()));
	recorder.ondataavailable = (e) => {
		if (e.data.size) watch.chunks++;
	};
	recorder.start(250);
	return document.visibilityState;
}

/**
 * The frames the camera's track has delivered to the page, from Chromium's `MediaStreamTrack.stats`
 * (`null` where a browser has none). Unlike `startWatch`'s count of frames shown, it keeps going
 * while nothing on the page is painted.
 */
export function deliveredFrames(): number | null {
	const watch = (window as unknown as { watch: Watch }).watch;
	const video = watch.tracks.find((t) => t.kind === 'video') as
		(MediaStreamTrack & { stats?: { deliveredFrames: number } }) | undefined;
	return video?.stats?.deliveredFrames ?? null;
}

/**
 * The counts `startWatch` keeps, and each track's state, sorted: the order of `getTracks()` is up
 * to the browser.
 */
export function readWatch() {
	const watch = (window as unknown as { watch: Watch }).watch;
	return {
		visibility: document.visibilityState,
		frames: watch.frames,
		chunks: watch.chunks,
		tracks: watch.tracks.map((t) => `${t.kind} ${t.readyState}${t.muted ? ' muted' : ''}`).sort(),
		log: [...watch.log]
	};
}
