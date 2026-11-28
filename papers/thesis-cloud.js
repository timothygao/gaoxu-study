const projectUrl = "https://iqlnwzxmtjjgzisufljd.supabase.co";
const publishableKey = "sb_publishable_jnY3xbWPgPFBd6naW35bXQ_tzZcNOTE";

(() => {
  const quiz = "gaoxu-thesis-terms-original-v1";
  const learner = "高旭";
  const semester = "论文术语";
  const type = "thesis_progress_snapshot_v1";
  const node = id => document.getElementById("thesis-" + id);
  const notice = text => { node("cloud-status").textContent = text; };
  const controls = [node("unlock").querySelector("button"), node("upload"), node("download"), node("restore")];
  let client, user, unlocked = false, busy = false, queued = false, pending, lastUploaded, selected;

  async function connect() {
    if (!window.supabase) throw Error("云端组件未加载");
    client ??= window.supabase.createClient(projectUrl, publishableKey);
    let result = await client.auth.getSession();
    if (result.error) throw result.error;
    if (!result.data.session) {
      result = await client.auth.signInAnonymously();
      if (result.error) throw result.error;
    }
    user = result.data.session.user;
    const access = await client.from("family_access").select("user_id").eq("user_id", user.id).maybeSingle();
    if (access.error) throw access.error;
    unlocked = Boolean(access.data);
    if (!unlocked) notice("请输入原家庭暗号。");
    return unlocked;
  }

  async function run(action) {
    if (busy) return;
    busy = true;
    controls.forEach(button => { button.disabled = true; });
    try {
      await action();
    } catch (error) {
      notice("云端操作失败：" + error.message);
    } finally {
      controls.forEach(button => { button.disabled = false; });
      busy = false;
      if (queued) {
        queued = false;
        backup();
      }
    }
  }

  function attempts() {
    return client.from("quiz_attempts_secure").select("id,completed_at")
      .eq("child_name", learner).eq("quiz_id", quiz).eq("semester", semester);
  }

  function snapshots() {
    return client.from("quiz_item_results_secure").select("attempt_id,given_answer")
      .eq("child_name", learner).eq("semester", semester).eq("question_type", type);
  }

  async function upload(snapshot) {
    const { id, at, content } = snapshot;
    const existing = await attempts().eq("id", id).maybeSingle();
    if (existing.error) throw existing.error;
    if (!existing.data) {
      const result = await client.from("quiz_attempts_secure").insert({
        id, created_by: user.id, child_name: learner, quiz_id: quiz, semester,
        phase: "progress-backup", total_questions: 0, correct_questions: 0, score: 0, completed_at: at
      });
      if (result.error) throw result.error;
    }

    const detail = await snapshots().eq("attempt_id", id).limit(1);
    if (detail.error) throw detail.error;
    if (!detail.data.length) {
      const result = await client.from("quiz_item_results_secure").insert({
        attempt_id: id, created_by: user.id, child_name: learner, semester,
        correct_char: "进度备份", question_type: type, given_answer: content,
        is_correct: false, answered_at: at
      });
      if (result.error) throw result.error;
    }
    lastUploaded = content;
    pending = undefined;
  }

  function backup() {
    if (busy) {
      queued = true;
      return;
    }
    run(async () => {
      if (!await connect()) return;
      const content = window.thesisProgress.snapshot();
      if (pending) await upload(pending);
      if (content !== lastUploaded) {
        pending = { id: crypto.randomUUID(), at: new Date().toISOString(), content };
        await upload(pending);
      }
      notice("当前进度已备份到家庭云端。");
    });
  }

  function validSnapshot(json) {
    try {
      const data = JSON.parse(json);
      const object = value => value && typeof value === "object" && !Array.isArray(value);
      return object(data) && ["terms", "days", "spot", "drafts"].every(key => object(data[key]));
    } catch {
      return false;
    }
  }

  node("unlock").onsubmit = event => {
    event.preventDefault();
    const input = node("pass");
    const passphrase = input.value;
    input.value = "";
    run(async () => {
      if (!await connect()) {
        if (!passphrase) return;
        const result = await client.functions.invoke("unlock-family", { body: { passphrase } });
        if (result.error) throw result.error;
        if (!await connect()) return;
      }
      notice("家庭云端已解锁。可以备份当前进度，或先查看已有备份。");
    });
  };

  node("upload").onclick = backup;
  window.addEventListener("thesis-progress", () => { if (unlocked) backup(); });

  node("download").onclick = () => run(async () => {
    selected = undefined;
    node("restore").hidden = true;
    if (!await connect()) return;
    for (let start = 0; ; start += 50) {
      const records = await attempts().order("completed_at", { ascending: false }).order("id").range(start, start + 49);
      if (records.error) throw records.error;
      if (!records.data.length) break;
      const details = await snapshots().in("attempt_id", records.data.map(row => row.id));
      if (details.error) throw details.error;
      for (const record of records.data) {
        const detail = details.data.find(row => row.attempt_id === record.id && validSnapshot(row.given_answer));
        if (!detail) continue;
        selected = detail.given_answer;
        node("restore").hidden = false;
        notice("最近备份：" + new Date(record.completed_at).toLocaleString("zh-CN") + "。恢复前会保留本机进度的副本。");
        return;
      }
      if (records.data.length < 50) break;
    }
    notice("这张卷子还没有云端备份。");
  });

  node("restore").onclick = () => run(async () => {
    if (!selected || !await connect()) return;
    const previous = window.thesisProgress.restore(selected);
    const file = new Blob([previous], { type: "application/json" });
    const url = URL.createObjectURL(file);
    const link = document.createElement("a");
    link.href = url;
    link.download = "thesis-terms-local-backup.json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    pending = undefined;
    lastUploaded = selected;
    selected = undefined;
    node("restore").hidden = true;
    notice("已恢复云端进度。恢复前的本机进度已保留。");
  });
})();
