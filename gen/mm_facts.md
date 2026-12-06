# MiniMind facts (read from github.com/jingyaogong/minimind master, Apache-2.0). My own notes for writing lessons. Do not copy code.
Raw fetched files live in tools-box /tmp/mm (may vanish); README chinese rdzh.txt has the RL sections (README_en fetch is cut at 52KB).

## Data (dataset/lm_dataset.py)
- PretrainDataset: tokens = bos + text tokens (max_length-2, truncation) + eos, pad to max_length (default 512 in class; train_pretrain max_seq_len default 340); labels = input_ids clone with pad -> -100.
- SFTDataset: chat template applied to conversations (tools from system msg, tool_calls parsed from json string). pre_processing_chat: with prob add_system_ratio=0.2 prepends a random system prompt (10 candidates, 5 zh 5 en) if first msg not system; tool-use samples kept untouched. post_processing_chat: removes empty think block with 80% prob (empty_think_ratio=0.2). Labels: -100 everywhere except assistant spans: from after "<bos>assistant\n" tokens to the eos "<eos>\n" tokens inclusive (generate_labels scans for the token sequences).
- DPODataset: chosen/rejected lists of {role,content}; templated, padded to max_length 4096 (class default); loss mask 1 only over assistant spans; x = ids[:-1], y = ids[1:], mask = mask[1:].
- RLAIFDataset: prompt = template of conversations[:-1] with add_generation_prompt, open_thinking chosen randomly by thinking_ratio; answer "". AgentRLDataset also exists (gt targets).
- Files: pretrain_t2t_mini 1.2GB, pretrain_t2t 10GB, sft_t2t_mini 1.6GB, sft_t2t 14GB, dpo 53MB, rlaif 24MB, agent_rl 86MB, agent_rl_math 18MB. Formats: pretrain {"text"}; sft {"conversations":[{role,content,...}]}; tool data has system msg with "tools" json, assistant with "tool_calls" json string, role "tool" result; dpo {"chosen":[...],"rejected":[...]} from llamafactory DPO-En-Zh-20k; RL data = SFT format, last assistant left blank.
- Chars/token ~1.5-1.7 Chinese, 4-5 English. Short samples waste compute by padding; long are truncated.

## Training
- get_lr: warmup optional (warmup_ratio 0 default); lr * (0.1 + 0.45*(1+cos(pi*(step-warmup)/(total-warmup)))) so it goes from lr to 0.1*lr.
- pretrain defaults: epochs 2, batch 32, lr 5e-4, accumulation 8, grad_clip 1.0, bf16, max_seq_len 340, AdamW, from_weight none, data pretrain_t2t_mini. loss = res.loss + res.aux_loss, divided by accumulation_steps; optimizer step every accumulation_steps (or last step); save half-precision weights every save_interval (1000) to out/pretrain_768.pth (+_moe) and a resume checkpoint in checkpoints/.
- full_sft defaults: batch 16, lr 1e-5, accumulation 1, max_seq_len 768, from_weight pretrain, save full_sft.
- resume: checkpoint stores model, optimizer, epoch, step, world_size, wandb id; if GPU count changed step = step*saved_ws//current_ws. SkipBatchSampler skips the already-done batches. Files written to .tmp then os.replace (atomic).
- DDP via torchrun; DistributedSampler; seed + rank. swanlab imported as wandb (use_wandb flag).
- model init: tokenizer from ../model, load weights strict=False; logs total and active params (MoE: total - experts*n_routed + experts*n_active).
- Cost (3090 ~1.3 CNY/h): minimind-3 pretrain_mini ~1.21h, sft_mini ~1.10h, toolcall ~0.9h, RLAIF ~1.1h; pretrain+sft ~2.31h ~3.0 CNY; moe 3.23h ~4.2 CNY.
- Zero model demo: weak facts, early example.

## LoRA (model/model_lora.py, trainer/train_lora.py)
- LoRA(in,out,rank,alpha): A = Linear(in,rank) normal std 0.02, B = Linear(rank,out) zeros; out = B(A(x))*scaling, scaling = alpha/rank (alpha default rank => 1).
- apply_lora wraps every nn.Linear with in_features == out_features (square layers: q_proj and o_proj in MiniMind; not k/v/ffn/head) by adding lora output to the original forward.
- train_lora: freezes everything except 'lora' params; AdamW on lora params; defaults rank 16, epochs 10, batch 32, lr 1e-4, max_seq_len 340, from full_sft, data lora_medical.jsonl, name lora_medical. Saves lora_<name>_768.pth. Params ratio logged.
- merge_lora: W += (B@A)*scaling, drops lora keys, saves half. convert_model.py: torch2transformers (to MiniMind class or Qwen-style export), transformers2torch, convert_merge_base_lora, jinja <-> json template.
- eval: --weight full_sft --lora_weight lora_medical (must match base and rank).

## Distillation (train_distillation.py)
- distillation_loss = T^2 * KL(teacher softmax(logits/T) || student log_softmax(logits/T)), batchmean. total loss = alpha*CE + (1-alpha)*distill. defaults alpha 0.5, T 1.5 (range 1-2), epochs 6, lr 5e-6, teacher default MoE (teacher_use_moe 1) full_sft weights, student dense 768. Black-box = SFT on teacher outputs; white-box = also match distribution.

## RL
- Unified view: loss = -E[ policy term(ratio, advantage) - h(KL) ]. Three parts: policy term, advantage, KL regulariser.
- DPO: loss = -logsigmoid(beta*((pi_c - pi_r) - (ref_c - ref_r))), sums log-probs over the assistant mask; batch = chosen then rejected concatenated; defaults lr 4e-8 (<=5e-8), beta 0.15, batch 4, epochs 1, max_seq_len 1024, from full_sft; needs actor + frozen ref only. Off-policy.
- RLHF humans vs RLAIF model/rule/environment. Reward sparsity problem for tiny models: all rewards ~0 => advantage ~0; MiniMind uses continuous reward model scores (InternLM2-1.8B-Reward, clamp -3..3) placed next to repo dir; watch reward variance.
- PPO: actor + critic, GAE (gamma 1.0, lam 0.95: delta = r_t + gamma*V_{t+1} - V_t; lastgaelam = delta + gamma*lam*lastgaelam), reward added at last token, advantages normalised by mean/var, clip eps 0.2, value clip 0.2, vf_coef 0.5, kl_coef 0.02, ppo_update_iters 2, early_stop_kl 0.25, lr actor 3e-7 critic 5e-7, batch 2. policy loss = max(-A*ratio, -A*clip(ratio)). Slow reward growth (two nets).
- GRPO: num_generations 6 per prompt, advantage = (r - mean_group)/(std_group+1e-4), per_token_kl = exp(d) - d - 1 with d = ref_logp - logp, beta 0.1, loss_type default cispo (or grpo), eps 0.2, epsilon_high 5.0, lr 3e-7, max_gen_len 1024, thinking_ratio 0.9. Degenerate groups (same rewards) => zero signal.
- GRPO loss: -(min(ratio*A, clip(ratio,1-eps,1+eps)*A) - beta*KL). CISPO: -(min(ratio, eps_high).detach() * A * logp - beta*KL): ratio only a clipped weight, gradient flows via logp.
- Rollout engine: abstract RolloutEngine (rollout, update_policy), TorchRolloutEngine and SGLangRolloutEngine (HTTP server, shared checkpoint path, flush_cache, health), create_rollout_engine. compute_per_token_logps. Default temperature 0.8.

## Agentic RL (train_agent.py, eval_toolcall.py)
- 6 mock tools: calculate_math (safe_math_eval, AST whitelist, power guard), unit_converter, get_current_weather, get_current_time, get_exchange_rate, translate_text. parse_tool_calls regex on the tool_call tags + json; execute_tool validates name and args (CHECK_ARGS), returns error dicts.
- rollout_single: max_turns 3, per turn generate, parse calls, run tools, append tool messages, re-template; unfinished flag if last turn still calling. Defaults: num_generations 4, max_gen_len 768, max_seq_len 1024, max_total_len 2500, thinking_ratio 0.1, loss cispo, beta 0.1, lr 3e-7, batch 2.
- Reward per trajectory: -0.5 per unbalanced tool_call tag; no tool call: +0.5 if length 5..800 else -0.5, think length bonus (+1.0 if 20..300 else -0.5), think-close bonus +-0.25, + reward-model score, - rep_penalty; with tools: tool alignment +0.5 if valid count == len(gt) else -0.5*gap; GT score +2.5 * verified/len(gt); -0.5 if unfinished; - rep_penalty; clamp to [-3, 3].
- Delayed reward: gradient after the whole multi-turn episode; environment feedback preferred over reward model for agents.

## Thinking / tools template
- open_thinking=0 injects an empty think block so the model answers directly; open_thinking=1 pre-injects the think opening and the model writes thoughts then answer. One model, switch in the chat template (train_reason.py removed 2026-03). Tool call + thinking together is not stable (no joint training data).
- Tool calling data merged into sft_t2t(_mini); default full_sft has basic tool use.

## Inference and serving
- eval_llm.py args: --load_from (model = native torch weights, or a transformers folder), --weight (pretrain, full_sft, ...), --lora_weight, --lora_rank 16, --hidden_size 768, --num_hidden_layers 8, --use_moe, --inference_rope_scaling (4x extrapolation, position only), --max_new_tokens 8192, --temperature 0.85, --top_p 0.95, --open_thinking, --historys (even number), --show_speed (tokens/s).
- serve_openai_api.py: FastAPI + uvicorn, POST /v1/chat/completions, streaming SSE via TextStreamer queue, request open_thinking or chat_template_kwargs.open_thinking, parse_response splits reasoning_content (think block) and tool_calls (OpenAI format), finish_reason tool_calls or stop. Works with FastGPT/Open-WebUI.
- chat_api.py: OpenAI python client example against base_url http://localhost:11434/v1 (ollama), extra_body chat_template_kwargs open_thinking, history_messages_num even.
- web_demo.py: Streamlit; sidebar: model select, language, history rounds slider 0-8, max length 256-8192, temperature 0.6-1.2 (0.90), thinking checkbox, tool checklist (max 4 tools), regenerate answer; must copy transformers model folder into scripts/.
- Third-party engines: ollama run jingyaogong/minimind-3; vllm serve /path --served-model-name minimind; llama.cpp compat (Qwen3-aligned structure). modelscope or HF download of weights. Weight names: pretrain_768, full_sft_768, dpo_768, ppo_actor_768, grpo_768, agent_768, lora_xxx_768, plus _moe suffix.
- Benchmarks: maintainer points to EleutherAI lm-evaluation-harness for C-Eval, C-MMLU, OpenBookQA (issue 565); an earlier README scored C-Eval by comparing next-token probabilities of A/B/C/D letters.

## Extras (discussions, not main branch)
- dLM (discussion 618): ~300 lines turn AR MiniMind into a masked-diffusion LM: causal -> bidirectional attention, MDM-style masking objective (mask prob p = (1-eps)*t + eps; mask_epsilon 0.001, mask_token_id 27), sampling by iterative unmasking with Gumbel noise; reuses AR weights; freezing FFN and training attention works.
- Linear attention (discussion 704): drops softmax, keeps fixed-size state S_t = g_t*S_{t-1} + beta_t*k_t v_t^T, o_t = q_t^T S_t (Gated DeltaNet style): O(T d^2) vs O(T^2 d) but not always faster on GPU.
- MiniMind-V (vision) github.com/jingyaogong/minimind-v, MiniMind-O (omni) github.com/jingyaogong/minimind-o.
