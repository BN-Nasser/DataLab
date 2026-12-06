# LearnHarness method course (10 lessons). Sources: the README of github.com/amosblomqvist/learnharness (original project), github.com/BN-Nasser/learnharness (Mohamed's fork), and learnharness.ai. The app is AGPL-3.0; text and code here are original, no code copied.
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
import mmlib
D = {}; G = {}; LESSONS = []
lesson = mmlib.make(dict(D=D, G=G, LESSONS=LESSONS))
CREDIT = "\n\n> **Source and credit.** LearnHarness (learnharness.ai) is free software under the AGPL-3.0 license: the original project is github.com/amosblomqvist/learnharness, and Mohamed's fork is github.com/BN-Nasser/learnharness. This lesson explains the method and the README's description in original words; no LearnHarness code is copied. The LearnHarness desktop app itself is **NOT RUN** in DataLab. The exercise is a small pure-Python version of the idea, **REAL** Python on your phone."

# ---------------- Module start ----------------
lesson('learnharness.start.1', 'The idea: learn by teaching', r'''**LearnHarness** is a free, open desktop app built around one finding from learning science: you understand something when you can **teach it**. Instead of quizzing you with fixed questions, it lets an AI act as your student and coach: you explain, it probes, and it keeps a living map of what you actually know.

The loop has four stages:

1. **Measure**: a probe finds what you know and where the gaps are.
2. **Plan**: the topics become an ordered study plan, prerequisites first.
3. **Teach**: you explain a topic; the AI checks the explanation.
4. **Practice**: varied problems make the knowledge stick.

Everything you do feeds a persistent **knowledge graph**, so the next session starts from what this one proved, not from scratch.

Where it lives: a desktop app for macOS, Windows and Linux. The original project is github.com/amosblomqvist/learnharness, Mohamed's fork is github.com/BN-Nasser/learnharness, and the project site is learnharness.ai.'''+CREDIT, r'''Most study apps measure recognition: pick the right option and you pass. Teaching is a harder test, because an explanation exposes every gap a multiple-choice question lets you hide.

The app is a coach, not a content library. The knowledge it works on is yours: your subject, your explanations, your gaps.

**What does this mean?** The method transfers anywhere, including pen and paper and this course: measure, plan, teach, practice, and keep track of what is proven. The app just makes the loop tireless.''', [dict(type='flow', nodes=['measure','plan','teach','practice','knowledge graph'], hl=[0,4], caption='The loop, and the graph everything feeds.')], [
 dict(task='Write **method_order()** that returns the four stages of the loop in order: **"measure"**, **"plan"**, **"teach"**, **"practice"**.', starter='def method_order():\n    return []\n', test=r'''assert method_order() == ["measure", "plan", "teach", "practice"]''', hint='One list, four strings.', sol='def method_order():\n    return ["measure", "plan", "teach", "practice"]\n', why='The order is the point: measure first so the plan targets real gaps, teach before practice because explaining is the harder test, practice last to make it durable.'),
 dict(task='Write **next_stage(stage)** that returns the stage after the given one in the loop, and **"measure"** after **"practice"** (the loop repeats). Raise **ValueError** for an unknown stage.', starter='def next_stage(stage):\n    return ""\n', test=r'''assert next_stage("measure") == "plan"
assert next_stage("plan") == "teach"
assert next_stage("teach") == "practice"
assert next_stage("practice") == "measure"
try:
    next_stage("quiz")
    assert False
except ValueError:
    pass''', hint='Find the stage in the ordered list and take the next index modulo 4.', sol='def next_stage(stage):\n    order = ["measure", "plan", "teach", "practice"]\n    if stage not in order:\n        raise ValueError(f"unknown stage: {stage}")\n    return order[(order.index(stage) + 1) % len(order)]\n', why='The loop has no finish line: practice reveals new gaps, which sends you back to measuring. Wrapping around with modulo is the whole loop in one line.')])

lesson('learnharness.start.2', 'Measure: the probe', r'''Before planning anything, LearnHarness **measures**. A probe is a short diagnostic conversation: the AI asks questions across the subject, from broad to specific, and notes where your answers are solid, shaky or missing.

The output is not a grade. It is a **map of gaps**: topics you already command (skip them), topics you half-know (teach them), and topics you have never met (plan them with their prerequisites first).

Why measure at all? Because self-report is unreliable. Everyone overestimates what they know about a familiar subject, and a plan built on "I think I know this" wastes time on the known and skips the actual hole.'''+CREDIT, r'''The probe is cheap: a few minutes of questions. It replaces the first week of a course, where the teacher is doing exactly this, finding out where the class stands.

**What does this mean?** Studying without measuring is re-reading. The probe turns "I should study biology" into a list of three specific gaps, which is something you can actually finish.''', [dict(type='flow', nodes=['subject','probe questions','sort answers','gap map: solid / shaky / missing'], hl=[2,3], caption='A probe turns a subject into a gap map.')], [
 dict(task='Write **classify(results)**. Given a dict of topic to score (0.0 to 1.0), return a dict with keys **"solid"** (score >= 0.8), **"shaky"** (0.4 to 0.8) and **"missing"** (below 0.4), each holding a sorted list of topics.', starter='def classify(results):\n    return {}\n', test=r'''r = {"cells": 0.9, "dna": 0.5, "atoms": 0.1, "energy": 0.8}
assert classify(r) == {"solid": ["cells", "energy"], "shaky": ["dna"], "missing": ["atoms"]}
assert classify({}) == {"solid": [], "shaky": [], "missing": []}''', hint='Three buckets; 0.4 <= s < 0.8 is shaky.', sol='def classify(results):\n    out = {"solid": [], "shaky": [], "missing": []}\n    for topic, s in results.items():\n        if s >= 0.8:\n            out["solid"].append(topic)\n        elif s >= 0.4:\n            out["shaky"].append(topic)\n        else:\n            out["missing"].append(topic)\n    return {k: sorted(v) for k, v in out.items()}\n', why='Thresholds turn fuzzy answers into three action lists: skip the solid, teach the shaky, plan the missing. Sorted lists keep the plan deterministic.'),
 dict(task='Write **probe_accuracy(answers, key)** that returns the fraction of positions where your answers match the answer key (0.0 when the key is empty).', starter='def probe_accuracy(answers, key):\n    return 0.0\n', test=r'''assert probe_accuracy(["a", "b", "c"], ["a", "c", "c"]) == 2 / 3
assert probe_accuracy([], []) == 0.0
assert probe_accuracy(["x"], ["x"]) == 1.0''', hint='Count matches with zip, divide by len(key).', sol='def probe_accuracy(answers, key):\n    if not key:\n        return 0.0\n    return sum(a == k for a, k in zip(answers, key)) / len(key)\n', why='A probe score is just agreement over fixed questions. One number per topic, and the gap map is thresholds over those numbers.')])

lesson('learnharness.start.3', 'Plan: the dependency map', r'''With gaps known, LearnHarness builds a **plan**: the missing topics ordered so that everything's **prerequisites** come before it. If "cell respiration" needs "molecules" and "energy", you study those first.

In graph terms this is a **topological order**: for a map of topic to the topics it depends on, find a sequence where no topic appears before something it needs. When topics are independent, any order between them is fine; a good plan still groups related ones.

A plan you can hold in your head beats a syllabus you cannot: three gaps, each with its two prerequisites lined up, is a week of study you can actually see the end of.'''+CREDIT, r'''Cyclic dependencies (A needs B, B needs A) break topological order. Real subjects have them; the practical fix is to pick one direction, learn it shallowly, and revisit.

**What does this mean?** Planning is sorting with constraints. The algorithm in the exercise (Kahn's) is fifty years old and is exactly how build systems and course planners order work.''', [dict(type='tree', root=dict(label='cell respiration', kids=[dict(label='molecules', kids=[dict(label='atoms', kids=[])]), dict(label='energy', kids=[dict(label='atoms', kids=[])])]))], [
 dict(task='Write **topo_order(deps)** using the Kahn topological-sort algorithm. `deps` maps each topic to the list of topics it needs first. Return an ordering where every topic comes after all its dependencies. Take ready topics in **sorted** order so the result is deterministic. You may assume there are no cycles.', starter='def topo_order(deps):\n    return []\n', test=r'''d = {"respiration": ["molecules", "energy"], "molecules": ["atoms"], "energy": ["atoms"], "atoms": []}
o = topo_order(d)
assert o[0] == "atoms"
assert o.index("molecules") < o.index("respiration")
assert o.index("energy") < o.index("respiration")
assert sorted(o) == sorted(d)
assert topo_order({}) == []''', hint='Compute how many unmet needs each topic has; repeatedly take the sorted ready ones (count 0), emit them, and lower the count of everything that needed them.', sol='def topo_order(deps):\n    remaining = {t: set(needs) for t, needs in deps.items()}\n    done = []\n    while remaining:\n        ready = sorted(t for t, needs in remaining.items() if not needs)\n        for t in ready:\n            done.append(t)\n            del remaining[t]\n        for needs in remaining.values():\n            needs.difference_update(ready)\n    return done\n', why='Kahn\'s algorithm always emits a topic whose prerequisites are already out, so the plan never asks you to learn something before its foundations. Sorted ready lists make the plan stable between runs.'),
 dict(task='Write **unlocked(deps, done)** that returns the sorted list of topics whose every dependency is in the **done** set, excluding topics already done.', starter='def unlocked(deps, done):\n    return []\n', test=r'''d = {"respiration": ["molecules", "energy"], "molecules": ["atoms"], "energy": ["atoms"], "atoms": []}
assert unlocked(d, set()) == ["atoms"]
assert unlocked(d, {"atoms"}) == ["energy", "molecules"]
assert unlocked(d, {"atoms", "energy", "molecules"}) == ["respiration"]
assert unlocked(d, {"atoms", "energy", "molecules", "respiration"}) == []''', hint='A topic is unlocked when set(needs) <= done and it is not done itself.', sol='def unlocked(deps, done):\n    return sorted(t for t, needs in deps.items() if t not in done and set(needs) <= done)\n', why='This is the question a study plan answers every session: given what is already proven, what can I start today? Subset checking against the done set is all it takes.')])

# ---------------- Module method ----------------
lesson('learnharness.method.1', 'Teach: predict, explain, check', r'''The heart of the method: you **teach** a topic to the AI, and it plays a picky student.

One teaching round has three moves:

1. **Predict**: before you look anything up, say what you think is true. Committing to a prediction makes the correction stick.
2. **Explain**: teach the topic in your own words, simply, as if to a beginner (the Feynman technique). Jargon is allowed only if you define it.
3. **Check**: the AI compares your explanation with the material, marks what was right, and names exactly what was wrong or missing.

The check is where the learning happens: a wrong explanation, corrected immediately, teaches more than a right answer guessed in a quiz.'''+CREDIT, r'''The Feynman rule is ruthless about vocabulary: if your explanation needs a word you cannot define, that word is a gap, so it goes back on the plan.

**What does this mean?** Teaching turns passive review into active recall with a witness. You cannot skim when you have to explain, and the check keeps you honest.''', [dict(type='flow', nodes=['predict','explain in own words','check vs material','gaps back to the plan'], hl=[2,3], caption='One teaching round.')], [
 dict(task='Write **missing_terms(explanation, key_terms)** that returns the sorted list of key terms (case-insensitive) that do **not** appear in the explanation.', starter='def missing_terms(explanation, key_terms):\n    return []\n', test=r'''e = "Cells make energy in the mitochondria using oxygen."
assert missing_terms(e, ["mitochondria", "oxygen", "glucose"]) == ["glucose"]
assert missing_terms(e, ["CELLS", "energy"]) == []
assert missing_terms("", ["anything"]) == ["anything"]''', hint='Lowercase the explanation once, then check each term with in.', sol='def missing_terms(explanation, key_terms):\n    text = explanation.lower()\n    return sorted(t for t in key_terms if t.lower() not in text)\n', why='The simplest honest check an explanation can get: did you mention the ideas that matter? Whatever you skipped goes back on the plan, which is exactly the check step.'),
 dict(task='Write **jargon_used(explanation, jargon, defined)**. Return the sorted list of jargon words that appear in the explanation but are **not** in the `defined` set (case-insensitive).', starter='def jargon_used(explanation, jargon, defined):\n    return []\n', test=r'''e = "The gradient follows the loss landscape."
assert jargon_used(e, ["gradient", "landscape"], {"gradient"}) == ["landscape"]
assert jargon_used(e, ["gradient"], {"gradient"}) == []
assert jargon_used("plain words", ["gradient"], set()) == []''', hint='Lowercase everything; a jargon word is used if it is in the text and not in the defined set.', sol='def jargon_used(explanation, jargon, defined):\n    text = explanation.lower()\n    ok = {d.lower() for d in defined}\n    return sorted(w for w in jargon if w.lower() in text and w.lower() not in ok)\n', why='The Feynman rule as code: every technical word you use must be one you defined. Undefined jargon is a gap wearing a costume.')])

lesson('learnharness.method.2', 'Think out loud', r'''LearnHarness asks you to **think out loud** while you answer: not just the answer, but how sure you are and why.

Two fields make this work:

- **confidence**: how sure you are, before you hear whether you are right.
- **thinking**: your reasoning in words, so the coach can see where it went wrong, not only that it did.

Confidence plus outcomes gives **calibration**: if you say 90 percent and score 60 percent, you are overconfident, and the fix is more probing, not more reading. If you say 40 percent and score 90 percent, you know more than you think, and the plan can move faster.'''+CREDIT, r'''Calibration is a skill of its own and it transfers everywhere: exams, estimates at work, deadlines. Thinking out loud is how you train it, because every session pairs a stated confidence with a result.

**What does this mean?** "I don't know" said precisely is worth more than a vague "I think so". The number you attach to your answer is itself data the plan uses.''', [dict(type='compare', left=dict(title='overconfident', lines=['says 90%, scores 60%','fix: more probing, slower claims']), right=dict(title='underconfident', lines=['says 40%, scores 90%','fix: move faster, trust the knowledge']), caption='Calibration compares stated confidence with results.')], [
 dict(task='Write **calibration_error(pairs)**. `pairs` is a list of **(confidence, correct)** where confidence is 0.0 to 1.0 and correct is True or False. Return **mean confidence minus actual accuracy** (positive means overconfident). Return 0.0 for an empty list.', starter='def calibration_error(pairs):\n    return 0.0\n', test=r'''assert abs(calibration_error([(0.9, True), (0.9, False), (0.9, False)]) - 0.5666666666666667) < 1e-9
assert calibration_error([]) == 0.0
assert abs(calibration_error([(0.5, True), (0.5, False)]) - 0.0) < 1e-9
assert abs(calibration_error([(0.2, True)]) - (-0.8)) < 1e-9''', hint='Average the confidences, average the correctness as 1 or 0, subtract.', sol='def calibration_error(pairs):\n    if not pairs:\n        return 0.0\n    conf = sum(c for c, _ in pairs) / len(pairs)\n    acc = sum(1 for _, ok in pairs if ok) / len(pairs)\n    return conf - acc\n', why='Mean confidence minus accuracy is the simplest calibration score. Zero means your stated certainty matches reality; positive means you claim more than you know.'),
 dict(task='Write **advice(error)** that maps a calibration error to coaching: above **0.15** return **"slow down: test yourself more"**, below **-0.15** return **"trust it: move faster"**, otherwise **"well calibrated"**.', starter='def advice(error):\n    return ""\n', test=r'''assert advice(0.5) == "slow down: test yourself more"
assert advice(-0.5) == "trust it: move faster"
assert advice(0.0) == "well calibrated"
assert advice(0.15) == "well calibrated"''', hint='Two threshold comparisons.', sol='def advice(error):\n    if error > 0.15:\n        return "slow down: test yourself more"\n    if error < -0.15:\n        return "trust it: move faster"\n    return "well calibrated"\n', why='Both directions of miscalibration waste time: overconfidence skips needed practice, underconfidence repeats what is already known. Only the middle band means the plan is honest.')])

lesson('learnharness.method.3', 'Practice: varied problems on purpose', r'''After teaching, LearnHarness switches to **practice**: problems about the topic you just taught. Two choices make its practice different from drilling:

- **Varied, not blocked**: problems mix types and topics instead of twenty of the same kind. Mixing feels harder and produces stronger memory (the research term is interleaving).
- **Targeted at the gap**: the problems come from the check step's findings, so you practice exactly what your explanation got wrong, not the whole chapter again.

Practice also writes back to the knowledge graph: a problem solved cold is evidence the topic is now solid.'''+CREDIT, r'''The uncomfortable truth of practice research: the session that feels smooth (same type, repeated) is the one that fades fastest. Desirable difficulty, a bit of struggle with variety, is what lasts.

**What does this mean?** When you practice, mix on purpose. Three problems on the gap, two on an older topic, one transfer problem that uses both.''', [dict(type='compare', left=dict(title='blocked practice', lines=['AAAA BBBB CCCC','feels smooth','fades fast']), right=dict(title='interleaved practice', lines=['A B C A B C ...','feels harder','lasts longer']), caption='Same problems, different order, different memory.')], [
 dict(task='Write **interleave(topics, n_each)**. Given a list of topic names and a count, return a practice sequence of `n_each` rounds, each round listing the topics in order. For ["a", "b"] and 3 that is **["a", "b", "a", "b", "a", "b"]**.', starter='def interleave(topics, n_each):\n    return []\n', test=r'''assert interleave(["a", "b"], 3) == ["a", "b", "a", "b", "a", "b"]
assert interleave(["x"], 2) == ["x", "x"]
assert interleave([], 5) == []''', hint='Repeat the topics list n_each times and flatten: for _ in range(n_each), for t in topics.', sol='def interleave(topics, n_each):\n    return [t for _ in range(n_each) for t in topics]\n', why='Blocked order is aaaa bbbb; interleaved order is ab ab ab. Same total problems, but each switch forces a fresh recall of which method applies, which is the part memory keeps.'),
 dict(task='Write **practice_mix(gap_topics, old_topics, n_gap=3, n_old=2)** that returns a session plan: the first **n_gap** problems from gap topics (cycling if needed), then **n_old** from old topics (cycling if needed).', starter='def practice_mix(gap_topics, old_topics, n_gap=3, n_old=2):\n    return []\n', test=r'''assert practice_mix(["dna"], ["cells", "atoms"]) == ["dna", "dna", "dna", "cells", "atoms"]
assert practice_mix(["a", "b"], ["c"], 4, 3) == ["a", "b", "a", "b", "c", "c", "c"]
assert practice_mix([], ["c"], 3, 1) == ["c"]''', hint='Cycle a list by taking items[i % len(items)] for i in range(n); guard empty lists.', sol='def practice_mix(gap_topics, old_topics, n_gap=3, n_old=2):\n    out = []\n    if gap_topics:\n        out += [gap_topics[i % len(gap_topics)] for i in range(n_gap)]\n    if old_topics:\n        out += [old_topics[i % len(old_topics)] for i in range(n_old)]\n    return out\n', why='Most of the session hits the fresh gap, a smaller part keeps old topics alive. Cycling handles the common case where you have fewer distinct topics than slots.')])

# ---------------- Module graph ----------------
lesson('learnharness.graph.1', 'The persistent knowledge graph', r'''Everything the loop learns lands in a **knowledge graph** that survives between sessions.

The graph stores **propositions**: small factual statements about your subject, linked to how you demonstrated them. Over time it also holds **reasoning chains**: not just "mitochondria make ATP" but the chain of steps you used to explain *how*.

Why a graph and not a notebook?

- **It remembers for you**: next session starts from proven knowledge, not from your mood.
- **It shows structure**: a topic is weak when the propositions under it are weak, and the plan can point at the exact shaky link.
- **It survives review**: when you reteach a topic, the graph updates instead of piling up duplicate notes.'''+CREDIT, r'''A notebook records what you wrote; a graph records what you showed. The difference matters months later, when the question is not "did I take notes on this" but "can I still explain it".

**What does this mean?** Treat your knowledge as data with provenance: every claim carries the evidence that you demonstrated it, and the plan reads that evidence.''', [dict(type='tree', root=dict(label='biology', kids=[dict(label='cells (solid)', kids=[dict(label='membrane', kids=[]), dict(label='nucleus', kids=[])]), dict(label='energy (shaky)', kids=[dict(label='ATP chain', kids=[])])]))], [
 dict(task='Write **depends_on(links, start, target)**. `links` is a list of **(topic, prerequisite)** pairs. Return True if **start** transitively depends on **target** (following the chain), False otherwise. Avoid infinite loops on cycles.', starter='def depends_on(links, start, target):\n    return False\n', test=r'''links = [("respiration", "molecules"), ("molecules", "atoms"), ("energy", "atoms")]
assert depends_on(links, "respiration", "atoms") is True
assert depends_on(links, "respiration", "energy") is False
assert depends_on(links, "atoms", "atoms") is False
cyclic = [("a", "b"), ("b", "a")]
assert depends_on(cyclic, "a", "b") is True
assert depends_on(cyclic, "a", "c") is False''', hint='Breadth-first search from start over a small dict of topic -> prerequisites, with a visited set.', sol='def depends_on(links, start, target):\n    prereqs = {}\n    for topic, pre in links:\n        prereqs.setdefault(topic, []).append(pre)\n    seen = {start}\n    frontier = [start]\n    while frontier:\n        nxt = []\n        for t in frontier:\n            for p in prereqs.get(t, []):\n                if p == target:\n                    return True\n                if p not in seen:\n                    seen.add(p)\n                    nxt.append(p)\n        frontier = nxt\n    return False\n', why='Transitive dependency is what makes a graph more than a list: if respiration needs molecules and molecules need atoms, then a shaky atoms node explains a shaky respiration node. The visited set keeps cycles from looping forever.'),
 dict(task='Write **weak_topics(scores, threshold=0.4)**. `scores` maps proposition to how solidly you demonstrated it (0.0 to 1.0). Return the sorted list of propositions below the threshold.', starter='def weak_topics(scores, threshold=0.4):\n    return []\n', test=r'''assert weak_topics({"atp": 0.9, "chain": 0.3, "membrane": 0.1}) == ["chain", "membrane"]
assert weak_topics({"a": 0.4}) == []
assert weak_topics({}) == []''', hint='Filter below the threshold, sort the result.', sol='def weak_topics(scores, threshold=0.4):\n    return sorted(t for t, s in scores.items() if s < threshold)\n', why='The plan reads the graph through queries like this one: which propositions are below the bar? Those are the exact lines your next teaching round must fix.')])

# ---------------- Module use ----------------
lesson('learnharness.use.1', 'Using it on a computer', r'''LearnHarness runs as a desktop app on macOS, Windows and Linux. From the README, the setup facts:

- **Your own AI keys**: you connect a provider with your own API key, or use the **Claude Code CLI**, or point it at any **custom OpenAI-compatible endpoint**. The app itself is free and open (AGPL-3.0); you pay only your AI provider.
- **Local storage**: your data stays on your machine.
- **Optional extras**: keys for search and tooling services (Tavily, Brave, Exa, Firecrawl) or a local **Ollama** can extend it, but are not required.

Because it is desktop software, DataLab cannot run it for you on the phone, and this course does not try. What transfers fully is the method, which is why the exercises run here.'''+CREDIT, r'''The "bring your own key" model is worth understanding: the app is the coach, the provider is the brain you rent. Swapping providers or going local with Ollama changes cost and privacy, not the method.

**What does this mean?** If you later install it on a computer, the only real decision is which AI provider to connect. Everything else (storage, the loop, the graph) works out of the box.''', [dict(type='table', title='Ways to power it (from the README)', cols=['option','needs a key?'], rows=[['AI provider API','yes, your own'],['Claude Code CLI','uses the CLI login'],['custom OpenAI-compatible endpoint','endpoint + key'],['Ollama (local)','no, runs locally']], hl_rows=[0])], [
 dict(task='Write **needs_api_key(option)**. Return True for **"provider"** and **"openai-compatible"**, False for **"claude-code-cli"** and **"ollama"**, and None for anything else.', starter='def needs_api_key(option):\n    return None\n', test=r'''assert needs_api_key("provider") is True
assert needs_api_key("openai-compatible") is True
assert needs_api_key("claude-code-cli") is False
assert needs_api_key("ollama") is False
assert needs_api_key("tavily") is None''', hint='Two sets, one for True and one for False; None when in neither.', sol='def needs_api_key(option):\n    yes = {"provider", "openai-compatible"}\n    no = {"claude-code-cli", "ollama"}\n    if option in yes:\n        return True\n    if option in no:\n        return False\n    return None\n', why='The README lists four ways to power the app; two need your own key, two ride on an existing login or a local model. Knowing which is which is the whole setup decision.'),
 dict(task='Write **where_is_data(storage)** that returns a one-line description: for **"local"** return **"on your machine"**, for **"cloud"** return the classic line about it being on the computer of someone else (the exact string is in the test).', starter='def where_is_data(storage):\n    return ""\n', test=r'''assert where_is_data("local") == "on your machine"
assert where_is_data("cloud") == "on someone else's computer"''', hint='Two branches.', sol='def where_is_data(storage):\n    if storage == "local":\n        return "on your machine"\n    return "on someone else\'s computer"\n', why='LearnHarness keeps data local, which is why your gap map and explanations stay private by default. The phrase for cloud storage is the classic reminder that it is never really "nowhere".')])

lesson('learnharness.use.2', 'Bringing your own material', r'''You do not have to start from the AI's general knowledge. LearnHarness lets you **import your notes** and **attach PDFs**, so the probe, the plan and the checks work on *your* course, not a generic one.

This changes the quality of every stage:

- the probe asks about *your* syllabus,
- the check compares your explanation against *your* material,
- the practice problems come from *your* chapters.

The habit that makes it work: bring the material you will actually be examined on, in the words your course uses. A generic explanation of photosynthesis can be "correct" and still not match what your teacher asked for.'''+CREDIT, r'''Attachment hygiene matters: a small set of documents you actually study from beats a folder of everything. The check step can only be as precise as the material you hand it.

**What does this mean?** Importing your own notes is what turns a general coach into a coach for your exact exam. Do it before the first probe, not after a bad one.''', [dict(type='flow', nodes=['your notes + PDFs','probe on your syllabus','check vs your material','practice from your chapters'], hl=[0], caption='Your material feeds every stage.')], [
 dict(task='Write **classify_uploads(names)** that sorts file names into **{"notes": [...], "pdfs": [...], "other": [...]}** by extension: **.md** and **.txt** are notes, **.pdf** are pdfs, anything else is other. Match case-insensitively, keep the original names, each list sorted.', starter='def classify_uploads(names):\n    return {}\n', test=r'''r = classify_uploads(["ch1.pdf", "notes.md", "TODO.TXT", "img.png", "ch2.PDF"])
assert r == {"notes": ["TODO.TXT", "notes.md"], "pdfs": ["ch1.pdf", "ch2.PDF"], "other": ["img.png"]}
assert classify_uploads([]) == {"notes": [], "pdfs": [], "other": []}''', hint='Look at the part after the last ".", lowercased.', sol='def classify_uploads(names):\n    out = {"notes": [], "pdfs": [], "other": []}\n    for n in names:\n        ext = n.rsplit(".", 1)[-1].lower() if "." in n else ""\n        if ext in ("md", "txt"):\n            out["notes"].append(n)\n        elif ext == "pdf":\n            out["pdfs"].append(n)\n        else:\n            out["other"].append(n)\n    return {k: sorted(v) for k, v in out.items()}\n', why='Notes import and PDF attach are different pipelines, so the first thing an uploader does is split by type. Extension sniffing is crude but exactly what the dialog sees.'),
 dict(task='Write **ready_to_probe(counts)**. `counts` is the dict from classify_uploads. Return True when there is at least one note or at least one pdf to ground the probe on.', starter='def ready_to_probe(counts):\n    return False\n', test=r'''assert ready_to_probe({"notes": ["a.md"], "pdfs": [], "other": []}) is True
assert ready_to_probe({"notes": [], "pdfs": ["a.pdf"], "other": []}) is True
assert ready_to_probe({"notes": [], "pdfs": [], "other": ["x.png"]}) is False''', hint='Check both lists are empty for the False case.', sol='def ready_to_probe(counts):\n    return bool(counts.get("notes")) or bool(counts.get("pdfs"))\n', why='A probe with no material falls back to generic questions. One note or one PDF is enough to anchor it to your course.')])

lesson('learnharness.use.3', 'A phone-first study routine', r'''LearnHarness itself is desktop software, but its method fits in your pocket. Here is a routine that runs the whole loop with DataLab alone:

1. **Measure (5 min)**: open the topic's course here and do a quick self-probe: write down what you think the three hardest ideas are, then check against the lesson list.
2. **Plan (2 min)**: order the gaps, prerequisites first, exactly like the topo-sort exercise.
3. **Teach (10 min)**: pick one gap, read its lesson, then explain it out loud or in a note, in your own words, and run the check: did you hit the key terms?
4. **Practice (10 min)**: do the lesson's exercises, then one exercise from an older lesson (interleaving).
5. **Record (1 min)**: mark the gap closed or still shaky. That one line is your knowledge graph.

Half an hour, one topic, everything proven.'''+CREDIT, r'''The routine keeps the two rules that make the method work: predict before you look, and record evidence when you are done. Skip either and you are back to re-reading.

**What does this mean?** You now have the method, the reason for each stage, and working code for its mechanics. The rest is repetition.''', [dict(type='flow', nodes=['probe 5 min','plan 2 min','teach 10 min','practice 10 min','record 1 min'], hl=[2,3], caption='A 30-minute loop on one topic.')], [
 dict(task='Write **session_blocks(minutes)** that splits a study session across the five stages with the weights **measure 5, plan 2, teach 10, practice 10, record 1** (they sum to 28). Return a dict of stage to whole minutes, proportional to the weights, each rounded down, in the loop\'s order.', starter='def session_blocks(minutes):\n    return {}\n', test=r'''b = session_blocks(28)
assert b == {"measure": 5, "plan": 2, "teach": 10, "practice": 10, "record": 1}
b2 = session_blocks(56)
assert b2["teach"] == 20 and b2["measure"] == 10
b3 = session_blocks(0)
assert all(v == 0 for v in b3.values())''', hint='minutes * weight // 28 for each stage, in order.', sol='def session_blocks(minutes):\n    weights = [("measure", 5), ("plan", 2), ("teach", 10), ("practice", 10), ("record", 1)]\n    total = sum(w for _, w in weights)\n    return {stage: minutes * w // total for stage, w in weights}\n', why='The weights reflect where learning happens: teaching and practice get ten minutes each, the record gets one. Scaling keeps the proportions for any session length.'),
 dict(task='Write **done_for_today(gaps_closed, gaps_open)** that returns a one-line record: **"closed N, still open M"**.', starter='def done_for_today(gaps_closed, gaps_open):\n    return ""\n', test=r'''assert done_for_today(2, 1) == "closed 2, still open 1"
assert done_for_today(0, 3) == "closed 0, still open 3"''', hint='One f-string.', sol='def done_for_today(gaps_closed, gaps_open):\n    return f"closed {gaps_closed}, still open {gaps_open}"\n', why='The record line is your knowledge graph in miniature: two numbers that tell tomorrow\'s session exactly where to start.')])
