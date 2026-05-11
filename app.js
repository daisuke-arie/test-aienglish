const steps = [
  "1/7 今日のひとこと",
  "2/7 やさしい英語",
  "3/7 意味を確認",
  "4/7 発音練習",
  "5/7 英語を聞く",
  "6/7 漫画で練習",
  "7/7 AI先生と会話",
  "まとめ",
];

const state = {
  step: 0,
  japaneseInput: "",
  choices: [],
  selected: null,
  meaning: null,
  pronunciation: null,
  comic: null,
  chat: [],
  audioMessage: "",
};

const screen = document.querySelector("#screen");
const stepLabel = document.querySelector("#stepLabel");
const progressBar = document.querySelector("#progressBar");

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function updateHeader() {
  stepLabel.textContent = steps[state.step] || steps[0];
  const current = state.step >= 7 ? 7 : state.step + 1;
  progressBar.style.width = `${(current / 7) * 100}%`;
}

function setScreen(html) {
  updateHeader();
  screen.innerHTML = html;
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function speakEnglish(text, speed = "normal") {
  if (!("speechSynthesis" in window) || !("SpeechSynthesisUtterance" in window)) {
    return false;
  }

  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  const voices = window.speechSynthesis.getVoices();
  const englishVoice = voices.find((voice) => voice.lang.startsWith("en"));
  if (englishVoice) utterance.voice = englishVoice;
  utterance.lang = englishVoice?.lang || "en-US";
  utterance.rate = speed === "slow" ? 0.72 : 0.92;
  utterance.pitch = 1;
  window.speechSynthesis.speak(utterance);
  return true;
}

function playSelectedEnglish(speed = "normal") {
  const ok = speakEnglish(state.selected?.english || "", speed);
  const speedText = speed === "slow" ? "ゆっくり" : "普通の速さで";
  return ok
    ? `英語音声を${speedText}読み上げています。聞こえたら、あとから一緒に言ってみましょう。`
    : "このブラウザでは音声読み上げに対応していないようです。Chrome、Edge、Safariでお試しください。";
}

function playComicLine() {
  const lines = [state.comic?.question, state.comic?.answer].filter(Boolean).join(". ");
  const ok = speakEnglish(lines, "slow");
  return ok
    ? "2つのセリフをゆっくり読み上げています。"
    : "このブラウザでは音声読み上げに対応していないようです。";
}

function renderInput() {
  state.step = 0;
  const template = document.querySelector("#inputTemplate").content.cloneNode(true);
  screen.innerHTML = "";
  screen.appendChild(template);
  updateHeader();
  document.querySelector("#japaneseInput").value = state.japaneseInput;
}

function makeEnglishOptions(userInput) {
  const cleanInput = userInput.trim() || "今日は友だちとランチに行きました";
  const isPark = cleanInput.includes("公園") || cleanInput.includes("孫");
  const isLunch = cleanInput.includes("ランチ") || cleanInput.includes("友だち");

  if (isPark) {
    return [
      {
        english: "I went to the park with my grandchild today.",
        translation: "今日は孫と公園に行きました。",
        recommended: true,
        reason: "まずは1番が言いやすいです。短くて、そのまま使えます。",
      },
      {
        english: "I had fun at the park with my grandchild.",
        translation: "孫と公園で楽しく過ごしました。",
        recommended: false,
      },
      {
        english: "I enjoyed going to the park with my grandchild today.",
        translation: "今日は孫と公園に行って楽しみました。",
        recommended: false,
      },
    ];
  }

  if (isLunch) {
    return [
      {
        english: "I had lunch with my friend today.",
        translation: "今日は友だちとランチをしました。",
        recommended: true,
        reason: "まずは1番が言いやすいです。短くて会話でよく使います。",
      },
      {
        english: "I went to lunch with my friend.",
        translation: "友だちとランチに行きました。",
        recommended: false,
      },
      {
        english: "I enjoyed lunch with my friend today.",
        translation: "今日は友だちとのランチを楽しみました。",
        recommended: false,
      },
    ];
  }

  return [
    {
      english: "I had a good day today.",
      translation: "今日はよい一日でした。",
      recommended: true,
      reason: "まずは1番が言いやすいです。いろいろな日に使えます。",
    },
    {
      english: "I enjoyed my day today.",
      translation: "今日は楽しく過ごしました。",
      recommended: false,
    },
    {
      english: "Today was a nice day for me.",
      translation: "今日は私にとってよい日でした。",
      recommended: false,
    },
  ];
}

function explainMeaning(sentence) {
  const maps = {
    "I went to the park with my grandchild today.": {
      translation: "今日は孫と公園に行きました。",
      words: [
        ["I", "私は"],
        ["went", "行きました"],
        ["to the park", "公園へ"],
        ["with my grandchild", "孫と一緒に"],
        ["today", "今日"],
      ],
      scene: "友だちや先生に、今日したことを短く話すときに使えます。",
      tip: "全部を完璧に言おうとしなくて大丈夫です。まずは I went to the park まで言えれば十分です。",
    },
    "I had lunch with my friend today.": {
      translation: "今日は友だちとランチをしました。",
      words: [
        ["I", "私は"],
        ["had lunch", "ランチをしました"],
        ["with my friend", "友だちと一緒に"],
        ["today", "今日"],
      ],
      scene: "家族や知り合いに、今日の出来事を話すときに使えます。",
      tip: "had lunch は「ランチを食べた」と言いたいときによく使う便利な言い方です。",
    },
  };

  return (
    maps[sentence.english] || {
      translation: sentence.translation,
      words: [
        ["I", "私は"],
        ["had", "過ごしました、しました"],
        ["a good day", "よい一日"],
        ["today", "今日"],
      ],
      scene: "一日の感想を、短くやさしく伝えるときに使えます。",
      tip: "短い英語でも気持ちは伝わります。ゆっくり言ってみましょう。",
    }
  );
}

function makePronunciation(sentence) {
  const text = sentence.english;
  if (text.includes("park")) {
    return {
      reading: "アイ ウェントゥ ザ パーク / ウィズ マイ グランドチャイルド / トゥデイ",
      chunks: "I went to the park / with my grandchild / today",
      stress: "park、grandchild、today",
      linking: "went to は「ウェントゥ」のようにつなげると自然です。",
      advice: "ゆっくり3つに区切って言えば大丈夫です。最後の today を少し明るく言いましょう。",
    };
  }

  if (text.includes("lunch")) {
    return {
      reading: "アイ ハド ランチ / ウィズ マイ フレンド / トゥデイ",
      chunks: "I had lunch / with my friend / today",
      stress: "lunch、friend、today",
      linking: "with my は「ウィズ マイ」と軽く続けて言います。",
      advice: "lunch は短く「ランチ」。口を大きくしすぎず、楽に言ってみましょう。",
    };
  }

  return {
    reading: "アイ ハド ア グッド デイ / トゥデイ",
    chunks: "I had a good day / today",
    stress: "good day、today",
    linking: "had a は「ハダ」のように軽くつながります。",
    advice: "good day を少しゆっくり言うと、気持ちが伝わりやすくなります。",
  };
}

function makeComic(sentence) {
  const isPark = sentence.english.includes("park");
  const isLunch = sentence.english.includes("lunch");

  if (isPark) {
    return {
      title: "友だちに今日の出来事を話す",
      first: "友だちが、今日何をしたのか聞いています。",
      question: "What did you do today?",
      second: "あなたが笑顔で、公園に行ったことを伝えます。",
      answer: sentence.english,
      point: "What did you do today? と聞かれたら、今日したことを1文で答えれば大丈夫です。",
    };
  }

  if (isLunch) {
    return {
      title: "先生にランチの話をする",
      first: "AI先生が、今日の楽しかったことを聞いています。",
      question: "What was fun today?",
      second: "あなたが、友だちとのランチを話します。",
      answer: sentence.english,
      point: "with my friend を足すだけで、誰と一緒だったか伝えられます。",
    };
  }

  return {
    title: "一日の感想を短く話す",
    first: "AI先生が、今日がどんな日だったか聞いています。",
    question: "How was your day?",
    second: "あなたが、やさしい英語で今日の感想を答えます。",
    answer: sentence.english,
    point: "短い一文で十分です。まずは声に出すことを大切にしましょう。",
  };
}

function teacherReply(userText) {
  const text = userText.trim();
  if (!text) return "ゆっくりで大丈夫です。短い英語を1つ入れてみましょう。";
  if (text.length < 8) return "Good. Can you say one more word?";
  if (text.toLowerCase().includes("fun") || text.toLowerCase().includes("good")) {
    return "Very good. It sounds happy. Was it fun?";
  }
  return "Nice. You said it well. How did you feel?";
}

function renderChoices() {
  state.step = 1;
  const cards = state.choices
    .map(
      (choice, index) => `
        <article class="choice-card">
          ${choice.recommended ? '<span class="badge">おすすめ</span>' : ""}
          <p class="english">${escapeHtml(choice.english)}</p>
          <p class="translation">${escapeHtml(choice.translation)}</p>
          <button class="primary-action" data-action="selectEnglish" data-index="${index}">この英語で練習する</button>
        </article>
      `,
    )
    .join("");

  const recommendation = state.choices.find((choice) => choice.recommended)?.reason || "まずは1番が言いやすいです。";

  setScreen(`
    <section class="panel">
      <h2 class="section-title">やさしい英語を3つ作りました</h2>
      <p class="help-text">${escapeHtml(recommendation)}</p>
      <div class="choice-list">${cards}</div>
      <div class="button-row two">
        <button class="secondary-action" data-action="remake">別の英語にする</button>
        <button class="quiet-action" data-action="restart">最初に戻る</button>
      </div>
    </section>
  `);
}

function renderMeaning() {
  state.step = 2;
  state.meaning = explainMeaning(state.selected);
  const words = state.meaning.words
    .map(([word, meaning]) => `<li><strong>${escapeHtml(word)}</strong>：${escapeHtml(meaning)}</li>`)
    .join("");

  setScreen(`
    <section class="panel">
      <h2 class="section-title">意味を確認しましょう</h2>
      <p class="english">${escapeHtml(state.selected.english)}</p>
      <p class="translation">${escapeHtml(state.meaning.translation)}</p>
      <ul class="word-list">${words}</ul>
      <div class="info-grid">
        <div class="info-box">
          <h3>使う場面</h3>
          <p>${escapeHtml(state.meaning.scene)}</p>
        </div>
        <div class="info-box">
          <h3>ひとこと</h3>
          <p>${escapeHtml(state.meaning.tip)}</p>
        </div>
      </div>
      <div class="button-row">
        <button class="primary-action" data-action="pronunciation">発音を練習する</button>
        <button class="secondary-action" data-action="audio">音声で聞く</button>
        <button class="quiet-action" data-action="choices">英語を選び直す</button>
      </div>
    </section>
  `);
}

function renderPronunciation() {
  state.step = 3;
  state.pronunciation = makePronunciation(state.selected);
  setScreen(`
    <section class="panel">
      <h2 class="section-title">発音をゆっくり見てみましょう</h2>
      <p class="english">${escapeHtml(state.selected.english)}</p>
      <div class="info-grid">
        <div class="info-box"><h3>読み方の目安</h3><p>${escapeHtml(state.pronunciation.reading)}</p></div>
        <div class="info-box"><h3>区切り</h3><p>${escapeHtml(state.pronunciation.chunks)}</p></div>
        <div class="info-box"><h3>強く読むところ</h3><p>${escapeHtml(state.pronunciation.stress)}</p></div>
        <div class="info-box"><h3>つなげて読むところ</h3><p>${escapeHtml(state.pronunciation.linking)}</p></div>
        <div class="info-box"><h3>発音アドバイス</h3><p>${escapeHtml(state.pronunciation.advice)}</p></div>
      </div>
      <div class="button-row">
        <button class="primary-action" data-action="audioSlow">英語を聞く</button>
        <button class="secondary-action" data-action="speak">まねして話す</button>
        <button class="quiet-action" data-action="comic">漫画で練習する</button>
      </div>
      <p class="toast" id="toast">ここで音声が流れます。まずは聞こえたまま、ゆっくりまねしてみましょう。</p>
    </section>
  `);
}

function renderAudio() {
  state.step = 4;
  setScreen(`
    <section class="panel">
      <h2 class="section-title">英語を聞いてみましょう</h2>
      <p class="english">${escapeHtml(state.selected.english)}</p>
      <p class="help-text">ボタンを押すと、ブラウザの読み上げ機能で英語が流れます。</p>
      <button class="primary-action" data-action="playAudio" data-speed="slow">ゆっくり聞く</button>
      <button class="secondary-action" data-action="playAudio" data-speed="normal">普通の速さで聞く</button>
      <button class="quiet-action" data-action="playAudio" data-speed="again">もう一度聞く</button>
      <p class="toast ${state.audioMessage ? "is-visible" : ""}" id="toast">${escapeHtml(state.audioMessage || "ここで音声が流れます。")}</p>
      <div class="button-row">
        <button class="primary-action" data-action="speak">自分で話してみる</button>
        <button class="secondary-action" data-action="comic">漫画で練習する</button>
      </div>
    </section>
  `);
}

function renderComic() {
  state.step = 5;
  state.comic = makeComic(state.selected);
  setScreen(`
    <section class="panel">
      <h2 class="section-title">${escapeHtml(state.comic.title)}</h2>
      <div class="comic-strip">
        <article class="comic-frame">
          <div class="comic-people"><span class="face">友</span><p class="plain-text">${escapeHtml(state.comic.first)}</p></div>
          <p class="speech">Friend: ${escapeHtml(state.comic.question)}</p>
        </article>
        <article class="comic-frame">
          <div class="comic-people"><span class="face">私</span><p class="plain-text">${escapeHtml(state.comic.second)}</p></div>
          <p class="speech">You: ${escapeHtml(state.comic.answer)}</p>
        </article>
      </div>
      <div class="info-box">
        <h3>練習ポイント</h3>
        <p>${escapeHtml(state.comic.point)}</p>
      </div>
      <div class="button-row">
        <button class="primary-action" data-action="playLine">セリフを聞く</button>
        <button class="secondary-action" data-action="speak">声に出して練習する</button>
        <button class="quiet-action" data-action="chat">AI先生と会話する</button>
      </div>
      <p class="toast" id="toast">ここでセリフの音声が流れます。</p>
    </section>
  `);
}

function renderChat() {
  state.step = 6;
  if (state.chat.length === 0) {
    state.chat.push({ from: "teacher", text: state.comic?.question || "What did you do today?" });
  }

  const messages = state.chat
    .map((message) => `<div class="message ${message.from}">${escapeHtml(message.text)}</div>`)
    .join("");

  setScreen(`
    <section class="panel">
      <h2 class="section-title">AI先生と短く話しましょう</h2>
      <p class="help-text">1文だけで大丈夫です。困ったら、練習した英文をそのまま入れてください。</p>
      <div class="chat-box">${messages}</div>
      <form class="chat-form" data-action="chatForm">
        <label class="large-label" for="chatInput">返事を入力する</label>
        <input id="chatInput" type="text" placeholder="${escapeHtml(state.selected.english)}" />
        <button class="primary-action" type="submit">送る</button>
      </form>
      <div class="button-row">
        <button class="secondary-action" data-action="practiceAgain">もう一度練習する</button>
        <button class="quiet-action" data-action="summary">今日のまとめを見る</button>
      </div>
    </section>
  `);
}

function renderSummary() {
  state.step = 7;
  setScreen(`
    <section class="panel">
      <h2 class="section-title">今日のまとめ</h2>
      <div class="summary-list">
        <article class="summary-item"><h3>今日の日本語</h3><p>${escapeHtml(state.japaneseInput)}</p></article>
        <article class="summary-item"><h3>選んだ英語</h3><p>${escapeHtml(state.selected.english)}</p></article>
        <article class="summary-item"><h3>発音ポイント</h3><p>${escapeHtml(state.pronunciation?.linking || "区切ってゆっくり言いましょう。")}</p></article>
        <article class="summary-item"><h3>会話練習</h3><p>短い英語で返事をする練習ができました。</p></article>
      </div>
      <p class="finish-message">今日も1つ英語で言えました</p>
      <button class="primary-action" data-action="restart">もう一度練習する</button>
    </section>
  `);
}

function showToast(message) {
  const toast = document.querySelector("#toast");
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add("is-visible");
}

screen.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;

  const action = button.dataset.action;
  if (action === "makeEnglish") {
    const input = document.querySelector("#japaneseInput").value.trim();
    state.japaneseInput = input || "今日は友だちとランチに行きました";
    state.choices = makeEnglishOptions(state.japaneseInput);
    renderChoices();
  }

  if (action === "selectEnglish") {
    state.selected = state.choices[Number(button.dataset.index)];
    renderMeaning();
  }

  if (action === "remake") {
    state.choices = makeEnglishOptions(`${state.japaneseInput} 別案`);
    renderChoices();
  }

  if (action === "restart") {
    state.step = 0;
    state.japaneseInput = "";
    state.choices = [];
    state.selected = null;
    state.chat = [];
    state.audioMessage = "";
    renderInput();
  }

  if (action === "choices") renderChoices();
  if (action === "pronunciation") renderPronunciation();
  if (action === "audio" || action === "audioSlow") renderAudio();
  if (action === "comic") renderComic();
  if (action === "chat") renderChat();
  if (action === "summary") renderSummary();

  if (action === "speak") {
    showToast("声に出してみましょう。少し止まっても大丈夫です。");
  }

  if (action === "playLine") {
    showToast(playComicLine());
  }

  if (action === "playAudio") {
    const speed = button.dataset.speed === "slow" ? "slow" : "normal";
    state.audioMessage = playSelectedEnglish(speed);
    renderAudio();
  }

  if (action === "practiceAgain") {
    state.chat = [];
    renderChat();
  }
});

screen.addEventListener("submit", (event) => {
  const form = event.target.closest("form");
  if (!form || form.dataset.action !== "chatForm") return;
  event.preventDefault();
  const input = document.querySelector("#chatInput");
  const userText = input.value.trim() || state.selected.english;
  state.chat.push({ from: "user", text: userText });
  state.chat.push({ from: "teacher", text: teacherReply(userText) });
  renderChat();
});

renderInput();
