const terms = [
  {
    id: "emergent-narrative",
    name: "涌现叙事",
    english: "Emergent narrative",
    reading: "如果虚拟环境要让参与者自由行动，预先决定每个情节就会遇到困难。Aylett 由此提出一种可能的方向：让虚拟角色与参与者的互动生成可被体验为叙事的事件，同时考虑规则、角色行为和社会在场如何约束这一过程。",
    source: "Ruth Aylett，Narrative in Virtual Environments: Towards Emergent Narrative（1999）",
    url: "https://cdn.aaai.org/Symposia/Fall/1999/FS-99-01/FS99-01-014.pdf",
    prompts: [
      "用自己的话界定涌现叙事，指出叙事事件由什么产生。",
      "在这段材料里，作者用这个术语回应虚拟环境中的哪一组矛盾？",
      "作者为何称它为一种可能方向？说明互动生成与设计约束如何共存。",
      "如果玩家只能选择几个预写结局，你会如何判断是否适用这一概念？写出你需要检查的证据。"
    ],
    answers: [
      "叙事事件可以由参与者的行为、角色之间的互动及系统规则共同生成，事件的具体组合在运行中形成。",
      "矛盾在于参与者希望自由行动，但固定脚本要求事件按预定方式或顺序发生。",
      "作者在探索兼顾参与自由与叙事组织的方案。角色行为与环境规则仍会影响哪些事件可能发生，是否能形成连贯叙事要结合具体体验判断。",
      "先检查中间事件、角色反应及其因果关系是否由交互动态产生。预写结局允许分支选择，但仅凭结局数量不足以判断。"
    ]
  },
  {
    id: "affordance",
    name: "可供性",
    english: "Affordance",
    reading: "Norman 用界面中的光标变化说明设计惯例的作用。光标变成手形会让熟悉这一惯例的人预期可以点击。手形提示传递了可行动的信息，具体操作是否可行仍取决于界面系统与使用者的关系。",
    source: "Donald Norman，Affordance, Conventions and Design（1999）",
    url: "https://jnd.org/affordance-conventions-and-design-part-2/",
    prompts: [
      "用自己的话说明可供性所指的行动可能性，并说明它与行动者的关系。",
      "在光标例子中，哪些是实际可做的动作，哪些是提示？",
      "作者为什么重视区分实际的行动可能性与使用者感知到的可能性？",
      "选一个互动叙事作品的交互点，分别描述系统支持的动作、界面提示，以及你会如何验证玩家读懂了提示。"
    ],
    answers: [
      "行动可能性取决于环境或对象的属性与行动者能力的关系。",
      "系统是否接受点击并执行具体操作属于实际可行性。光标变成手形是依赖使用惯例的提示。",
      "界面可以支持一种动作，也可能因为提示不清而让人忽略它。区分两者有助于判断应改变操作能力还是提示设计。",
      "例如场景支持点击门把手开门，手形光标提示可互动。可观察初次玩家在无说明时是否尝试点击、能否预判结果，并和系统真实响应核对。"
    ]
  }
];

const stages = ["术语理解", "语境理解", "立场推断", "判断取用"];
const storageKey = "gaoxu-paper-terms-v1";
const learner = "高旭";
const subject = "论文术语";
const attemptTable = "quiz_attempts_secure";
const resultTable = "quiz_item_results_secure";
const byId = Object.fromEntries(terms.map(term => [term.id, term]));
const get = id => document.getElementById(id);
let state = { drafts: {}, history: [] };
try {
  const saved = localStorage.getItem(storageKey);
  if (saved) state = JSON.parse(saved);
} catch {
  get("local-status").textContent = "本机记录无法读取。";
}

function save() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(state));
    return true;
  } catch {
    get("local-status").textContent = "本机保存失败。请保留页面，并尝试云端同步。";
    return false;
  }
}

function element(tag, text) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  return node;
}

function practice(term, round = 0) {
  const section = element("article");
  const draftId = term.id + "|" + round;
  const draft = state.drafts[draftId] || { answers: [], correction: "", checked: false, verdict: "" };
  section.append(element("h3", round ? term.name + " · 巩固第 " + round + " 轮" : term.name + " · " + term.english));
  section.append(element("p", "文献要点（转述） · " + term.reading));
  const source = element("a", term.source);
  source.href = term.url;
  section.append(source);
  const form = element("form");
  section.append(form);
  const fields = term.prompts.map((prompt, i) => {
    const label = element("label", stages[i] + " · " + prompt);
    const field = element("textarea");
    field.required = true;
    field.maxLength = 5000;
    field.value = draft.answers[i] || "";
    field.readOnly = draft.checked;
    label.append(field);
    form.append(label);
    return field;
  });
  function persistDraft() {
    state.drafts[draftId] = draft;
    save();
  }
  if (!draft.checked) {
    form.append(element("button", "完成作答，查看参考答案"));
    form.oninput = () => {
      draft.answers = fields.map(field => field.value);
      persistDraft();
    };
    form.onsubmit = event => {
      event.preventDefault();
      draft.answers = fields.map(field => field.value.trim());
      if (draft.answers.some(answer => !answer)) {
        get("local-status").textContent = "请完成四道题。";
        return;
      }
      draft.checked = true;
      persistDraft();
      section.replaceWith(practice(term, round));
    };
    return section;
  }
  form.append(element("h4", "参考答案与取用示例"));
  const list = element("ol");
  term.answers.forEach((answer, i) => list.append(element("li", stages[i] + " · " + answer)));
  form.append(list);
  const gradeLabel = element("label", "对照参考答案后自评");
  const verdict = element("select");
  verdict.required = true;
  for (const [value, label] of [["", "选择自评结果"], ["pass", "达标"], ["revise", "需要订正"]]) {
    const option = element("option", label);
    option.value = value;
    verdict.append(option);
  }
  verdict.value = draft.verdict;
  gradeLabel.append(verdict);
  const correctionLabel = element("label", "订正或补充");
  const correction = element("textarea");
  correction.maxLength = 5000;
  correction.value = draft.correction;
  correctionLabel.append(correction);
  form.append(gradeLabel, correctionLabel, element("button", "保存记录"));
  form.oninput = () => {
    draft.verdict = verdict.value;
    draft.correction = correction.value;
    persistDraft();
  };
  form.onsubmit = event => {
    event.preventDefault();
    if (verdict.value === "revise" && !correction.value.trim()) {
      get("local-status").textContent = "请写下订正内容。";
      correction.focus();
      return;
    }
    state.history.push({
      id: crypto.randomUUID(), term: term.id, round, at: new Date().toISOString(),
      answers: draft.answers, correction: correction.value.trim(), ok: verdict.value === "pass"
    });
    delete state.drafts[draftId];
    if (save()) get("local-status").textContent = "记录已保存在本机。";
    section.replaceWith(practice(term, round));
    renderRecords();
    if (unlocked) requestSync();
  };
  return section;
}

function renderRecords() {
  const sorted = [...state.history].sort((a, b) => b.at.localeCompare(a.at));
  const history = get("history");
  history.replaceChildren();
  for (const row of sorted) {
    const entry = element("details");
    const title = [byId[row.term].name, row.round ? "巩固 " + row.round : "每日训练", row.ok ? "达标" : "需订正", new Date(row.at).toLocaleString("zh-CN")];
    entry.append(element("summary", title.join(" · ")));
    row.answers.forEach((answer, i) => entry.append(element("p", stages[i] + " · " + answer)));
    if (row.correction) entry.append(element("p", "订正 · " + row.correction));
    history.append(entry);
  }
  if (!sorted.length) history.append(element("p", "尚无提交记录。"));
  const review = get("review");
  review.replaceChildren();
  for (const term of terms) {
    const rows = sorted.filter(row => row.term === term.id);
    const mistake = rows.find(row => row.round === 0 && !row.ok);
    if (!mistake) continue;
    const done = new Set(rows.filter(row => row.round && row.ok && row.at >= mistake.at).map(row => row.round));
    const next = [1, 2, 3].find(round => !done.has(round));
    if (!next) {
      review.append(element("p", term.name + " · 已完成三轮"));
    } else {
      const entry = element("details");
      entry.append(element("summary", term.name + " · 第 " + next + " 轮"));
      entry.append(practice(term, next));
      review.append(entry);
    }
  }
  if (!review.children.length) review.append(element("p", "当前没有错题。"));
}

const projectUrl = "https://iqlnwzxmtjjgzisufljd.supabase.co";
const publishableKey = "sb_publishable_jnY3xbWPgPFBd6naW35bXQ_tzZcNOTE";
let cloud, user, unlocked = false, busy = false, pending = false;
const status = text => { get("cloud-status").textContent = text; };

async function connect() {
  if (!window.supabase) throw Error("云端组件未加载");
  cloud ??= window.supabase.createClient(projectUrl, publishableKey);
  let result = await cloud.auth.getSession();
  if (result.error) throw result.error;
  if (!result.data.session) {
    result = await cloud.auth.signInAnonymously();
    if (result.error) throw result.error;
  }
  user = result.data.session.user;
  const access = await cloud.from("family_access").select("user_id").eq("user_id", user.id).maybeSingle();
  if (access.error) throw access.error;
  unlocked = Boolean(access.data);
  if (!unlocked) status("请输入原家庭暗号解锁云端。");
}

async function runCloud(action) {
  if (busy) return;
  busy = true;
  const controls = [get("sync"), get("unlock").querySelector("button")];
  controls.forEach(button => { button.disabled = true; });
  try {
    await action();
  } catch (error) {
    status("云端操作失败：" + error.message);
  } finally {
    controls.forEach(button => { button.disabled = false; });
    busy = false;
    if (pending) {
      pending = false;
      requestSync();
    }
  }
}

get("unlock").onsubmit = event => {
  event.preventDefault();
  const input = get("pass");
  const passphrase = input.value;
  input.value = "";
  if (!passphrase) {
    status("请输入原家庭暗号。");
    return;
  }
  runCloud(async () => {
    await connect();
    if (!unlocked) {
      const result = await cloud.functions.invoke("unlock-family", { body: { passphrase } });
      if (result.error) throw Error("家庭暗号未通过验证，请确认后重试。");
      await connect();
    }
    if (unlocked) await sync();
  });
};

function requestSync() {
  if (busy) {
    pending = true;
    return;
  }
  runCloud(async () => {
    await connect();
    if (unlocked) await sync();
  });
}

get("sync").onclick = requestSync;

function scopedAttempts() {
  return cloud.from(attemptTable).select("id,round_no,completed_at")
    .eq("child_name", learner).eq("quiz_id", storageKey).eq("semester", subject);
}

function scopedResults() {
  return cloud.from(resultTable).select("attempt_id,question_type,given_answer,is_correct")
    .eq("child_name", learner).eq("semester", subject);
}

async function upload(row) {
  const term = byId[row.term];
  const type = "paper_term|" + row.term;
  const existing = await scopedAttempts().eq("id", row.id).maybeSingle();
  if (existing.error) throw existing.error;
  if (!existing.data) {
    const written = await cloud.from(attemptTable).insert({
      id: row.id, created_by: user.id, child_name: learner, quiz_id: storageKey,
      semester: subject, phase: row.round ? "review|01" : "daily|01", round_no: row.round,
      total_questions: 1, correct_questions: Number(row.ok), score: row.ok ? 100 : 0, completed_at: row.at
    });
    if (written.error) {
      if (written.error.code !== "23505") throw written.error;
      const concurrent = await scopedAttempts().eq("id", row.id).maybeSingle();
      if (concurrent.error || !concurrent.data) throw concurrent.error || written.error;
    }
  }
  const details = await scopedResults().eq("attempt_id", row.id).eq("question_type", type).limit(1);
  if (details.error) throw details.error;
  if (!details.data.length) {
    const written = await cloud.from(resultTable).insert({
      attempt_id: row.id, created_by: user.id, child_name: learner, semester: subject,
      correct_char: term.name, expected_word: JSON.stringify(term.answers), question_type: type,
      given_answer: JSON.stringify({ answers: row.answers, correction: row.correction }),
      is_correct: row.ok, answered_at: row.at
    });
    if (written.error) throw written.error;
  }
  row.synced = true;
  save();
}

function parseAnswers(value) {
  try {
    const data = JSON.parse(value);
    if (Array.isArray(data?.answers) && data.answers.length === stages.length &&
        data.answers.every(answer => typeof answer === "string") && typeof data.correction === "string") return data;
  } catch {
    return null;
  }
  return null;
}

async function sync() {
  status("正在同步…");
  let uploaded = 0;
  let restored = 0;
  for (const row of state.history.filter(row => !row.synced)) {
    await upload(row);
    uploaded++;
  }
  const known = new Set(state.history.map(row => row.id));
  const pageSize = 50;
  for (let start = 0; ; start += pageSize) {
    const attempts = await scopedAttempts().order("completed_at", { ascending: false })
      .order("id").range(start, start + pageSize - 1);
    if (attempts.error) throw attempts.error;
    const missing = attempts.data.filter(row => !known.has(row.id));
    if (missing.length) {
      const results = await scopedResults().in("attempt_id", missing.map(row => row.id))
        .like("question_type", "paper_term|%");
      if (results.error) throw results.error;
      for (const result of results.data) {
        const attempt = missing.find(row => row.id === result.attempt_id);
        const term = result.question_type.slice("paper_term|".length);
        const fields = parseAnswers(result.given_answer);
        if (!Object.hasOwn(byId, term) || !fields || known.has(attempt.id)) continue;
        state.history.push({
          ...fields, id: attempt.id, term, round: attempt.round_no || 0,
          at: new Date(attempt.completed_at).toISOString(), ok: result.is_correct, synced: true
        });
        known.add(attempt.id);
        restored++;
      }
      save();
    }
    if (attempts.data.length < pageSize) break;
  }
  if (restored) renderRecords();
  status("家庭云端已解锁。已上传 " + uploaded + " 条，恢复 " + restored + " 条。");
}

for (const term of terms) get("terms").append(practice(term));
renderRecords();
runCloud(async () => {
  // Keep the existing family session on the same Pages origin. New visitors authenticate on demand.
  if (!window.supabase) return;
  cloud = window.supabase.createClient(projectUrl, publishableKey);
  const existing = await cloud.auth.getSession();
  if (existing.error) throw existing.error;
  if (existing.data.session) {
    await connect();
    if (unlocked) await sync();
  }
});
