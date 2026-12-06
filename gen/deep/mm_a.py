# MiniMind course, modules 1 to 3 (overview, tokenizer, model structure). Source: github.com/jingyaogong/minimind (Apache-2.0), read from the repo files. Text and code here are original.
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
import mmlib
D = {}; G = {}; LESSONS = []
lesson = mmlib.make(dict(D=D, G=G, LESSONS=LESSONS))
CREDIT = "\n\n> **Source and credit.** MiniMind is by jingyaogong, Apache-2.0: github.com/jingyaogong/minimind. This lesson is an original explanation written from reading the repo. No MiniMind code or weights are bundled or downloaded by DataLab. The exercise is a tiny pure-Python version of the idea, **REAL** Python on your phone. Real MiniMind training and inference are **NOT RUN** here."

# ---------------- Module 1: overview ----------------
lesson('minimind.over.1', 'What MiniMind is', r'''**MiniMind** is an open project that trains a very small language model (about **64 million** parameters) completely from zero, on one ordinary gaming GPU, in about two hours and a few dollars of rented compute (the "2 hours" is one epoch of the SFT step on a single RTX 3090, as the README states).

What makes it a learning project: the model, the training loops and the alignment methods are written in plain PyTorch. They do not hide behind high-level libraries.

The stages, in order:

1. **Tokenizer** (a fixed one is included)
2. **Pretraining**: learn to predict the next token (required)
3. **SFT**: learn to follow instructions (required)
4. Optional: **LoRA**, **distillation**, **DPO**, **RLAIF** (PPO, GRPO, CISPO), **tool calling**, **agentic RL**
5. **Inference and serving**'''+CREDIT, r'''MiniMind trains a small model end to end so you can read every line.

| Released model | Size |
|---|---|
| minimind-3 | 64M, dense |
| minimind-3-moe | 198M total, about 64M active per token |
| minimind2-small / minimind2 / minimind2-moe | 26M / 104M / 145M |

**What does this mean?** The goal is not the best chatbot. It is understanding: with one GPU you can repeat the whole story (data, model, training, alignment) and see each step change the model.

Only two stages are required to get a talking model: pretraining and SFT. Everything after them makes the model better at something specific.''', [dict(type='flow', nodes=['tokenizer','pretrain','SFT','LoRA / DPO / RL','serve'], hl=[1,2], caption='Required path: pretrain, then SFT. The rest is optional.')], [
 dict(task='Write **required_stages()** that returns the list of the two required training stages, in order: **"pretrain"** then **"sft"**.', starter='def required_stages():\n    return []\n', test=r'''assert required_stages() == ["pretrain", "sft"], required_stages()''', hint='Return a list with two strings, pretrain first.', sol='def required_stages():\n    return ["pretrain", "sft"]\n', why='Pretraining teaches the model the language (next token prediction). SFT then teaches it to answer as an assistant. Both are marked required in the README; LoRA, DPO and the rest are optional extras.')])

lesson('minimind.over.2', 'Repo map: every folder and script', r'''The repo is small enough to hold in your head:

| Place | What lives there |
|---|---|
| `model/` | `model_minimind.py` (the network), `model_lora.py` (LoRA layers), tokenizer files |
| `dataset/` | `lm_dataset.py` (turns jsonl files into training samples) |
| `trainer/` | one script per stage: `train_tokenizer`, `train_pretrain`, `train_full_sft`, `train_lora`, `train_distillation`, `train_dpo`, `train_ppo`, `train_grpo`, `train_agent`, plus `rollout_engine.py` and `trainer_utils.py` |
| `scripts/` | `convert_model.py`, `serve_openai_api.py`, `web_demo.py`, `chat_api.py`, `eval_toolcall.py` |
| root | `eval_llm.py`, `requirements.txt`, the README files |'''+CREDIT, r'''Read the repo in this order: `model/model_minimind.py`, then `dataset/lm_dataset.py`, then `trainer/train_pretrain.py` and `trainer/train_full_sft.py`. The other trainer scripts repeat the same skeleton with a different loss.

**What does this mean?** If you can read `train_pretrain.py` you can read `train_dpo.py`: both load the model, build a dataloader, compute a loss, call backward and step the optimizer. Only the loss and the data change.

`trainer_utils.py` holds what every script shares: learning rate schedule, checkpoint saving and loading, seeding, distributed setup.''', [dict(type='table', title='Where each stage lives', cols=['stage','file'], rows=[['pretrain','trainer/train_pretrain.py'],['SFT','trainer/train_full_sft.py'],['LoRA','trainer/train_lora.py + model/model_lora.py'],['DPO','trainer/train_dpo.py'],['PPO / GRPO','trainer/train_ppo.py, train_grpo.py'],['agent RL','trainer/train_agent.py']], hl_rows=[0,1])], [
 dict(task='Write **group_of(path)** that returns the top folder of a repo path (**"trainer"**, **"model"**, **"dataset"**, **"scripts"**), or **"root"** when the file has no folder (like `eval_llm.py`).', starter='def group_of(path):\n    pass\n', test=r'''assert group_of("trainer/train_dpo.py") == "trainer"
assert group_of("model/model_lora.py") == "model"
assert group_of("scripts/web_demo.py") == "scripts"
assert group_of("dataset/lm_dataset.py") == "dataset"
assert group_of("eval_llm.py") == "root"
assert group_of("README.md") == "root"''', hint='If "/" is in the path, take what is before the first "/"; otherwise "root".', sol='def group_of(path):\n    if "/" in path:\n        return path.split("/")[0]\n    return "root"\n', why='split("/")[0] is the first path part. A path with no slash is a file in the repo root, so it returns "root".')])

lesson('minimind.over.3', 'Environment and the Quick Start order', r'''The README's Quick Start in order:

1. Clone the repo and `pip install -r requirements.txt`.
2. **Inference first**: download a ready model (ModelScope or Hugging Face) and chat with it using `eval_llm.py`.
3. **Training**: download only `pretrain_t2t_mini.jsonl` and `sft_t2t_mini.jsonl` into `./dataset`, then run `train_pretrain.py` and `train_full_sft.py` from `trainer/`.
4. Test with `python eval_llm.py --weight full_sft`.

`requirements.txt` pins versions of libraries such as transformers, datasets and streamlit. **torch itself is commented out** in the file: you install the PyTorch build that matches your GPU yourself.

Check the backend first:

```
import torch
print(torch.cuda.is_available())
```'''+CREDIT, r'''If CUDA is not available you can still run on CPU or Apple MPS, but it is much slower and compatibility differs.

Two switches matter early. `torchrun --nproc_per_node N train_xxx.py` runs N GPUs on one machine (DDP). `--from_resume 1` continues an interrupted run from the checkpoint folder.

**What does this mean?** Start with the cheapest path: the small mini data files. You can reproduce a talking "MiniMind Zero" without the large datasets.''', [dict(type='flow', nodes=['pip install','get model','chat (eval_llm)','get mini data','pretrain','SFT'], hl=[3,4,5], caption='Quick Start: try inference first, then train.')], [
 dict(task='Write **package_names(text)** for a requirements file. Return the package names (lower case, `_` turned into `-`), skipping blank lines and lines that start with `#`. Cut each name at the first of `=`, `>`, `<`.', starter='def package_names(text):\n    return []\n', test=r'''t = """datasets==3.6.0
Flask_Cors==4.0.0

pyarrow>=15.0.0,<26
# torch==2.6.0
trl==0.13.0"""
assert package_names(t) == ["datasets", "flask-cors", "pyarrow", "trl"], package_names(t)''', hint='Loop over text.splitlines(). strip() each line, skip empty or "#" lines, then find the first of "=<>" positions.', sol='def package_names(text):\n    out = []\n    for line in text.splitlines():\n        line = line.strip()\n        if not line or line.startswith("#"):\n            continue\n        cut = len(line)\n        for ch in "=<>":\n            i = line.find(ch)\n            if i != -1:\n                cut = min(cut, i)\n        out.append(line[:cut].lower().replace("_", "-"))\n    return out\n', why='Each pin is name, then an operator (==, >=, <). Cutting at the earliest operator leaves the name. Commented lines, like the torch line in the real file, are skipped, which is why torch is not installed by pip install -r.')])

# ---------------- Module 2: tokenizer ----------------
lesson('minimind.tok.1', 'BPE with ByteLevel, and training one', r'''A **tokenizer** turns text into integer ids. MiniMind uses **BPE** (byte pair encoding) with a **ByteLevel** pre-tokenizer and a vocabulary of only **6,400** tokens.

**BPE training in plain words:** start with single symbols. Count which neighbouring pair is most frequent in the data. Merge that pair into one new symbol. Repeat until the vocabulary has the size you want.

**ByteLevel** means the starting symbols are the 256 possible bytes of the UTF-8 text. So any text, in any language, can be encoded: nothing is ever "unknown".

```
"é".encode("utf-8")   # b'\xc3\xa9'  -> two bytes
```

The training script `trainer/train_tokenizer.py` uses the HuggingFace `tokenizers` library with a `BpeTrainer`. The README says not to retrain the tokenizer: models made with different tokenizers cannot share outputs, so MiniMind ships one fixed tokenizer. The script is for learning.'''+CREDIT, r'''Why only 6,400 tokens? In a tiny model the embedding table (vocab size times hidden size) and the output layer are a big share of all parameters. A 6,400 vocabulary keeps that share small, at the cost of splitting words into more pieces. The README compares it with Qwen2 (151,643), Llama 3 (128,000), Yi (64,000) and Mistral (32,000).

**What does this mean?** The vocabulary is a trade: shorter vocabulary means a smaller model but longer token sequences.''', [dict(type='flow', nodes=['bytes','count pairs','merge top pair','repeat','6,400 tokens'], hl=[1,2], caption='BPE: count pairs, merge the most frequent, repeat.')], [
 dict(task='Write **most_common_pair(seqs)** for a list of symbol lists. Count neighbouring pairs across all lists and return the most frequent pair as a tuple. If two pairs tie, return the smaller one (normal tuple order).', starter='def most_common_pair(seqs):\n    pass\n', test=r'''s = [["l","o","w"], ["l","o","w","e","r"], ["n","e","w"]]
assert most_common_pair(s) == ("l", "o"), most_common_pair(s)
assert most_common_pair([["a","a","a"]]) == ("a", "a")''', hint='Use a dict of counts. Then max over (count, pair) is wrong for ties; sort by (-count, pair).', sol='def most_common_pair(seqs):\n    counts = {}\n    for s in seqs:\n        for i in range(len(s) - 1):\n            p = (s[i], s[i + 1])\n            counts[p] = counts.get(p, 0) + 1\n    return sorted(counts, key=lambda p: (-counts[p], p))[0]\n', why='Both ("l","o") and ("o","w") appear twice. Sorting by negative count then by the pair itself picks the smaller tuple on a tie, so results are the same on every run.'),
 dict(task='Write **merge_pair(seq, pair)** that returns a new list where each neighbouring occurrence of `pair` is replaced by the joined string (left to right, no overlap).', starter='def merge_pair(seq, pair):\n    pass\n', test=r'''assert merge_pair(list("lower"), ("l","o")) == ["lo","w","e","r"]
assert merge_pair(list("aaa"), ("a","a")) == ["aa","a"]
assert merge_pair(["x","y"], ("a","b")) == ["x","y"]''', hint='Walk with an index i. If seq[i], seq[i+1] equal the pair, append the join and jump 2, else append seq[i] and jump 1.', sol='def merge_pair(seq, pair):\n    out = []\n    i = 0\n    while i < len(seq):\n        if i < len(seq) - 1 and (seq[i], seq[i + 1]) == pair:\n            out.append(seq[i] + seq[i + 1])\n            i += 2\n        else:\n            out.append(seq[i])\n            i += 1\n    return out\n', why='Jumping two steps after a merge stops the same symbol being used twice, so "aaa" becomes "aa" plus "a". One merge round of BPE is exactly most_common_pair then merge_pair on every word.'),
 dict(task='Write **byte_tokens(text)** returning the list of UTF-8 byte values of `text` (this is the ByteLevel starting point).', starter='def byte_tokens(text):\n    pass\n', test=r'''assert byte_tokens("a") == [97]
assert byte_tokens("\u00e9") == [195, 169]
assert len(byte_tokens("\u0639")) == 2''', hint='text.encode("utf-8") gives bytes. list() of bytes gives integers.', sol='def byte_tokens(text):\n    return list(text.encode("utf-8"))\n', why='Every string is made of bytes, so every string has a byte-level encoding. That is why a ByteLevel tokenizer never meets an unknown character.')])

lesson('minimind.tok.2', 'Special tokens and the chat template', r'''The tokenizer reserves **36 special slots**. In the training script they are:

- 21 named special tokens (end of text, chat start and end markers, vision and audio markers and so on),
- 6 more for tool calling and thinking: tool call start and end, tool response start and end, and think start and end markers,
- and 9 spare **buffer** tokens for future use.

The three that matter for chat:

- **bos** (start): `<|im_start|>`
- **eos** (end): `<|im_end|>`
- **pad and unk**: `<|endoftext|>`

A conversation becomes text with a **chat template** in ChatML style. Each message is written as `<|im_start|>role`, a newline, the content, `<|im_end|>`, a newline. The model is trained on this text, so at inference you end your prompt with the start of an assistant turn and let it write.'''+CREDIT, r'''The same template carries tools: the system message can list tool definitions, an assistant message can hold tool calls, and tool results come back wrapped in tool response markers. Thinking text sits between the think markers in the assistant turn.

**What does this mean?** The model never sees "roles" as a concept. It sees one long string with markers, and learns that after `<|im_start|>assistant` comes an answer that ends with `<|im_end|>`. Training data and inference must use the exact same template.''', [dict(type='stack', layers=['<|im_start|>assistant ... <|im_end|>','<|im_start|>user ... <|im_end|>','<|im_start|>system ... <|im_end|>'], hl=[0], caption='A chat is one string of marked turns, oldest at the bottom.')], [
 dict(task='Write **render_chat(messages, add_generation_prompt=False)**. For each message `{"role", "content"}` produce `<|im_start|>ROLE\\nCONTENT<|im_end|>\\n`. If `add_generation_prompt` is true, finish with `<|im_start|>assistant\\n`.', starter='def render_chat(messages, add_generation_prompt=False):\n    return ""\n', test=r'''m = [{"role": "system", "content": "Be brief."}, {"role": "user", "content": "Hi"}]
want = "<|im_start|>system\nBe brief.<|im_end|>\n<|im_start|>user\nHi<|im_end|>\n"
assert render_chat(m) == want
assert render_chat(m, True) == want + "<|im_start|>assistant\n"''', hint='Build a string in a loop with an f-string, then add the generation prompt if asked.', sol='def render_chat(messages, add_generation_prompt=False):\n    out = ""\n    for m in messages:\n        out += f"<|im_start|>{m[\'role\']}\\n{m[\'content\']}<|im_end|>\\n"\n    if add_generation_prompt:\n        out += "<|im_start|>assistant\\n"\n    return out\n', why='The generation prompt is the opening of the assistant turn. The model continues from there and stops by writing the end marker, which is the eos token.')])

# ---------------- Module 3: model structure ----------------
lesson('minimind.model.1', 'Config and the Dense model layout', r'''`MiniMindConfig` (in `model/model_minimind.py`) holds the defaults:

| Setting | Default |
|---|---|
| hidden_size | 768 |
| num_hidden_layers | 8 |
| num_attention_heads | 8 |
| num_key_value_heads | 4 |
| head_dim | hidden / heads = 96 |
| vocab_size | 6400 |
| intermediate_size | ceil(hidden x pi / 64) x 64 = 2432 |
| max_position_embeddings | 32768 |
| rope_theta | 1,000,000 |
| tie_word_embeddings | True |

The model is a stack of 8 identical **blocks**, each: RMSNorm, attention, residual add, RMSNorm, feed-forward, residual add. Then a final RMSNorm and a linear layer (the **lm_head**) back to the vocabulary. The head shares its weights with the embedding table, so those weights are counted once.

The structure follows the Qwen3 family (README: the main line aligns with the Qwen3 / Qwen3-MoE ecosystem).'''+CREDIT, r'''Where the parameters sit, per block: attention has q, k, v and o projections (no bias), plus a small RMSNorm weight on q and one on k (96 each). The feed-forward has three matrices (gate, up, down). Two block norms hold 768 weights each.

**What does this mean?** Adding the blocks, the embedding table and the final norm gives a total close to 64 million, which is the "64M" in the name. You will compute it in the exercise.''', [dict(type='stack', layers=['lm_head (shares weights with embedding)','final RMSNorm','block x 8: norm, attention, norm, feed-forward','embedding table (6400 x 768)'], hl=[2], caption='Dense MiniMind: embedding, 8 blocks, norm, head.')], [
 dict(task='Write **count_params(hidden=768, layers=8, vocab=6400, heads=8, kv_heads=4)** returning the total parameter count of the dense model. Use head_dim = hidden // heads and intermediate = ceil(hidden * pi / 64) * 64. Per block: q (hidden x heads*head_dim), k and v (hidden x kv_heads*head_dim each), o (heads*head_dim x hidden), q_norm and k_norm (head_dim each), gate/up/down (3 x hidden x intermediate), two norms (hidden each). Add the embedding (vocab x hidden, counted once because the head is tied) and the final norm (hidden).', starter='import math\n\ndef count_params(hidden=768, layers=8, vocab=6400, heads=8, kv_heads=4):\n    return 0\n', test=r'''n = count_params()
assert n == 63912192, n
assert 63_000_000 < n < 65_000_000''', hint='Compute one block as a sum, multiply by layers, then add the embedding and the final norm.', sol='import math\n\ndef count_params(hidden=768, layers=8, vocab=6400, heads=8, kv_heads=4):\n    hd = hidden // heads\n    inter = math.ceil(hidden * math.pi / 64) * 64\n    attn = hidden * heads * hd + 2 * hidden * kv_heads * hd + heads * hd * hidden + 2 * hd\n    ffn = 3 * hidden * inter\n    block = attn + ffn + 2 * hidden\n    return layers * block + vocab * hidden + hidden\n', why='With the defaults one block has 7,374,528 parameters, 8 blocks give 58,996,224, the tied embedding adds 4,915,200 and the final norm 768: 63,912,192 in total, about 64M.'),
 dict(task='Write **embedding_share(vocab, hidden, total)** returning vocab*hidden/total. Then check: with hidden 768 a 151,643-token vocabulary (Qwen2 size) has an embedding table bigger than the whole 64M MiniMind.', starter='def embedding_share(vocab, hidden, total):\n    return 0\n', test=r'''assert abs(embedding_share(6400, 768, 63912192) - 0.0769) < 0.001
assert 151643 * 768 > 63912192''', hint='Just vocab * hidden / total.', sol='def embedding_share(vocab, hidden, total):\n    return vocab * hidden / total\n', why='6,400 x 768 is about 7.7 percent of the model. 151,643 x 768 is about 116 million, more than the whole model. That is why MiniMind keeps a tiny vocabulary.')])

lesson('minimind.model.2', 'RMSNorm and the SwiGLU feed-forward', r'''**RMSNorm** rescales a vector so its root mean square is 1, then multiplies by a learned weight. It is a simpler cousin of LayerNorm (no mean subtraction, no bias).

```
rms_norm(x) = x / sqrt(mean(x*x) + eps) * weight
```

MiniMind computes it in float32 and casts back. Besides the two norms in each block, it also normalises the **queries and keys** per head before attention (q_norm, k_norm), as in Qwen3.

The **feed-forward** is SwiGLU style: three matrices.

```
down( silu(gate(x)) * up(x) )
```

`silu(a) = a * sigmoid(a)`. The gate path decides how much of the up path passes.'''+CREDIT, r'''Why gate times up instead of one layer plus an activation? The gate lets the layer switch features on and off per position, and models with this form tend to train better for the same size.

**What does this mean?** Each block does two things: attention mixes information between tokens, and the feed-forward processes each token alone. Norms keep the numbers well scaled so training stays stable.''', [dict(type='flow', nodes=['x','gate_proj + silu','x up_proj','multiply','down_proj'], hl=[3], caption='SwiGLU: silu(gate) times up, then project down.')], [
 dict(task='Write **rms_norm(x, weight, eps=1e-6)** for a list of floats: return `[w * v / sqrt(mean(x squared) + eps)]`.', starter='import math\n\ndef rms_norm(x, weight, eps=1e-6):\n    return x\n', test=r'''out = rms_norm([3.0, 4.0], [1.0, 1.0])
assert abs(out[0] - 3 / (12.5 ** 0.5)) < 1e-4 and abs(out[1] - 4 / (12.5 ** 0.5)) < 1e-4
out2 = rms_norm([1.0, 1.0], [2.0, 3.0])
assert abs(out2[0] - 2.0) < 1e-3 and abs(out2[1] - 3.0) < 1e-3''', hint='mean square = sum(v*v)/len(x). Divide each value by sqrt(ms + eps), then multiply by its weight.', sol='import math\n\ndef rms_norm(x, weight, eps=1e-6):\n    ms = sum(v * v for v in x) / len(x)\n    r = 1.0 / math.sqrt(ms + eps)\n    return [w * v * r for v, w in zip(x, weight)]\n', why='For [3, 4] the mean square is 12.5. Dividing by its root scales the vector so its RMS is 1. The weight then lets the model learn a per-feature scale.'),
 dict(task='Write **swiglu_gate(g, u)** that takes two equal-length lists (the gate and up outputs) and returns `silu(g[i]) * u[i]` per position, where `silu(a) = a / (1 + exp(-a))`.', starter='import math\n\ndef swiglu_gate(g, u):\n    return u\n', test=r'''out = swiglu_gate([0.0, 2.0], [5.0, 1.0])
assert abs(out[0]) < 1e-9
assert abs(out[1] - (2 / (1 + math.exp(-2)))) < 1e-9''', hint='silu(a) = a / (1 + math.exp(-a)). Multiply by u[i] at each index.', sol='import math\n\ndef swiglu_gate(g, u):\n    return [(a / (1 + math.exp(-a))) * b for a, b in zip(g, u)]\n', why='When the gate value is 0, silu(0) = 0, so the whole channel is shut whatever the up value is. A large positive gate lets the up value through almost unchanged.')])

lesson('minimind.model.3', 'RoPE, and YaRN for longer context', r'''Attention needs to know **where** each token is. MiniMind uses **RoPE** (rotary position embedding): it rotates the query and key vectors by an angle that grows with the position. The dot product of two rotated vectors then depends on their distance.

For a head of size `dim`, the code builds `dim/2` frequencies:

```
freq[i] = 1 / rope_base ** (2*i / dim)      # rope_base = 1,000,000
angle   = position * freq[i]
```

It pairs element `i` with element `i + dim/2` (the "rotate half" form): `out = x*cos + rotate_half(x)*sin`.

**YaRN** stretches RoPE for longer text than the model was trained on. When enabled (`inference_rope_scaling`), the config uses factor 16 on an original 2,048 context. High frequencies (fast-turning dimensions) are kept, low frequencies are divided by the factor, with a smooth ramp between: `freq * (1 - ramp + ramp / factor)`.'''+CREDIT, r'''Why scale only some frequencies? Fast dimensions encode small distances, which the model already knows. Slow dimensions encode long distances, and those are the ones that would go out of range, so they are slowed down.

**What does this mean?** YaRN is applied only at inference and only when the requested length is larger than the original one (the code checks `end / orig_max > 1`). It lets a model read longer prompts without retraining from scratch.''', [dict(type='compare', left=dict(title='RoPE alone', lines=['angle = pos x freq','trained up to the original length','past it: angles never seen']), right=dict(title='RoPE + YaRN', lines=['slow freqs divided by factor','fast freqs kept','smooth ramp in between']), caption='YaRN rescales the slow rotary frequencies.')], [
 dict(task='Write **rope_freqs(dim, base)** returning the `dim//2` frequencies `1 / base ** (2*i/dim)`, and **apply_rope(x, pos, base)** using the rotate-half form: with cos and sin of `pos*freq` repeated for both halves, `out = x*cos + rotate_half(x)*sin`, where `rotate_half(x) = [-x2..., x1...]` (the second half negated, then the first half).', starter='import math\n\ndef rope_freqs(dim, base):\n    return []\n\ndef apply_rope(x, pos, base):\n    return x\n', test=r'''f = rope_freqs(4, 10000.0)
assert len(f) == 2 and abs(f[0] - 1.0) < 1e-12 and abs(f[1] - 0.01) < 1e-12
out = apply_rope([1.0, 0.0], 1, 10000.0)
assert abs(out[0] - math.cos(1)) < 1e-9 and abs(out[1] - math.sin(1)) < 1e-9
v = [0.3, -1.2, 0.8, 0.5]
o = apply_rope(v, 7, 10000.0)
assert abs(sum(a*a for a in o) - sum(a*a for a in v)) < 1e-9
assert apply_rope(v, 0, 10000.0) == v''', hint='half = dim // 2. cos list = cos(pos*f) for each freq, twice. rotate_half = [-b for b in x[half:]] + x[:half].', sol='import math\n\ndef rope_freqs(dim, base):\n    return [1.0 / base ** (2 * i / dim) for i in range(dim // 2)]\n\ndef apply_rope(x, pos, base):\n    dim = len(x)\n    half = dim // 2\n    f = rope_freqs(dim, base)\n    cos = [math.cos(pos * q) for q in f] * 2\n    sin = [math.sin(pos * q) for q in f] * 2\n    rot = [-b for b in x[half:]] + x[:half]\n    return [x[i] * cos[i] + rot[i] * sin[i] for i in range(dim)]\n', why='Each pair (i, i+half) is rotated by pos*freq[i]. A rotation never changes length, so the vector norm stays the same. At position 0 the angle is 0 and nothing changes.'),
 dict(task='Write **yarn_freq(f, ramp, factor)** returning `f * (1 - ramp + ramp / factor)`, and **needs_yarn(end, orig_max)** that is true when `end / orig_max > 1`.', starter='def yarn_freq(f, ramp, factor):\n    return f\n\ndef needs_yarn(end, orig_max):\n    return False\n', test=r'''assert yarn_freq(0.5, 0.0, 16) == 0.5
assert abs(yarn_freq(0.5, 1.0, 16) - 0.5 / 16) < 1e-12
assert abs(yarn_freq(1.0, 0.5, 16) - (0.5 + 0.5 / 16)) < 1e-12
assert needs_yarn(32768, 2048) is True and needs_yarn(2048, 2048) is False''', hint='ramp 0 keeps the frequency; ramp 1 divides it by factor.', sol='def yarn_freq(f, ramp, factor):\n    return f * (1 - ramp + ramp / factor)\n\ndef needs_yarn(end, orig_max):\n    return end / orig_max > 1.0\n', why='The ramp goes from 0 (fast dimensions, unchanged) to 1 (slow dimensions, divided by the factor). If the requested length is not longer than the original, there is nothing to stretch.')])

lesson('minimind.model.4', 'Attention: grouped-query heads and the KV cache', r'''Attention lets each token look at the earlier tokens. For one head: `softmax(q . K / sqrt(d)) . V`. The mask is **causal**: a token cannot see the future.

MiniMind has **8 query heads** but only **4 key/value heads** (this is **GQA**, grouped-query attention). Each pair of query heads shares one K/V head. The code expands K and V with `repeat_kv` (n_rep = 8 / 4 = 2). Fewer K/V heads means a smaller **KV cache**.

**KV cache:** when generating token by token, you do not recompute K and V for old tokens. You keep them (`past_key_values`) and append one new K and V per step.

Cache size per token = 2 (K and V) x layers x kv_heads x head_dim x bytes.'''+CREDIT, r'''The attention here also normalises q and k with RMSNorm before the rotary step (q_norm, k_norm). If there is no cache and no padding mask, it uses PyTorch's fused `scaled_dot_product_attention` (flash attention); otherwise it computes the scores by hand with a mask of minus infinity above the diagonal.

**What does this mean?** GQA cuts memory for long contexts, which is what limits small devices. With the defaults and a full 32,768-token context in 16-bit numbers, the cache is 384 MiB.''', [dict(type='table', title='Query heads share K/V heads (8 query, 4 K/V)', cols=['query heads','K/V head'], rows=[['0, 1','0'],['2, 3','1'],['4, 5','2'],['6, 7','3']], hl_rows=[0])], [
 dict(task='Write **kv_head_for(h, n_heads, n_kv)** returning which K/V head the query head `h` uses (heads sharing a group are neighbours).', starter='def kv_head_for(h, n_heads, n_kv):\n    return 0\n', test=r'''assert [kv_head_for(h, 8, 4) for h in range(8)] == [0, 0, 1, 1, 2, 2, 3, 3]
assert [kv_head_for(h, 8, 8) for h in range(8)] == list(range(8))
assert [kv_head_for(h, 8, 1) for h in range(8)] == [0] * 8''', hint='n_rep = n_heads // n_kv. The group index is h // n_rep.', sol='def kv_head_for(h, n_heads, n_kv):\n    return h // (n_heads // n_kv)\n', why='repeat_kv repeats every K/V head n_rep times in a row, so query head h reads K/V head h // n_rep. With n_kv equal to n_heads it is normal multi-head attention, with n_kv = 1 it is multi-query attention.'),
 dict(task='Write **kv_cache_bytes(layers, kv_heads, head_dim, seq_len, bytes_per=2)** returning the bytes needed to cache K and V.', starter='def kv_cache_bytes(layers, kv_heads, head_dim, seq_len, bytes_per=2):\n    return 0\n', test=r'''assert kv_cache_bytes(8, 4, 96, 32768) == 402653184
assert kv_cache_bytes(8, 8, 96, 32768) == 2 * 402653184''', hint='2 * layers * kv_heads * head_dim * seq_len * bytes_per.', sol='def kv_cache_bytes(layers, kv_heads, head_dim, seq_len, bytes_per=2):\n    return 2 * layers * kv_heads * head_dim * seq_len * bytes_per\n', why='402,653,184 bytes is 384 MiB. With 8 K/V heads instead of 4 the cache would double, which is the saving GQA gives.'),
 dict(task='Write **attend(q, keys, values)** for one query vector and lists of key and value vectors: scores = dot(q, k)/sqrt(d), softmax over the scores, return the weighted sum of the value vectors.', starter='import math\n\ndef attend(q, keys, values):\n    return values[0]\n', test=r'''out = attend([1.0, 0.0], [[1.0, 0.0], [0.0, 1.0]], [[10.0, 0.0], [0.0, 10.0]])
e = math.exp(1 / math.sqrt(2))
w0 = e / (e + 1)
assert abs(out[0] - 10 * w0) < 1e-9 and abs(out[1] - 10 * (1 - w0)) < 1e-9''', hint='scores[i] = sum(q*k)/sqrt(len(q)). Softmax: exp(s - max) divided by the sum. Then sum weight*value per dimension.', sol='import math\n\ndef attend(q, keys, values):\n    d = len(q)\n    s = [sum(a * b for a, b in zip(q, k)) / math.sqrt(d) for k in keys]\n    m = max(s)\n    e = [math.exp(v - m) for v in s]\n    z = sum(e)\n    w = [v / z for v in e]\n    return [sum(w[i] * values[i][j] for i in range(len(values))) for j in range(len(values[0]))]\n', why='The query matches the first key better, so it gets the larger weight and the output leans toward the first value. Subtracting the maximum before exp keeps the numbers safe.')])

lesson('minimind.model.5', 'MoE: the router and the experts', r'''A **Mixture of Experts** block replaces the single feed-forward with several smaller ones (**experts**) and a **router** that picks which expert handles each token. `minimind-3-moe` is 198M parameters in total but about 64M are used per token (the "198M-A64M" in the README).

Defaults in the config: `num_experts = 4`, `num_experts_per_tok = 1`, `router_aux_loss_coef = 5e-4`.

Steps per token:
1. The gate (a linear layer) scores every expert, softmax turns scores into probabilities.
2. Take the **top-k** experts.
3. Run only those experts, and add their outputs (weighted).

Training adds an **auxiliary load-balancing loss** so the router does not send everything to one expert:

```
aux = sum(load_i * mean_prob_i) * num_experts * coef
```

`load_i` is the share of tokens sent to expert i.'''+CREDIT, r'''In the code, with one expert per token the weight is fixed to 1.0 on the forward pass, and the gradient still reaches the router (a straight-through trick). With more than one expert per token the top-k weights are renormalised to sum to 1. The newest version removed the shared expert that older versions had.

**What does this mean?** MoE gives a bigger model for the same compute per token: only a fraction of the weights is used each time. The auxiliary loss is the price: it keeps all experts useful.''', [dict(type='flow', nodes=['token','router (softmax)','top-k experts','weighted sum','next layer'], hl=[1,2], caption='The router sends each token to its top experts.')], [
 dict(task='Write **route(scores, k)** returning the indices of the `k` largest scores, largest first. Break ties by the smaller index.', starter='def route(scores, k):\n    return []\n', test=r'''assert route([0.1, 0.5, 0.3, 0.1], 1) == [1]
assert route([0.1, 0.5, 0.3, 0.1], 2) == [1, 2]
assert route([0.4, 0.4, 0.2], 1) == [0]''', hint='Sort indices by (-score, index) and take the first k.', sol='def route(scores, k):\n    idx = sorted(range(len(scores)), key=lambda i: (-scores[i], i))\n    return idx[:k]\n', why='Only the chosen experts run, so cost per token stays small even when the total parameter count is large.'),
 dict(task='Write **aux_loss(load, mean_prob, coef=5e-4)** returning `sum(load[i]*mean_prob[i]) * n * coef` where n is the number of experts.', starter='def aux_loss(load, mean_prob, coef=5e-4):\n    return 0.0\n', test=r'''assert abs(aux_loss([0.25] * 4, [0.25] * 4) - 5e-4) < 1e-12
assert aux_loss([1.0, 0, 0, 0], [1.0, 0, 0, 0]) > aux_loss([0.25] * 4, [0.25] * 4)''', hint='n = len(load). Multiply the dot product by n and coef.', sol='def aux_loss(load, mean_prob, coef=5e-4):\n    n = len(load)\n    return sum(a * b for a, b in zip(load, mean_prob)) * n * coef\n', why='When load and probabilities are even, the dot product is 1/n, so the loss is just coef. When one expert gets everything it is n times larger. The optimiser pushes toward an even spread.')])

lesson('minimind.model.6', 'Loss, the output head and the generation loop', r'''**Training loss.** The model outputs `logits` (one score per vocabulary token) at every position. Position `t` must predict token `t+1`. So the code shifts: logits `[:-1]` are compared with labels `[1:]`, using **cross entropy**. Labels set to **-100** are ignored (used later for SFT masking).

**The head.** `lm_head` is a linear layer from 768 to 6400. Its weight is **tied** to the embedding table.

**Generation.** The `generate` method loops: run the model on the new token (using the KV cache), take the last position's logits, then choose a token:

- divide logits by **temperature** (default 0.85),
- **top-k** (default 50): keep the 50 best, others become minus infinity,
- **top-p** (default 0.85): keep the smallest set of tokens whose probability adds to 0.85,
- optional **repetition penalty**,
- sample from the softmax, or take the argmax when sampling is off.

It stops when every sequence has produced the eos id (2).'''+CREDIT, r'''Max new tokens defaults to 8192. A finished sequence keeps getting eos so a batch can finish together.

**What does this mean?** Training is "predict the next token, many times". Generation is the same prediction used in a loop where each answer becomes part of the next input. Temperature and the two filters only change how adventurous the choice is.''', [dict(type='flow', nodes=['logits','/ temperature','top-k','top-p','sample','append + repeat'], hl=[2,3], caption='One generation step: filter the scores, then sample.')], [
 dict(task='Write **lm_loss(logits, labels)**. `logits[t]` is a list of scores for position t and must predict `labels[t+1]`. Use softmax cross entropy (natural log), average over positions whose target is not -100. Return 0.0 if none count.', starter='import math\n\ndef lm_loss(logits, labels):\n    return 0.0\n', test=r'''lg = [[2.0, 0.0], [0.0, 3.0], [9.0, 9.0]]
lab = [5, 0, 1]
want = (-math.log(math.exp(2) / (math.exp(2) + 1)) + -math.log(math.exp(3) / (math.exp(3) + 1))) / 2
l1 = lm_loss([[2.0, 0.0], [0.0, 3.0], [9.0, 9.0]], [-100, 0, 1])
assert abs(l1 - want) < 1e-9, l1
assert lm_loss([[1.0, 2.0]], [0]) == 0.0
assert lm_loss([[1.0, 2.0], [3.0, 4.0]], [-100, -100]) == 0.0''', hint='Loop t from 0 to len-2. target = labels[t+1]. Skip -100. loss += logsumexp(logits[t]) - logits[t][target].', sol='import math\n\ndef lm_loss(logits, labels):\n    total = 0.0\n    n = 0\n    for t in range(len(logits) - 1):\n        y = labels[t + 1]\n        if y == -100:\n            continue\n        z = logits[t]\n        m = max(z)\n        lse = m + math.log(sum(math.exp(v - m) for v in z))\n        total += lse - z[y]\n        n += 1\n    return total / n if n else 0.0\n', why='Cross entropy is log-sum-exp of the scores minus the score of the true token. The shift by one is the heart of language modelling, and skipping -100 is how SFT later hides the prompt from the loss.'),
 dict(task='Write **top_k_filter(logits, k)** returning a copy where every score below the k-th largest is replaced by `float("-inf")` (ties at the k-th value stay).', starter='def top_k_filter(logits, k):\n    return list(logits)\n', test=r'''out = top_k_filter([1.0, 5.0, 3.0, 4.0], 2)
assert out == [float("-inf"), 5.0, float("-inf"), 4.0], out
assert top_k_filter([1.0, 2.0], 5) == [1.0, 2.0]''', hint='kth = sorted(logits, reverse=True)[min(k, len(logits)) - 1]. Keep values >= kth.', sol='def top_k_filter(logits, k):\n    kth = sorted(logits, reverse=True)[min(k, len(logits)) - 1]\n    return [v if v >= kth else float("-inf") for v in logits]\n', why='After the filter, softmax gives zero probability to the removed tokens, so the model can only pick among the k best. A bigger k means more variety, a smaller k means safer text.')])
