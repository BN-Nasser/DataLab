# MiniMind course, modules 4 to 6 (data, training loops, LoRA and distillation). Source: github.com/jingyaogong/minimind (Apache-2.0), read from the repo files. Text and code here are original.
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
import mmlib
D = {}; G = {}; LESSONS = []
lesson = mmlib.make(dict(D=D, G=G, LESSONS=LESSONS))
CREDIT = "\n\n> **Source and credit.** MiniMind is by jingyaogong, Apache-2.0: github.com/jingyaogong/minimind. This lesson is an original explanation written from reading the repo. No MiniMind code or weights are bundled or downloaded by DataLab. The exercise is a tiny pure-Python version of the idea, **REAL** Python on your phone. Real MiniMind training and inference are **NOT RUN** here."

# ---------------- Module 4: data ----------------
lesson('minimind.data.1', 'Pretrain data and the PretrainDataset', r'''Pretraining teaches the model to continue text. The data is plain jsonl: one JSON object per line with a single **"text"** field. MiniMind offers two pretrain files: `pretrain_t2t_mini.jsonl` (about 1.2 GB) and the larger `pretrain_t2t.jsonl` (about 10 GB).

For each text the `PretrainDataset` builds one fixed-length sample:

1. Tokenize the text, keeping at most `max_length - 2` tokens.
2. Wrap with the special tokens: **bos** at the start, **eos** at the end.
3. **Pad** with the pad token up to `max_length` so every sample has the same length.
4. Build **labels** as a copy of the input ids, but with every padding position replaced by **-100**, so padding is ignored by the loss.'''+CREDIT, r'''The class default is `max_length=512`; the pretraining script uses 340 by default. Shorter texts waste compute on padding, longer texts are truncated, so the corpus matters as much as the code.

Labels equal the input ids shifted by the model itself at training time: the model sees input `[:-1]` and must predict labels `[1:]` (see the loss lesson in module 3). The dataset only needs to mark which positions count.

**What does this mean?** Pretrain data engineering is: gather clean text, wrap it with two markers, pad it, and hide the padding from the loss. Everything else (batching, shuffling) is the DataLoader.''', [dict(type='flow', nodes=['raw text','tokenize + cut','add bos / eos','pad to max_length','labels: pad -> -100'], hl=[2,4], caption='One pretrain sample, from text to tensors.')], [
 dict(task='Write **pretrain_sample(ids, max_length, bos=1, eos=2, pad=0)**. Take a list of token ids and return a tuple **(input_ids, labels)**: keep at most `max_length - 2` ids, wrap with bos and eos, pad to `max_length`. Labels copy input_ids with every pad position replaced by **-100**.', starter='def pretrain_sample(ids, max_length, bos=1, eos=2, pad=0):\n    return [], []\n', test=r'''ids, labels = pretrain_sample([10, 11, 12], 6)
assert ids == [1, 10, 11, 12, 2, 0], ids
assert labels == [1, 10, 11, 12, 2, -100], labels
ids2, labels2 = pretrain_sample([5, 6, 7, 8, 9, 10, 11], 5)
assert ids2 == [1, 5, 6, 7, 2], ids2
assert labels2 == ids2, labels2''', hint='Cut ids[:max_length-2], build [bos] + cut + [eos], then append pad until the length is max_length. For labels, walk the padded ids and swap pad for -100.', sol='def pretrain_sample(ids, max_length, bos=1, eos=2, pad=0):\n    core = [bos] + ids[:max_length - 2] + [eos]\n    input_ids = core + [pad] * (max_length - len(core))\n    labels = [-100 if t == pad and i >= len(core) else t for i, t in enumerate(input_ids)]\n    return input_ids, labels\n', why='Padding makes samples the same length so they can be batched, but the model must never learn to predict padding. Marking pad positions -100 tells cross entropy to skip them.'),
 dict(task='Write **padding_waste(lengths, max_length)** that returns the share of pad positions in a batch: total pad cells divided by total cells (`len(lengths) * max_length`), as a float. Each length is the real token count of one sample (already including bos/eos, never above max_length).', starter='def padding_waste(lengths, max_length):\n    return 0.0\n', test=r'''assert abs(padding_waste([340, 340], 340) - 0.0) < 1e-9
assert abs(padding_waste([170, 170], 340) - 0.5) < 1e-9
assert abs(padding_waste([340, 170, 85], 340) - 425 / 1020) < 1e-9''', hint='Sum (max_length - n) over the lengths and divide by len(lengths) * max_length.', sol='def padding_waste(lengths, max_length):\n    pad = sum(max_length - n for n in lengths)\n    return pad / (len(lengths) * max_length)\n', why='A sample of 170 real tokens in a 340 slot is half padding: half the compute in that row is spent on positions the loss ignores. That is why the repo notes that short samples waste compute.')])

lesson('minimind.data.2', 'SFT data and the loss mask', r'''SFT (supervised fine-tuning) teaches the pretrained model to **answer** instead of just continuing. The data is jsonl with a **"conversations"** field: a list of `{"role", "content"}` messages.

The `SFTDataset` renders each conversation with the chat template, then builds labels where **only the assistant's tokens count**:

- Everything is **-100** (ignored): the prompt, the system message, the user's questions.
- An assistant span runs from just after the `<|im_start|>assistant` opening tokens to its `<|im_end|>` tokens **inclusive**. Only there is the loss computed.

Two data tricks from the code:

- With probability **0.2** a random system prompt (from 10 candidates, 5 Chinese and 5 English) is prepended when the conversation has none, so the model does not overfit to one system text. Tool-use samples are left untouched.
- With probability **0.8** an empty thinking block is removed, so the model does not learn to always emit empty thoughts.'''+CREDIT, r'''Masking is what turns a language model into an assistant: without it the model would also learn to imitate the user.

The span search works on token ids, not strings: the code looks for the exact token sequence of `<|im_start|>assistant\n` and of `<|im_end|>\n` and marks what lies between them (end markers included).

**What does this mean?** SFT is pretraining with a mask. Same model, same loss function, but the loss is only paid for the assistant's own words.''', [dict(type='stack', layers=['loss: assistant answer tokens', 'ignored (-100): user question', 'ignored (-100): system prompt'], hl=[0], caption='Only the assistant span carries loss.')], [
 dict(task='Write **sft_labels(n_tokens, spans)**. Return a list of **n_tokens** labels that is **-100** everywhere except inside the given spans. Each span is a tuple **(start, end)** of token indexes, both **inclusive**. Spans never overlap.', starter='def sft_labels(n_tokens, spans):\n    return []\n', test=r'''assert sft_labels(6, [(2, 4)]) == [-100, -100, 2, 3, 4, -100]
assert sft_labels(5, [(0, 0), (3, 4)]) == [0, -100, -100, 3, 4]
assert sft_labels(3, []) == [-100, -100, -100]''', hint='Start with all -100, then for each span fill positions start..end with their own index.', sol='def sft_labels(n_tokens, spans):\n    labels = [-100] * n_tokens\n    for start, end in spans:\n        for i in range(start, end + 1):\n            labels[i] = i\n    return labels\n', why='In the real dataset the label at a kept position is the token id itself (here: its index stands for the id). Only assistant positions keep their ids, so the loss teaches the model to produce the answer, not the prompt.'),
 dict(task='Write **masked_mean(values, labels)** that averages the per-token loss **values** over the positions where **labels** is not -100. Return 0.0 when nothing is kept.', starter='def masked_mean(values, labels):\n    return 0.0\n', test=r'''assert abs(masked_mean([1.0, 2.0, 4.0], [-100, 2, 4]) - 3.0) < 1e-9
assert masked_mean([1.0], [-100]) == 0.0
assert abs(masked_mean([2.0, 2.0], [0, 1]) - 2.0) < 1e-9''', hint='Keep pairs where the label is not -100; sum and divide by how many you kept.', sol='def masked_mean(values, labels):\n    kept = [v for v, lab in zip(values, labels) if lab != -100]\n    return sum(kept) / len(kept) if kept else 0.0\n', why='This is what the loss effectively does in SFT: average the error only over answer tokens. A long prompt contributes nothing.')])

lesson('minimind.data.3', 'RL data: DPO pairs, RLAIF and agent RL', r'''The alignment stages need data that says more than "the right answer":

**DPO data.** Each line has **"chosen"** and **"rejected"**: two conversations that share a prompt, one with the better answer and one with the worse. MiniMind's file (about 53 MB) comes from the LlamaFactory DPO-En-Zh-20k mix. The `DPODataset` templates both, pads them, and builds a loss mask that is **1 only over the assistant spans**. It also shifts: `x = ids[:-1]`, `y = ids[1:]`.

**RLAIF data.** Looks like SFT data, but the **last assistant message is left blank** (about 24 MB). The model must produce the answer itself during training, and a reward model scores it. The prompt is rendered with `add_generation_prompt`, and whether the model thinks first is picked at random by `thinking_ratio`.

**Agent RL data.** Same shape again, but with **ground-truth tool calls** attached (about 86 MB, plus a math variant), so the trainer can check the model's calls against the expected ones.'''+CREDIT, r'''One detail worth copying: in `DPODataset` a training batch is the chosen samples **concatenated with** the rejected ones. The forward pass handles them together and the loss compares them pairwise.

**What does this mean?** The three files differ only in what the model is asked to do with them: imitate the better answer (DPO), generate and be scored (RLAIF), or call tools and be checked (agent RL). Same chat template throughout.''', [dict(type='table', title='Alignment data at a glance', cols=['file','shape','the answer comes from'], rows=[['dpo','chosen + rejected','the dataset (chosen)'],['rlaif','prompt, blank answer','the model, scored by a reward model'],['agent_rl','prompt + expected calls','the model, checked against ground truth']], hl_rows=[0])], [
 dict(task='Write **dpo_batch(pairs)**. Given a list of **(chosen, rejected)** conversations (any values), return one flat batch: all the chosen first, in order, then all the rejected, in order.', starter='def dpo_batch(pairs):\n    return []\n', test=r'''assert dpo_batch([("c1", "r1"), ("c2", "r2"), ("c3", "r3")]) == ["c1", "c2", "c3", "r1", "r2", "r3"]
assert dpo_batch([("c", "r")]) == ["c", "r"]
assert dpo_batch([]) == []''', hint='Two short loops, or one list plus another list concatenated.', sol='def dpo_batch(pairs):\n    return [c for c, _ in pairs] + [r for _, r in pairs]\n', why='Concatenating chosen and rejected into one batch lets the model score both sides in a single forward pass; the DPO loss then compares item i with item i + batch_size.'),
 dict(task='Write **shift_xy(ids, mask)** the way DPODataset does: return **(x, y, shifted_mask)** where x is `ids[:-1]`, y is `ids[1:]` and the mask is `mask[1:]`.', starter='def shift_xy(ids, mask):\n    return [], [], []\n', test=r'''x, y, m = shift_xy([10, 11, 12, 13], [0, 0, 1, 1])
assert x == [10, 11, 12] and y == [11, 12, 13] and m == [0, 1, 1]
x2, y2, m2 = shift_xy([5], [1])
assert x2 == [] and y2 == [] and m2 == []''', hint='Three slices, nothing more.', sol='def shift_xy(ids, mask):\n    return ids[:-1], ids[1:], mask[1:]\n', why='Position t must predict token t+1, and the mask must line up with the target y, not with the input x. Dropping the first mask cell keeps 1s exactly on the assistant tokens being predicted.')])

lesson('minimind.data.4', 'Data quality: sizes, cleaning and distillation data', r'''The dataset README lists the corpus files with their sizes:

| File | Size | Use |
|---|---|---|
| pretrain_t2t_mini / pretrain_t2t | 1.2 GB / 10 GB | pretraining |
| sft_t2t_mini / sft_t2t | 1.6 GB / 14 GB | SFT (tool data merged in) |
| dpo | 53 MB | preference pairs |
| rlaif | 24 MB | RL with model feedback |
| agent_rl (+ math) | 86 MB (+ 18 MB) | tool-calling RL |

A rough conversion: one token is about **1.5-1.7 Chinese characters** or **4-5 English characters**. That is how you turn a file size into a token count.

Quality work before tokenizing: **clean** (drop broken, duplicated or junk text), **deduplicate** (near-identical samples make the model memorize), and for distillation, **generate data with the teacher**: the strongest pipeline uses the teacher model to write or refine the training samples themselves.'''+CREDIT, r'''The repo's evaluation tables also make the data point clear: models trained on more and cleaner data beat bigger models trained on less. For a 64M model, data is most of what you have.

**What does this mean?** When a small model misbehaves, the first suspect is the data, not the architecture. The whole MiniMind design assumes you will look at jsonl files and fix them.''', [dict(type='flow', nodes=['raw crawl / chats','clean','deduplicate','tokenize','train'], hl=[1,2], caption='Quality happens before tokenizing.')], [
 dict(task='Write **est_tokens(n_cjk, n_other)** that estimates a token count: Chinese characters count at **1.6 chars per token**, other characters at **4.5 chars per token**. Round to the nearest integer.', starter='def est_tokens(n_cjk, n_other):\n    return 0\n', test=r'''assert est_tokens(1600, 0) == 1000
assert est_tokens(0, 4500) == 1000
assert est_tokens(160, 450) == 200''', hint='Divide each count by its rate, add, and round.', sol='def est_tokens(n_cjk, n_other):\n    return round(n_cjk / 1.6 + n_other / 4.5)\n', why='Token counts decide training time and cost. With these rates a 1.2 GB mini corpus is on the order of hundreds of millions of tokens, which matches the scale of a two-hour run.'),
 dict(task='Write **dedup(lines)** that removes duplicate lines, keeping the **first** occurrence of each and the original order.', starter='def dedup(lines):\n    return []\n', test=r'''assert dedup(["a", "b", "a", "c", "b"]) == ["a", "b", "c"]
assert dedup([]) == []
assert dedup(["x", "x"]) == ["x"]''', hint='Keep a set of lines already seen; append only new ones.', sol='def dedup(lines):\n    seen = set()\n    out = []\n    for line in lines:\n        if line not in seen:\n            seen.add(line)\n            out.append(line)\n    return out\n', why='Exact dedup is one set lookup per line. Repeated samples make a tiny model memorize text instead of learning patterns, and MiniMind is tiny.')])

# ---------------- Module 5: training ----------------
lesson('minimind.train.1', 'The pretraining loop', r'''`trainer/train_pretrain.py` is the reference loop every other script copies. Defaults:

| Setting | Default |
|---|---|
| epochs | 2 |
| batch size | 32 |
| learning rate | 5e-4 |
| gradient accumulation | 8 steps |
| gradient clip | 1.0 |
| precision | bf16 (mixed) |
| max sequence length | 340 |

The loop per batch: forward, take `res.loss` (plus the MoE `aux_loss` when the model is MoE), divide by the accumulation steps, backward. Only every **8th** micro-batch (or the last one) does it clip gradients, step the optimizer and zero them.

Every `save_interval` (1,000) steps it writes **half-precision weights** to `out/pretrain_768.pth` (`_moe` for the MoE model) and a full resume checkpoint to `checkpoints/`.'''+CREDIT, r'''Accumulation is how a 24 GB card trains with an effective batch of 32 x 8 = 256 sequences: 8 small forward/backward passes sum their gradients into one big step.

On one RTX 3090 the mini pretraining takes about **1.2 hours**. The README's whole "2 hours and 3 RMB" claim is this script plus SFT on rented compute.

**What does this mean?** The loop is ordinary PyTorch. The only non-obvious parts are the loss scaling by the accumulation count and the half-precision save for release versus the full checkpoint for resuming.''', [dict(type='flow', nodes=['forward','loss / 8','backward','every 8th: clip, step, zero','save every 1000'], hl=[3,4], caption='One micro-batch; the optimizer moves once per 8.')], [
 dict(task='Write **update_flags(n_micro, accum)** that returns a list of **n_micro** booleans: True exactly at the micro-steps where the optimizer updates, that is every **accum**-th step (1-based) or the **last** micro-step.', starter='def update_flags(n_micro, accum):\n    return []\n', test=r'''assert update_flags(17, 8) == [False]*7 + [True] + [False]*7 + [True] + [True]
assert update_flags(8, 8) == [False]*7 + [True]
assert update_flags(3, 8) == [False, False, True]''', hint='Position i (0-based) updates when (i+1) % accum == 0 or i == n_micro - 1.', sol='def update_flags(n_micro, accum):\n    return [((i + 1) % accum == 0) or (i == n_micro - 1) for i in range(n_micro)]\n', why='The leftover micro-batches at the end of an epoch still hold gradients; stepping on the last one flushes them. Without that condition a partial group would be silently dropped.'),
 dict(task='Write **clip_scale(total_norm, max_norm=1.0)**: the factor gradients are multiplied by when clipping. It is 1.0 when the norm is within the limit, otherwise `max_norm / (total_norm + 1e-6)`.', starter='def clip_scale(total_norm, max_norm=1.0):\n    return 1.0\n', test=r'''assert clip_scale(0.5) == 1.0
assert abs(clip_scale(2.0) - 0.5) < 1e-3
assert abs(clip_scale(10.0, 2.0) - 0.2) < 1e-3''', hint='Only rescale when total_norm > max_norm.', sol='def clip_scale(total_norm, max_norm=1.0):\n    if total_norm <= max_norm:\n        return 1.0\n    return max_norm / (total_norm + 1e-6)\n', why='Clipping caps the gradient length so one bad batch cannot blow up the tiny model. The small epsilon avoids dividing by zero.')])

lesson('minimind.train.2', 'Full SFT: from continuation to conversation', r'''`trainer/train_full_sft.py` is the same loop on SFT data with different defaults:

| Setting | Pretrain | Full SFT |
|---|---|---|
| batch size | 32 | 16 |
| learning rate | 5e-4 | 1e-5 |
| accumulation | 8 | 1 |
| max sequence length | 340 | 768 |
| starts from | scratch | **pretrain weights** |

Three differences matter:

1. **`--from_weight pretrain`**: the model loads the pretrained weights first (`strict=False`, so missing new keys do not fail). SFT is a continuation of pretraining, not a fresh start.
2. The learning rate is **50 times smaller**: the model already knows language; you are adjusting its manners, not its brain.
3. The loss is the same cross entropy, but thanks to the SFT mask it is paid **only on assistant tokens**.'''+CREDIT, r'''The output weights land in `out/full_sft_768.pth`. This is the checkpoint the README's chat demo uses, and the base that LoRA, DPO and the RL stages all start from.

Tool-calling data is merged into the SFT files, so the default `full_sft` model already has basic tool use.

**What does this mean?** If you only ever run two scripts, they are `train_pretrain.py` then `train_full_sft.py`. Everything after is refinement of this `full_sft` checkpoint.''', [dict(type='flow', nodes=['pretrain weights','load (strict=False)','SFT data, masked loss','full_sft weights'], hl=[0,3], caption='SFT starts from pretraining and produces the base for all later stages.')], [
 dict(task='Write **save_name(stage, hidden_size, moe=False)** that builds the output weight file name: `stage_hidden.pth`, with `_moe` before the extension when moe is True. Example: **full_sft_768.pth**, **pretrain_768_moe.pth**.', starter='def save_name(stage, hidden_size, moe=False):\n    return ""\n', test=r'''assert save_name("pretrain", 768) == "pretrain_768.pth"
assert save_name("pretrain", 768, True) == "pretrain_768_moe.pth"
assert save_name("full_sft", 512) == "full_sft_512.pth"
assert save_name("grpo", 768, True) == "grpo_768_moe.pth"''', hint='Use an f-string and add "_moe" only when moe.', sol='def save_name(stage, hidden_size, moe=False):\n    return f"{stage}_{hidden_size}{\'_moe\' if moe else \'\'}.pth"\n', why='Every trainer in the repo saves with this exact pattern into out/, which is how eval_llm.py and the later stages find their starting weights by name.'),
 dict(task='Write **lr_scale(stage)** that returns the learning rate ratio relative to pretraining: **1.0** for `"pretrain"`, **0.02** for `"full_sft"` (1e-5 versus 5e-4). Any other stage returns **None**.', starter='def lr_scale(stage):\n    return None\n', test=r'''assert lr_scale("pretrain") == 1.0
assert lr_scale("full_sft") == 0.02
assert lr_scale("dpo") is None''', hint='A dict lookup with a default of None is enough.', sol='def lr_scale(stage):\n    return {"pretrain": 1.0, "full_sft": 0.02}.get(stage)\n', why='Fine-tuning on a small dataset with a big learning rate would overwrite what pretraining learned. The 50x smaller rate is the single most important number to change between the two scripts.')])

lesson('minimind.train.3', 'Shared utilities: LR schedule, checkpointing, DDP and logging', r'''`trainer/trainer_utils.py` holds what every stage shares.

**Learning rate.** A cosine decay with a floor and optional warmup (warmup ratio defaults to 0, i.e. off). After the warmup steps the rate is `lr * (0.1 + 0.45 * (1 + cos(pi * progress)))`: it starts at `lr` and ends at **0.1 * lr**, never at zero.

**Checkpoint and resume.** A checkpoint stores the model, the optimizer, the epoch, the step, the world size and the logging run id. Resuming with a different GPU count rescales the step: `step = step * saved_world_size // current_world_size`, and a **SkipBatchSampler** skips the batches that were already done. Files are written to a `.tmp` name first, then moved into place (an interrupted write never leaves a corrupt checkpoint).

**Distributed and logging.** `torchrun --nproc_per_node N` starts N processes; each gets a `DistributedSampler` slice and its own seed plus rank. Logging goes to **SwanLab** (imported under the wandb name) when `--use_wandb` is set.'''+CREDIT, r'''The cosine-with-floor schedule is a deliberate choice: a rate that truly reached zero would freeze the model before the end; keeping 10 percent lets the last steps still polish.

**What does this mean?** Training infrastructure is boring on purpose. Atomic checkpoint writes and the skip sampler are what make "resume after a crash" actually work; without them every interruption costs the whole run.''', [dict(type='compare', left=dict(title='plain cosine', lines=['lr falls to 0','last steps learn nothing']), right=dict(title='MiniMind schedule', lines=['lr falls to 0.1 x lr','optional warmup at the start','late steps still polish']), caption='The floor keeps the end of training useful.')], [
 dict(task='Write **get_lr(step, total, lr, warmup=0)** implementing the schedule: below warmup, ramp linearly from 0 to lr. After warmup, with `p = (step - warmup) / (total - warmup)`, return `lr * (0.1 + 0.45 * (1 + cos(pi * p)))`.', starter='import math\n\ndef get_lr(step, total, lr, warmup=0):\n    return lr\n', test=r'''import math
assert abs(get_lr(0, 100, 1.0) - 1.0) < 1e-9
assert abs(get_lr(100, 100, 1.0) - 0.1) < 1e-9
assert abs(get_lr(50, 100, 1.0) - 0.55) < 1e-9
assert abs(get_lr(5, 100, 1.0, warmup=10) - 0.5) < 1e-9''', hint='Handle step < warmup first as lr * step / warmup; otherwise compute p and the cosine formula.', sol='import math\n\ndef get_lr(step, total, lr, warmup=0):\n    if step < warmup:\n        return lr * step / warmup\n    p = (step - warmup) / (total - warmup)\n    return lr * (0.1 + 0.45 * (1 + math.cos(math.pi * p)))\n', why='cos(0)=1 gives lr at the start, cos(pi)=-1 gives 0.1*lr at the end. The midpoint lands at 0.55*lr, half-way on the cosine curve, not half the rate.'),
 dict(task='Write **resume_step(step, saved_world_size, current_world_size)** that rescales a saved step for a different GPU count: `step * saved_world_size // current_world_size`.', starter='def resume_step(step, saved_world_size, current_world_size):\n    return step\n', test=r'''assert resume_step(800, 1, 2) == 400
assert resume_step(400, 2, 1) == 800
assert resume_step(500, 1, 1) == 500''', hint='One expression with integer division.', sol='def resume_step(step, saved_world_size, current_world_size):\n    return step * saved_world_size // current_world_size\n', why='With 2 GPUs each step covers twice the data, so the same dataset position is reached in half as many steps. The checkpoint remembers the old world size so the skip sampler can land on the right batch.')])

lesson('minimind.train.4', 'Evaluation: chat tests and benchmarks', r'''Training curves do not tell you whether the model talks well. Evaluation has two levels:

**By hand: `eval_llm.py`.** Load any checkpoint and chat: `--weight pretrain` versus `--weight full_sft` is the quickest way to feel what SFT did. The README's "MiniMind Zero" demo is exactly this: a model trained only on the mini files gives weak but real answers.

**By numbers: benchmarks.** For standard scores (C-Eval, C-MMLU, OpenBookQA) the maintainer points to the EleutherAI **lm-evaluation-harness** rather than a script in the repo. An earlier README scored C-Eval directly: present the question and compare the **next-token probabilities of the letters A, B, C and D**; the highest letter is the model's answer.'''+CREDIT, r'''The letter trick is worth understanding because it needs no special benchmark code: a multiple-choice question is one forward pass. The model never has to generate a full sentence; you only read four logits at one position.

**What does this mean?** For a learning project, a handful of fixed prompts you run after every stage (chat tests) plus one honest benchmark number is enough. Bigger harnesses exist when you need publishable comparisons.''', [dict(type='flow', nodes=['question + options','one forward pass','logits of A B C D','argmax = answer'], hl=[2,3], caption='Multiple choice without generation.')], [
 dict(task='Write **answer_letter(letter_logps)**. Given a dict like **{"A": -1.2, "B": -0.3, "C": -2.1, "D": -1.0}** of log-probabilities, return the letter with the **highest** value.', starter='def answer_letter(letter_logps):\n    return ""\n', test=r'''assert answer_letter({"A": -1.2, "B": -0.3, "C": -2.1, "D": -1.0}) == "B"
assert answer_letter({"A": -0.1, "B": -5.0, "C": -3.0, "D": -2.0}) == "A"''', hint='max() with key=letter_logps.get.', sol='def answer_letter(letter_logps):\n    return max(letter_logps, key=letter_logps.get)\n', why='Less negative log-probability means the model finds that letter more likely. Argmax over four logits is the whole benchmark: no sampling, no parsing of free text.'),
 dict(task='Write **accuracy(preds, golds)** that returns the fraction of positions where the two lists agree (0.0 for empty lists).', starter='def accuracy(preds, golds):\n    return 0.0\n', test=r'''assert accuracy(["A", "B", "C"], ["A", "C", "C"]) == 2 / 3
assert accuracy([], []) == 0.0
assert accuracy(["D"], ["D"]) == 1.0''', hint='Count matches with zip, divide by len(golds), guard the empty case.', sol='def accuracy(preds, golds):\n    if not golds:\n        return 0.0\n    return sum(p == g for p, g in zip(preds, golds)) / len(golds)\n', why='Benchmark scores are plain accuracy over fixed questions. C-Eval at 50 percent means the model picked the right letter on half the questions.')])

# ---------------- Module 6: LoRA and distillation ----------------
lesson('minimind.other.1', 'LoRA from scratch', r'''**LoRA** (low-rank adaptation) fine-tunes a model without touching its weights. For a frozen linear layer `y = W x`, it learns a small add-on:

`y = W x + B A x * (alpha / rank)`

- **A** maps the input down to a tiny **rank** (default 16), initialized with small random values.
- **B** maps back up, initialized to **zeros**, so training starts exactly at the original model.
- **scaling = alpha / rank**; alpha defaults to the rank, so the scaling starts at 1.

`model/model_lora.py` is about a hundred lines. `apply_lora` wraps every linear layer whose **input size equals its output size** (in MiniMind that is `q_proj` and `o_proj`; k, v, the feed-forward and the head are left alone) by adding the LoRA output to the original forward.

`train_lora.py` then **freezes everything except** parameters with `lora` in their name and trains with AdamW (defaults: rank 16, 10 epochs, lr 1e-4, starting from `full_sft`, data `lora_medical.jsonl`). It saves `out/lora_<name>_768.pth` and logs the parameter ratio.'''+CREDIT, r'''The medical demo is the point of LoRA: teach the chat model a specialty (here, medical QA style) for a few minutes of training, as a small file you can attach or remove.

Zero-init of B is not a detail, it is the trick: at step 0 the adapter contributes exactly nothing, so LoRA can only improve from the model you started with.

**What does this mean?** LoRA is "fine-tuning as a patch": cheap enough to try an idea, small enough to keep many patches for one base model.''', [dict(type='flow', nodes=['x','frozen W','+ B(A(x)) x scaling','sum = y'], hl=[2], caption='The frozen W stays; only A and B learn.')], [
 dict(task='Write **lora_params(in_features, out_features, rank)** that returns **(lora_count, full_count)**: the trainable LoRA parameters `in*rank + rank*out` versus the full layer `in*out`.', starter='def lora_params(in_features, out_features, rank):\n    return 0, 0\n', test=r'''lora, full = lora_params(768, 768, 16)
assert lora == 24576 and full == 589824
lora2, full2 = lora_params(768, 768, 8)
assert lora2 == 12288 and full2 == 589824''', hint='A is in x rank numbers, B is rank x out.', sol='def lora_params(in_features, out_features, rank):\n    return in_features * rank + rank * out_features, in_features * out_features\n', why='At rank 16 the adapter is 24,576 parameters against 589,824 in the frozen layer, about 4 percent. That ratio is why LoRA trains in minutes and saves in megabytes.'),
 dict(task='Write **lora_layers(layers)**. Given a list of **(name, in_features, out_features)**, return the names of layers LoRA would wrap: those where **in_features == out_features**.', starter='def lora_layers(layers):\n    return []\n', test=r'''ls = [("q_proj", 768, 768), ("k_proj", 768, 384), ("o_proj", 768, 768), ("down_proj", 2048, 768), ("lm_head", 768, 6400)]
assert lora_layers(ls) == ["q_proj", "o_proj"]''', hint='Filter the list with one condition.', sol='def lora_layers(layers):\n    return [name for name, i, o in layers if i == o]\n', why='apply_lora matches square linear layers. In MiniMind those are exactly q_proj and o_proj, so attention output paths adapt while the vocabulary head and the feed-forward stay frozen.')])

lesson('minimind.other.2', 'Merging LoRA and converting models', r'''A LoRA file is only useful together with its base model and rank. Two scripts manage that:

**`merge_lora`.** Folds the adapter back into the base weights: for each wrapped layer, `W = W + (B @ A) * scaling`, then **drops every key with `lora` in it** and saves the result in half precision. The merged model is a plain model again: no adapter needed at inference, but the patch can no longer be removed.

**`scripts/convert_model.py`.** Moves between the repo's plain-torch format and the HuggingFace transformers layout, in both directions (`torch2transformers`, `transformers2torch`), merges a base plus LoRA (`convert_merge_base_lora`), and converts the chat template between jinja and json. This is the bridge to the outside ecosystem: transformers loaders, vllm, llama.cpp and friends expect the transformers layout.

**Inference with a patch.** Without merging, `eval_llm.py --weight full_sft --lora_weight lora_medical --lora_rank 16` loads the base and attaches the adapter. Base, adapter file and rank must match.'''+CREDIT, r'''Keep both options in mind: attach (flexible, swappable) versus merge (one file, deploy anywhere). The repo supports both on purpose.

**What does this mean?** Conversion scripts are unglamorous but load-bearing: they are the only reason a from-scratch torch model can be served by standard tools.''', [dict(type='compare', left=dict(title='attach (eval_llm --lora_weight)', lines=['base file + small adapter','swap adapters freely','both must match (base, rank)']), right=dict(title='merge (merge_lora)', lines=['one plain weight file','adapter baked in forever','ready for transformers / vllm / llama.cpp']), caption='Two ways to ship a LoRA patch.')], [
 dict(task='Write **merge_delta(A, B, scaling)**. A is a rank x in matrix and B an out x rank matrix (lists of rows). Return the matrix `scaling * (B @ A)` using pure Python.', starter='def merge_delta(A, B, scaling):\n    return []\n', test=r'''A = [[1, 0], [0, 1]]
B = [[1, 1], [1, 1]]
assert merge_delta(A, B, 1.0) == [[1.0, 1.0], [1.0, 1.0]]
A2 = [[1, 2], [3, 4]]
B2 = [[1, 0], [0, 1]]
assert merge_delta(A2, B2, 0.5) == [[0.5, 1.0], [1.5, 2.0]]''', hint='delta[i][j] = scaling * sum over k of B[i][k] * A[k][j].', sol='def merge_delta(A, B, scaling):\n    rank = len(A)\n    in_f = len(A[0])\n    out_f = len(B)\n    return [[scaling * sum(B[i][k] * A[k][j] for k in range(rank)) for j in range(in_f)] for i in range(out_f)]\n', why='B @ A has the same shape as the frozen W, which is why the adapter can be added straight into it. This tiny triple loop is all the linear algebra merge_lora needs.'),
 dict(task='Write **merged_keys(state_keys)** that returns the keys kept after merging: every key that does **not** contain **"lora"**.', starter='def merged_keys(state_keys):\n    return []\n', test=r'''keys = ["model.layers.0.q_proj.weight", "model.layers.0.q_proj.lora_a", "model.layers.0.q_proj.lora_b", "embed.weight"]
assert merged_keys(keys) == ["model.layers.0.q_proj.weight", "embed.weight"]
assert merged_keys(["a.lora_x"]) == []''', hint='One comprehension with "lora" not in key.', sol='def merged_keys(state_keys):\n    return [k for k in state_keys if "lora" not in k]\n', why='After the delta is added into the base weights the adapter tensors are dead weight. Dropping every lora key keeps the merged checkpoint clean and loadable as a normal model.')])

lesson('minimind.other.3', 'Distillation: a teacher writes the answers', r'''**Knowledge distillation** trains the small student model to imitate a bigger **teacher**. `train_distillation.py` uses **white-box** distillation: not only the teacher's answers, but its whole output distribution.

The loss has two parts:

1. **Cross entropy** on the real labels, as usual.
2. **Distillation loss**: soften both models' logits with a **temperature T** (higher T flattens the distribution), then match them with KL divergence, scaled by **T^2**.

Total: `alpha * CE + (1 - alpha) * T^2 * KL`. Defaults: alpha 0.5, T 1.5 (the README suggests the 1-2 range), 6 epochs, lr 5e-6, the **MoE** `full_sft` model as teacher, the dense 768 model as student.

The cheaper **black-box** version needs no access to the teacher's internals: just run SFT on answers the teacher wrote. MiniMind's own SFT corpus was built largely this way.'''+CREDIT, r'''Why soften with temperature? A hard distribution says "the answer is token 4217". A soft one says "4217 mostly, but 518 and 93 are plausible". That ranking between wrong answers is extra information the labels do not carry, and it is free.

**What does this mean?** Distillation is how MiniMind gets quality past its size: rent a strong model once to write or score data, then train the small one on the result. The README's cost tables treat teacher time as a data expense.''', [dict(type='flow', nodes=['same input','teacher logits / T','student logits / T','KL + alpha x CE','student update'], hl=[2,3], caption='White-box distillation matches distributions, not just answers.')], [
 dict(task='Write **softmax_t(logits, T)** that returns the softmax of the logits **divided by T**. Keep it numerically safe: subtract the max before exponentiating.', starter='import math\n\ndef softmax_t(logits, T):\n    return []\n', test=r'''import math
p = softmax_t([1.0, 1.0, 1.0], 1.0)
assert all(abs(x - 1/3) < 1e-9 for x in p)
cold = softmax_t([2.0, 0.0], 1.0)
warm = softmax_t([2.0, 0.0], 2.0)
assert cold[0] > warm[0] > 0.5
assert abs(sum(warm) - 1.0) < 1e-9''', hint='m = max(logits); e = [exp((z - m) / T) for z in logits]; divide each by sum(e).', sol='import math\n\ndef softmax_t(logits, T):\n    m = max(logits)\n    e = [math.exp((z - m) / T) for z in logits]\n    s = sum(e)\n    return [x / s for x in e]\n', why='Dividing logits by T > 1 shrinks their gaps, so the softmax flattens: the teacher reveals which wrong answers it finds plausible. Subtracting the max first keeps exp from overflowing; the result is unchanged because the factor cancels in the ratio.'),
 dict(task='Write **distill_loss(ce, kl, alpha=0.5, T=1.5)** that returns the combined loss `alpha * ce + (1 - alpha) * T**2 * kl`.', starter='def distill_loss(ce, kl, alpha=0.5, T=1.5):\n    return 0.0\n', test=r'''assert abs(distill_loss(1.0, 1.0) - (0.5 + 0.5 * 2.25)) < 1e-9
assert abs(distill_loss(2.0, 0.0) - 1.0) < 1e-9
assert abs(distill_loss(0.0, 1.0, alpha=0.0, T=2.0) - 4.0) < 1e-9''', hint='One expression.', sol='def distill_loss(ce, kl, alpha=0.5, T=1.5):\n    return alpha * ce + (1 - alpha) * T**2 * kl\n', why='The T^2 factor undoes the shrinking that temperature applied to the gradients, so the KL term keeps its strength as T changes. alpha balances learning the true labels against copying the teacher.')])
