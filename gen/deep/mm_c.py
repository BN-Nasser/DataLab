# MiniMind course, modules 7 to 10 (RL alignment, agentic RL, inference and serving, extras). Source: github.com/jingyaogong/minimind (Apache-2.0), read from the repo files. Text and code here are original.
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
import mmlib
D = {}; G = {}; LESSONS = []
lesson = mmlib.make(dict(D=D, G=G, LESSONS=LESSONS))
CREDIT = "\n\n> **Source and credit.** MiniMind is by jingyaogong, Apache-2.0: github.com/jingyaogong/minimind. This lesson is an original explanation written from reading the repo. No MiniMind code or weights are bundled or downloaded by DataLab. The exercise is a tiny pure-Python version of the idea, **REAL** Python on your phone. Real MiniMind training and inference are **NOT RUN** here."

# ---------------- Module 7: RL alignment ----------------
lesson('minimind.align.1', 'DPO: learning from better and worse', r'''**DPO** (direct preference optimization) trains on chosen/rejected pairs without a separate reward model. It needs two networks: the **actor** being trained and a frozen **reference** copy of it.

For each pair, both networks score both answers: you sum the per-token log-probabilities over the assistant mask. Call them `pi_c`, `pi_r` (actor on chosen, actor on rejected) and `ref_c`, `ref_r` (reference on both). The loss is:

`-log sigmoid(beta * ((pi_c - pi_r) - (ref_c - ref_r)))`

Read it as: the actor should prefer the chosen answer **more than the reference does**. The reference term stops the model from drifting away while chasing the preference.

Defaults in `train_dpo.py`: lr 4e-8 (keep it under 5e-8), beta 0.15, batch 4, 1 epoch, max_seq_len 1024, starting from `full_sft`.'''+CREDIT, r'''DPO is **off-policy**: the answers come from the dataset, not from the current model. That makes it cheap and stable, and also limits how far it can push.

The tiny learning rate is not a typo. Preference training moves the model's behavior a lot with very little signal; the repo's own note warns that larger rates destroy the SFT model.

**What does this mean?** If SFT teaches the model to answer, DPO teaches it which of two answers people prefer, using only comparisons and a frozen anchor.''', [dict(type='flow', nodes=['chosen + rejected','actor log-probs','reference log-probs','-log sigmoid(beta x gap)','actor update'], hl=[3], caption='DPO compares the actor against its frozen reference on both answers.')], [
 dict(task='Write **seq_logp(token_logps, mask)** that sums the per-token log-probabilities only where the mask is **1**.', starter='def seq_logp(token_logps, mask):\n    return 0.0\n', test=r'''assert abs(seq_logp([-0.1, -0.2, -0.3, -0.4], [0, 1, 1, 0]) - (-0.5)) < 1e-9
assert seq_logp([-1.0], [0]) == 0.0
assert abs(seq_logp([-1.0, -2.0], [1, 1]) - (-3.0)) < 1e-9''', hint='One sum with zip and a condition.', sol='def seq_logp(token_logps, mask):\n    return sum(lp for lp, m in zip(token_logps, mask) if m == 1)\n', why='Only assistant tokens count, so the DPO score of an answer is the summed log-probability over its mask. Prompt tokens must not enter the comparison.'),
 dict(task='Write **dpo_loss(pi_c, pi_r, ref_c, ref_r, beta=0.15)** returning `-log sigmoid(beta * ((pi_c - pi_r) - (ref_c - ref_r)))`. Recall `sigmoid(x) = 1 / (1 + exp(-x))`.', starter='import math\n\ndef dpo_loss(pi_c, pi_r, ref_c, ref_r, beta=0.15):\n    return 0.0\n', test=r'''import math
def sig(x): return 1 / (1 + math.exp(-x))
assert abs(dpo_loss(-1.0, -2.0, -1.0, -1.0) - (-math.log(sig(0.15)))) < 1e-9
assert dpo_loss(-1.0, -1.0, -1.0, -1.0) == -math.log(0.5)
assert dpo_loss(-1.0, -3.0, -1.0, -1.0) < dpo_loss(-1.0, -1.5, -1.0, -1.0)''', hint='Compute the inner gap, multiply by beta, then -math.log(sigmoid(...)).', sol='import math\n\ndef dpo_loss(pi_c, pi_r, ref_c, ref_r, beta=0.15):\n    x = beta * ((pi_c - pi_r) - (ref_c - ref_r))\n    return -math.log(1 / (1 + math.exp(-x)))\n', why='When the actor already prefers chosen exactly as much as the reference does, the gap is 0 and the loss is log(2): no pressure. The loss only falls when the actor prefers chosen more than the reference does.')])

lesson('minimind.align.2', 'PPO: a critic learns alongside the actor', r'''**PPO** (proximal policy optimization) is the classic RLHF algorithm. The model **generates** answers during training (on-policy), a **reward model** scores them, and two networks train together:

- the **actor** (the policy being improved), lr 3e-7,
- the **critic** (predicts the expected future reward of a position), lr 5e-7.

Because the reward arrives at the last token, PPO spreads credit backward with **GAE** (generalized advantage estimation): `delta_t = r_t + gamma * V_{t+1} - V_t`, then `A_t = delta_t + gamma * lam * A_{t+1}`, with gamma 1.0 and lam 0.95. Advantages are normalized by mean and variance.

The policy update is clipped so one batch cannot move the policy too far: the loss takes the **minimum** of `ratio * A` and `clip(ratio, 1-eps, 1+eps) * A`, with eps 0.2. Other knobs: value clip 0.2, vf_coef 0.5, kl_coef 0.02, two update iterations per batch, early stop when KL passes 0.25, batch 2.'''+CREDIT, r'''The repo's RLAIF notes name the hard part for tiny models: **reward sparsity**. If every answer scores about 0, every advantage is about 0 and nothing is learned. MiniMind uses continuous scores from an external reward model (InternLM2-1.8B-Reward, clamped to -3..3) and warns you to watch the reward variance.

**What does this mean?** PPO is DPO's heavier cousin: real generation, real rewards, two networks, many knobs. The README is honest that reward growth is slow here.''', [dict(type='flow', nodes=['prompt','actor generates','reward model scores','critic + GAE','clipped update'], hl=[2,4], caption='PPO: generate, score, estimate advantage, update carefully.')], [
 dict(task='Write **gae(rewards, values, gamma=1.0, lam=0.95)**. `values` has one more entry than `rewards` (the bootstrap value after the last token). Return the advantage list, computed from the last step backward: `delta = r + gamma * V_next - V`, then `adv = delta + gamma * lam * next_adv`.', starter='def gae(rewards, values, gamma=1.0, lam=0.95):\n    return []\n', test=r'''assert gae([1.0], [0.0, 0.0]) == [1.0]
a = gae([0.0, 0.0, 1.0], [0.0, 0.0, 0.0, 0.0])
assert abs(a[2] - 1.0) < 1e-9 and abs(a[1] - 0.95) < 1e-9 and abs(a[0] - 0.95**2) < 1e-9
b = gae([1.0], [0.5, 0.0])
assert abs(b[0] - (1.0 - 0.5)) < 1e-9''', hint='Loop i from the end: delta = rewards[i] + gamma*values[i+1] - values[i]; adv = delta + gamma*lam*adv; collect and reverse.', sol='def gae(rewards, values, gamma=1.0, lam=0.95):\n    adv = 0.0\n    out = []\n    for i in range(len(rewards) - 1, -1, -1):\n        delta = rewards[i] + gamma * values[i + 1] - values[i]\n        adv = delta + gamma * lam * adv\n        out.append(adv)\n    return out[::-1]\n', why='A reward at the last token still credits earlier tokens: with lam 0.95 the token two steps before gets 0.95^2 of it. That backward decay is GAE in one loop.'),
 dict(task='Write **ppo_policy_loss(ratio, advantage, eps=0.2)** returning `-min(ratio * advantage, clip(ratio, 1-eps, 1+eps) * advantage)`.', starter='def ppo_policy_loss(ratio, advantage, eps=0.2):\n    return 0.0\n', test=r'''assert abs(ppo_policy_loss(1.0, 2.0) - (-2.0)) < 1e-9
assert abs(ppo_policy_loss(1.5, 2.0) - (-1.2 * 2.0)) < 1e-9
assert abs(ppo_policy_loss(0.5, -2.0) - (-(0.8 * -2.0))) < 1e-9''', hint='Clip the ratio first, then take the min of the two products and negate.', sol='def ppo_policy_loss(ratio, advantage, eps=0.2):\n    clipped = min(max(ratio, 1 - eps), 1 + eps)\n    return -min(ratio * advantage, clipped * advantage)\n', why='For a positive advantage, a ratio above 1.2 no longer increases the objective: the clip removes the incentive to change the policy too much in one batch. For negative advantage the floor at 0.8 does the symmetric job.')])

lesson('minimind.align.3', 'GRPO and CISPO: group comparison without a critic', r'''**GRPO** (group relative policy optimization) drops the critic. For each prompt it samples a **group** of answers (default `num_generations` 6), scores each with the reward model, and turns the group into advantages:

`A_i = (r_i - mean_of_group) / (std_of_group + 1e-4)`

No learned value function: the other answers to the same prompt are the baseline. A group where every reward is identical gives **zero advantage**, so nothing is learned from that prompt.

The KL regulariser to the reference is estimated per token with `exp(d) - d - 1` where `d = ref_logp - logp` (always non-negative, zero when the policies agree), weighted by beta 0.1.

Two loss flavors are implemented:

- **GRPO**: the PPO-style clipped ratio times the advantage.
- **CISPO** (the default): the ratio is only used as a **clipped weight** (`min(ratio, epsilon_high)`, detached from the gradient, epsilon_high 5.0) and the gradient flows through the token's own log-probability: `- (clipped_weight * A * logp - beta * KL)`.

Defaults: lr 3e-7, max generation length 1024, `thinking_ratio` 0.9.'''+CREDIT, r'''CISPO comes from MiniCPM. Clipping the weight instead of the objective keeps every sampled token contributing to the gradient, which the repo notes matters for long chains of thought.

**What does this mean?** GRPO trades the critic for more sampling: six generations per prompt instead of one, and statistics over the group replace a learned baseline. Simpler code, more tokens generated.''', [dict(type='compare', left=dict(title='PPO', lines=['one answer per prompt','critic predicts the baseline','two networks to train']), right=dict(title='GRPO', lines=['six answers per prompt','group mean is the baseline','no critic, more sampling']), caption='The critic versus the group.')], [
 dict(task='Write **group_advantage(rewards)** returning `(r - mean) / (std + 1e-4)` for each reward, where std is the **population** standard deviation (divide by n).', starter='def group_advantage(rewards):\n    return []\n', test=r'''a = group_advantage([1.0, 1.0, 1.0])
assert all(abs(x) < 1e-9 for x in a)
b = group_advantage([0.0, 1.0])
assert abs(b[0] - (-1.0 / 1.0001)) < 1e-4 and abs(b[1] - (1.0 / 1.0001)) < 1e-4
c = group_advantage([0.0, 2.0])
assert abs(c[1] + c[0]) < 1e-9''', hint='mean = sum/n; variance = mean of squared gaps; std = variance ** 0.5.', sol='def group_advantage(rewards):\n    n = len(rewards)\n    mean = sum(rewards) / n\n    var = sum((r - mean) ** 2 for r in rewards) / n\n    std = var ** 0.5\n    return [(r - mean) / (std + 1e-4) for r in rewards]\n', why='Degenerate groups, where every answer earns the same reward, have std 0 and produce zero advantage. The trainer still spends the generation but learns nothing from it, which is the GRPO version of reward sparsity.'),
 dict(task='Write **per_token_kl(ref_logp, logp)** returning `exp(d) - d - 1` with `d = ref_logp - logp`.', starter='import math\n\ndef per_token_kl(ref_logp, logp):\n    return 0.0\n', test=r'''import math
assert abs(per_token_kl(-1.0, -1.0)) < 1e-12
assert per_token_kl(-1.0, -2.0) > 0
assert per_token_kl(-2.0, -1.0) > 0
assert abs(per_token_kl(0.0, -0.5) - (math.exp(0.5) - 0.5 - 1)) < 1e-12''', hint='d = ref_logp - logp, then math.exp(d) - d - 1.', sol='import math\n\ndef per_token_kl(ref_logp, logp):\n    d = ref_logp - logp\n    return math.exp(d) - d - 1\n', why='exp(d) - d - 1 is an unbiased, always non-negative estimate of one token\'s KL contribution. It is 0 when the policies agree on the token and grows in both directions of disagreement.')])

lesson('minimind.align.4', 'Rollout engines: generating inside the training loop', r'''RL stages need the model to **generate** thousands of answers while it trains. Generation inside a training loop is called the **rollout**, and MiniMind hides it behind a small abstract class, `RolloutEngine`, with two methods: `rollout` (generate for a batch of prompts) and `update_policy` (sync the latest weights into the engine).

Two implementations in `trainer/rollout_engine.py`:

- **TorchRolloutEngine**: generate in-process with plain PyTorch. Simple, no server, slower.
- **SGLangRolloutEngine**: talk to an SGLang HTTP server for fast batched generation. Weights sync through a **shared checkpoint path** plus a `flush_cache` call, and a health endpoint lets the trainer check the server is alive.

`create_rollout_engine` picks one from the arguments. The trainer also shares `compute_per_token_logps`, which scores generated tokens for the ratio and KL terms. Default sampling temperature for rollouts is 0.8.'''+CREDIT, r'''The separation matters because generation and training want different things: training wants big batches and gradients, generation wants fast sequential decoding. A dedicated engine does the decoding while the trainer stays simple.

**What does this mean?** When you read `train_grpo.py` or `train_agent.py`, treat the rollout as a black box: prompts in, sampled answers plus their log-probs out, weights refreshed each round.''', [dict(type='flow', nodes=['prompts','rollout engine','sampled answers','log-probs','trainer loss'], hl=[1], caption='The engine generates; the trainer only computes losses.')], [
 dict(task='Write **expand_prompts(prompts, num_generations)** that repeats every prompt `num_generations` times, keeping prompts grouped: for ["p1", "p2"] and 3, return ["p1", "p1", "p1", "p2", "p2", "p2"].', starter='def expand_prompts(prompts, num_generations):\n    return []\n', test=r'''assert expand_prompts(["p1", "p2"], 3) == ["p1", "p1", "p1", "p2", "p2", "p2"]
assert expand_prompts([], 6) == []
assert expand_prompts(["x"], 1) == ["x"]''', hint='Nested comprehension: for each prompt, for each of range(num_generations).', sol='def expand_prompts(prompts, num_generations):\n    return [p for p in prompts for _ in range(num_generations)]\n', why='The rollout samples num_generations answers per prompt, and the group advantage is computed within each prompt\'s block. Keeping the blocks contiguous is what makes the grouping a simple reshape afterward.'),
 dict(task='Write **create_engine(kind)** that returns the engine description dict for a kind: **{"name": "torch", "server": False}** for `"torch"` and **{"name": "sglang", "server": True}** for `"sglang"`. Raise **ValueError** for anything else.', starter='def create_engine(kind):\n    return {}\n', test=r'''assert create_engine("torch") == {"name": "torch", "server": False}
assert create_engine("sglang") == {"name": "sglang", "server": True}
try:
    create_engine("vllm")
    assert False
except ValueError:
    pass''', hint='A dict lookup, and raise ValueError when the kind is unknown.', sol='def create_engine(kind):\n    engines = {"torch": {"name": "torch", "server": False}, "sglang": {"name": "sglang", "server": True}}\n    if kind not in engines:\n        raise ValueError(f"unknown rollout engine: {kind}")\n    return engines[kind]\n', why='create_rollout_engine is exactly a factory like this: the trainer asks for an engine by name and gets back something with rollout and update_policy, without caring which backend serves it.')])

# ---------------- Module 8: thinking, tools, agentic RL ----------------
lesson('minimind.agent.1', 'Tool calling: data, format and mock tools', r'''Tool calling is taught with data, not code changes. In the SFT files:

- the **system** message carries a `tools` field with JSON tool definitions,
- the **assistant** message carries `tool_calls` as a JSON string,
- a message with role **"tool"** returns the result.

At inference the model writes its calls between tool-call markers, and the host parses them with a regex, validates the name and arguments, executes, and appends the tool message.

`train_agent.py` ships **6 mock tools** so the whole loop runs offline: `calculate_math` (an AST-whitelisted arithmetic evaluator with a guard on huge powers), `unit_converter`, `get_current_weather`, `get_current_time`, `get_exchange_rate` and `translate_text`. They return fixed, realistic answers: the point is the protocol, not the weather.'''+CREDIT, r'''The safe evaluator is worth reading: it parses the expression with Python's `ast` module, allows only number and operator nodes, and refuses absurd exponents. Never `eval()` model output.

**What does this mean?** A tool-using model is a chat model trained on transcripts where some turns are JSON. The surrounding code (parse, validate, execute, append) does the rest.''', [dict(type='stack', layers=['assistant: final answer','tool: result message','assistant: tool_calls (json)','user: question','system: tool definitions'], hl=[2], caption='A tool-calling conversation, oldest at the bottom.')], [
 dict(task='Write **parse_tool_calls(text)** that returns the list of JSON objects found between `<tool_call>` and `</tool_call>` markers, in order.', starter='import re, json\n\ndef parse_tool_calls(text):\n    return []\n', test=r'''t = "sure <tool_call>{\"name\": \"calc\", \"args\": {\"x\": 1}}</tool_call> then <tool_call>{\"name\": \"weather\", \"args\": {}}</tool_call> done"
assert parse_tool_calls(t) == [{"name": "calc", "args": {"x": 1}}, {"name": "weather", "args": {}}]
assert parse_tool_calls("no calls here") == []''', hint='re.findall with a non-greedy pattern between the markers, then json.loads each match.', sol='import re, json\n\ndef parse_tool_calls(text):\n    return [json.loads(m) for m in re.findall(r"<tool_call>(.*?)</tool_call>", text, re.S)]\n', why='The markers delimit machine-readable JSON inside free text. The non-greedy pattern matters: a greedy one would swallow two calls and the text between them as one match.'),
 dict(task='Write **safe_math_eval(expr)** that evaluates an arithmetic string using the `ast` module. Allow only `+ - * / // % **` and unary minus on numbers; raise **ValueError** on anything else, and raise **ValueError** for a power whose exponent has absolute value over 6.', starter='import ast\n\ndef safe_math_eval(expr):\n    return 0\n', test=r'''assert safe_math_eval("2 + 3 * 4") == 14
assert safe_math_eval("(1 + 2) ** 3") == 27
assert safe_math_eval("-5 // 2") == -3
for bad in ["__import__(\'os\')", "x + 1", "2 ** 999"]:
    try:
        safe_math_eval(bad)
        assert False, bad
    except ValueError:
        pass''', hint='Walk ast.parse(expr, mode="eval"). Check each node type against a whitelist: Expression, BinOp, UnaryOp, Constant, the operator nodes. Guard Pow exponents.', sol='import ast\n\ndef safe_math_eval(expr):\n    ops = {ast.Add: lambda a, b: a + b, ast.Sub: lambda a, b: a - b, ast.Mult: lambda a, b: a * b, ast.Div: lambda a, b: a / b, ast.FloorDiv: lambda a, b: a // b, ast.Mod: lambda a, b: a % b, ast.Pow: lambda a, b: a ** b}\n    def ev(node):\n        if isinstance(node, ast.Expression):\n            return ev(node.body)\n        if isinstance(node, ast.Constant) and isinstance(node.value, (int, float)):\n            return node.value\n        if isinstance(node, ast.UnaryOp) and isinstance(node.op, ast.USub):\n            return -ev(node.operand)\n        if isinstance(node, ast.BinOp) and type(node.op) in ops:\n            left, right = ev(node.left), ev(node.right)\n            if isinstance(node.op, ast.Pow) and abs(right) > 6:\n                raise ValueError("power too large")\n            return ops[type(node.op)](left, right)\n        raise ValueError("disallowed expression")\n    return ev(ast.parse(expr, mode="eval"))\n', why='Model output is untrusted input. Whitelisting AST node types gives you arithmetic without eval, and the power guard stops 9**9**9 from freezing the process.')])

lesson('minimind.agent.2', 'Adaptive thinking: one model, two modes', r'''MiniMind's model can answer directly or **think first**, and it is one model, not two. The switch lives in the **chat template**, controlled by `open_thinking`:

- `open_thinking=0`: the template injects an **empty think block** (the think markers with nothing between), so the model starts its answer immediately.
- `open_thinking=1`: the template injects only the **opening think marker**, so the model writes its thoughts, closes the block, then answers.

The training data carries both patterns, so the model learns both. During RLAIF and agent rollouts, `thinking_ratio` picks per sample how often the thinking path is used (0.9 in GRPO, 0.1 in agent RL).

Honest limits from the repo: the older separate reasoning-training script was removed (2026-03), and **tool calling plus thinking together is not stable**, because there is no joint training data for the combination.'''+CREDIT, r'''This is a template trick, and that is the insight: "thinking" is not a special module. It is ordinary text the model was trained to write before the answer when a certain prefix is present.

**What does this mean?** You control reasoning at the prompt level. The same weights serve a quick-answer mode and a deliberate mode, and the tradeoff is latency versus care.''', [dict(type='compare', left=dict(title='open_thinking = 0', lines=['template adds an empty think block','model answers at once','fast, less careful']), right=dict(title='open_thinking = 1', lines=['template adds only the think opening','model writes thoughts, then answers','slower, more careful']), caption='The switch is a prefix, not a second model.')], [
 dict(task='Write **assistant_prefix(open_thinking)** that returns the text the template appends after `<|im_start|>assistant\\n`: for **0** an empty think block `"<think></think>"`, for **1** just the opening `"<think>"`. Raise **ValueError** for other values.', starter='def assistant_prefix(open_thinking):\n    return ""\n', test=r'''assert assistant_prefix(0) == "<think></think>"
assert assistant_prefix(1) == "<think>"
try:
    assistant_prefix(2)
    assert False
except ValueError:
    pass''', hint='Two cases and a guard.', sol='def assistant_prefix(open_thinking):\n    if open_thinking == 0:\n        return "<think></think>"\n    if open_thinking == 1:\n        return "<think>"\n    raise ValueError("open_thinking must be 0 or 1")\n', why='An empty block teaches "no thought needed, answer now"; a lone opening marker leaves the model free to write thoughts of any length. Same weights, different prompt.'),
 dict(task='Write **thinking_draws(samples, ratio)**. Given a list of uniform random numbers in [0, 1) and a ratio, return the list of booleans where **True** means "use the thinking path" (`u < ratio`).', starter='def thinking_draws(samples, ratio):\n    return []\n', test=r'''assert thinking_draws([0.05, 0.5, 0.95], 0.9) == [True, True, False]
assert thinking_draws([0.05, 0.5], 0.1) == [True, False]
assert thinking_draws([], 0.5) == []''', hint='One comprehension comparing each value to the ratio.', sol='def thinking_draws(samples, ratio):\n    return [u < ratio for u in samples]\n', why='thinking_ratio mixes the two modes during RL data collection: with 0.9, nine of ten samples think first. A per-sample coin flip keeps both behaviors trained without splitting the run.')])

lesson('minimind.agent.3', 'Agentic RL: rewards over a whole episode', r'''`train_agent.py` turns tool use into an RL problem. One **episode** is a multi-turn rollout: up to **3 turns**, each turn the model generates, calls are parsed, the mock tools run, tool messages are appended and the loop continues. An episode that is still calling tools on the last turn is marked **unfinished**.

The reward for a whole trajectory is a sum of shaped parts:

- **-0.5** per unbalanced tool-call tag (formatting discipline),
- with **no** tool call: **+0.5** if the answer length is 5..800 else **-0.5**; a think-block length bonus (**+1.0** if 20..300 else **-0.5**) and a **+-0.25** think-close bonus; plus the reward-model score and a repetition penalty,
- with tool calls: **+0.5** when the number of valid calls equals the ground-truth count, else **-0.5 per gap**; **+2.5 per verified** correct call (matching ground truth); **-0.5** if unfinished,
- everything clamped to **[-3, 3]**.

Because the gradient arrives after the whole episode, this is **delayed reward**: the model learns which sequences of calls pay off, not which single token. The repo notes environment feedback (did the tool run? did the result match?) beats reward-model scores for agents.'''+CREDIT, r'''Defaults: 4 generations per prompt, max generation length 768, max sequence length 1024, a 2,500-token total budget per episode, `thinking_ratio` 0.1, CISPO loss, beta 0.1, lr 3e-7, batch 2.

**What does this mean?** The reward function is a checklist written in code. Reading it tells you exactly what "a good agent" means here: valid format, right tools, right arguments, finished episodes.''', [dict(type='flow', nodes=['generate','parse calls','run mock tools','append results','next turn (max 3)','score the episode'], hl=[5], caption='One episode: up to 3 turns, scored at the end.')], [
 dict(task='Write **tag_penalty(text)** that returns **-0.5 times the number of unbalanced tool-call tags**: the absolute difference between `<tool_call>` and `</tool_call>` counts, multiplied by -0.5.', starter='def tag_penalty(text):\n    return 0.0\n', test=r'''assert tag_penalty("<tool_call>a</tool_call>") == 0.0
assert tag_penalty("<tool_call>a") == -0.5
assert tag_penalty("<tool_call>a<tool_call>b") == -1.0
assert tag_penalty("plain text") == 0.0''', hint='text.count() both markers, take the absolute difference, multiply by -0.5.', sol='def tag_penalty(text):\n    return -0.5 * abs(text.count("<tool_call>") - text.count("</tool_call>"))\n', why='A call that never closes breaks parsing for everything after it. Charging 0.5 per broken tag teaches formatting before any tool correctness is even checked.'),
 dict(task='Write **episode_reward(valid_calls, n_gt, verified, unfinished)** for the tool-call path: **+0.5** if `valid_calls == n_gt` else **-0.5 * the gap**; **+2.5 * verified / n_gt**; **-0.5** if unfinished. Clamp the total to **[-3, 3]**.', starter='def episode_reward(valid_calls, n_gt, verified, unfinished):\n    return 0.0\n', test=r'''assert episode_reward(2, 2, 2, False) == 3.0
assert episode_reward(2, 2, 1, False) == 0.5 + 1.25
assert episode_reward(1, 3, 0, True) == -1.5
assert episode_reward(0, 3, 0, True) == -2.0
assert episode_reward(3, 3, 3, False) == 3.0''', hint='gap = abs(valid_calls - n_gt). Sum the three parts, then min(3, max(-3, total)).', sol='def episode_reward(valid_calls, n_gt, verified, unfinished):\n    gap = abs(valid_calls - n_gt)\n    total = (0.5 if gap == 0 else -0.5 * gap)\n    total += 2.5 * verified / n_gt\n    if unfinished:\n        total -= 0.5\n    return min(3.0, max(-3.0, total))\n', why='The clamp keeps one terrible episode from exploding the gradient, and the 2.5 weight on verified calls makes correctness the dominant signal: calling the right tool with the right arguments is worth five times the formatting bonus.')])

lesson('minimind.agent.4', 'eval_toolcall: measuring tool use', r'''`scripts/eval_toolcall.py` checks a trained model's tool behavior offline. The flow mirrors the training environment: feed a prompt, parse the model's tool calls, and compare them with the **ground-truth** calls stored in the agent_rl data.

What it measures, matching the reward shaping:

- **count alignment**: did the model emit exactly as many calls as the ground truth?
- **verified calls**: for each expected call, did a model call match the **name and the arguments**?

This separation is deliberate. A model can call the right tool with wrong arguments, or call three tools when one was expected. The two numbers catch those failures independently.'''+CREDIT, r'''Notice the pattern across the course: data files carry ground truth, the reward function checks against it, and the eval script reports the same checks as metrics. Training signal and evaluation agree, so a better eval number really means a better-behaved agent.

**What does this mean?** "The agent works" is not a vibe. It is: correct call count, correct names, correct arguments, on held-out prompts.''', [dict(type='flow', nodes=['prompt','model calls','ground-truth calls','count check + verify','metrics'], hl=[3], caption='Evaluation replays the training checks.')], [
 dict(task='Write **verified_count(calls, gt)**. `calls` and `gt` are lists of dicts with **"name"** and **"args"**. A ground-truth call is verified when a call with the same name **and** same args exists in `calls`. Each model call can verify at most one ground-truth entry. Return the verified count.', starter='def verified_count(calls, gt):\n    return 0\n', test=r'''gt = [{"name": "calc", "args": {"x": 1}}, {"name": "weather", "args": {}}]
assert verified_count([{"name": "weather", "args": {}}, {"name": "calc", "args": {"x": 1}}], gt) == 2
assert verified_count([{"name": "calc", "args": {"x": 2}}], gt) == 0
assert verified_count([{"name": "calc", "args": {"x": 1}}], gt) == 1
assert verified_count([], gt) == 0''', hint='Work on a copy of calls; for each gt entry, find a matching unused call and remove it.', sol='def verified_count(calls, gt):\n    pool = list(calls)\n    n = 0\n    for g in gt:\n        for i, c in enumerate(pool):\n            if c.get("name") == g.get("name") and c.get("args") == g.get("args"):\n                n += 1\n                pool.pop(i)\n                break\n    return n\n', why='Matching name and args, one-for-one, is the strict check the reward pays 2.5 for. Order does not matter, duplicates do: two identical expected calls need two identical real calls.'),
 dict(task='Write **count_alignment(valid_calls, n_gt)** returning the alignment component: **0.5** when the counts are equal, otherwise **-0.5 times the gap**.', starter='def count_alignment(valid_calls, n_gt):\n    return 0.0\n', test=r'''assert count_alignment(2, 2) == 0.5
assert count_alignment(1, 3) == -1.0
assert count_alignment(4, 2) == -1.0
assert count_alignment(0, 0) == 0.5''', hint='gap = abs(valid_calls - n_gt).', sol='def count_alignment(valid_calls, n_gt):\n    gap = abs(valid_calls - n_gt)\n    return 0.5 if gap == 0 else -0.5 * gap\n', why='Extra calls and missing calls are symmetric failures: both mean the model misjudged how many tools the question needs. The metric charges 0.5 per miscount either way.')])

# ---------------- Module 9: inference and serving ----------------
lesson('minimind.serve.1', 'CLI inference and the weight zoo', r'''`eval_llm.py` is the front door. Its arguments map one-to-one onto what you learned in the course:

- `--load_from`: `model` for the repo\'s native torch weights, or a path to a transformers folder,
- `--weight`: which stage: `pretrain`, `full_sft`, `dpo`, `ppo_actor`, `grpo`, `agent`, or a `lora_xxx` name,
- `--lora_weight` and `--lora_rank 16`: attach an adapter,
- `--hidden_size 768`, `--num_hidden_layers 8`, `--use_moe`: model shape,
- `--inference_rope_scaling`: YaRN extrapolation (4x, position encoding only),
- `--max_new_tokens 8192`, `--temperature 0.85`, `--top_p 0.95`,
- `--open_thinking`, `--historys` (must be an even number), `--show_speed` (prints tokens/s).

Weight files follow the naming you already know: `pretrain_768.pth`, `full_sft_768.pth`, `dpo_768.pth`, `ppo_actor_768.pth`, `grpo_768.pth`, `agent_768.pth`, `lora_<name>_768.pth`, each with a `_moe` variant.'''+CREDIT, r'''The `--historys N` flag keeps the last N messages as context. N must be even because history comes in user/assistant pairs.

**What does this mean?** Every stage of training ends as a file you can point this one script at. If you can name a checkpoint, you can chat with it.''', [dict(type='table', title='Weight files by stage', cols=['stage','file'], rows=[['pretrain','pretrain_768.pth'],['SFT','full_sft_768.pth'],['DPO','dpo_768.pth'],['PPO','ppo_actor_768.pth'],['GRPO','grpo_768.pth'],['agent RL','agent_768.pth']], hl_rows=[1])], [
 dict(task='Write **trim_history(messages, n)** that keeps the **last n** messages of a conversation. If n is 0, return an empty list. Assume n is a non-negative even number.', starter='def trim_history(messages, n):\n    return []\n', test=r'''m = ["u1", "a1", "u2", "a2", "u3", "a3"]
assert trim_history(m, 2) == ["u3", "a3"]
assert trim_history(m, 0) == []
assert trim_history(m, 10) == m''', hint='Slicing with -n handles it; watch the n == 0 edge.', sol='def trim_history(messages, n):\n    if n <= 0:\n        return []\n    return messages[-n:]\n', why='messages[-0:] would be the whole list, not an empty one, which is why the n == 0 case needs its own branch. History stays in pairs so the model always sees complete turns.'),
 dict(task='Write **needs_rope_scaling(requested_len, original_max_len)** that returns True when the requested context is longer than the model\'s original one.', starter='def needs_rope_scaling(requested_len, original_max_len):\n    return False\n', test=r'''assert needs_rope_scaling(8192, 1024) is True
assert needs_rope_scaling(1024, 1024) is False
assert needs_rope_scaling(512, 1024) is False''', hint='One comparison.', sol='def needs_rope_scaling(requested_len, original_max_len):\n    return requested_len > original_max_len\n', why='The code checks exactly this ratio before enabling YaRN: positions the model never saw during training need rescaled rotary angles, positions inside the training range do not.')])

lesson('minimind.serve.2', 'The OpenAI-compatible server', r'''`scripts/serve_openai_api.py` turns a checkpoint into an HTTP API that speaks the **OpenAI chat completions** format: FastAPI plus uvicorn, one `POST /v1/chat/completions` endpoint, **streaming** answers over SSE (a queue feeds tokens from a streamer into server-sent events as they are generated).

Two details make it practical:

- **Thinking on request**: pass `open_thinking` (directly or inside `chat_template_kwargs`) and the template switch from the previous module applies.
- **Structured parsing**: the raw model text is split into `reasoning_content` (the think block) and `tool_calls` (in the OpenAI format). The response\'s `finish_reason` is `"tool_calls"` when the model called tools, `"stop"` otherwise.

Because the API shape is the standard one, existing front-ends such as **FastGPT** and **Open-WebUI** can point at it directly.'''+CREDIT, r'''Compatibility is the feature: by matching the OpenAI request and response schema, one small script plugs MiniMind into an ecosystem of clients built for much bigger models.

**What does this mean?** Serving is mostly glue: HTTP in, template applied, tokens streamed out, model text parsed back into structure.''', [dict(type='flow', nodes=['POST /v1/chat/completions','apply template','generate, stream tokens','parse think + tool_calls','SSE response'], hl=[3], caption='One request through the server.')], [
 dict(task='Write **parse_response(text)** that splits model output into **(reasoning, content)**: the text between `<think>` and `</think>` is the reasoning, the rest after it is the content (stripped). With no think block, reasoning is **""** and content is the whole text stripped.', starter='def parse_response(text):\n    return "", ""\n', test=r'''assert parse_response("<think>let me see</think>The answer is 4.") == ("let me see", "The answer is 4.")
assert parse_response("Just an answer.") == ("", "Just an answer.")
assert parse_response("<think>a</think>b") == ("a", "b")''', hint='Look for "<think>" and "</think>"; slice between and after them.', sol='def parse_response(text):\n    if "<think>" in text and "</think>" in text:\n        reasoning = text.split("<think>", 1)[1].split("</think>", 1)[0]\n        content = text.split("</think>", 1)[1]\n        return reasoning.strip(), content.strip()\n    return "", text.strip()\n', why='The API separates reasoning_content from content so clients can show thoughts differently or hide them. The split is on the marker strings, exactly like the server does.'),
 dict(task='Write **make_result(content, tool_calls=None)** that returns an OpenAI-style message dict: **{"role": "assistant", "content": content, "finish_reason": reason}** where reason is **"tool_calls"** when tool_calls is a non-empty list (then also include a **"tool_calls"** key), else **"stop"**.', starter='def make_result(content, tool_calls=None):\n    return {}\n', test=r'''r = make_result("hi")
assert r == {"role": "assistant", "content": "hi", "finish_reason": "stop"}
r2 = make_result("", [{"name": "calc"}])
assert r2["finish_reason"] == "tool_calls" and r2["tool_calls"] == [{"name": "calc"}]''', hint='Build the base dict, then branch on whether tool_calls is truthy.', sol='def make_result(content, tool_calls=None):\n    msg = {"role": "assistant", "content": content}\n    if tool_calls:\n        msg["tool_calls"] = tool_calls\n        msg["finish_reason"] = "tool_calls"\n    else:\n        msg["finish_reason"] = "stop"\n    return msg\n', why='Clients decide what to do next from finish_reason: stop means show the answer, tool_calls means run the tools and come back. Getting this one field right is what makes a chat loop possible.')])

lesson('minimind.serve.3', 'The web demo and API clients', r'''`scripts/web_demo.py` is a **Streamlit** chat page. Its sidebar exposes the knobs from the course:

- model selection and language,
- **history rounds** slider, 0 to 8,
- **max length** 256 to 8192,
- **temperature** 0.6 to 1.2 (default 0.90),
- a **thinking** checkbox (the open_thinking switch),
- a **tool checklist** (up to 4 tools),
- a **regenerate** button.

One setup detail: the demo expects you to copy the transformers-format model folder into `scripts/` first.

`scripts/chat_api.py` is the client side of the previous lesson: the OpenAI Python client pointed at a local server (`base_url` like `http://localhost:11434/v1`, the Ollama default), with `open_thinking` passed through `extra_body` under `chat_template_kwargs`, and an even `history_messages_num`.'''+CREDIT, r'''The two scripts are a matched pair: one serves, one calls. Reading them together is a complete tour of "chat UI over a local model" with no magic left.

**What does this mean?** If you want your own UI, copy the demo's sidebar mapping; if you want your own client, copy chat_api's request shape. Both are thin.''', [dict(type='flow', nodes=['browser / script','request + chat_template_kwargs','local server :11434','streamed answer'], hl=[1], caption='A client and a server on one machine.')], [
 dict(task='Write **clamp_settings(temperature, rounds, tools)** applying the demo\'s limits: temperature clamped to **[0.6, 1.2]**, rounds clamped to **[0, 8]**, and the tools list cut to the **first 4**. Return the tuple **(temperature, rounds, tools)**.', starter='def clamp_settings(temperature, rounds, tools):\n    return 0.0, 0, []\n', test=r'''assert clamp_settings(0.9, 3, ["a", "b"]) == (0.9, 3, ["a", "b"])
assert clamp_settings(2.0, 10, ["a", "b", "c", "d", "e"]) == (1.2, 8, ["a", "b", "c", "d"])
assert clamp_settings(0.1, -1, []) == (0.6, 0, [])''', hint='min(max(x, lo), hi) for each number, a slice for the list.', sol='def clamp_settings(temperature, rounds, tools):\n    temperature = min(max(temperature, 0.6), 1.2)\n    rounds = min(max(rounds, 0), 8)\n    return temperature, rounds, tools[:4]\n', why='UI limits keep requests inside what the model and the demo layout handle: the temperature range avoids pure noise and pure greediness, and 4 tools keeps the system prompt short.'),
 dict(task='Write **build_request(model, messages, open_thinking)** that returns the client request dict: keys **model**, **messages**, and **extra_body** equal to **{"chat_template_kwargs": {"open_thinking": open_thinking}}**.', starter='def build_request(model, messages, open_thinking):\n    return {}\n', test=r'''r = build_request("minimind", [{"role": "user", "content": "hi"}], 1)
assert r["model"] == "minimind"
assert r["messages"] == [{"role": "user", "content": "hi"}]
assert r["extra_body"] == {"chat_template_kwargs": {"open_thinking": 1}}''', hint='One dict literal with a nested dict.', sol='def build_request(model, messages, open_thinking):\n    return {"model": model, "messages": messages, "extra_body": {"chat_template_kwargs": {"open_thinking": open_thinking}}}\n', why='extra_body carries fields the OpenAI spec does not define. chat_template_kwargs passes them straight to the template, which is how a standard client toggles MiniMind\'s thinking switch.')])

lesson('minimind.serve.4', 'Third-party engines: ollama, vllm, llama.cpp', r'''You do not have to serve MiniMind with MiniMind\'s own code. Because `convert_model.py` exports the transformers layout, standard engines can run it:

- **Ollama**: `ollama run jingyaogong/minimind-3`, the fastest path to a local chat.
- **vllm**: `vllm serve /path/to/model --served-model-name minimind` for a high-throughput OpenAI-compatible server.
- **llama.cpp**: the architecture is deliberately kept close to Qwen3, so the usual llama.cpp conversion works.

Weights come from ModelScope or Hugging Face. Each engine then exposes roughly the same OpenAI-style API as `serve_openai_api.py`, so clients do not care which backend is running.

How to choose: the repo\'s own scripts for learning (you can read every line), **Ollama** for a quick local chat, **vllm** when many users hit one server, **llama.cpp** for CPU and edge devices.'''+CREDIT, r'''The README treats third-party support as a design goal, not an afterthought: staying structurally close to Qwen3 is what buys llama.cpp compatibility for free.

**What does this mean?** "Can the ecosystem run it?" is an architectural decision made when you write the model class, not something you bolt on later.''', [dict(type='table', title='Picking an engine', cols=['engine','best for'], rows=[['repo scripts','learning: readable code'],['ollama','quick local chat'],['vllm','many users, one server'],['llama.cpp','CPU and edge devices']], hl_rows=[0])], [
 dict(task='Write **serve_command(engine, target)** returning the launch command: for **"ollama"** `ollama run TARGET`, for **"vllm"** `vllm serve TARGET --served-model-name minimind`. Raise **ValueError** for anything else.', starter='def serve_command(engine, target):\n    return ""\n', test=r'''assert serve_command("ollama", "jingyaogong/minimind-3") == "ollama run jingyaogong/minimind-3"
assert serve_command("vllm", "/models/mm") == "vllm serve /models/mm --served-model-name minimind"
try:
    serve_command("llama.cpp", "x")
    assert False
except ValueError:
    pass''', hint='Two f-strings and a guard.', sol='def serve_command(engine, target):\n    if engine == "ollama":\n        return f"ollama run {target}"\n    if engine == "vllm":\n        return f"vllm serve {target} --served-model-name minimind"\n    raise ValueError(f"unknown engine: {engine}")\n', why='Both commands are one line because the heavy lifting is the model conversion done earlier. The engine only needs a model reference and, for vllm, the name to serve it under.'),
 dict(task='Write **pick_engine(situation)** mapping: **"learn"** to `"repo scripts"`, **"chat"** to `"ollama"`, **"server"** to `"vllm"`, **"edge"** to `"llama.cpp"`. Return **None** for unknown situations.', starter='def pick_engine(situation):\n    return None\n', test=r'''assert pick_engine("learn") == "repo scripts"
assert pick_engine("chat") == "ollama"
assert pick_engine("server") == "vllm"
assert pick_engine("edge") == "llama.cpp"
assert pick_engine("train") is None''', hint='One dict and .get().', sol='def pick_engine(situation):\n    return {"learn": "repo scripts", "chat": "ollama", "server": "vllm", "edge": "llama.cpp"}.get(situation)\n', why='There is no single best engine; there is a best engine per constraint. Learning wants readable code, production wants throughput, and edge devices want llama.cpp\'s portability.')])

# ---------------- Module 10: extras ----------------
lesson('minimind.extra.1', 'Beyond the main branch: dLM and linear attention', r'''Two active research directions live in the repo\'s **discussions** (experimental, not in the main code):

**dLM: diffusion language model (discussion 618).** About 300 lines turn the autoregressive MiniMind into a **masked-diffusion** model. Causal attention becomes **bidirectional**; training masks tokens with probability `p = (1 - eps) * t + eps` (mask_epsilon 0.001, a dedicated mask token id 27) and teaches the model to **unmask** them; generation is iterative unmasking with Gumbel noise. It reuses the AR weights, and freezing the feed-forward while training only the attention works.

**Linear attention (discussion 704).** Replaces softmax attention with a fixed-size state updated per token: `S = g * S + beta * (k outer v)`, then `o = q . S` (Gated DeltaNet style). Cost becomes **O(T x d^2)** instead of **O(T^2 x d)**: linear in sequence length. The honest caveat: not always faster on a GPU, where the quadratic version is heavily optimized.'''+CREDIT, r'''Both ideas change the same thing: how tokens talk to each other. dLM removes the left-to-right order; linear attention removes the pairwise comparison.

**What does this mean?** The main branch is the stable teaching codebase; the discussions are where the same codebase gets bent into new architectures. Reading them shows how small the diff between "standard" and "research" can be.''', [dict(type='compare', left=dict(title='standard attention', lines=['every token attends to every earlier token','O(T^2) work','left-to-right generation']), right=dict(title='the two experiments', lines=['dLM: bidirectional, unmask iteratively','linear: fixed state, O(T) in length','both reuse MiniMind weights']), caption='Same model, different attention.')], [
 dict(task='Write **mask_prob(t, eps=0.001)** returning the dLM masking probability `(1 - eps) * t + eps`, clamped to [0, 1].', starter='def mask_prob(t, eps=0.001):\n    return 0.0\n', test=r'''assert abs(mask_prob(0.0) - 0.001) < 1e-12
assert abs(mask_prob(1.0) - 1.0) < 1e-12
assert abs(mask_prob(0.5) - 0.5005) < 1e-9''', hint='One expression; the clamp is a safety net, the formula already stays in range for t in [0, 1].', sol='def mask_prob(t, eps=0.001):\n    p = (1 - eps) * t + eps\n    return min(1.0, max(0.0, p))\n', why='The schedule ramps the mask rate from eps to 1 as t goes 0 to 1: early steps see almost-complete text, late steps see almost nothing. The epsilon floor means the model always sees at least a hint of real tokens.'),
 dict(task='Write **linear_attn_step(S, g, beta, k, v, q)**. S is a d x d matrix (list of rows), k, v, q are length-d vectors. Return **(S_new, o)** where `S_new[i][j] = g * S[i][j] + beta * k[i] * v[j]` and `o[j] = sum_i q[i] * S_new[i][j]`.', starter='def linear_attn_step(S, g, beta, k, v, q):\n    return [], []\n', test=r'''S0 = [[0.0, 0.0], [0.0, 0.0]]
S1, o1 = linear_attn_step(S0, 1.0, 1.0, [1.0, 2.0], [3.0, 4.0], [1.0, 0.0])
assert S1 == [[3.0, 4.0], [6.0, 8.0]]
assert o1 == [3.0, 4.0]
S2, o2 = linear_attn_step(S1, 0.5, 1.0, [0.0, 0.0], [0.0, 0.0], [0.0, 1.0])
assert S2 == [[1.5, 2.0], [3.0, 4.0]] and o2 == [3.0, 4.0]''', hint='Build S_new with a nested comprehension, then o[j] = sum(q[i] * S_new[i][j] for i in range(d)).', sol='def linear_attn_step(S, g, beta, k, v, q):\n    d = len(S)\n    S_new = [[g * S[i][j] + beta * k[i] * v[j] for j in range(d)] for i in range(d)]\n    o = [sum(q[i] * S_new[i][j] for i in range(d)) for j in range(d)]\n    return S_new, o\n', why='The state S is a running sum of key-value outer products, decayed by g each step. Reading with q costs d x d work per token no matter how long the sequence is, which is where the O(T) in length comes from.')])

lesson('minimind.extra.2', 'The family: MiniMind-V and MiniMind-O', r'''MiniMind is the text member of a small family, each project applying the same "train it yourself, read every line" idea to a new modality:

- **MiniMind-V** (github.com/jingyaogong/minimind-v): **vision**. A small visual encoder feeds image features into the language model, so it can answer questions about pictures.
- **MiniMind-O** (github.com/jingyaogong/minimind-o): **omni**. Pushes toward audio and more, one model for several senses.

The structure you learned carries over: a tokenizer or encoder per modality, the same transformer blocks, the same train-then-align-then-serve story. If you can read MiniMind, you can find your way around its siblings.

You have now seen the whole repo: overview, tokenizer, model, data, training, LoRA and distillation, DPO, PPO, GRPO and CISPO, tool calling, thinking, agentic RL, inference, serving, and where the project is heading.'''+CREDIT, r'''The natural follow-up projects, all free: retrain MiniMind Zero on the mini datasets, run the DPO stage on the released SFT weights, or read MiniMind-V\'s encoder glue.

**What does this mean?** The family pattern is "one new encoder, everything else the same". Multimodality is mostly a data and encoding problem once the language core exists.''', [dict(type='tree', root=dict(label='MiniMind family', kids=[dict(label='MiniMind (text)', kids=[]), dict(label='MiniMind-V (vision)', kids=[]), dict(label='MiniMind-O (omni)', kids=[])]))], [
 dict(task='Write **sibling_repo(project)** that returns the GitHub URL `https://github.com/jingyaogong/PROJECT` for a project name, raising **ValueError** for names outside **{"minimind", "minimind-v", "minimind-o"}**.', starter='def sibling_repo(project):\n    return ""\n', test=r'''assert sibling_repo("minimind") == "https://github.com/jingyaogong/minimind"
assert sibling_repo("minimind-v") == "https://github.com/jingyaogong/minimind-v"
assert sibling_repo("minimind-o") == "https://github.com/jingyaogong/minimind-o"
try:
    sibling_repo("minimind-x")
    assert False
except ValueError:
    pass''', hint='Check membership in the allowed set, then format the URL.', sol='def sibling_repo(project):\n    if project not in {"minimind", "minimind-v", "minimind-o"}:\n        raise ValueError(f"unknown project: {project}")\n    return f"https://github.com/jingyaogong/{project}"\n', why='All three projects share one author and one naming scheme. The whitelist keeps typos from becoming broken links.'),
 dict(task='Write **pick_project(modality)** mapping **"text"** to `"minimind"`, **"image"** to `"minimind-v"`, and **"audio"** or **"omni"** to `"minimind-o"`. Return **None** for anything else.', starter='def pick_project(modality):\n    return None\n', test=r'''assert pick_project("text") == "minimind"
assert pick_project("image") == "minimind-v"
assert pick_project("audio") == "minimind-o"
assert pick_project("omni") == "minimind-o"
assert pick_project("video") is None''', hint='One dict and .get().', sol='def pick_project(modality):\n    return {"text": "minimind", "image": "minimind-v", "audio": "minimind-o", "omni": "minimind-o"}.get(modality)\n', why='Each sibling exists to add one modality to the same core: V adds vision, O aims at omni. Picking the project is picking the modality.')])
