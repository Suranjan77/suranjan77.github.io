"""Generate real GPT-2 small datasets for Eight Worlds (package X3).

Outputs (under public/data/divine/):
  - gpt2-attention.json : 3 sentences, selected head attention + pre-softmax logits
  - gpt2-lens.json      : 4 prompts, 13-stage logit lens + 12 residual write norms
  - gpt2-tree.json      : 2 prompts, depth-6 top-8 tree (pruned to stay < 2 MB) + 40-token greedy loop

Usage:
  $env:HF_HUB_DISABLE_SYMLINKS_WARNING='1'
  .\\scripts\\data\\.venv\\Scripts\\python.exe -I scripts/data/x3/build_x3.py
  .\\scripts\\data\\.venv\\Scripts\\python.exe -I scripts/data/x3/build_x3.py --check
"""

from __future__ import annotations

import argparse
import json
import math
import time
from pathlib import Path

import torch
from transformers import GPT2LMHeadModel, GPT2TokenizerFast

# outputs go straight into the site's data
DATA_DIR = Path(__file__).resolve().parents[3] / "public" / "data" / "divine"
MAX_BYTES = 2 * 1024 * 1024  # 2 MiB

ATTENTION_SPECS = [
    {
        "text": "The lighthouse keeper said that she would light it at dusk.",
        "target": " it",
        "antecedent": " lighthouse",
    },
    {
        "text": "A stray comet crossed the winter sky while the child watched it fade.",
        "target": " it",
        "antecedent": " comet",
    },
    {
        "text": "The poet left the unfinished letter on her desk because she could not send it.",
        "target": " it",
        "antecedent": " letter",
    },
]

LENS_PROMPTS = [
    "The sun rises in the east and sets in the",
    "Isaac Newton watched an apple fall from a",
    "In 1969, Neil Armstrong became the first human to walk on the",
    "Albert Einstein formulated the theory of general",
]

TREE_PROMPTS = [
    "Once upon a time, in a quiet kingdom by the sea,",
    "The keeper climbed the spiral stair to the",
]


def load_gpt2():
    """Load cached GPT-2 small and its fast tokenizer in eager attention mode."""
    torch.manual_seed(0)
    tokenizer = GPT2TokenizerFast.from_pretrained("gpt2", local_files_only=True)
    model = GPT2LMHeadModel.from_pretrained(
        "gpt2", attn_implementation="eager", local_files_only=True
    )
    model.eval()
    return tokenizer, model


def display_token(raw: str) -> str:
    """Clean a raw GPT-2 BPE token string for display while keeping whitespace visible if needed."""
    stripped = raw.lstrip(" ")
    if stripped == "":
        return raw.replace("\n", "\\n")
    return stripped.replace("\n", "\\n")


def build_attention(tokenizer, model) -> dict:
    """Extract attention weights and exact pre-softmax logits for the strongest target->antecedent head."""
    sentences_out = []
    num_heads = model.config.n_head
    head_dim = model.config.n_embd // num_heads
    inv_sqrt_d = 1.0 / math.sqrt(head_dim)

    for spec in ATTENTION_SPECS:
        text = spec["text"]
        enc = tokenizer(text, return_tensors="pt")
        input_ids = enc["input_ids"]
        id_list = input_ids[0].tolist()
        raw_tokens = [tokenizer.decode([tid]) for tid in id_list]
        tokens = [display_token(t) for t in raw_tokens]

        # Find target (last occurrence) and antecedent (first occurrence)
        target_idx = len(raw_tokens) - 1 - raw_tokens[::-1].index(spec["target"])
        antecedent_idx = raw_tokens.index(spec["antecedent"])

        # Capture ln_1 outputs across all 12 blocks so we can compute exact pre-softmax scores
        ln1_outputs: list[torch.Tensor] = []

        def make_hook():
            def hook_fn(_mod, _inp, out):
                ln1_outputs.append(out.detach().clone())

            return hook_fn

        hooks = [block.ln_1.register_forward_hook(make_hook()) for block in model.transformer.h]
        with torch.no_grad():
            out = model(input_ids, output_attentions=True)
        for hk in hooks:
            hk.remove()

        # Find (layer, head) maximizing attention[target_idx, antecedent_idx]
        att_stack = torch.stack([a[0] for a in out.attentions])  # (12, 12, n, n)
        pair_scores = att_stack[:, :, target_idx, antecedent_idx]
        flat = int(pair_scores.argmax().item())
        best_layer, best_head = divmod(flat, num_heads)
        best_weight = float(pair_scores[best_layer, best_head].item())

        # Compute exact pre-softmax scores q·k / sqrt(d) for (best_layer, best_head)
        n = len(id_list)
        ln1 = ln1_outputs[best_layer]  # (1, n, 768)
        attn_mod = model.transformer.h[best_layer].attn
        with torch.no_grad():
            qkv = attn_mod.c_attn(ln1)
            q, k, _v = qkv.split(model.config.n_embd, dim=-1)
            q = q.view(1, n, num_heads, head_dim).transpose(1, 2)
            k = k.view(1, n, num_heads, head_dim).transpose(1, 2)
            scores = torch.matmul(q[0, best_head], k[0, best_head].transpose(-1, -2)) * inv_sqrt_d

        weights_mat = att_stack[best_layer, best_head]
        weights_json = [
            [round(float(weights_mat[i, j].item()), 7) for j in range(n)]
            for i in range(n)
        ]
        logits_json = [
            [round(float(scores[i, j].item()), 5) if j <= i else None for j in range(n)]
            for i in range(n)
        ]

        sentences_out.append(
            {
                "text": text,
                "tokens": tokens,
                "rawTokens": raw_tokens,
                "tokenIds": id_list,
                "targetIndex": target_idx,
                "antecedentIndex": antecedent_idx,
                "layer": best_layer,
                "head": best_head,
                "weight": round(best_weight, 6),
                "weights": weights_json,
                "logits": logits_json,
            }
        )

    return {
        "model": "gpt2",
        "licence": "MIT",
        "sentences": sentences_out,
    }


def build_lens(tokenizer, model) -> dict:
    """Compute 13-stage logit lens (top-8) and 12 un-normed residual write norms."""
    prompts_out = []

    for text in LENS_PROMPTS:
        enc = tokenizer(text, return_tensors="pt")
        input_ids = enc["input_ids"]
        id_list = input_ids[0].tolist()
        raw_tokens = [tokenizer.decode([tid]) for tid in id_list]
        tokens = [display_token(t) for t in raw_tokens]

        # Capture un-normed residual stream after each transformer block h[0..11]
        block_outputs: list[torch.Tensor] = []

        def hook_block(_mod, _inp, out):
            h = out[0] if isinstance(out, tuple) else out
            block_outputs.append(h.detach().clone())

        hooks = [block.register_forward_hook(hook_block) for block in model.transformer.h]
        with torch.no_grad():
            out = model(input_ids, output_hidden_states=True)
        for hk in hooks:
            hk.remove()

        # Un-normed residual stream at the last position for embedding + layers 1..12
        stream = [out.hidden_states[0][0, -1, :]] + [b[0, -1, :] for b in block_outputs]
        write_norms = [
            round(float(torch.linalg.vector_norm(stream[l + 1] - stream[l]).item()), 4)
            for l in range(len(model.transformer.h))
        ]
        stream_norms = [
            round(float(torch.linalg.vector_norm(s).item()), 4) for s in stream
        ]

        stages = []
        with torch.no_grad():
            for l in range(len(out.hidden_states)):
                h = out.hidden_states[l][0, -1, :]
                # GOTCHA: hidden_states[0..11] are un-normed; hidden_states[12] already has ln_f applied
                if l < 12:
                    h = model.transformer.ln_f(h)
                logits = model.lm_head(h)
                probs = torch.softmax(logits, dim=-1)
                top_probs, top_ids = probs.topk(8)
                top_list = []
                for p_val, tid_val in zip(top_probs.tolist(), top_ids.tolist()):
                    raw = tokenizer.decode([tid_val])
                    top_list.append(
                        {
                            "token": raw,
                            "display": display_token(raw),
                            "tokenId": int(tid_val),
                            "prob": round(float(p_val), 6),
                        }
                    )
                stages.append(
                    {
                        "layer": l,
                        "name": "embedding" if l == 0 else f"layer {l}",
                        "top": top_list,
                    }
                )

        final_token = stages[-1]["top"][0]["token"]
        first_lead = next(
            (st["layer"] for st in stages if st["top"][0]["token"] == final_token), 12
        )

        prompts_out.append(
            {
                "text": text,
                "tokens": tokens,
                "rawTokens": raw_tokens,
                "tokenIds": id_list,
                "finalToken": final_token,
                "finalDisplay": display_token(final_token),
                "firstLeadLayer": first_lead,
                "writeNorms": write_norms,
                "streamNorms": stream_norms,
                "stages": stages,
            }
        )

    return {
        "model": "gpt2",
        "licence": "MIT",
        "numLayers": len(model.transformer.h),
        "prompts": prompts_out,
    }


def detect_loop(token_ids: list[int]) -> tuple[int | None, int | None]:
    """Find the earliest exact repeating n-gram loop in a generated token sequence."""
    n = len(token_ids)
    for period in range(2, n // 2 + 1):
        for start in range(n - 2 * period + 1):
            if token_ids[start : start + period] == token_ids[start + period : start + 2 * period]:
                return start, period
    return None, None


def build_tree(tokenizer, model, b4: int = 1900, b5: int = 3800, batch_size: int = 512) -> dict:
    """Build depth-6 top-8 continuation trees (pruned at d4/d5 to stay < 2 MB) + 40-token greedy loops."""
    vocab_map: dict[int, int] = {}
    vocab_raw: list[str] = []
    vocab_display: list[str] = []

    def intern_token(gpt_tid: int) -> int:
        if gpt_tid not in vocab_map:
            idx = len(vocab_raw)
            vocab_map[gpt_tid] = idx
            raw = tokenizer.decode([gpt_tid])
            vocab_raw.append(raw)
            vocab_display.append(display_token(raw))
        return vocab_map[gpt_tid]

    prompts_out = []

    for text in TREE_PROMPTS:
        enc = tokenizer(text, return_tensors="pt")
        input_ids = enc["input_ids"]
        id_list = input_ids[0].tolist()
        raw_tokens = [tokenizer.decode([tid]) for tid in id_list]
        tokens = [display_token(t) for t in raw_tokens]

        # 40-token greedy continuation
        with torch.no_grad():
            gen = model.generate(
                input_ids,
                max_new_tokens=40,
                do_sample=False,
                pad_token_id=tokenizer.eos_token_id,
            )
        greedy_ids = gen[0, input_ids.shape[1] :].tolist()
        greedy_raw = [tokenizer.decode([tid]) for tid in greedy_ids]
        greedy_disp = [display_token(t) for t in greedy_raw]
        loop_start, loop_period = detect_loop(greedy_ids)

        # Flat BFS tree arrays: node 0 is root
        tok_arr: list[int] = [-1]
        lp_arr: list[float] = [0.0]
        ch_arr: list[int] = [-1]
        level_offsets: list[int] = [0, 1]

        # Track (global_idx, seq_of_gpt_ids, cum_lp) for each depth
        with torch.no_grad():
            root_logits = model(input_ids).logits[0, -1, :]
            root_lps = torch.log_softmax(root_logits, dim=-1)
            top_v, top_i = root_lps.topk(8)

        ch_arr[0] = len(tok_arr)
        cur_level = []
        for lp_val, tid_val in zip(top_v.tolist(), top_i.tolist()):
            g_idx = len(tok_arr)
            tok_arr.append(intern_token(int(tid_val)))
            lp_arr.append(round(float(lp_val), 3))
            ch_arr.append(-1)
            cur_level.append((g_idx, [int(tid_val)], float(lp_val)))
        level_offsets.append(len(tok_arr))

        def expand_nodes(nodes_to_expand):
            next_level = []
            for start in range(0, len(nodes_to_expand), batch_size):
                chunk = nodes_to_expand[start : start + batch_size]
                suffix_t = torch.tensor([item[1] for item in chunk], dtype=torch.long)
                full_t = torch.cat([input_ids.repeat(len(chunk), 1), suffix_t], dim=1)
                with torch.no_grad():
                    logits = model(full_t).logits[:, -1, :]
                    lps = torch.log_softmax(logits, dim=-1)
                    vals, idxs = lps.topk(8, dim=-1)
                for j, (parent_g_idx, seq, cum_lp) in enumerate(chunk):
                    ch_arr[parent_g_idx] = len(tok_arr)
                    for k in range(8):
                        tid_val = int(idxs[j, k].item())
                        lp_val = float(vals[j, k].item())
                        g_idx = len(tok_arr)
                        tok_arr.append(intern_token(tid_val))
                        lp_arr.append(round(lp_val, 3))
                        ch_arr.append(-1)
                        next_level.append((g_idx, seq + [tid_val], cum_lp + lp_val))
            return next_level

        # Depths 1->2, 2->3, 3->4: full expansion
        for _d in (1, 2, 3):
            cur_level = expand_nodes(cur_level)
            level_offsets.append(len(tok_arr))

        # Depth 4->5: expand top b4 nodes by cumulative log-probability
        cur_level_sorted4 = sorted(cur_level, key=lambda x: x[2], reverse=True)
        cur_level = expand_nodes(cur_level_sorted4[:b4])
        level_offsets.append(len(tok_arr))

        # Depth 5->6: expand top b5 nodes by cumulative log-probability
        cur_level_sorted5 = sorted(cur_level, key=lambda x: x[2], reverse=True)
        _d6 = expand_nodes(cur_level_sorted5[:b5])
        level_offsets.append(len(tok_arr))

        prompts_out.append(
            {
                "text": text,
                "tokens": tokens,
                "rawTokens": raw_tokens,
                "tokenIds": id_list,
                "greedy": {
                    "length": len(greedy_ids),
                    "tokens": greedy_raw,
                    "display": greedy_disp,
                    "tokenIds": greedy_ids,
                    "text": "".join(greedy_raw),
                    "loopStart": loop_start,
                    "loopPeriod": loop_period,
                },
                "tree": {
                    "nodeCount": len(tok_arr),
                    "levelOffsets": level_offsets,
                    "tok": tok_arr,
                    "lp": lp_arr,
                    "ch": ch_arr,
                },
            }
        )

    return {
        "model": "gpt2",
        "licence": "MIT",
        "depth": 6,
        "branching": 8,
        "pruned": True,
        "expandedPerDepth": [1, 8, 64, 512, b4, b5],
        "note": (
            "Depths 1-4 expand all 8 children; depths 5 and 6 expand the highest-cumulative-probability "
            "nodes (keeping all top-8 children on every expanded node) to stay under 2 MB."
        ),
        "vocab": vocab_raw,
        "vocabDisplay": vocab_display,
        "prompts": prompts_out,
    }


def write_compact_json(path: Path, obj: dict, compact: bool = False) -> int:
    """Write JSON to disk and return byte size."""
    if compact:
        text = json.dumps(obj, separators=(",", ":"), ensure_ascii=False)
    else:
        text = json.dumps(obj, indent=2, ensure_ascii=False) + "\n"
    path.write_text(text, encoding="utf-8")
    return path.stat().st_size


def run_check(tokenizer, model) -> None:
    """Verify generated JSON files against GPT-2 forward passes and invariants."""
    att_path = DATA_DIR / "gpt2-attention.json"
    lens_path = DATA_DIR / "gpt2-lens.json"
    tree_path = DATA_DIR / "gpt2-tree.json"

    for p in (att_path, lens_path, tree_path):
        assert p.exists(), f"Missing output file: {p}"
        size = p.stat().st_size
        assert size < MAX_BYTES, f"{p.name} exceeds 2 MiB: {size} bytes"
        print(f"[check] {p.name}: {size:,} bytes (< {MAX_BYTES:,})")

    # 1. Check gpt2-attention.json
    att_data = json.loads(att_path.read_text(encoding="utf-8"))
    assert len(att_data["sentences"]) == 3
    s0 = att_data["sentences"][0]
    assert s0["text"] == "The lighthouse keeper said that she would light it at dusk."
    assert s0["layer"] == 5 and s0["head"] == 10, f"Unexpected s0 head: L{s0['layer']}H{s0['head']}"
    assert abs(s0["weight"] - 0.775689) < 1e-3
    for idx, sent in enumerate(att_data["sentences"]):
        n = len(sent["tokens"])
        w = sent["weights"]
        assert len(w) == n and all(len(row) == n for row in w)
        for r_i, row in enumerate(w):
            row_sum = sum(row)
            assert abs(row_sum - 1.0) < 1e-4, f"Sentence {idx} row {r_i} sum={row_sum}"
            # Verify upper triangle is 0
            assert all(abs(row[c_i]) < 1e-7 for c_i in range(r_i + 1, n))
        # Verify softmax(logits[target]) matches weights[target]
        ti = sent["targetIndex"]
        t_logits = torch.tensor(sent["logits"][ti][: ti + 1], dtype=torch.float64)
        t_probs = torch.softmax(t_logits, dim=0).tolist()
        max_err = max(abs(a - b) for a, b in zip(t_probs, w[ti][: ti + 1]))
        assert max_err < 1e-4, f"Sentence {idx} softmax(logits) mismatch: {max_err}"
    print("[check] gpt2-attention.json: all attention rows sum to 1.0, softmax(logits)==weights, s0 L5H10=0.776")

    # 2. Check gpt2-lens.json
    lens_data = json.loads(lens_path.read_text(encoding="utf-8"))
    assert len(lens_data["prompts"]) == 4
    for p_idx, p_obj in enumerate(lens_data["prompts"]):
        assert len(p_obj["stages"]) == 13
        assert len(p_obj["writeNorms"]) == 12
        ids = tokenizer(p_obj["text"], return_tensors="pt")["input_ids"]
        with torch.no_grad():
            logits = model(ids).logits[0, -1, :]
            probs = torch.softmax(logits, dim=-1)
            ref_vals, ref_ids = probs.topk(8)
        stage12 = p_obj["stages"][12]["top"]
        got_ids = [item["tokenId"] for item in stage12]
        got_probs = [item["prob"] for item in stage12]
        assert got_ids == ref_ids.tolist(), f"Prompt {p_idx} layer-12 top-8 ids mismatch"
        max_p_err = max(abs(a - b) for a, b in zip(got_probs, ref_vals.tolist()))
        assert max_p_err < 1e-5, f"Prompt {p_idx} layer-12 top-8 prob mismatch: {max_p_err}"
    print("[check] gpt2-lens.json: all 4 prompts' layer-12 top-8 match model(input_ids).logits exactly")

    # 3. Check gpt2-tree.json
    tree_data = json.loads(tree_path.read_text(encoding="utf-8"))
    assert len(tree_data["prompts"]) == 2
    vocab_len = len(tree_data["vocab"])
    assert vocab_len == len(tree_data["vocabDisplay"])
    for p_idx, p_obj in enumerate(tree_data["prompts"]):
        assert p_obj["greedy"]["length"] == 40
        assert p_obj["greedy"]["loopPeriod"] is not None, f"Prompt {p_idx} has no loop"
        tr = p_obj["tree"]
        nc = tr["nodeCount"]
        assert len(tr["tok"]) == nc and len(tr["lp"]) == nc and len(tr["ch"]) == nc
        assert tr["levelOffsets"][0] == 0 and tr["levelOffsets"][-1] == nc
        assert len(tr["levelOffsets"]) == 8  # depths 0..6 + end sentinel
        for i in range(nc):
            if i > 0:
                assert 0 <= tr["tok"][i] < vocab_len
                assert tr["lp"][i] <= 0.0
            c = tr["ch"][i]
            if c != -1:
                assert 1 <= c <= nc - 8
                # Verify child log-probs sum <= 1.0 (they are top-8 of full softmax)
                child_prob_sum = sum(math.exp(tr["lp"][c + k]) for k in range(8))
                assert 0.0 < child_prob_sum <= 1.01, f"Bad child prob sum at {i}: {child_prob_sum}"
    print("[check] gpt2-tree.json: schema, levelOffsets, child blocks, prob sums, and 40-token loops verified")


def main() -> None:
    parser = argparse.ArgumentParser(description="Generate X3 GPT-2 small datasets.")
    parser.add_argument("--check", action="store_true", help="Verify existing outputs against GPT-2.")
    args = parser.parse_args()

    t_start = time.time()
    tokenizer, model = load_gpt2()
    print(f"Loaded GPT-2 small in {time.time() - t_start:.2f}s")

    if args.check:
        run_check(tokenizer, model)
        return

    t0 = time.time()
    att = build_attention(tokenizer, model)
    att_bytes = write_compact_json(DATA_DIR / "gpt2-attention.json", att, compact=False)
    print(f"Wrote gpt2-attention.json ({att_bytes:,} bytes) in {time.time() - t0:.2f}s")

    t1 = time.time()
    lens = build_lens(tokenizer, model)
    lens_bytes = write_compact_json(DATA_DIR / "gpt2-lens.json", lens, compact=False)
    print(f"Wrote gpt2-lens.json ({lens_bytes:,} bytes) in {time.time() - t1:.2f}s")

    t2 = time.time()
    tree = build_tree(tokenizer, model, b4=1900, b5=3800)
    tree_bytes = write_compact_json(DATA_DIR / "gpt2-tree.json", tree, compact=True)
    print(f"Wrote gpt2-tree.json ({tree_bytes:,} bytes) in {time.time() - t2:.2f}s")

    run_check(tokenizer, model)


if __name__ == "__main__":
    main()
