D = {}; G = {}
D['freelance.profile.1'] = """A freelance profile is one page for a client, not a CV.

| Part | Example |
|---|---|
| Headline | "Arabic OCR and RAG for document-heavy teams" |
| About | 2 lines |
| Services | 3 |
| Samples | 2 projects with links |
| How you work | steps and timing |
| First offer | clear and small |
| Contact | one way |

**What does this mean?** Write for the client's problem. The app helps you outline it; you publish it yourself."""
D['freelance.profile.2'] = """A first offer is small, clear and quick to deliver.

Example: "Arabic OCR for up to 100 scanned pages, delivered as searchable text in 3 days, with accuracy measured on a 10-page sample."

State what is included, what is not (handwriting), the price, the deadline and one revision.

**What does this mean?** A free 2-page sample lets the client see quality before paying."""
D['freelance.profile.3'] = """Link only work you are proud of and can explain.

- GitHub repo with a clean README.
- A short demo video or GIF.
- A live demo, if one exists.

For each link: one line on the problem, one on the result. Remove all client data. Put the best three at the top.

**What does this mean?** (CHECKED BY PATTERN: nothing is executed.)"""
D['freelance.posts.1'] = """Collect 30 real job posts for the role you want and fill a table.

| Post link | SQL | Python | Docker | Linux | Kubernetes | Cloud |
|---|---|---|---|---|---|---|
| link 1 | yes | yes | no | yes | no | yes |

**What does this mean?** You gather the data yourself from public job sites; the app does not scrape. Keep the link for each post."""
D['freelance.posts.2'] = """Count which skills appear across the 30 posts.

Example: Kubernetes appears in 12 of 30 posts. 12 / 30 = 0.4, which is above one third (0.33), so it is worth learning.

**What does this mean?** The count, not a feeling, decides what you learn next."""
D['freelance.posts.3'] = """The rule from your plan.

| Posts asking for Kubernetes (of 30) | Decision |
|---|---|
| fewer than 10 | keep it optional |
| 10 or more | move it into the main path |

**What does this mean?** Count honestly, write the number down, decide once. Docker and Compose come first either way."""
D['freelance.interview.1'] = """Classic SQL interview questions on the Retail database (customers, orders, order_items, products, categories, payments).

Typical patterns: top N per group, customers without orders (LEFT JOIN with IS NULL), running totals, duplicates (GROUP BY with HAVING COUNT > 1).

**What does this mean?** Your result is compared with the reference result (REAL SQLite). Explain your query out loud as well."""
D['freelance.interview.2'] = """Rehearse these out loud.

| Question | Start with |
|---|---|
| What uses disk space? | `du -sh *`, `df -h` |
| Which process listens on a port? | `ss -ltnp` |
| Permissions 644 and 755? | owner/group/others read-write-execute |
| Service will not start? | `systemctl status`, `journalctl -u` |
| Search logs for an error? | `grep -i error file` |

**What does this mean?** Say what you run, what you expect, and what you do next."""
D['freelance.interview.3'] = """Classification metrics.

| Term | Formula |
|---|---|
| Precision | correct flags / all flags |
| Recall | found / all really there |
| F1 | 2 x P x R / (P + R) |

Example: 8 flagged, 6 correct, 10 really there. Precision 6/8 = 0.75, recall 6/10 = 0.6, F1 = 0.667.

**What does this mean?** Return 0.0 when a denominator is 0."""
D['freelance.interview.4'] = """Be ready to explain.

- What RAG is and why it beats fine-tuning for fresh private facts.
- Chunking choices (size, overlap).
- Embeddings and cosine similarity; vector databases.
- Reducing hallucination: cite sources, say "I do not know", use retrieved text only.
- Evaluation: recall@k, faithfulness, human review.

**What does this mean?** Give a one-sentence definition, then a project example."""
D['freelance.interview.5'] = """A frame for any design question.

1. Clarify requirements and scale (users, data size, latency).
2. Draw the main parts: client, API, database, cache, queue, storage.
3. Choose the data model and database (SQL by default).
4. Handle growth: caching, indexes, read replicas, queues for slow work.
5. Failure and monitoring.

**What does this mean?** Talk through the trade-offs; there is no single right answer."""
G['freelance.interview.5'] = [dict(type='flow', nodes=['Client','API','Cache','Database','Queue'], hl=[1], caption='A starting picture for most designs.')]
