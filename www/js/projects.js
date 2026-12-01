// Projects tab: practice projects by topic. Pick a topic, pick a project, do the stages yourself, then open the solution and read why it is correct.
import { esc as E, ic } from './util.js';
import { projectList, lessonProgress } from './learn.js';
const TOPICS = [
  ['sql', 'SQL', 'sql', 'Real SQLite on the training databases'],
  ['python', 'Python', 'nb', 'Real Python 3.12 on your phone'],
  ['linux', 'Linux', 'lx', 'Simulated shell'],
  ['git', 'Git', 'data', 'Simulated Git'],
  ['docker', 'Docker', 'plan', 'Simulated Docker'],
  ['k8s', 'Kubernetes', 'lx', 'Simulated kubectl'],
  ['devops', 'DevOps files', 'plan', 'Config files, checked by pattern'],
  ['genai', 'GenAI and RAG', 'data', 'Offline simulated model'],
  ['langchain', 'LangChain', 'nb', 'Real LangChain, offline'],
  ['langgraph', 'LangGraph', 'nb', 'Real LangGraph, offline'],
  ['langsmith', 'LangSmith', 'nb', 'Real tracing, local only'],
];
export const topicName = id => (TOPICS.find(t => t[0] === id) || [])[1] || id;
const LBL = { py: 'REAL', sql: 'REAL', sh: 'SIMULATED', git: 'SIMULATED', docker: 'SIMULATED', k8s: 'SIMULATED', cfg: 'CHECKED BY PATTERN' };
export function projectsFor(topic) { return projectList().filter(p => p.topic === topic); }
export function renderProjects(ctx, el) {
  const topic = ctx.ui.ptopic;
  const all = projectList();
  if (!topic) {
    el.innerHTML = `<div class="top"><h1>Projects</h1></div><div class="content"><div class="card mu sm" style="line-height:1.6">Pick a topic. Each project gives you a goal and stages. Try it yourself first, press Check, and only then open the solution to see the correct code and why it is correct.</div>
    ${TOPICS.map(([id, name, col, sub]) => { const ps = all.filter(p => p.topic === id); if (!ps.length) return ''; let d = 0, n = 0; for (const p of ps) { const q = lessonProgress(ctx, p.step); d += q.done; n += q.total; } return `<div class="card" data-act="ptopic" data-v="${id}" style="--c:var(--${col});cursor:pointer"><div class="row"><div class="grow"><div style="font-weight:700">${E(name)}</div><div class="mu xs">${E(sub)}</div></div><span class="chip" style="--c:var(--${col})">${ps.length} project${ps.length > 1 ? 's' : ''}</span></div><div class="bar" style="margin-top:8px"><i style="width:${n ? Math.round(100 * d / n) : 0}%"></i></div><div class="mu xs" style="margin-top:4px">${d}/${n} stages done</div></div>`; }).join('')}</div>`;
    return;
  }
  const ps = all.filter(p => p.topic === topic);
  el.innerHTML = `<div class="top"><div class="iconbtn" data-act="ptopicback">${ic('back')}</div><h1>${E(topicName(topic))} projects</h1></div><div class="content">
  ${ps.map(p => { const q = lessonProgress(ctx, p.step); return `<div class="card" data-act="plesson" data-v="${E(p.step)}" style="cursor:pointer"><div class="row"><div class="grow" style="font-weight:700">${E(p.title)}</div><span class="chip ${LBL[p.engine] === 'REAL' ? 'okc' : ''}">${E(LBL[p.engine] || '')}</span></div><div class="mu xs" style="margin-top:4px">${E(p.level || '')} · ${q.total} stages · ${q.done}/${q.total} done</div></div>`; }).join('') || '<div class="card mu">No projects here yet.</div>'}</div>`;
}
