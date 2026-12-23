"use strict";
// Only single, unambiguous numeric values are eligible for variation.
function numericValue(text) {
  if (typeof text !== "string" || /\d,\d/.test(text)) return null;
  const matches = [...text.matchAll(/\d+(?:\.\d+)?/g)];
  if (matches.length !== 1) return null;
  const m = matches[0];
  if (m.index > 0 && /[+−-]/.test(text[m.index-1])) return null;
  const value = Number(m[0]);
  if (!Number.isFinite(value) || value < 1) return null;
  return {value, before:text.slice(0,m.index), after:text.slice(m.index+m[0].length)};
}

function canGenerateHigh(q) {
  if (!q.question || !q.question.trim()) return false;
  if (q.type === "true_false") {
    // A false original cannot safely be turned into a true statement by guessing.
    return q.answer === "O" && !!numericValue(q.question) &&
      !/至少|至多|超過|不超過|以上|以下|小於|大於|介於|at least|at most|between/i.test(q.question);
  }
  if (q.type !== "multiple_choice" || !Array.isArray(q.options) || q.options.length !== 3) return false;
  const values = q.options.map(o=>numericValue(o.text));
  return values.every(Boolean) && new Set(values.map(v=>v.value)).size === 3 &&
    q.options.some(o=>String(o.id) === q.answer);
}

function changeNumeric(part, excluded = new Set()) {
  const n = part.value;
  const min = n <= 10 ? 1 : n <= 100 ? 5 : n <= 1000 ? 50 : 100;
  const max = n <= 10 ? 5 : min * 2;
  const candidates = [];
  for (let delta=min; delta<=max; delta++) {
    for (const sign of [-1,1]) {
      const value = Number((n + sign*delta).toFixed(6));
      if (value >= 0 && !excluded.has(value)) candidates.push(value);
    }
  }
  if (!candidates.length) return null;
  const value = candidates[Math.floor(Math.random()*candidates.length)];
  return {value, text:part.before + value + part.after};
}

function generateHighQuestion(original) {
  if (!canGenerateHigh(original)) return null;
  if (original.type === "true_false") {
    const changed = changeNumeric(numericValue(original.question));
    if (!changed) return null;
    return {...original, question:changed.text, answer:"X", original};
  }
  const correctOption = original.options.find(o=>String(o.id) === original.answer);
  const used = new Set([numericValue(correctOption.text).value]);
  const options = [];
  for (const option of original.options) {
    if (String(option.id) === original.answer) {
      options.push({text:option.text, correct:true});
      continue;
    }
    const changed = changeNumeric(numericValue(option.text), used);
    if (!changed) return null;
    used.add(changed.value);
    options.push({text:changed.text, correct:false});
  }
  for (let i=options.length-1; i>0; i--) {
    const j=Math.floor(Math.random()*(i+1));
    [options[i],options[j]]=[options[j],options[i]];
  }
  const answer = String(options.findIndex(o=>o.correct)+1);
  return {...original, options:options.map((o,i)=>({id:i+1,text:o.text})), answer, original};
}

function appendOriginalReview(card, q) {
  if (!q.original) return;
  const original = q.original;
  const details = document.createElement("details");
  details.className = "originalReview";
  const summary = document.createElement("summary");
  summary.textContent = "查看原題與原答案";
  const prompt = document.createElement("p");
  prompt.textContent = original.question;
  details.append(summary, prompt);
  if (original.type === "multiple_choice") {
    original.options.forEach(option => {
      const line = document.createElement("p");
      line.textContent = optionLabel(original, option);
      details.append(line);
    });
  }
  const answer = document.createElement("p");
  const right = original.options.find(o=>String(o.id) === original.answer);
  answer.textContent = "原答案：" + optionLabel(original,right);
  details.append(answer);
  card.append(details);
}
