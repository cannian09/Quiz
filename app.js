"use strict";
const $ = id => document.getElementById(id);
let banks = [], session = [], index = 0, correct = 0, mistakes = [], answered = false;
let examState = null;
const typeName = t => t === "multiple_choice" ? "選擇題" : "是非題";
const levelName = n => n === 0 ? "簡單" : "中度";
function normalize(raw, filename) {
  if (!Array.isArray(raw)) throw Error("JSON 根節點必須是陣列");
  if (filename.toLowerCase() === "sq.json") {
    return raw.map((q, i) => {
      if (!q || typeof q.question !== "string" || typeof q.answer !== "string") {
        throw Error("第 " + (i+1) + " 題簡答題格式錯誤");
      }
      return {question:q.question, type:"short_answer", level:null, answer:q.answer};
    });
  }
  const match = filename.match(/(?:MCQ|TF)([01])\.json$/i);
  return raw.map((q, i) => {
    if (!q || typeof q.question !== "string" || !["multiple_choice","true_false"].includes(q.type)) throw Error("第 " + (i+1) + " 題格式錯誤");
    const level = match ? Number(match[1]) : (q.difficulty === "易" || q.difficulty === "簡單" || q.difficulty === 0 ? 0 : q.difficulty === "中" || q.difficulty === "中度" || q.difficulty === 1 ? 1 : -1);
    if (level < 0) throw Error("第 " + (i+1) + " 題難度無法辨識");
    const options = q.type === "true_false" ? [{id:"O",text:"是"},{id:"X",text:"否"}] : q.options;
    if (!Array.isArray(options) || options.length < 2 || options.some(o => !o || typeof o.text !== "string") || !options.some(o => String(o.id) === String(q.answer))) throw Error("第 " + (i+1) + " 題選項或答案錯誤");
    return {question:q.question, type:q.type, level, options, answer:String(q.answer)};
  });
}
function optionLabel(q, option) {
  return q.type === "true_false" ? String(option.id) : String(option.id) + ". " + option.text;
}
function renderBanks() { updateCount(); if (typeof updateExamButtons === "function") updateExamButtons(); }
function updateCount() {
  document.querySelectorAll("[data-bank]").forEach(button => {
    const bank = banks.find(b => b.name === button.dataset.bank);
    button.disabled = !bank || !bank.questions.length;
  });
  $("available").textContent = banks.length ? "選擇一個已載入的題庫開始練習。" : "練習題庫尚未載入。";
}
function screen(id) {
  ["setup","quiz","result"].forEach(s => $(s).hidden = s !== id);
  $("learn").hidden = id !== "setup";
  window.scrollTo(0,0);
}
function begin(items) {
  examState = null;
  if (typeof resetExamReview === "function") resetExamReview();
  $("unsure").hidden = true;
  $("flagSummary").hidden = true;
  $("resultScore").hidden = false;
  $("reviewTitle").textContent = "錯題紀錄";
  $("retry").textContent = "複習錯題";
  $("resultTitle").textContent = "練習完成";
  $("examNav").hidden = true;
  session = items.slice(); index=0; correct=0; mistakes=[]; screen("quiz"); showQuestion();
}
document.querySelectorAll("[data-bank]").forEach(button => {
  button.onclick = () => {
    const bank = banks.find(b => b.name === button.dataset.bank);
    if (!bank || !bank.questions.length) return;
    const items = bank.questions.slice();
    begin(items);
  };
});
function showQuestion() {
  if (examState) { showExamQuestion(); return; }
  answered=false;
  const q=session[index];
  $("progressText").textContent = "第 " + (index+1) + " / " + session.length + " 題";
  $("bar").style.width = (index/session.length*100) + "%";
  $("tags").replaceChildren();
  [typeName(q.type),levelName(q.level)].forEach(t => {const el=document.createElement("span");el.className="tag";el.textContent=t;$("tags").append(el);});
  $("question").textContent=q.question;
  $("answers").replaceChildren();
  $("feedback").textContent="";
  $("score").textContent="答對 " + correct + " 題";
  $("next").disabled=true;
  $("next").textContent=index===session.length-1 ? "查看結果 →" : "下一題 →";
  q.options.forEach((o,i) => {
    const b=document.createElement("button"); b.className="answer";
    b.textContent=optionLabel(q,o);
    b.onclick=()=>answer(q,o,b);
    $("answers").append(b);
  });
}
function answer(q,o,button) {
  if (answered) return;
  answered=true;
  const good=String(o.id)===q.answer;
  if (good) correct++; else mistakes.push(q);
  [...$("answers").children].forEach((b,i) => {
    b.disabled=true;
    if (String(q.options[i].id)===q.answer) b.classList.add("correct");
  });
  if (!good) button.classList.add("wrong");
  $("feedback").textContent=good ? "答對了！" : "答錯了。正確答案是 " + optionLabel(q,q.options.find(x=>String(x.id)===q.answer));
  $("score").textContent="答對 " + correct + " 題";
  $("next").disabled=false;
  $("bar").style.width=((index+1)/session.length*100)+"%";
}
$("next").onclick=()=>{
  if (examState) { if (index < session.length - 1) { index++; showQuestion(); } return; }
  if (!answered) return;
  if (++index < session.length) showQuestion(); else finish();
};
function createReviewCard({heading, source, question, selected, correctAnswer, unanswered=false, selectedCorrect=false}) {
  const card = document.createElement("article");
  card.className = "reviewCard";
  const header = document.createElement("div");
  header.className = "reviewCardHeader";
  const title = document.createElement("h3");
  title.textContent = heading;
  header.append(title);
  if (source) {
    const badge = document.createElement("span");
    badge.className = "reviewSource";
    badge.textContent = source;
    header.append(badge);
  }
  card.append(header);
  const prompt = document.createElement("p");
  prompt.className = "reviewQuestion";
  prompt.textContent = question;
  card.append(prompt);
  const addAnswer = (label, value, kind) => {
    const block = document.createElement("div");
    block.className = "reviewAnswer " + kind;
    const caption = document.createElement("strong");
    caption.textContent = label;
    const text = document.createElement("span");
    text.textContent = value;
    block.append(caption, text);
    card.append(block);
  };
  if (selected !== undefined) {
    addAnswer(unanswered ? "未作答" : selectedCorrect ? "你的答案 · 正確" : "你的答案 · 錯誤", selected, unanswered ? "pending" : selectedCorrect ? "correctAnswer" : "incorrect");
  }
  addAnswer("正確答案", correctAnswer, "correctAnswer");
  return card;
}
function finish() {
  screen("result");
  $("resultScore").textContent=Math.round(correct/session.length*100)+"%";
  $("summary").textContent="共 " + session.length + " 題，答對 " + correct + " 題，答錯 " + mistakes.length + " 題。";
  $("retry").disabled=!mistakes.length;
  $("review").replaceChildren();
  if (!mistakes.length) $("review").textContent="沒有錯題。";
  mistakes.forEach((q,i)=>{
    const right = q.options.find(o=>String(o.id)===q.answer);
    $("review").append(createReviewCard({
      heading:"錯題 " + (i+1),
      question:q.question,
      correctAnswer:optionLabel(q,right)
    }));
  });
}
$("retry").onclick=()=>{
  if (typeof startExamReview === "function" && startExamReview()) return;
  if (mistakes.length) begin(mistakes.slice());
};
$("home").onclick=()=>screen("setup");
$("quit").onclick=()=>{if(confirm("確定結束目前練習？")) screen("setup");};

async function loadSiteBanks() {
  const status = $("loadStatus");
  try {
    const manifest = await fetch("./banks.json", {cache:"no-cache"});
    if (!manifest.ok) throw Error("無法讀取題庫清單");
    const paths = JSON.parse((await manifest.text()).replace(/^\uFEFF/,""));
    if (!Array.isArray(paths) || paths.some(p=>typeof p !== "string" || !/^data\/[\w.-]+\.json$/i.test(p))) throw Error("題庫清單格式錯誤");
    const errors = [];
    for (const path of paths) {
      try {
        const response = await fetch("./"+path);
        if (!response.ok) throw Error("HTTP "+response.status);
        const name = path.split("/").pop();
        const raw = JSON.parse((await response.text()).replace(/^\uFEFF/,""));
        const questions = normalize(raw,name).map((q,i) => ({
          ...q, source:{file:name, position:i+1, number:raw[i].number ?? raw[i].id ?? null}
        }));
        banks = banks.filter(b=>b.name!==name);
        banks.push({name,questions});
      } catch (err) { errors.push(path+"："+err.message); }
    }
    status.textContent = errors.length ? "部分題庫載入失敗："+errors.join("；") : "網站題庫已載入。";
    renderBanks();
  } catch (err) {
    status.textContent = "網站題庫載入失敗。請透過網站開啟，或使用本機 JSON 匯入。";
  }
}
loadSiteBanks();

const categories = [
  ["MCQ0.json", "選擇題（易）"],
  ["MCQ1.json", "選擇題（中）"],
  ["TF0.json", "是非題（易）"],
  ["TF1.json", "是非題（中）"],
  ["sq.json", "簡答題"]
];
categories.forEach(([name, label]) => {
  const button = document.createElement("button");
  button.className = "ghost";
  button.textContent = label;
  button.onclick = () => {
    const bank = banks.find(b => b.name === name);
    const list = $("learnQuestions");
    list.replaceChildren();
    [...$("learnCategories").children].forEach(b => b.setAttribute("aria-pressed", String(b === button)));
    if (!bank) { $("learnStatus").textContent = "題庫尚未載入。"; return; }
    $("learnStatus").textContent = label + " · " + bank.questions.length + " 題";
    bank.questions.forEach((q, i) => {
      const item = document.createElement("article");
      item.className = "reviewitem";
      const title = document.createElement("h3");
      title.textContent = (i + 1) + ". " + q.question;
      item.append(title);
      (q.options || []).forEach(o => {
        const line = document.createElement("div");
        line.textContent = optionLabel(q,o);
        item.append(line);
      });
      const details = document.createElement("details");
      const summary = document.createElement("summary");
      summary.textContent = "查看答案";
      details.append(summary);
      const answer = document.createElement("p");
      answer.textContent = q.type === "short_answer" ? q.answer : optionLabel(q,q.options.find(o => String(o.id) === q.answer));
      details.append(answer);
      item.append(details);
      list.append(item);
    });
  };
  $("learnCategories").append(button);
});
window.quizAppReady = true; clearTimeout(window.quizBootTimer);
