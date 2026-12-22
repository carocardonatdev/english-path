// Exercises, audio, flashcards and progress. Lessons are readable without this file.

// Storage

const KEY = "english-path:v1";
const EMPTY = () => ({ lessons: {}, days: {}, cards: {}, writing: {}, newCards: {}, verbs: {}, settings: {} });
const state = load();

function load() {
  try {
    return { ...EMPTY(), ...JSON.parse(localStorage.getItem(KEY) ?? "{}") };
  } catch {
    return EMPTY();
  }
}

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // Private mode: progress lasts until the tab is closed.
  }
}

const dayKey = date => date.toLocaleDateString("en-CA");
const today = () => dayKey(new Date());

function addMinutes(minutes) {
  if (minutes <= 0) return;
  state.days[today()] = (state.days[today()] ?? 0) + minutes;
  save();
}

function streak() {
  const day = new Date();
  if (!(state.days[dayKey(day)] > 0)) day.setDate(day.getDate() - 1);
  let count = 0;
  while (state.days[dayKey(day)] > 0) {
    count++;
    day.setDate(day.getDate() - 1);
  }
  return count;
}

function minutesSince(daysBack) {
  let total = 0;
  const day = new Date();
  for (let i = 0; i < daysBack; i++) {
    total += state.days[dayKey(day)] ?? 0;
    day.setDate(day.getDate() - 1);
  }
  return total;
}

// Small helpers

function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value === undefined || value === null || value === false) continue;
    if (key === "class") node.className = value;
    else if (key === "text") node.textContent = value;
    else if (key.startsWith("on")) node.addEventListener(key.slice(2), value);
    else node.setAttribute(key, value === true ? "" : value);
  }
  for (const child of children.flat(Infinity)) {
    if (child !== null && child !== undefined && child !== false) node.append(child);
  }
  return node;
}

const button = (text, onclick, extra = {}) => el("button", { type: "button", class: "button button-small", onclick, ...extra }, text);

let fetched = {};
function getJson(url) {
  fetched[url] ??= fetch(url).then(response => {
    if (!response.ok) throw new Error(`${url} returned ${response.status}`);
    return response.json();
  });
  return fetched[url];
}

function shuffle(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// Comparing what you wrote or said with the expected text

const ONES = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven",
  "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
const TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
const numberWords = n => n < 20 ? ONES[n] : TENS[Math.floor(n / 10)] + (n % 10 ? ` ${ONES[n % 10]}` : "");

// Speech recognition writes "6:30" and "15"; the lessons write "six thirty" and "fifteen".
function spellNumbers(text) {
  return text
    .replace(/\b(\d{1,2}):(\d{2})\b/g, (_, h, m) => numberWords(+h) + (m === "00" ? "" : ` ${+m < 10 ? `oh ${ONES[+m]}` : numberWords(+m)}`))
    .replace(/\b\d{1,2}\b/g, n => numberWords(+n));
}

const normalize = text => spellNumbers(text)
  .toLowerCase()
  .replace(/[’‘`]/g, "'")
  .replace(/-/g, " ")
  .replace(/[.,!?;:"()…]/g, "")
  .replace(/\s+/g, " ")
  .trim();

const wordsOf = text => normalize(text).split(" ").filter(Boolean);

function sameAnswer(given, accepted) {
  const value = normalize(given);
  return accepted.some(answer => normalize(answer) === value);
}

/** Marks which words of the expected sentence appear, in order, in what was given. */
function compareWords(expected, given) {
  const tokens = expected.split(/\s+/).filter(Boolean);
  const a = tokens.map(t => normalize(t).replace(/ /g, ""));
  const b = wordsOf(given).map(w => w.replace(/ /g, ""));
  const table = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      table[i][j] = a[i] === b[j] ? table[i + 1][j + 1] + 1 : Math.max(table[i + 1][j], table[i][j + 1]);
    }
  }
  const hit = new Array(a.length).fill(false);
  for (let i = 0, j = 0; i < a.length && j < b.length;) {
    if (a[i] === b[j]) { hit[i] = true; i++; j++; }
    else if (table[i + 1][j] >= table[i][j + 1]) i++;
    else j++;
  }
  const counted = a.filter(Boolean).length;
  return { tokens, hit, score: counted ? hit.filter(Boolean).length / counted : 0 };
}

function showComparison(result) {
  return el("p", { class: "comparison" },
    result.tokens.map((token, i) => [el("span", { class: result.hit[i] ? "word-hit" : "word-miss" }, token), " "]));
}

// Text to speech

const synth = "speechSynthesis" in window ? window.speechSynthesis : null;
let voices = [];

function refreshVoices() {
  voices = synth ? synth.getVoices().filter(v => /^en([-_]|$)/i.test(v.lang)) : [];
}
refreshVoices();
synth?.addEventListener?.("voiceschanged", () => {
  refreshVoices();
  document.dispatchEvent(new Event("voices-ready"));
});

function voiceScore(voice) {
  let score = /en-US/i.test(voice.lang) ? 3 : /en-GB/i.test(voice.lang) ? 2 : 0;
  if (/natural|neural|online|google|premium|enhanced|siri/i.test(voice.name)) score += 4;
  return score;
}

function rankedVoices() {
  const ranked = [...voices].sort((a, b) => voiceScore(b) - voiceScore(a));
  const chosen = voices.find(v => v.name === state.settings.voice);
  return chosen ? [chosen, ...ranked.filter(v => v !== chosen)] : ranked;
}

const currentRate = () => Number(state.settings.rate ?? 0.85);

/** Speaks one piece of text. The second speaker in a dialogue gets another voice when there is one. */
function speak(text, { rate = currentRate(), speaker = 0 } = {}) {
  return new Promise(resolve => {
    if (!synth) return resolve();
    const utterance = new SpeechSynthesisUtterance(text);
    const ranked = rankedVoices();
    const voice = ranked[speaker % Math.max(ranked.length, 1)];
    if (voice) {
      utterance.voice = voice;
      utterance.lang = voice.lang;
    } else {
      utterance.lang = "en-US";
    }
    utterance.rate = rate;
    utterance.onend = resolve;
    utterance.onerror = resolve;
    synth.speak(utterance);
  });
}

const stopSpeaking = () => synth?.cancel();

function speedSelect() {
  const select = el("select", { class: "speed", "aria-label": "Speed" },
    [["0.6", "Very slow"], ["0.75", "Slow"], ["0.85", "Relaxed"], ["1", "Normal"], ["1.1", "Fast"]]
      .map(([value, label]) => el("option", { value }, label)));
  select.value = String(currentRate());
  if (!select.value) select.value = "0.85";
  select.addEventListener("change", () => {
    state.settings.rate = select.value;
    save();
  });
  return select;
}

const noSpeech = () => el("p", { class: "note" }, "This browser cannot read text aloud. Use Chrome, Edge or Safari.");

// Recording with optional speech recognition

const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;

async function startRecording() {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const chunks = [];
  const recorder = new MediaRecorder(stream);
  recorder.ondataavailable = event => chunks.push(event.data);
  recorder.start();

  let recording = true;
  let transcript = "";
  let recognitionDone = Promise.resolve();
  if (Recognition) {
    const recognition = new Recognition();
    recognition.lang = "en-US";
    recognition.continuous = true;
    recognition.interimResults = false;
    recognition.onresult = event => {
      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal) transcript += event.results[i][0].transcript + " ";
      }
    };
    recognitionDone = new Promise(resolve => {
      // Chrome ends recognition after a pause, so it restarts while you are still recording.
      recognition.onend = () => {
        if (!recording) return resolve();
        try { recognition.start(); } catch { resolve(); }
      };
    });
    try { recognition.start(); } catch { recognitionDone = Promise.resolve(); }
    recorder.recognition = recognition;
  }

  const started = Date.now();
  return {
    started,
    async stop() {
      recording = false;
      const audio = new Promise(resolve => { recorder.onstop = () => resolve(new Blob(chunks, { type: recorder.mimeType })); });
      recorder.stop();
      recorder.recognition?.stop();
      stream.getTracks().forEach(track => track.stop());
      const timeout = new Promise(resolve => setTimeout(resolve, 2500));
      const [blob] = await Promise.all([audio, Promise.race([recognitionDone, timeout])]);
      return { url: URL.createObjectURL(blob), transcript: transcript.trim(), seconds: (Date.now() - started) / 1000 };
    }
  };
}

function recorderButton(onResult, { label = "Record", max = 180 } = {}) {
  let session = null;
  let timer = null;
  const time = el("span", { class: "timer" });
  const control = button(label, async () => {
    if (session) {
      clearInterval(timer);
      control.disabled = true;
      const result = await session.stop();
      session = null;
      control.disabled = false;
      control.textContent = "Record again";
      control.classList.remove("recording");
      time.textContent = "";
      onResult(result);
      return;
    }
    try {
      stopSpeaking();
      session = await startRecording();
    } catch {
      onResult({ error: "The microphone is not available. Allow it in the browser and try again." });
      return;
    }
    control.textContent = "Stop";
    control.classList.add("recording");
    timer = setInterval(() => {
      const seconds = Math.round((Date.now() - session.started) / 1000);
      time.textContent = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
      if (seconds >= max) control.click();
    }, 250);
  });
  return el("span", { class: "recorder" }, control, time);
}

// Widgets. Each one receives the text of a fenced block and returns an element.

const widgets = {};

widgets.listen = text => {
  const lines = text.split("\n").map(l => l.trim()).filter(Boolean);
  const speakers = [];
  const parts = lines.map(line => {
    const match = line.match(/^([A-Z][A-Za-z ]{0,20}):\s+(.+)$/);
    if (!match) return { speaker: null, text: line };
    if (!speakers.includes(match[1])) speakers.push(match[1]);
    return { speaker: match[1], text: match[2] };
  });
  const sentences = [];
  const textBox = el("div", { class: "listen-text", hidden: true });
  for (const part of parts) {
    const paragraph = el("p");
    if (part.speaker) paragraph.append(el("strong", {}, `${part.speaker}: `));
    for (const sentence of part.text.match(/[^.!?]+[.!?]+["')]*|[^.!?]+$/g) ?? [part.text]) {
      const index = sentences.length;
      const span = el("span", { class: "sentence", title: "Play this sentence", onclick: () => playOne(index) }, sentence.trim() + " ");
      sentences.push({ text: sentence.trim(), speaker: Math.max(0, speakers.indexOf(part.speaker)), span });
      paragraph.append(span);
    }
    textBox.append(paragraph);
  }

  let run = 0;
  let position = 0;
  const speed = speedSelect();
  const status = el("span", { class: "status" });
  const highlight = index => sentences.forEach((s, i) => s.span.classList.toggle("speaking", i === index));

  async function playFrom(start) {
    stopSpeaking();
    const id = ++run;
    play.textContent = "Pause";
    for (let i = start; i < sentences.length; i++) {
      if (id !== run) return;
      position = i;
      highlight(i);
      status.textContent = `${i + 1} / ${sentences.length}`;
      await speak(sentences[i].text, { rate: Number(speed.value), speaker: sentences[i].speaker });
    }
    if (id === run) {
      position = 0;
      highlight(-1);
      play.textContent = "Play";
      status.textContent = "Finished. Play it again, or show the text.";
    }
  }

  function pause() {
    run++;
    stopSpeaking();
    play.textContent = "Play";
  }

  async function playOne(index) {
    pause();
    const id = run;
    highlight(index);
    await speak(sentences[index].text, { rate: Number(speed.value), speaker: sentences[index].speaker });
    if (id === run) highlight(-1);
  }

  const play = button("Play", () => (play.textContent === "Pause" ? pause() : playFrom(position)), { class: "button button-small button-main" });
  const restart = button("From the start", () => playFrom(0));
  const toggle = button("Show text", () => {
    textBox.hidden = !textBox.hidden;
    toggle.textContent = textBox.hidden ? "Show text" : "Hide text";
  });

  if (!synth) {
    textBox.hidden = false;
    return el("div", { class: "widget listen" }, noSpeech(), textBox);
  }
  return el("div", { class: "widget listen" },
    el("div", { class: "controls" }, play, restart, speed, toggle, status),
    textBox,
    el("p", { class: "hint" }, "Tip: with the text open, click any sentence to hear it again."));
};

widgets.quiz = text => {
  const blocks = text.split(/\n\s*\n/).map(b => b.split("\n").map(l => l.trim()).filter(Boolean)).filter(b => b.length);
  let answered = 0;
  let correct = 0;
  const score = el("p", { class: "status", role: "status" });
  const name = `q${Math.random().toString(36).slice(2)}`;
  const questions = blocks.map((lines, qi) => {
    const question = lines[0].replace(/^\?\s*/, "");
    const options = lines.filter(l => /^[-+] /.test(l)).map(l => ({ text: l.slice(2), right: l.startsWith("+") }));
    const explanation = lines.find(l => l.startsWith("> "))?.slice(2);
    const feedback = el("p", { class: "feedback", hidden: true });
    let first = true;
    const choices = options.map((option, oi) => {
      const input = el("input", { type: "radio", name: `${name}-${qi}`, value: oi });
      const label = el("label", { class: "choice" }, input, " ", option.text);
      input.addEventListener("change", () => {
        choices.forEach(c => c.classList.remove("right", "wrong"));
        label.classList.add(option.right ? "right" : "wrong");
        const answer = options.find(o => o.right).text;
        feedback.hidden = false;
        feedback.className = `feedback ${option.right ? "ok" : "bad"}`;
        feedback.textContent = (option.right ? "Correct." : `Not quite. The answer is: ${answer}.`) + (explanation ? ` ${explanation}` : "");
        if (first) {
          first = false;
          answered++;
          if (option.right) correct++;
          if (answered === blocks.length) score.textContent = `You got ${correct} of ${blocks.length} right on the first try.`;
        }
      });
      return label;
    });
    return el("fieldset", { class: "question" }, el("legend", {}, `${qi + 1}. ${question}`), choices, feedback);
  });
  return el("div", { class: "widget quiz" }, questions, score);
};

widgets.gap = text => {
  const inputs = [];
  const lines = text.split("\n").map(l => l.trim()).filter(Boolean).map(line => {
    const paragraph = el("p", { class: "gap-line" });
    let last = 0;
    for (const match of line.matchAll(/\{([^{}]+)\}/g)) {
      paragraph.append(line.slice(last, match.index));
      const [answers, hint] = match[1].split("|");
      const accepted = answers.split("/").map(a => a.trim());
      const input = el("input", {
        type: "text", class: "gap-input", autocomplete: "off", autocapitalize: "off", spellcheck: "false",
        placeholder: hint ? hint.trim() : "", size: Math.max(6, ...accepted.map(a => a.length + 2), (hint ?? "").length + 1)
      });
      input.accepted = accepted;
      inputs.push(input);
      paragraph.append(input);
      last = match.index + match[0].length;
    }
    paragraph.append(line.slice(last));
    return paragraph;
  });
  const status = el("p", { class: "status", role: "status" });
  const check = button("Check", () => {
    let right = 0;
    for (const input of inputs) {
      const ok = sameAnswer(input.value, input.accepted);
      input.classList.toggle("ok", ok);
      input.classList.toggle("bad", !ok);
      if (ok) right++;
    }
    status.textContent = `${right} of ${inputs.length} correct.` + (right < inputs.length ? " Try the red ones again, or show the answers." : "");
  }, { class: "button button-small button-main" });
  const reveal = button("Show answers", () => inputs.forEach(input => {
    if (!sameAnswer(input.value, input.accepted)) {
      input.value = input.accepted[0];
      input.classList.remove("bad");
      input.classList.add("shown");
    }
  }));
  return el("div", { class: "widget gap" }, lines, el("p", { class: "controls" }, check, reveal), status);
};

widgets.fix = text => {
  const rows = text.split("\n").map(l => l.trim()).filter(Boolean).map((line, i) => {
    const [wrong, right] = line.split(" => ");
    const accepted = right.split(" / ").map(a => a.trim());
    const input = el("input", { type: "text", class: "fix-input", value: wrong, autocomplete: "off", spellcheck: "false", "aria-label": `Sentence ${i + 1}` });
    const feedback = el("p", { class: "feedback", hidden: true });
    const check = () => {
      const ok = sameAnswer(input.value, accepted);
      input.classList.toggle("ok", ok);
      input.classList.toggle("bad", !ok);
      feedback.hidden = false;
      feedback.className = `feedback ${ok ? "ok" : "bad"}`;
      feedback.textContent = ok ? "Correct." : "Not yet. Look at the verb and try again.";
    };
    input.addEventListener("keydown", e => { if (e.key === "Enter") check(); });
    return el("li", {}, el("p", { class: "wrong-sentence" }, wrong), input,
      el("p", { class: "controls" }, button("Check", check), button("Show answer", () => {
        feedback.hidden = false;
        feedback.className = "feedback";
        feedback.textContent = accepted.join("  or  ");
      })), feedback);
  });
  return el("div", { class: "widget fix" }, el("ol", {}, rows));
};

widgets.dictation = text => {
  const rows = text.split("\n").map(l => l.trim()).filter(Boolean).map((sentence, i) => {
    const input = el("input", { type: "text", class: "dictation-input", autocomplete: "off", autocapitalize: "off", spellcheck: "false", placeholder: "Write what you hear", "aria-label": `Sentence ${i + 1}` });
    const result = el("div", { class: "result" });
    const check = () => {
      if (!input.value.trim()) return;
      const comparison = compareWords(sentence, input.value);
      const percent = Math.round(comparison.score * 100);
      result.replaceChildren(showComparison(comparison),
        el("p", { class: `feedback ${percent === 100 ? "ok" : "bad"}` },
          percent === 100 ? "Perfect." : `${percent}% of the words. Red words are the ones you missed. Listen again and focus on them.`));
    };
    input.addEventListener("keydown", e => { if (e.key === "Enter") check(); });
    return el("li", {},
      el("p", { class: "controls" },
        button("Play", () => { stopSpeaking(); speak(sentence); }, { class: "button button-small button-main" }),
        button("Slow", () => { stopSpeaking(); speak(sentence, { rate: 0.6 }); })),
      input,
      el("p", { class: "controls" }, button("Check", check)),
      result);
  });
  return el("div", { class: "widget dictation" }, synth ? null : noSpeech(), el("ol", {}, rows));
};

widgets.shadow = text => {
  const rows = text.split("\n").map(l => l.trim()).filter(Boolean).map(sentence => {
    const result = el("div", { class: "result" });
    const recorder = recorderButton(output => {
      if (output.error) return result.replaceChildren(el("p", { class: "feedback bad" }, output.error));
      const parts = [el("audio", { controls: true, src: output.url })];
      if (Recognition) {
        if (output.transcript) {
          const comparison = compareWords(sentence, output.transcript);
          const percent = Math.round(comparison.score * 100);
          parts.push(showComparison(comparison),
            el("p", { class: `feedback ${percent >= 90 ? "ok" : "bad"}` },
              percent >= 90 ? "Clear. The browser understood you." : `The browser understood ${percent}% of the words. Red words need work.`));
        } else {
          parts.push(el("p", { class: "feedback bad" }, "The browser did not catch any words. Speak a little closer to the microphone."));
        }
      }
      result.replaceChildren(...parts);
    }, { max: 30 });
    return el("li", {},
      el("p", { class: "shadow-sentence" }, sentence),
      el("p", { class: "controls" },
        button("Listen", () => { stopSpeaking(); speak(sentence); }, { class: "button button-small button-main" }),
        button("Slow", () => { stopSpeaking(); speak(sentence, { rate: 0.6 }); }),
        recorder),
      result);
  });
  const help = Recognition
    ? "Listen, then record yourself saying the same sentence with the same rhythm. Green words were understood."
    : "Listen, then record yourself. Pronunciation checking works in Chrome and Edge; here you can still compare your recording.";
  return el("div", { class: "widget shadow" }, synth ? null : noSpeech(), el("p", { class: "hint" }, help), el("ol", {}, rows));
};

widgets.order = text => {
  const rows = text.split("\n").map(l => l.trim()).filter(Boolean).map(sentence => {
    const words = sentence.split(/\s+/);
    let order = shuffle(words);
    if (order.join(" ") === sentence && words.length > 1) order = [...order.slice(1), order[0]];
    const pool = el("p", { class: "chips" });
    const answer = el("p", { class: "chips answer" });
    const feedback = el("p", { class: "feedback", hidden: true });
    const chip = word => {
      const node = el("button", { type: "button", class: "chip" }, word);
      node.addEventListener("click", () => {
        (node.parentElement === pool ? answer : pool).append(node);
        feedback.hidden = true;
      });
      return node;
    };
    order.forEach(word => pool.append(chip(word)));
    const check = () => {
      const given = [...answer.children].map(c => c.textContent).join(" ");
      const ok = sameAnswer(given, [sentence]);
      feedback.hidden = false;
      feedback.className = `feedback ${ok ? "ok" : "bad"}`;
      feedback.textContent = ok ? "Correct." : pool.children.length ? "Use all the words." : `Not quite. The answer is: ${sentence}`;
    };
    return el("li", {}, pool, answer, el("p", { class: "controls" }, button("Check", check), button("Listen", () => speak(sentence))), feedback);
  });
  return el("div", { class: "widget order" }, el("p", { class: "hint" }, "Click the words in the right order. Click a word again to move it back."), el("ol", {}, rows));
};

widgets.speak = text => {
  const [prompt, extra = ""] = text.split(/\n---\n/);
  const targets = (extra.match(/use:\s*(.+)/i)?.[1] ?? "").split(",").map(t => t.trim()).filter(Boolean);
  const result = el("div", { class: "result" });
  const recorder = recorderButton(output => {
    if (output.error) return result.replaceChildren(el("p", { class: "feedback bad" }, output.error));
    const parts = [el("audio", { controls: true, src: output.url })];
    if (output.transcript) {
      const count = wordsOf(output.transcript).length;
      const perMinute = Math.round(count / Math.max(output.seconds / 60, 0.1));
      parts.push(el("p", {}, el("strong", {}, "What the browser heard: "), output.transcript),
        el("p", { class: "status" }, `${count} words in ${Math.round(output.seconds)} seconds, about ${perMinute} words per minute. Around 100 to 130 is a comfortable interview pace.`));
      if (targets.length) {
        const heard = ` ${normalize(output.transcript)} `;
        parts.push(el("ul", { class: "targets" }, targets.map(t => {
          const used = heard.includes(` ${normalize(t)} `);
          return el("li", { class: used ? "word-hit" : "word-miss" }, `${used ? "Used" : "Not heard"}: ${t}`);
        })));
      }
      parts.push(el("p", { class: "hint" }, "The transcript is a guide, not a grade. Listen to your recording too."));
    }
    result.replaceChildren(...parts);
  });
  return el("div", { class: "widget speak" },
    el("p", { class: "prompt" }, prompt.trim()),
    targets.length ? el("p", { class: "hint" }, `Try to use: ${targets.join(", ")}`) : null,
    el("p", { class: "controls" }, recorder),
    result);
};

let writeCount = 0;
widgets.write = text => {
  const [prompt, model] = text.split(/\n---\n/);
  const key = `${location.pathname}#${writeCount++}`;
  const area = el("textarea", { rows: 6, "aria-label": "Your answer" });
  area.value = state.writing[key] ?? "";
  const count = el("span", { class: "status" });
  const update = () => { count.textContent = `${wordsOf(area.value).length} words`; };
  area.addEventListener("input", () => {
    state.writing[key] = area.value;
    save();
    update();
  });
  update();
  const modelBox = el("div", { class: "model", hidden: true }, el("p", { class: "hint" }, "One possible answer:"),
    ...model.trim().split("\n").filter(Boolean).map(line => el("p", {}, line)));
  const toggle = button("Show a model answer", () => {
    modelBox.hidden = !modelBox.hidden;
    toggle.textContent = modelBox.hidden ? "Show a model answer" : "Hide the model answer";
  });
  return el("div", { class: "widget write" }, el("p", { class: "prompt" }, prompt.trim()), area,
    el("p", { class: "controls" }, toggle, count), modelBox);
};

widgets.vocab = text => {
  const rows = text.split("\n").map(l => l.trim()).filter(Boolean).map(line => line.split(" | "));
  return el("table", { class: "vocab-table" },
    el("thead", {}, el("tr", {}, el("th", { scope: "col" }, "Word"), el("th", { scope: "col" }, "Meaning"), el("th", { scope: "col" }, "Example"))),
    el("tbody", {}, rows.map(([term, meaning, example]) => el("tr", {},
      el("td", {}, sayButton(term), term), el("td", {}, meaning), el("td", {}, sayButton(example), example)))));
};

function sayButton(text) {
  return synth ? el("button", { type: "button", class: "say", "aria-label": `Listen: ${text}`, onclick: () => { stopSpeaking(); speak(text); } }, "▶") : "";
}

for (const code of document.querySelectorAll("pre > code[class^='language-']")) {
  const type = code.className.replace("language-", "");
  if (!widgets[type]) continue;
  try {
    code.parentElement.replaceWith(widgets[type](code.textContent.replace(/\n$/, "")));
  } catch (error) {
    console.error(`Could not build the ${type} exercise`, error);
  }
}

for (const cell of document.querySelectorAll("[data-say]")) {
  cell.prepend(sayButton(cell.dataset.say || cell.textContent.trim()));
}

// Lesson pages: time spent and completion

const lessonPage = document.querySelector("[data-lesson-page]");
if (lessonPage) {
  const id = lessonPage.dataset.lessonPage;
  const status = document.querySelector("[data-complete-status]");
  const complete = document.querySelector("[data-complete]");
  let active = 0;
  let since = document.visibilityState === "visible" ? Date.now() : null;
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") since = Date.now();
    else if (since) { active += Date.now() - since; since = null; }
  });
  const minutesSpent = () => Math.min(120, Math.round((active + (since ? Date.now() - since : 0)) / 60000));
  const show = () => {
    const done = state.lessons[id];
    if (done) {
      status.textContent = `Done on ${done.done}. Doing it again is great practice.`;
      complete.textContent = "I did it again";
    }
  };
  complete.addEventListener("click", () => {
    const minutes = Math.max(1, minutesSpent());
    state.lessons[id] = { done: today(), minutes: (state.lessons[id]?.minutes ?? 0) + minutes };
    addMinutes(minutes);
    active = 0;
    since = Date.now();
    show();
    status.textContent = `Saved: ${minutes} ${minutes === 1 ? "minute" : "minutes"}. Your streak is ${streak()} ${streak() === 1 ? "day" : "days"}.`;
  });
  show();
}

for (const item of document.querySelectorAll("[data-lesson]")) {
  const done = state.lessons[item.dataset.lesson];
  if (done) {
    item.classList.add("is-done");
    item.querySelector("[data-lesson-status]").textContent = "Done ·";
  }
}

// Flashcards

const INTERVALS = [0, 1, 3, 7, 14, 30];
const NEW_PER_DAY = 12;

function addDays(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return dayKey(date);
}

function dueCards(vocab) {
  const now = today();
  const due = vocab.filter(v => state.cards[v.term] && state.cards[v.term].due <= now);
  const allowance = Math.max(0, NEW_PER_DAY - (state.newCards[now] ?? 0));
  const fresh = vocab.filter(v => !state.cards[v.term]).slice(0, allowance);
  return { due, fresh };
}

async function showDueCount() {
  const label = document.querySelector("[data-due]");
  if (!label) return;
  const { due, fresh } = dueCards(await getJson("vocab.json"));
  const total = due.length + fresh.length;
  label.textContent = total ? `(${total})` : "";
}

const deck = document.querySelector("[data-flashcards]");
if (deck) startFlashcards(deck).catch(() => {
  deck.replaceChildren(el("p", {}, "The word list did not load. Reload the page to try again."));
});

async function startFlashcards(container) {
  const vocab = await getJson("vocab.json");
  const { due, fresh } = dueCards(vocab);
  let queue = shuffle([...due, ...fresh]);
  const started = Date.now();
  let reviewed = 0;

  const finish = () => {
    addMinutes(Math.round((Date.now() - started) / 60000));
    const next = Object.values(state.cards).map(c => c.due).filter(d => d > today()).sort()[0];
    container.replaceChildren(el("div", { class: "card done" },
      el("h2", {}, reviewed ? "Done for today" : "Nothing to review today"),
      el("p", {}, reviewed ? `You reviewed ${reviewed} ${reviewed === 1 ? "card" : "cards"}.` : "Come back tomorrow, or do a lesson."),
      next ? el("p", { class: "hint" }, `Next review: ${next}.`) : null));
  };

  const show = () => {
    if (!queue.length) return finish();
    const card = queue[0];
    const back = el("div", { class: "card-back", hidden: true },
      el("p", { class: "card-meaning" }, card.meaning),
      el("p", { class: "card-example" }, sayButton(card.example), card.example));
    const grade = el("p", { class: "controls", hidden: true },
      button("Again", () => answer(false)),
      button("I knew it", () => answer(true), { class: "button button-small button-main" }));
    const flip = button("Show meaning", () => {
      back.hidden = false;
      grade.hidden = false;
      flip.hidden = true;
    }, { class: "button button-small button-main" });
    container.replaceChildren(el("div", { class: "card" },
      el("p", { class: "status" }, `${queue.length} left`),
      el("p", { class: "card-term" }, sayButton(card.term), card.term),
      back, el("p", { class: "controls" }, flip), grade));
    stopSpeaking();
    speak(card.term);
  };

  const answer = known => {
    const card = queue.shift();
    const isNew = !state.cards[card.term];
    if (isNew) state.newCards[today()] = (state.newCards[today()] ?? 0) + 1;
    const box = known ? Math.min((state.cards[card.term]?.box ?? 0) + 1, INTERVALS.length - 1) : 0;
    state.cards[card.term] = { box, due: known ? addDays(INTERVALS[box]) : today() };
    if (!known) queue.push(card);
    reviewed++;
    save();
    show();
  };

  if (!queue.length) return finish();
  container.replaceChildren(el("div", { class: "card" },
    el("h2", {}, `${queue.length} ${queue.length === 1 ? "card" : "cards"} for today`),
    el("p", {}, `${due.length} to review and ${fresh.length} new.`),
    el("p", { class: "controls" }, button("Start", show, { class: "button button-main" }))));
}

for (const row of document.querySelectorAll("tr[data-term]")) {
  const card = state.cards[row.dataset.term];
  if (card?.box >= 3) row.classList.add("is-learned");
}

// Home and progress

function fill(name, value) {
  document.querySelectorAll(`[data-stat="${name}"]`).forEach(node => { node.textContent = value; });
}

async function refreshStats() {
  fill("streak", streak());
  fill("week", minutesSince(7));
  fill("total", Object.values(state.days).reduce((a, b) => a + b, 0));
  fill("words", Object.values(state.cards).filter(c => c.box >= 3).length);
  if (!document.querySelector("[data-stat='lessons'], [data-today], [data-unit-progress]")) return;
  const course = await getJson("course.json");
  fill("lessons", `${course.filter(l => state.lessons[l.id]).length} / ${course.length}`);

  for (const node of document.querySelectorAll("[data-unit-progress]")) {
    const inUnit = course.filter(l => l.unit === node.dataset.unitProgress);
    const done = inUnit.filter(l => state.lessons[l.id]).length;
    node.textContent = `${done} / ${inUnit.length}`;
    node.style.setProperty("--done", inUnit.length ? done / inUnit.length : 0);
    node.classList.toggle("is-complete", done > 0 && done === inUnit.length);
  }

  const card = document.querySelector("[data-today]");
  if (!card || !course.length) return;
  const set = (name, value) => { const node = card.querySelector(`[data-today-${name}]`); if (node) node.textContent = value; };
  set("date", new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" }));
  const doneToday = course.filter(l => state.lessons[l.id]?.done === today());
  const next = course.find(l => !state.lessons[l.id]);
  if (!next) {
    set("title", "You have finished every lesson available");
    set("summary", "Review your words, repeat a lesson, or start a new unit.");
    card.querySelector("[data-today-link]").remove();
    set("unit", "");
    set("minutes", "");
    return;
  }
  set("unit", `Unit ${next.unitNumber} · ${next.unitTitle}`);
  set("title", next.title);
  set("minutes", doneToday.length ? `You already did ${doneToday.length} today. This one takes about ${next.minutes} minutes.` : `About ${next.minutes} minutes`);
  const link = card.querySelector("[data-today-link]");
  link.href = next.url;
  link.textContent = Object.keys(state.lessons).length ? "Continue" : "Start lesson";
  const summary = card.querySelector("[data-today-summary]");
  if (summary) summary.hidden = next.id !== course[0].id;
}

refreshStats().catch(console.error);
showDueCount().catch(console.error);

const daysList = document.querySelector("[data-days]");
if (daysList) {
  const max = Math.max(60, ...Object.values(state.days));
  for (let i = 13; i >= 0; i--) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    const minutes = state.days[dayKey(date)] ?? 0;
    daysList.append(el("li", {},
      el("span", { class: "day-label" }, date.toLocaleDateString("en-US", { weekday: "short", day: "numeric" })),
      el("span", { class: "day-bar", style: `--value:${minutes / max}` }),
      el("span", { class: "day-minutes" }, minutes ? `${minutes} min` : "")));
  }
}

const settings = document.querySelector("[data-settings]");
if (settings) {
  const note = document.querySelector("[data-voice-note]");
  const fillVoices = () => {
    const ranked = rankedVoices();
    settings.elements.voice.replaceChildren(...ranked.map(v => el("option", { value: v.name }, `${v.name} (${v.lang})`)));
    if (ranked[0]) settings.elements.voice.value = ranked[0].name;
    note.textContent = !synth ? "This browser cannot read text aloud. Use Chrome, Edge or Safari."
      : ranked.length ? `${ranked.length} English voices on this device.` : "Loading voices…";
  };
  fillVoices();
  document.addEventListener("voices-ready", fillVoices);
  settings.elements.rate.value = String(currentRate());
  settings.addEventListener("change", () => {
    state.settings.voice = settings.elements.voice.value;
    state.settings.rate = settings.elements.rate.value;
    save();
  });
  document.querySelector("[data-test-voice]").addEventListener("click", () => {
    stopSpeaking();
    speak("Hi! I usually start work at eight, and this week I'm working on a new API.");
  });
}

document.querySelector("[data-export]")?.addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
  const link = el("a", { href: URL.createObjectURL(blob), download: `english-path-progress-${today()}.json` });
  document.body.append(link);
  link.click();
  link.remove();
});

document.querySelector("[data-import]")?.addEventListener("change", async event => {
  const status = document.querySelector("[data-import-status]");
  const file = event.target.files[0];
  if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    if (typeof data !== "object" || !data.lessons || !data.days) throw new Error("not a progress file");
    Object.assign(state, EMPTY(), data);
    save();
    status.textContent = "Progress imported. Reloading…";
    setTimeout(() => location.reload(), 800);
  } catch {
    status.textContent = "That file is not an English Path progress file.";
  }
});

// Verbs: search, filter and practice

const verbTools = document.querySelector("[data-verb-tools]");
if (verbTools) {
  const search = verbTools.querySelector("[data-verb-search]");
  const tabs = [...verbTools.querySelectorAll("[data-verb-filter]")];
  const rows = [...document.querySelectorAll("[data-verb-row]")];
  const empty = document.querySelector("[data-verb-empty]");
  let kind = "all";
  const plain = text => text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const apply = () => {
    const query = plain(search.value.trim());
    let shown = 0;
    for (const row of rows) {
      const visible = (kind === "all" || row.dataset.kind === kind) && plain(row.dataset.search).includes(query);
      row.hidden = !visible;
      if (visible) shown++;
    }
    empty.hidden = shown > 0;
  };
  search.addEventListener("input", apply);
  for (const tab of tabs) {
    tab.addEventListener("click", () => {
      kind = tab.dataset.verbFilter;
      tabs.forEach(t => t.setAttribute("aria-pressed", String(t === tab)));
      apply();
      document.dispatchEvent(new CustomEvent("verb-filter", { detail: kind }));
    });
  }
}

const verbPractice = document.querySelector("[data-verb-practice]");
if (verbPractice) {
  getJson("verbs.json").then(verbs => startVerbPractice(verbPractice, verbs)).catch(() => {
    verbPractice.replaceChildren(el("p", {}, "The verbs did not load. Reload the page to try again."));
  });
}

function startVerbPractice(container, verbs) {
  let kind = "all";
  let right = 0;
  let total = 0;
  let last = null;
  document.addEventListener("verb-filter", event => {
    kind = event.detail;
    next();
  });

  // Verbs you miss get more weight, verbs you know well get less.
  const weight = verb => {
    const record = state.verbs[verb.slug] ?? { right: 0, wrong: 0 };
    return Math.max(1, 1 + record.wrong * 3 - record.right);
  };

  const pick = () => {
    const pool = verbs.filter(v => (kind === "all" || (kind === "regular") === v.regular) && v.slug !== last);
    let roll = Math.random() * pool.reduce((sum, v) => sum + weight(v), 0);
    for (const verb of pool) {
      roll -= weight(verb);
      if (roll <= 0) return verb;
    }
    return pool[0];
  };

  const next = () => {
    const verb = pick();
    if (!verb) return;
    last = verb.slug;
    const pastInput = el("input", { type: "text", autocomplete: "off", autocapitalize: "off", spellcheck: "false", "aria-label": "Past" });
    const partInput = el("input", { type: "text", autocomplete: "off", autocapitalize: "off", spellcheck: "false", "aria-label": "Past participle" });
    const feedback = el("p", { class: "feedback", role: "status" }, "Press Enter to check, and Enter again for the next verb.");
    const nextButton = button("Next verb", next, { class: "button button-small button-main", hidden: true });
    const check = () => {
      if (!nextButton.hidden) return next();
      const pastOk = sameAnswer(pastInput.value, verb.past);
      const partOk = sameAnswer(partInput.value, verb.participle);
      pastInput.classList.toggle("ok", pastOk);
      pastInput.classList.toggle("bad", !pastOk);
      partInput.classList.toggle("ok", partOk);
      partInput.classList.toggle("bad", !partOk);
      const record = state.verbs[verb.slug] ?? { right: 0, wrong: 0 };
      total++;
      if (pastOk && partOk) {
        right++;
        record.right++;
        feedback.className = "feedback ok";
        feedback.textContent = "Correct.";
      } else {
        record.wrong++;
        feedback.className = "feedback bad";
        feedback.textContent = `${verb.base} → ${verb.past.join(" / ")} → ${verb.participle.join(" / ")}`;
      }
      state.verbs[verb.slug] = record;
      save();
      speak(`${verb.base}, ${verb.past[0]}, ${verb.participle[0]}`);
      if (verb.memory) memory.replaceChildren(sayButton(verb.memory), verb.memory);
      checkButton.hidden = true;
      nextButton.hidden = false;
      score.textContent = `${right} of ${total} right in this session`;
      // Focus stays in the input: pressing Enter again goes to the next verb.
    };
    const checkButton = button("Check", check, { class: "button button-small button-main" });
    for (const input of [pastInput, partInput]) {
      input.addEventListener("keydown", event => { if (event.key === "Enter") check(); });
    }
    const score = el("p", { class: "status" }, total ? `${right} of ${total} right in this session` : "");
    const memory = el("p", { class: "card-example" });
    container.replaceChildren(
      el("p", { class: "card-term" }, sayButton(verb.base), verb.base),
      el("p", { class: "card-meaning" }, verb.meaning),
      el("div", { class: "verb-inputs" },
        el("label", {}, "Past", pastInput),
        el("label", {}, "Past participle", partInput)),
      el("p", { class: "controls" }, checkButton, nextButton,
        el("a", { href: `verbs/${verb.slug}/`, class: "button button-small" }, "See the verb")),
      feedback,
      memory,
      score);
    pastInput.focus({ preventScroll: true });
  };

  next();
}
