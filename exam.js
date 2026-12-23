"use strict";
// Mock exams use a separate answer sheet so users can revisit any question.
const examModes = {
  easy: ["MCQ0.json", "TF0.json"],
  medium: ["MCQ1.json", "TF1.json"],
  full: null,
  high: null
};
const examSize = 25;
function examPool(mode) {
  const files = examModes[mode];
  return banks.filter(b => files ? files.includes(b.name) : b.name.toLowerCase() !== "sq.json")
    .flatMap(b => b.questions)
    .filter(q => (q.type === "multiple_choice" || q.type === "true_false") &&
      (mode !== "high" || canGenerateHigh(q)));
}
function updateExamButtons() {
  let insufficient = [];
  document.querySelectorAll("[data-exam]").forEach(button => {
    const count = examPool(button.dataset.exam).length;
    button.disabled = count < examSize;
    if (count < examSize) insufficient.push(button.textContent + "（目前 " + count + " 題）");
  });
  $("examStatus").textContent = insufficient.length ? "題數不足 25 題或尚未載入：" + insufficient.join("、") : "";
}
function sampleExam(pool) {
  const copy = pool.slice();
  for (let i=copy.length-1; i>0; i--) {
    const j = Math.floor(Math.random()*(i+1));
    [copy[i],copy[j]] = [copy[j],copy[i]];
  }
  return copy.slice(0,examSize);
}
function startExam(mode) {
  const pool = examPool(mode);
  if (pool.length < examSize) return;
  examState = {mode, responses:Array(examSize).fill(null)};
  session = sampleExam(pool);
  if (mode === "high") {
    session = session.map(generateHighQuestion);
    if (session.some(q => !q)) {
      examState = null;
      return;
    }
  }
  index = 0;
  correct = 0;
  mistakes = [];
  $("examNav").hidden = false;
  screen("quiz");
  showExamQuestion();
}
function renderExamNumbers() {
  const nav = $("examNumbers");
  nav.replaceChildren();
  session.forEach((q,i) => {
    const b = document.createElement("button");
    b.className = "ghost examNumber";
    b.textContent = String(i+1) + (examState.responses[i] !== null ? " ✓" : "");
    b.setAttribute("aria-label", "第 " + (i+1) + " 題" + (examState.responses[i] !== null ? "，已作答" : "，未作答"));
    if (i === index) b.setAttribute("aria-current","step");
    b.onclick = () => { index=i; showExamQuestion(); };
    nav.append(b);
  });
}
function showExamQuestion() {
  const q = session[index];
  $("progressText").textContent = "模擬考 · 第 " + (index+1) + " / " + session.length + " 題";
  $("bar").style.width = ((index+1)/session.length*100) + "%";
  $("tags").replaceChildren();
  [typeName(q.type),levelName(q.level)].forEach(t => {
    const tag = document.createElement("span");
    tag.className="tag"; tag.textContent=t; $("tags").append(tag);
  });
  $("question").textContent = q.question;
  $("answers").replaceChildren();
  $("feedback").textContent = "";
  $("score").textContent = "已作答 " + examState.responses.filter(r=>r!==null).length + " / " + session.length + " 題";
  $("next").disabled = index === session.length-1;
  $("next").textContent = "下一題 →";
  q.options.forEach(o => {
    const b = document.createElement("button");
    b.className = "answer";
    b.textContent = optionLabel(q,o);
    b.setAttribute("aria-pressed", String(examState.responses[index] === String(o.id)));
    b.onclick = () => {
      examState.responses[index] = String(o.id);
      [...$("answers").children].forEach(el=>el.setAttribute("aria-pressed","false"));
      b.setAttribute("aria-pressed","true");
      $("score").textContent = "已作答 " + examState.responses.filter(r=>r!==null).length + " / " + session.length + " 題";
      renderExamNumbers();
    };
    $("answers").append(b);
  });
  renderExamNumbers();
}
function formatQuestionSource(q) {
  if (!q.source || !Number.isInteger(q.source.position)) return "來源位置不明";
  const type = q.type === "multiple_choice" ? "選擇題" : "是非題";
  const level = q.level === 0 ? "易" : q.level === 1 ? "中" : "未分類";
  return type + "（" + level + "）－第 " + q.source.position + " 題";
}
function finishExam() {
  if (!examState) return;
  const unanswered = examState.responses.filter(r=>r===null).length;
  if (!confirm("確定交卷？" + (unanswered ? "尚有 " + unanswered + " 題未作答，未作答以 0 分計。" : ""))) return;
  const responses = examState.responses.slice();
  const wrong = session.map((q,i)=>({q,i,response:responses[i]})).filter(x=>x.response!==x.q.answer);
  correct = session.length - wrong.length;
  mistakes = wrong.map(x=>x.q);
  examState = null;
  $("examNav").hidden = true;
  $("resultTitle").textContent = "模擬考結果";
  $("resultScore").textContent = (correct*4) + " / 100 分";
  $("summary").textContent = "共 25 題，答對 " + correct + " 題，答錯 " + (wrong.length-unanswered) + " 題，未作答 " + unanswered + " 題。";
  $("retry").disabled = !mistakes.length;
  $("review").replaceChildren();
  if (!wrong.length) $("review").textContent = "沒有錯題。";
  wrong.forEach(({q,i,response}) => {
    const selected = q.options.find(o=>String(o.id)===response);
    const right = q.options.find(o=>String(o.id)===q.answer);
    const card = createReviewCard({
      heading:"考卷第 " + (i+1) + " 題",
      source:formatQuestionSource(q),
      question:q.question,
      selected:selected ? optionLabel(q,selected) : "尚未選擇答案",
      unanswered:response === null,
      correctAnswer:optionLabel(q,right)
    });
    if (q.original) appendOriginalReview(card, q);
    $("review").append(card);
  });
  screen("result");
}
document.querySelectorAll("[data-exam]").forEach(button => {
  button.onclick = () => startExam(button.dataset.exam);
});
$("submitExam").onclick = finishExam;
updateExamButtons();
