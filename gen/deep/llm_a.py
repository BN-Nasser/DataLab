D = {}; G = {}
D['llm.tok.1'] = """A model reads **numbers**, not letters. A **tokenizer** gives each piece of text an id.

```
text = "hello"
vocab = {c: i for i, c in enumerate(sorted(set(text)))}   # {'e':0,'h':1,'l':2,'o':3}
ids = [vocab[c] for c in text]                            # [1, 0, 2, 2, 3]
```

| Step | Meaning |
|---|---|
| vocab | table from character to id |
| encode | text to ids |
| decode | ids back to text |

**What does this mean?** Decoding the encoded text must give the original text back. If it does not, the tokenizer is wrong."""
G['llm.tok.1'] = [dict(type='table', title='Character tokenizer for "hello"', cols=['Character','h','e','l','l','o'], rows=[['Id','1','0','2','2','3']], caption='Repeated letters reuse the same id.')]
D['llm.tok.2'] = """**Byte-pair encoding (BPE)** grows the vocabulary from the data.

1. Start with single characters.
2. Find the most frequent adjacent pair.
3. Merge it into one new token.
4. Repeat.

Example on `aaabdaaabac`: the pair `aa` is most frequent, so it becomes a new token `Z`, giving `ZabdZabac`.

**What does this mean?** Common words end up as one token, rare words as several pieces, so the model needs fewer tokens for common text."""
D['llm.attn.1'] = """**Attention** lets each token look at the others and mix in what matters.

```
scores  = Q @ K.T / sqrt(d)
weights = softmax(scores)      # each row sums to 1
out     = weights @ V
```

| Symbol | Meaning |
|---|---|
| Q (query) | what this token is looking for |
| K (key) | what each token offers |
| V (value) | the information to take |

**What does this mean?** A high score means "this token is relevant to me". Softmax turns scores into shares that add to 1, and the output is a weighted mix of the values. Dividing by `sqrt(d)` keeps the numbers from growing too large."""
G['llm.attn.1'] = [dict(type='flow', nodes=['Q and K','scores','softmax','weights','x V','output'], hl=[2], caption='Self attention in six steps.')]
D['llm.attn.2'] = """**Multi-head** attention splits the model dimension D into h smaller heads. Each head can learn a different pattern, for example one tracks the previous word, another the subject.

A language model also needs a **causal mask**: a token may only see itself and earlier tokens, otherwise it could copy the answer.

| Token | May look at |
|---|---|
| 1 | 1 |
| 2 | 1, 2 |
| 3 | 1, 2, 3 |

**What does this mean?** Masked positions get a score of minus infinity before softmax, so their weight becomes 0."""
D['llm.gpt.1'] = """A transformer block wraps attention and a small network with two ideas.

| Idea | What it does |
|---|---|
| **Layer norm** | rescales each token vector to mean 0 and spread 1 |
| **Residual** | adds the input back to the output |

```
out = x + f(layer_norm(x))
```

**What does this mean?** The residual gives the signal a shortcut, so deep stacks of blocks still train. Layer norm keeps numbers in a stable range."""
D['llm.gpt.2'] = """Training means: measure the **loss**, nudge the parameters to lower it, repeat.

**Gradient descent** on loss `(w - 3)^2`: the slope is `2(w - 3)`, and each step is `w = w - lr * slope`.

| Step | w | slope | new w (lr 0.1) |
|---|---|---|---|
| 1 | 0 | -6 | 0.6 |
| 2 | 0.6 | -4.8 | 1.08 |
| 3 | 1.08 | -3.84 | 1.464 |

**What does this mean?** w moves toward 3, the lowest loss. A learning rate that is too large overshoots; too small is slow. PyTorch is not in this app, so this lesson shows the idea only (SIMULATED)."""
D['llm.gpt.3'] = """To generate: the model gives probabilities for the next token, you pick one, append it, and repeat.

| Temperature | Behaviour |
|---|---|
| 0 | always the most likely token |
| around 0.7 | balanced |
| high | more random, more surprising |

**What does this mean?** Low temperature is steady and repeats itself; high temperature is creative and makes more mistakes."""
D['llm.ft.1'] = """Training from scratch is expensive, so you load **pretrained weights** into your architecture when the shapes match.

```
model.load_state_dict(torch.load("weights.pt"))
model.eval()
```

With Hugging Face: `AutoModelForCausalLM.from_pretrained("name")`.

**What does this mean?** Only load files from sources you trust. Pickle-based files can run code; prefer `safetensors`. Nothing is executed in the app (CHECKED BY PATTERN)."""
D['llm.ft.2'] = """**Fine-tuning** continues training a pretrained model on your small dataset. To save memory and keep what it already knows, **freeze** most layers and train a few (the last layer, or small adapters such as LoRA).

| Choice | Trains | Memory |
|---|---|---|
| full fine-tune | all weights | high |
| freeze + last layer | few weights | low |
| LoRA | small adapters | low |

**What does this mean?** The exercise is bookkeeping only (counting trainable parameters). No model is trained in the app."""
