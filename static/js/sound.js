/**
 * Game audio:
 *  - Background "Jingle Bells" (synthesised with Web Audio, so no audio file is needed)
 *    plays on every screen except while a question is open.
 *  - An optional per-question sound plays only while that question is open.
 * Browsers block audio until the user interacts with the page, so music starts on the first click or key press.
 */
(function () {
    'use strict';

    const MUSIC_KEY = 'xmas-music';
    const VOLUME = 0.16;
    const BEAT = 0.36; // seconds per beat

    const N = { C: 261.63, D: 293.66, E: 329.63, F: 349.23, G: 392.0 };
    const bar1 = [['E', 1], ['E', 1], ['E', 2], ['E', 1], ['E', 1], ['E', 2], ['E', 1], ['G', 1], ['C', 1.5], ['D', 0.5], ['E', 4]];
    const bar2 = [['F', 1], ['F', 1], ['F', 1.5], ['F', 0.5], ['F', 1], ['E', 1], ['E', 1], ['E', 0.5], ['E', 0.5], ['E', 1], ['D', 1], ['D', 1], ['E', 1], ['D', 2], ['G', 2]];
    const bar2End = [['F', 1], ['F', 1], ['F', 1.5], ['F', 0.5], ['F', 1], ['E', 1], ['E', 1], ['E', 0.5], ['E', 0.5], ['G', 1], ['G', 1], ['F', 1], ['D', 1], ['C', 4]];
    const TUNE = [...bar1, ...bar2, ...bar1, ...bar2End];

    let musicEnabled = localStorage.getItem(MUSIC_KEY) !== 'off';
    let questionOpen = false;
    let userInteracted = false;

    let ctx = null;
    let master = null;
    let nextNoteIdx = 0;
    let nextNoteTime = 0;
    let schedulerId = null;

    function ensureContext() {
        if (ctx) return;
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        ctx = new AC();
        master = ctx.createGain();
        master.gain.value = 0;
        master.connect(ctx.destination);
    }

    function playNote(freq, start, dur) {
        const end = start + dur * BEAT;
        [[1, 1], [2, 0.25]].forEach(([mult, level]) => {
            const osc = ctx.createOscillator();
            const env = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.value = freq * mult;
            env.gain.setValueAtTime(0, start);
            env.gain.linearRampToValueAtTime(level, start + 0.01);
            env.gain.exponentialRampToValueAtTime(0.001, end - 0.02);
            osc.connect(env).connect(master);
            osc.start(start);
            osc.stop(end);
        });
    }

    // Look-ahead scheduler: keeps ~1s of notes queued; pauses automatically while the context is suspended.
    function schedule() {
        while (nextNoteTime < ctx.currentTime + 1) {
            const [note, beats] = TUNE[nextNoteIdx];
            playNote(N[note], nextNoteTime, beats);
            nextNoteTime += beats * BEAT;
            nextNoteIdx++;
            if (nextNoteIdx >= TUNE.length) {
                nextNoteIdx = 0;
                nextNoteTime += BEAT * 2; // short pause before repeating
            }
        }
    }

    function shouldPlayMusic() {
        return musicEnabled && !questionOpen && userInteracted;
    }

    function updateMusic() {
        if (!userInteracted) return;
        ensureContext();
        if (!ctx) return;
        if (shouldPlayMusic()) {
            ctx.resume();
            if (schedulerId === null) {
                nextNoteIdx = 0;
                nextNoteTime = ctx.currentTime + 0.1;
                schedulerId = setInterval(schedule, 250);
            }
            master.gain.cancelScheduledValues(ctx.currentTime);
            master.gain.setTargetAtTime(VOLUME, ctx.currentTime, 0.15);
        } else {
            master.gain.cancelScheduledValues(ctx.currentTime);
            master.gain.setTargetAtTime(0, ctx.currentTime, 0.1);
            if (schedulerId !== null) {
                clearInterval(schedulerId);
                schedulerId = null;
            }
        }
    }

    // ── Controls ──────────────────────────────────────────
    function getControls() {
        let bar = document.querySelector('.xmas-controls');
        if (!bar) {
            bar = document.createElement('div');
            bar.className = 'xmas-controls';
            document.body.appendChild(bar);
        }
        return bar;
    }

    const toggle = document.createElement('button');
    toggle.className = 'xmas-toggle';
    toggle.type = 'button';
    toggle.title = 'Turn the background Jingle Bells on or off';
    function refreshToggle() {
        toggle.textContent = musicEnabled ? '\u266B Music: on' : '\u266B Music: off';
    }
    toggle.addEventListener('click', () => {
        musicEnabled = !musicEnabled;
        localStorage.setItem(MUSIC_KEY, musicEnabled ? 'on' : 'off');
        refreshToggle();
        userInteracted = true;
        updateMusic();
    });
    getControls().appendChild(toggle);
    refreshToggle();

    function onFirstInteraction() {
        if (userInteracted) return;
        userInteracted = true;
        updateMusic();
    }
    ['pointerdown', 'keydown'].forEach(evt => window.addEventListener(evt, onFirstInteraction, { once: false, passive: true }));

    // ── Per-question sound ────────────────────────────────
    let questionAudio = null;

    function resolveSrc(src) {
        src = src.trim();
        return /^(https?:|data:audio\/|\/)/i.test(src) ? src : '/sounds/' + encodeURI(src);
    }

    function stopQuestionSound() {
        if (questionAudio) {
            questionAudio.pause();
            questionAudio = null;
        }
    }

    function playQuestionSound(src) {
        stopQuestionSound();
        if (typeof src !== 'string' || !src.trim()) return;
        questionAudio = new Audio(resolveSrc(src));
        questionAudio.play().catch(() => { /* blocked or unavailable: stay silent */ });
    }

    function setQuestionOpen(open) {
        questionOpen = open;
        if (!open) stopQuestionSound();
        updateMusic();
    }

    window.GameAudio = { setQuestionOpen, playQuestionSound, stopQuestionSound };
})();
