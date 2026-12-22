const { useEffect: effect, useRef: ref, useState: state } = React;
function readLocal(key, def) { try {
    return JSON.parse(localStorage.getItem(key)) ?? def;
}
catch {
    return def;
} }
function saveLocal(key, v) { try {
    localStorage.setItem(key, JSON.stringify(v));
}
catch { } }
const abc = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split(''), digits = '0123456789'.split('');
const quick = ['Hello', 'I love you', 'Thumbs up', 'Peace'];
const prompts = ['Hello, how are you?', 'Thank you', 'My name is Dhyey', 'I am learning sign language'];
const paths = {
    arrow: 'M4 12h16m-6-6 6 6-6 6', swap: 'M3 8h17l-4-4M21 16H4l4 4',
    close: 'M6 6l12 12M6 18 18 6', check: 'm4 12 5 5L20 6', reset: 'M3 12a9 9 0 1 0 3-6.7L3 8m0-5v5h5',
    play: 'M6 4v16l14-8z', pause: 'M8 5v14m8-14v14', next: 'M5 5v14l11-7zM19 5v14', prev: 'M19 5v14L8 12zM5 5v14',
    cam: 'M5 5h9q2 0 2 2v10q0 2-2 2H5q-2 0-2-2V7q0-2 2-2zM16 10l6-4v12l-6-4',
    audio: 'M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8M19 5q7 7 0 14',
    mic: 'M9 5a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0zM5 11a7 7 0 0 0 14 0M12 18v4m-4 0h8',
    book: 'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
    target: 'M12 2a10 10 0 1 1 0 20 10 10 0 1 1 0-20m0 5a5 5 0 1 1 0 10 5 5 0 0 1 0-10m0 5h.01',
    info: 'M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20M12 11v5m0-9v.3',
    search: 'M10 3a7 7 0 1 0 0 14 7 7 0 0 0 0-14m5 12 6 6',
    copy: 'M9 9h12v12H9zM5 15H3V3h12v2', back: 'M21 5H9L2 12l7 7h12ZM12 9l5 6m-5 0 5-6',
    text: 'M4 7V4h16v3M12 4v16m-4 0h8',
    hand: 'M8 13V5a1.5 1.5 0 0 1 3 0v6-8a1.5 1.5 0 0 1 3 0v8-6a1.5 1.5 0 0 1 3 0v7-4a1.5 1.5 0 1 1 3 0v7a7 7 0 0 1-12 5l-5-7q0-3 3-2l2 2z',
    expand: 'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6'
};
function I({ n, size = 18 }) { return React.createElement("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: ['play', 'prev', 'next'].includes(n) ? 'currentColor' : 'none', stroke: "currentColor", strokeWidth: "1.9", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true" },
    React.createElement("path", { d: paths[n] })); }
function Icon({ n, label, ...props }) { return React.createElement("button", { type: "button", className: "icon", title: label, "aria-label": label, ...props },
    React.createElement(I, { n: n })); }
function Row({ items, active, set }) { return React.createElement("div", { className: "choices" }, items.map(m => React.createElement("button", { key: m, "aria-pressed": active === m, onClick: () => set(m) }, m))); }
function Bar({ value }) { return React.createElement("div", { className: "meter" },
    React.createElement("div", { style: { width: clamp(value) * 100 + '%' } })); }
function Sign({ token, small = false }) { return abc.includes(token) ? React.createElement("img", { className: small ? 'tiny' : 'diagram', src: '/hands/' + token + 'hand.svg', alt: 'Handshape for ' + token }) : React.createElement("span", { className: "numeral" }, token); }
function Player({ items, auto = false, quiz = false, onFinish }) {
    const v = ref(null), [i, go] = state(0), [playing, play] = state(false), [speed, rate] = state(1), [ratio, progress] = state(0), [error, fail] = state('');
    const want = ref(auto), ended = ref(false), tabs = ref(null), clip = items[i];
    function start() { want.current = true; ended.current = false; v.current?.play().catch(e => { if (e.name !== 'AbortError') {
        play(false);
        fail('Select play to start this clip.');
    } }); }
    function move(n, run = true) {
        want.current = run;
        ended.current = false;
        if (n === i) {
            v.current.currentTime = 0;
            if (run)
                start();
        }
        else
            go(n);
    }
    function toggle() {
        if (playing) {
            want.current = false;
            v.current.pause();
            return;
        }
        if (ended.current) {
            move(0);
            return;
        }
        start();
    }
    effect(() => {
        const el = v.current;
        fail('');
        progress(0);
        play(false);
        el.playbackRate = speed;
        if (want.current)
            start();
        if (tabs.current) {
            const item = tabs.current.children[i];
            tabs.current.scrollLeft = Math.max(0, item.offsetLeft - tabs.current.clientWidth / 2 + item.clientWidth / 2);
        }
    }, [i]);
    return React.createElement("div", { className: "player" },
        React.createElement("div", { className: "movie" },
            React.createElement("video", { ref: v, key: clip, src: '/clips/' + encodeURIComponent(clip) + '.mp4', muted: true, playsInline: true, preload: "auto", onClick: toggle, "aria-label": quiz ? 'Quiz video' : 'Sign for ' + clip, onLoadedMetadata: e => { const el = e.currentTarget; el.playbackRate = speed; if (!want.current && el.duration)
                    el.currentTime = el.duration * .77; }, onTimeUpdate: e => progress(e.target.currentTime / e.target.duration || 0), onPlaying: () => { play(true); fail(''); }, onPause: () => play(false), onError: () => fail('This video could not be decoded. Open HandSpeak in Chrome or Edge.'), onEnded: () => { if (i + 1 < items.length)
                    move(i + 1);
                else {
                    ended.current = true;
                    want.current = false;
                    play(false);
                    onFinish?.();
                } } }),
            React.createElement("div", { className: "badge" },
                React.createElement("span", null),
                quiz ? 'Watch closely' : clip),
            React.createElement("button", { className: "expand", title: "Full screen", "aria-label": "Full screen", onClick: () => v.current.requestFullscreen?.().catch(() => { }) },
                React.createElement(I, { n: "expand" })),
            !playing && !error && React.createElement("button", { className: "floatplay", "aria-label": "Play video", onClick: toggle },
                React.createElement(I, { n: "play", size: 21 })),
            error && React.createElement("div", { className: "videoError" }, error)),
        React.createElement("div", { className: "controls" },
            React.createElement(Icon, { label: "Previous sign", n: "prev", disabled: !i, onClick: () => move(i - 1) }),
            React.createElement(Icon, { label: playing ? 'Pause' : 'Play', n: playing ? 'pause' : 'play', onClick: toggle }),
            React.createElement(Icon, { label: "Next sign", n: "next", disabled: i + 1 === items.length, onClick: () => move(i + 1) }),
            React.createElement(Bar, { value: (i + ratio) / items.length }),
            React.createElement("b", null,
                i + 1,
                " / ",
                items.length),
            React.createElement("select", { "aria-label": "Playback speed", value: speed, onChange: e => { rate(+e.target.value); v.current.playbackRate = +e.target.value; } }, [.5, .75, 1, 1.25, 1.5].map(s => React.createElement("option", { value: s, key: s },
                s,
                "\u00D7")))),
        !quiz && items.length > 1 && React.createElement("div", { className: "timeline", ref: tabs }, items.map((w, j) => React.createElement("button", { key: j, className: i === j ? 'selected' : '', onClick: () => move(j) }, w))));
}
function TypePanel({ cfg, initial }) {
    const [input, set] = state(initial || prompts[0]), [literal, spell] = state(false), [cloud, useCloud] = state(false);
    const [output, show] = state({ clips: ['Hello', 'How', 'You'], auto: false, id: 0, skipped: ['are'], spelled: [] });
    const [error, fail] = state(''), [mic, recording] = state(false), [busy, wait] = state(false);
    const end = ref(null), seq = ref(0), mounted = ref(true);
    async function translate(s = input, all = literal, auto = true) {
        const id = ++seq.current;
        wait(true);
        fail('');
        try {
            const res = await requestJSON('translate', { text: s, literal: all });
            if (id === seq.current)
                show({ ...res, auto, id });
        }
        catch (e) {
            fail(e.message);
        }
        finally {
            wait(false);
        }
    }
    effect(() => { if (initial)
        translate(initial, false, true); return () => { mounted.current = false; end.current?.(true); }; }, []);
    async function dictation() {
        if (mic) {
            end.current?.(false);
            recording(false);
            return;
        }
        fail('');
        function done(s) { if (!mounted.current)
            return; recording(false); set(s.slice(0, 200)); translate(s.slice(0, 200)); }
        const stopError = s => { recording(false); fail(s); };
        try {
            if (cloud) {
                recording(true);
                const stop = await cloudRecord(done, stopError);
                if (!mounted.current) {
                    stop(true);
                    return;
                }
                end.current = stop;
                return;
            }
            const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
            if (!Rec)
                throw Error('Use Chrome for browser dictation, or type your message.');
            const rec = new Rec();
            rec.lang = 'en-IN';
            rec.maxAlternatives = 1;
            rec.onresult = e => done(e.results[0][0].transcript);
            rec.onerror = e => { if (e.error !== 'aborted')
                stopError('Dictation stopped (' + e.error + '). Check microphone permission and internet, or type instead.'); };
            rec.onend = () => recording(false);
            end.current = cancel => cancel ? rec.abort() : rec.stop();
            rec.start();
            recording(true);
        }
        catch (e) {
            stopError(e.message);
        }
    }
    return React.createElement(React.Fragment, null,
        React.createElement("div", { className: "workspace" },
            React.createElement("div", { className: "pane input" },
                React.createElement("div", { className: "line" },
                    React.createElement("h2", null,
                        React.createElement(I, { n: "text" }),
                        " English"),
                    React.createElement(Icon, { n: "close", label: "Clear text", onClick: () => { seq.current++; set(''); show(null); fail(''); } })),
                React.createElement("textarea", { "aria-label": "English message", maxLength: 200, rows: 3, placeholder: "Type something to sign\u2026", value: input, onChange: e => set(e.target.value), onKeyDown: e => { if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        translate();
                    } } }),
                React.createElement("div", { className: "line small" },
                    React.createElement("label", { className: "switch" },
                        React.createElement("input", { type: "checkbox", checked: literal, onChange: e => { spell(e.target.checked); if (input)
                                translate(input, e.target.checked, false); } }),
                        "Fingerspell only"),
                    React.createElement("span", null,
                        input.length,
                        " / 200")),
                React.createElement("div", { className: "line actions" },
                    React.createElement("button", { className: 'secondary ' + (mic ? 'recording' : ''), onClick: dictation },
                        React.createElement(I, { n: "mic" }),
                        mic ? 'Stop' : 'Dictate'),
                    React.createElement("button", { className: "primary", disabled: !input.trim() || busy || mic, onClick: () => translate() },
                        "Show signs ",
                        React.createElement(I, { n: "arrow" }))),
                cfg.cloud && React.createElement("label", { className: "small" },
                    React.createElement("input", { type: "checkbox", disabled: mic, checked: cloud, onChange: e => useCloud(e.target.checked) }),
                    " Use Google Cloud Speech"),
                React.createElement("div", { className: "small privacy" }, mic ? 'Listening… Speak in English.' : cloud ? 'Dictation sends audio to Google Cloud.' : 'Your browser may process dictation online.'),
                error && React.createElement("div", { className: "warn", role: "alert" }, error),
                React.createElement("div", { className: "examples" },
                    React.createElement("h3", null, "Try a phrase"),
                    React.createElement("div", { className: "choices" }, prompts.map(w => React.createElement("button", { key: w, onClick: () => { set(w); translate(w); } }, w))))),
            React.createElement("div", { className: "pane output" },
                React.createElement("div", { className: "line" },
                    React.createElement("h2", null,
                        React.createElement(I, { n: "hand" }),
                        " Sign playback"),
                    React.createElement("span", { className: "small" }, output ? output.clips.length + (output.clips.length === 1 ? ' clip' : ' clips') : '')),
                output ? React.createElement(Player, { key: output.id, items: output.clips, auto: output.auto }) : React.createElement("div", { className: "movie" },
                    React.createElement("div", { className: "idle" },
                        React.createElement(I, { n: "hand", size: 42 }),
                        "Type a message to see the signs.")),
                output?.spelled.length > 0 && React.createElement("p", { className: "note" },
                    "Fingerspelled \u00B7 ",
                    Array.from(new Set(output.spelled)).join(', ')),
                output?.skipped.length > 0 && React.createElement("p", { className: "note" },
                    "Omitted in this sequence \u00B7 ",
                    output.skipped.join(', ')))),
        React.createElement("div", { className: "footnote" },
            React.createElement(I, { n: "info" }),
            "HandSpeak plays matching clips and spells unknown words letter by letter. Sign grammar can differ from English word order."));
}
function Cam({ cfg, mode, onMatch = () => { }, target = '', reset = 0 }) {
    const [running, run] = state(false), [event, update] = state({}), [err, fail] = state(''), [label, setLabel] = state(''), [msg, note] = state('');
    const video = ref(null), canvas = ref(null), store = ref(null), handler = ref(onMatch);
    handler.current = onMatch;
    if (!store.current)
        store.current = new Personal();
    const personal = store.current;
    effect(() => { fail(''); note(''); update({}); }, [mode]);
    effect(() => {
        if (!running)
            return;
        let ended = false, stream;
        const stop = () => { ended = true; stream?.getTracks().forEach(t => t.stop()); if (video.current)
            video.current.srcObject = null; };
        const halt = () => { stop(); run(false); };
        window.addEventListener('pagehide', halt);
        fail('');
        update({ tip: 'Starting camera…' });
        personal.bg = null;
        runCamera(video.current, canvas.current, cfg, mode, personal, data => {
            if (ended)
                return;
            update(data);
            if (data.accept)
                handler.current(data.label);
        }, () => ended, s => { stream = s; }).catch(e => {
            if (ended)
                return;
            stop();
            run(false);
            fail(({ NotAllowedError: 'Camera access denied. Allow the camera in your browser and Windows settings.', NotFoundError: 'No camera available. Connect a webcam and retry.', NotReadableError: 'Camera busy. Close other camera apps and retry.' })[e.name] || e.message);
        });
        return () => { window.removeEventListener('pagehide', halt); stop(); };
    }, [running, mode, reset]);
    const custom = mode === 'Personal signs';
    const recognized = running && event.label;
    return React.createElement("div", { className: "campanel" },
        React.createElement("div", { className: 'camera ' + (running && event.live ? 'live' : '') },
            React.createElement("video", { ref: video, autoPlay: true, playsInline: true, muted: true }),
            React.createElement("canvas", { ref: canvas }),
            (!running || !event.live) && React.createElement("div", { className: "idle" },
                React.createElement("div", { className: "guide" },
                    React.createElement(Sign, { token: abc.includes(target) ? target : 'L' })),
                React.createElement("b", null, running ? event.tip : 'Camera off'),
                React.createElement("span", null, running ? 'Please wait…' : 'Keep one hand in view, in good light.')),
            running && event.live && React.createElement(React.Fragment, null,
                React.createElement("div", { className: "badge" },
                    React.createElement("span", null),
                    "Live"),
                recognized && React.createElement("div", { className: "prediction" }, event.label))),
        React.createElement("div", { className: "line cameractl" },
            React.createElement("button", { className: running ? 'secondary' : 'primary', onClick: () => { note(''); run(!running); } },
                React.createElement(I, { n: "cam" }),
                running ? 'Stop camera' : err ? 'Retry camera' : 'Start camera'),
            React.createElement("span", { className: "small" }, running && event.live ? (event.group ? 'CNN group · ' + event.group : 'Tracking locally') : 'Video stays on device')),
        running && event.live && React.createElement(React.Fragment, null,
            React.createElement(Bar, { value: event.progress }),
            React.createElement("p", { className: "note", role: "status" }, recognized && target && recognized !== target ? 'Saw ' + recognized + '. ' + chart[target] : event.tip)),
        err && React.createElement("p", { className: "warn", role: "alert" }, err),
        custom && React.createElement("div", { className: "teach" },
            React.createElement("p", null, "Use a plain background. Set it with an empty box, then hold one hand inside. Teach two or three examples of each pose."),
            React.createElement("button", { className: "secondary", disabled: !running || !event.live, onClick: () => { personal.capture(); note('Background captured.'); } }, "Set background"),
            React.createElement("div", { className: "line" },
                React.createElement("input", { placeholder: "Name your pose", "aria-label": "Name your pose", value: label, maxLength: 26, onChange: e => setLabel(e.target.value) }),
                React.createElement("button", { className: "primary", disabled: !running || !label.trim(), onClick: () => { if (personal.teach(label)) {
                        note('Saved ' + label + ' · ' + personal.examples.length + ' samples');
                        setLabel('');
                    }
                    else
                        note('Show your hand inside the box first.'); } }, "Teach")),
            React.createElement("p", { "aria-live": "polite" }, msg),
            personal.examples.length > 0 && React.createElement("div", { className: "small" },
                "Saved \u00B7 ",
                Array.from(new Set(personal.examples.map(e => e.label))).join(', '),
                " ",
                React.createElement("button", { className: "plain", onClick: () => { if (confirm('Remove all your personal sign samples?')) {
                        personal.reset();
                        note('Personal signs removed.');
                    } } }, "Clear samples"))));
}
function Live({ cfg, send }) {
    const [mode, select] = state('Letters'), [text, set] = state(''), [words, suggest] = state([]), [notice, note] = state(''), [auto, voice] = state(false);
    const refText = ref(null);
    effect(() => { let ok = true; const t = setTimeout(async () => { try {
        const s = text ? await requestJSON('suggest', { text }) : [];
        if (ok)
            suggest(s);
    }
    catch { } }, 220); return () => { clearTimeout(t); ok = false; }; }, [text]);
    function read(s) {
        if (!s.trim())
            return;
        if (!window.speechSynthesis) {
            note('Read aloud is unavailable in this browser.');
            return;
        }
        speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(s);
        u.lang = 'en-IN';
        u.rate = .92;
        u.onerror = e => { if (!['canceled', 'interrupted'].includes(e.error))
            note('No speech voice available. Check your system voices.'); };
        speechSynthesis.speak(u);
    }
    function put(s) {
        set(t => (t + (s.length > 1 ? (t && !t.endsWith(' ') ? ' ' : '') + s + ' ' : s)).slice(0, 200));
        if (auto)
            read(s);
    }
    return React.createElement(React.Fragment, null,
        React.createElement(Row, { items: ['Letters', 'Numbers', 'Quick signs', 'Personal signs'], active: mode, set: select }),
        React.createElement("div", { className: "workspace" },
            React.createElement("div", { className: "pane" },
                React.createElement(Cam, { cfg: cfg, mode: mode, onMatch: put })),
            React.createElement("div", { className: "pane input" },
                React.createElement("div", { className: "line" },
                    React.createElement("h2", null,
                        React.createElement(I, { n: "text" }),
                        " Transcript"),
                    React.createElement(Icon, { n: "close", label: "Clear transcript", onClick: () => { set(''); note(''); } })),
                React.createElement("textarea", { "aria-label": "Transcript", ref: refText, maxLength: 200, rows: 3, value: text, placeholder: "Your signs appear here\u2026", onChange: e => set(e.target.value) }),
                React.createElement("div", { className: "line" },
                    React.createElement("div", { className: "choices" },
                        React.createElement("button", { onClick: () => set(t => (t + ' ').slice(0, 200)) }, "Space"),
                        React.createElement(Icon, { label: "Backspace", n: "back", onClick: () => set(t => t.slice(0, -1)) }),
                        React.createElement(Icon, { label: "Copy transcript", n: "copy", disabled: !text, onClick: async () => { try {
                                await navigator.clipboard.writeText(text);
                                note('Copied.');
                            }
                            catch {
                                refText.current.select();
                                note('Press Ctrl+C to copy.');
                            } } })),
                    React.createElement("label", { className: "switch" },
                        React.createElement("input", { type: "checkbox", checked: auto, onChange: e => voice(e.target.checked) }),
                        "Auto speak")),
                !!words.length && React.createElement("div", { className: "choices suggestions" }, words.map(w => React.createElement("button", { key: w, onClick: () => set(t => t.replace(/[a-z]+$/i, w + ' ').slice(0, 200)) }, w))),
                React.createElement("div", { className: "line actions" },
                    React.createElement("button", { className: "primary", disabled: !text.trim(), onClick: () => read(text) },
                        React.createElement(I, { n: "audio" }),
                        "Speak"),
                    React.createElement("button", { className: "secondary", disabled: !text.trim(), onClick: () => send(text) },
                        "Show signs ",
                        React.createElement(I, { n: "arrow" }))),
                React.createElement("p", { className: "note", role: "status" }, notice),
                React.createElement("div", { className: "examples" },
                    React.createElement("h3", null, mode === 'Quick signs' ? 'Gesture shortcuts' : 'How to capture'),
                    React.createElement("p", null, mode === 'Quick signs' ? 'Wave an open palm for Hello. Other shortcuts are I love you, Thumbs up and Peace. These are app shortcuts.' : 'Hold each pose until the bar fills. Lower your hand briefly to repeat a letter. Check the transcript before speaking.'),
                    mode !== 'Personal signs' && React.createElement("div", { className: "keyboard" }, (mode === 'Letters' ? abc : mode === 'Numbers' ? digits : quick).map(w => React.createElement("button", { key: w, title: 'Type ' + w, onClick: () => put(w) }, w)))))),
        React.createElement("div", { className: "footnote" },
            React.createElement(I, { n: "info" }),
            "Single-hand recognition is experimental. Similar shapes, motion and poor lighting can cause mistakes. Use the keys for manual corrections."));
}
function Learn({ cfg, done, mark, practice }) {
    const [group, choose] = state('Alphabet'), [q, search] = state(''), [clip, open] = state('A');
    const daily = ['Hello', 'Welcome', 'Thank You', 'Bye', 'Good', 'Happy', 'Help', 'My', 'Name', 'You', 'How', 'What', 'Where', 'When', 'Why', 'Who', 'College', 'Learn', 'Computer', 'Work'];
    const categories = { 'Alphabet': abc, 'Numbers': digits, 'Daily signs': daily, 'All videos': cfg.words };
    const available = (q.trim() ? cfg.words : categories[group]).filter(w => w.toLowerCase().includes(q.toLowerCase().trim()));
    const live = abc.includes(clip) || digits.includes(clip);
    function pick(g) { choose(g); search(''); open(categories[g][0]); }
    return React.createElement(React.Fragment, null,
        React.createElement("div", { className: "line filter" },
            React.createElement(Row, { items: Object.keys(categories), active: group, set: pick }),
            React.createElement("div", { className: "search" },
                React.createElement(I, { n: "search" }),
                React.createElement("input", { "aria-label": "Search lessons", placeholder: "Search all 151 signs", value: q, onChange: e => search(e.target.value) }))),
        React.createElement("div", { className: "workspace learn" },
            React.createElement("div", { className: "pane" },
                React.createElement("div", { className: "line" },
                    React.createElement("h2", null, q ? 'Results' : group),
                    React.createElement("span", { className: "small" },
                        available.length,
                        " videos")),
                React.createElement("div", { className: "grid" }, available.map(w => React.createElement("button", { key: w, className: w === clip ? 'selected' : '', onClick: () => open(w) },
                    abc.includes(w) && React.createElement(Sign, { token: w, small: true }),
                    React.createElement("b", null, w),
                    done.includes(w) && React.createElement(I, { n: "check", size: 14 })))),
                !available.length && React.createElement("p", null, "No clip found. Try a shorter word or use fingerspelling."),
                React.createElement("div", { className: "line small progress" },
                    React.createElement("span", null,
                        done.length,
                        " of ",
                        cfg.words.length,
                        " lessons complete"),
                    React.createElement("b", null,
                        Math.round(done.length / cfg.words.length * 100),
                        "%")),
                React.createElement(Bar, { value: done.length / cfg.words.length })),
            React.createElement("div", { className: "pane output" },
                React.createElement("div", { className: "line" },
                    React.createElement("h2", null, clip),
                    React.createElement("span", { className: "level" }, live ? 'Beginner' : daily.includes(clip) ? 'Everyday' : 'Vocabulary')),
                React.createElement(Player, { key: clip, items: [clip], auto: true }),
                React.createElement("p", null, chart[clip] || 'Watch the handshape, position and movement. Use half speed to review the motion.'),
                React.createElement("div", { className: "line" },
                    React.createElement("button", { className: "secondary", "aria-label": done.includes(clip) ? 'Completed' : 'Mark complete', onClick: () => mark(clip) }, done.includes(clip) ? React.createElement(React.Fragment, null,
                        React.createElement(I, { n: "check" }),
                        "Completed") : 'Mark complete'),
                    React.createElement("button", { className: "primary", onClick: () => practice(clip) },
                        live ? 'Practice' : 'Take quiz',
                        React.createElement(I, { n: "arrow" }))))));
}
function shuffled(arr) { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
} return a; }
function Quiz({ cfg, first, success }) {
    const [questions] = state(() => [...(first ? [first] : []), ...shuffled(cfg.words.filter(x => x !== first)).slice(0, first ? 9 : 10)]);
    const [i, next] = state(0), [answer, pick] = state(''), [count, score] = state(0), [round, again] = state(0);
    const target = questions[i];
    const options = React.useMemo(() => {
        const pool = (abc.includes(target) ? abc : digits.includes(target) ? digits : cfg.words.filter(w => w.length > 1));
        return shuffled([target, ...shuffled(pool.filter(w => w !== target)).slice(0, 3)]);
    }, [target, round]);
    if (i === questions.length)
        return React.createElement("div", { className: "summary" },
            React.createElement("h2", null, "Quiz complete"),
            React.createElement("h1", null,
                count,
                " / ",
                i),
            React.createElement("p", null, "Correct answers in this round"),
            React.createElement("button", { className: "primary", onClick: () => { next(0); score(0); again(round + 1); } }, "Try again"));
    return React.createElement("div", { className: "workspace" },
        React.createElement("div", { className: "pane output" },
            React.createElement(Player, { key: i, items: [target], auto: true, quiz: true })),
        React.createElement("div", { className: "pane" },
            React.createElement("div", { className: "line small" },
                React.createElement("span", null,
                    "Question ",
                    i + 1,
                    " / 10"),
                React.createElement("b", null,
                    count,
                    " correct")),
            React.createElement(Bar, { value: i / 10 }),
            React.createElement("h2", { className: "question" }, "Which sign did you see?"),
            React.createElement("div", { className: "options" }, options.map(w => React.createElement("button", { key: w, disabled: !!answer, className: answer ? (target === w ? 'right' : answer === w ? 'wrong' : '') : '', onClick: () => { pick(w); if (w === target) {
                    score(count + 1);
                    success(w);
                } } }, w))),
            answer && React.createElement(React.Fragment, null,
                React.createElement("p", { role: "status" }, answer === target ? 'Correct!' : 'The sign was ' + target + '. Replay it to check the movement.'),
                React.createElement("button", { className: "primary", onClick: () => { pick(''); next(i + 1); } },
                    i === 9 ? 'See score' : 'Next question',
                    React.createElement(I, { n: "arrow" })))));
}
function Practice({ cfg, first, success }) {
    const [mode, choose] = state(first?.length > 1 ? 'Video quiz' : digits.includes(first) ? 'Numbers' : 'Letters');
    const list = mode === 'Numbers' ? digits : abc;
    const [idx, go] = state(first && first.length === 1 ? Math.max(0, list.indexOf(first)) : 11), [matched, match] = state(false), [count, score] = state(0);
    const target = list[idx] || list[0];
    function change(n) { go(n); match(false); }
    return React.createElement(React.Fragment, null,
        React.createElement(Row, { items: ['Letters', 'Numbers', 'Video quiz'], active: mode, set: m => { choose(m); change(0); } }),
        mode === 'Video quiz' ? React.createElement(Quiz, { cfg: cfg, first: first?.length > 1 ? first : '', success: success }) : React.createElement("div", { className: "workspace" },
            React.createElement("div", { className: "pane" },
                React.createElement(Cam, { cfg: cfg, mode: mode, target: target, onMatch: w => { if (w === target && !matched) {
                        match(true);
                        success(w);
                        score(count + 1);
                    } } })),
            React.createElement("div", { className: "pane" },
                React.createElement("div", { className: "line" },
                    React.createElement("h2", null, "Match this sign"),
                    React.createElement("span", { className: "level" },
                        count,
                        " matched")),
                React.createElement("div", { className: "target" },
                    mode === 'Letters' ? React.createElement(Sign, { token: target }) : React.createElement("video", { key: target, autoPlay: true, muted: true, loop: true, playsInline: true, src: '/clips/' + target + '.mp4' }),
                    React.createElement("strong", null, target)),
                React.createElement("p", { "aria-live": "polite" }, matched ? 'Matched! Choose Next when you are ready.' : chart[target]),
                React.createElement("div", { className: "line" },
                    React.createElement("select", { "aria-label": "Practice target", value: idx, onChange: e => change(+e.target.value) }, list.map((w, i) => React.createElement("option", { key: w, value: i }, w))),
                    React.createElement("button", { className: "primary", onClick: () => change((idx + 1) % list.length) },
                        matched ? 'Next' : 'Skip',
                        React.createElement(I, { n: "arrow" }))),
                React.createElement("p", { className: "note" }, "Hold time shows stability, not a probability. J and Z require movement."))));
}
function Help({ cfg, close }) {
    const [sys, update] = state(cfg), [check, result] = state('');
    async function testModel() {
        result('Running…');
        try {
            if (!predictor)
                predictor = await createCNN(cfg.shapes);
            const sample = [[0, 100], [-25, 77], [-52, 55], [-78, 50], [-110, 42], [-47, 0], [-48, -42], [-48, -68], [-46, -91], [0, 0], [-5, 13], [0, 35], [0, 45], [27, 4], [28, 16], [25, 36], [20, 49], [50, 10], [55, 28], [51, 38], [44, 44]].map(([x, y]) => ({ x, y }));
            const scores = await predictor(sample);
            const group = groups[scores.indexOf(Math.max(...scores))];
            result('Test pose L · Model group ' + group + ' · ' + (group === 'L' ? 'Passed' : 'Review output'));
        }
        catch (e) {
            result('Check failed. ' + e.message);
        }
    }
    effect(() => {
        const t = setInterval(() => requestJSON('status').then(update).catch(() => { }), 1200);
        const key = e => { if (e.key === 'Escape')
            close(); };
        window.addEventListener('keydown', key);
        return () => { clearInterval(t); window.removeEventListener('keydown', key); };
    }, []);
    return React.createElement("div", { className: "curtain", onClick: close },
        React.createElement("div", { className: "modal", role: "dialog", "aria-modal": "true", "aria-label": "Help and setup", onClick: e => e.stopPropagation() },
            React.createElement("div", { className: "line" },
                React.createElement("h2", null, "Help & setup"),
                React.createElement(Icon, { n: "close", label: "Close help", onClick: close })),
            React.createElement("h3", null, "Translate"),
            React.createElement("p", null, "Type English or dictate a short phrase. Select a word below the player to replay that sign. Use Learn to browse the full video library."),
            React.createElement("h3", null, "Camera"),
            React.createElement("p", null, "Choose Sign to text, allow your camera and start with L. Show the same handshape as the example. Use Personal signs to teach your own poses offline."),
            React.createElement("h3", null, "System status"),
            Object.entries({ 'Video library': cfg.words.length + ' clips', 'Hand tracker': sys.vision ? 'Installed' : sys.loading ? 'Preparing…' : 'Needs internet', 'OpenCV': sys.opencv ? 'Installed' : sys.loading ? 'Preparing…' : 'Canvas fallback', 'Keras classifier': 'Bundled · 8 groups', 'Google Cloud Speech': cfg.cloud ? 'Configured' : 'Optional · off' }).map(([k, v]) => React.createElement("div", { key: k, className: "line stat" },
                React.createElement("span", null, k),
                React.createElement("b", null, v))),
            (!sys.vision || !sys.opencv) && React.createElement("button", { className: "secondary", disabled: sys.loading, onClick: () => requestJSON('retry', {}) }, "Retry camera setup"),
            React.createElement("p", null,
                React.createElement("button", { className: "secondary", disabled: check === 'Running…', onClick: testModel }, "Test model with L")),
            React.createElement("p", { role: "status" }, check),
            React.createElement("p", { className: "small" }, "Video is processed locally. Progress and personal pose templates are saved in this browser. Voice input may use online speech services.")));
}
function App({ cfg }) {
    const [page, view] = state('Translate'), [reverse, flip] = state(false), [done, save] = state(() => readLocal('hs-done', [])), [help, toggle] = state(false), [initial, set] = state('');
    function nav(p, arg = '') { view(p); set(arg); window.scrollTo(0, 0); }
    function mark(w, remove = false) { save(old => { const changed = old.includes(w) ? (remove ? old.filter(v => v !== w) : old) : [...old, w]; saveLocal('hs-done', changed); return changed; }); }
    return React.createElement(React.Fragment, null,
        React.createElement("header", null,
            React.createElement("div", { className: "shell head" },
                React.createElement("button", { className: "brand", onClick: () => { flip(false); nav('Translate'); } },
                    React.createElement("span", null,
                        React.createElement(I, { n: "hand", size: 24 })),
                    "HandSpeak"),
                React.createElement("nav", null, [['Translate', 'swap'], ['Learn', 'book'], ['Practice', 'target']].map(([p, n]) => React.createElement("button", { key: p, "aria-current": p === page ? 'page' : undefined, onClick: () => nav(p) },
                    React.createElement(I, { n: n }),
                    p))),
                React.createElement("button", { className: "help", "aria-label": "Help and setup", onClick: () => toggle(true) },
                    React.createElement(I, { n: "info", size: 20 }),
                    React.createElement("span", null, "Help")))),
        React.createElement("main", { className: "shell" },
            React.createElement("div", { className: "title" },
                React.createElement("div", null,
                    React.createElement("div", { className: "eyebrow" },
                        React.createElement("span", null),
                        " ",
                        page === 'Translate' ? 'Communication' : page === 'Learn' ? 'Video lessons' : 'Self-assessment'),
                    React.createElement("h1", null, page === 'Translate' ? 'Sign translator' : page === 'Learn' ? 'Learning library' : 'Practice studio')),
                page === 'Translate' ? React.createElement("div", { className: "tabs" }, ['Text to sign', 'Sign to text'].map((txt, i) => React.createElement("button", { key: txt, "aria-pressed": reverse === !!i, onClick: () => { set(''); flip(!!i); } },
                    React.createElement(I, { n: i ? 'cam' : 'text' }),
                    txt))) : React.createElement("span", { className: "progressPill" },
                    React.createElement(I, { n: "check" }),
                    done.length,
                    " of ",
                    cfg.words.length,
                    " complete")),
            page === 'Translate' ? (reverse ? React.createElement(Live, { cfg: cfg, send: s => { set(s); flip(false); } }) : React.createElement(TypePanel, { cfg: cfg, initial: initial })) : page === 'Learn' ? React.createElement(Learn, { cfg: cfg, done: done, mark: w => mark(w, true), practice: w => nav('Practice', w) }) : React.createElement(Practice, { cfg: cfg, first: initial, success: w => mark(w) }),
            React.createElement("footer", null,
                React.createElement("span", null, "HandSpeak Innovators"),
                React.createElement("span", null, "PS 325 \u00A0 / \u00A0 Student Innovation"))),
        help && React.createElement(Help, { cfg: cfg, close: () => toggle(false) }));
}
const root = ReactDOM.createRoot(document.getElementById('root'));
requestJSON('config').then(cfg => root.render(React.createElement(App, { cfg: cfg }))).catch(() => root.render(React.createElement("div", { className: "summary" },
    React.createElement("h2", null, "HandSpeak needs its local server."),
    React.createElement("p", null, "Double-click START.bat in the extracted folder, then use the address it opens."))));
