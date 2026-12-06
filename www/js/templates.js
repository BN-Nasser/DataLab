// Roadmap templates shipped with the app. IDs are generated from area/module/step position:
// RULE FOR FUTURE UPDATES: only APPEND steps/modules (never reorder or delete) so IDs stay stable
// and user progress keeps matching. Bump `tver` when content changes.
// Step syntax: "Title"  = normal step; "Title ^" = army-friendly (reading/quiz, no code needed).

function T(id, name, icon, color, tver, mods) {
  return {
    id, name, icon, color, tver,
    modules: mods.map(([mid, title, steps], mi) => ({
      id: `${id}.${mid}`, title, steps: steps.map((st, si) => {
        const army = /\s\^$/.test(st);
        return { id: `${id}.${mid}.${si + 1}`, title: st.replace(/\s\^$/, ''), army };
      }),
    })),
  };
}

export const TEMPLATE_VERSION = 1;

export const SETUP = T('setup', 'Setup sprint', 'army', 'plan', 1, [
  ['offline', 'Download for offline use (before Wed Dec 2)', [
    'Download the 4 course links and the SQL course for offline viewing',
    'Download the mini-RAG repo (bakrianoo/mini-rag) and all tut-* branches you need',
    'Download the Linux terminal course for offline viewing',
    'Save cheat sheets and PDFs you want on the phone',
    'Install Termux (F-Droid or GitHub build) and run the DataLab setup script at home with internet',
    'Run the chart self-test inside Termux and confirm PASS',
  ]],
  ['github', 'GitHub profile cleanup (account: BN-Nasser)', [
    'Rename or create the profile README repo (BN-Nasser/BN-Nasser)',
    'Clean the profile README and badges',
    'Pin the best repositories and check repo names',
    'Create a fine-grained token and enter it in Settings > GitHub',
  ]],
  ['kit', 'Army-days kit (paper first)', [
    'Pick the army-days review kit: one light topic per army block (Linux, SQL, ML, Deep Learning, GenAI, interviews and MLOps concepts)',
    'Print or write a one-page plan sheet to take with you',
    'Make a first backup in the app and send the file to yourself',
  ]],
  ['freelance', 'Freelance preparation', [
    'Draft the freelance profile and offer on one page',
    'Collect and analyse 30 job posts, tally the skills (decides Kubernetes: optional if under one third ask for it)',
  ]],
  ['phone', 'Phone settings that keep Termux alive', [
    'Turn on Developer options and enable Disable child process restrictions (if the toggle exists on your phone)',
    'Set Termux battery to Unrestricted and turn off Put unused apps to sleep',
    'Acquire the wake lock in the Termux notification',
  ]],
]);

export const SQL = T('sql', 'SQL', 'sql', 'sql', 1, [
  ['foundations', 'Foundations', ['What a relational database is ^', 'Tables, rows, columns, keys ^', 'Reading a schema and ER diagram', 'Using SQL Studio: run, results, schema browser', 'Your first SELECT on the Retail database']],
  ['select', 'SELECT basics', ['Choosing columns and aliases', 'DISTINCT', 'ORDER BY (ASC, DESC, multiple columns)', 'LIMIT and OFFSET', 'Expressions in SELECT', 'Comments and formatting style ^']],
  ['filter', 'Filtering', ['WHERE with comparison operators', 'AND, OR, NOT and precedence', 'IN and NOT IN', 'BETWEEN', 'LIKE and wildcards', 'NULL logic: IS NULL, three-valued logic']],
  ['functions', 'Functions', ['String functions (UPPER, SUBSTR, REPLACE, ||)', 'Numeric functions (ROUND, ABS, modulo)', 'Date and time functions', 'CASE expressions', 'COALESCE and NULLIF', 'Casting and type affinity']],
  ['agg', 'Aggregation', ['COUNT, SUM, AVG, MIN, MAX', 'GROUP BY', 'HAVING vs WHERE', 'COUNT(*) vs COUNT(col) vs COUNT(DISTINCT)', 'Conditional aggregation with CASE', 'GROUP BY with multiple columns']],
  ['joins', 'Joins', ['INNER JOIN and join keys', 'LEFT JOIN and RIGHT JOIN', 'FULL OUTER JOIN (and how to emulate it in SQLite)', 'CROSS JOIN and self joins', 'LEFT JOIN pitfalls: duplicates and NULLs', 'Joining three or more tables', 'Debug a join that multiplies rows']],
  ['subq', 'Subqueries and set operations', ['Scalar subqueries', 'IN and EXISTS subqueries', 'Correlated subqueries', 'Subqueries in FROM (derived tables)', 'UNION, UNION ALL', 'INTERSECT and EXCEPT']],
  ['cte', 'CTEs and recursive queries', ['WITH clause basics', 'Chaining several CTEs', 'CTE vs subquery vs view ^', 'Recursive CTE: counting and hierarchies', 'Recursive CTE: org chart in the HR database']],
  ['window', 'Window functions', ['OVER, PARTITION BY, ORDER BY', 'ROW_NUMBER, RANK, DENSE_RANK', 'LAG and LEAD', 'Running totals and moving averages', 'Window frames (ROWS BETWEEN)', 'NTILE and percentiles', 'Top N per group']],
  ['dml', 'Data modification', ['INSERT (single, multiple, from SELECT)', 'UPDATE with WHERE (and why WHERE matters)', 'DELETE and TRUNCATE equivalents', 'UPSERT (ON CONFLICT)', 'RETURNING (Postgres) ^', 'Safe changes: test with SELECT first']],
  ['ddl', 'DDL and design', ['CREATE TABLE and data types', 'ALTER TABLE and DROP', 'Primary keys, foreign keys, UNIQUE, CHECK, NOT NULL', 'Normalization 1NF, 2NF, 3NF ^', 'ER modeling: design a small shop schema', 'Design a schema for your own project']],
  ['perf', 'Indexes and performance', ['What an index is and when it helps ^', 'CREATE INDEX and composite indexes', 'EXPLAIN QUERY PLAN: scan vs index search', 'Rewrite a slow query', 'Common anti-patterns (SELECT *, functions on indexed columns) ^']],
  ['tx', 'Transactions and concurrency', ['ACID ^', 'BEGIN, COMMIT, ROLLBACK', 'Isolation levels and anomalies ^', 'Locks and deadlocks ^']],
  ['views', 'Views, functions, procedures, triggers', ['Views', 'Triggers (SQLite) and use cases', 'Stored procedures and functions (Postgres/MySQL) ^', 'Materialized views (Postgres) ^']],
  ['dialects', 'Dialects', ['SQLite vs PostgreSQL vs MySQL: key differences ^', 'Same task in three dialects', 'Date, string and limit syntax per dialect ^', 'Take the PostgreSQL part of your course only (plan decision)']],
  ['pg', 'PostgreSQL specifics', ['Data types: arrays, JSONB', 'JSONB queries and indexes', 'Full-text search basics', 'pgvector basics (ties to mini-RAG)', 'psql commands (\\dt, \\d, \\l)']],
  ['py', 'SQL with Python', ['sqlite3 module', 'Parameterized queries and SQL injection ^', 'pandas read_sql and to_sql', 'SQLAlchemy basics', 'psycopg / asyncpg basics']],
  ['analytics', 'Analytics and interview practice', ['Cohort and retention queries', 'Funnel and conversion queries', 'Top N, gaps and islands patterns', 'Practice: 20 exercises from the SQL Academy', '50 SQL interview questions ^', 'Debug 10 broken queries']],
  ['sqlite', 'SQLite in short (summary)', ['SQLite in one page: what is different', 'Dates, types and PRAGMA in SQLite']],
]);

export const LINUX = T('linux', 'Linux', 'linux', 'linux', 1, [
  ['basics', 'Basics', ['What Linux and Ubuntu are ^', 'The shell and the prompt', 'man pages and --help', 'Tab completion and history']],
  ['fs', 'Filesystem navigation', ['The directory tree (/etc /var /home /usr /tmp) ^', 'pwd, cd, ls and its flags', 'Absolute vs relative paths', 'Hidden files and dotfiles']],
  ['files', 'File and directory operations', ['touch, mkdir -p', 'cp, mv, rm -r (and rm safety)', 'Hard and symbolic links', 'Wildcards and globbing']],
  ['view', 'Viewing and editing', ['cat, less, head, tail, tail -f', 'nano basics', 'vim basics (modes, save, quit)', 'diff and comparing files']],
  ['search', 'Searching', ['find by name, type, size, time', 'grep and common flags (-r -i -n -v -c)', 'Regular expressions: basic and extended', 'locate and which']],
  ['text', 'Text processing', ['cut, sort, uniq, wc, tr', 'sed: substitute and delete', 'awk: fields and conditions', 'Build a log analysis one-liner']],
  ['pipes', 'Pipes and redirection', ['stdin, stdout, stderr', '>, >>, <, 2>, 2>&1', 'Pipes and tee', 'xargs', 'Command substitution and here-documents']],
  ['perm', 'Users, groups and permissions', ['Users and groups, id, whoami', 'rwx and octal modes, chmod', 'chown and chgrp', 'umask ^', 'sudo and su', 'Special bits: setuid, sticky ^']],
  ['proc', 'Processes and jobs', ['ps, top, htop', 'Signals and kill', 'Foreground, background, jobs, fg, bg', 'nohup and screen/tmux basics', 'cron and scheduling']],
  ['pkg', 'Packages and software', ['apt update, install, remove, search', 'dpkg and package files', 'snap ^', 'Repositories and keys ^']],
  ['script', 'Shell scripting', ['Shebang, variables, quoting', 'Conditions: if, test, [[ ]]', 'Loops: for, while', 'Functions and arguments ($1, $@)', 'Exit codes and set -e', 'Write a backup script', 'Debugging with set -x']],
  ['env', 'Environment and shell config', ['Environment variables and export', 'PATH', '.bashrc and .profile', 'Aliases and functions']],
  ['storage', 'Storage and archives', ['df, du, lsblk ^', 'mount and fstab ^', 'tar, gzip, zip', 'rsync and scp']],
  ['net', 'Networking', ['ip, ping, traceroute', 'curl and wget', 'ssh, keys, scp', 'ss and open ports', 'DNS: dig, /etc/hosts', 'Firewall basics: ufw ^']],
  ['svc', 'Services and logs', ['systemd units and systemctl', 'journalctl', '/var/log and logrotate ^', 'Write a simple service file']],
  ['git', 'Git on the terminal', ['git init, add, commit, log', 'Branch and merge', 'Remote: clone, push, pull']],
  ['docker', 'Docker concepts for Linux users', ['Namespaces and cgroups ^', 'Container filesystem layers ^', 'Why containers are not VMs ^']],
  ['admin', 'Administration and troubleshooting', ['Troubleshoot: disk full', 'Troubleshoot: high CPU or memory', 'Troubleshoot: service will not start', 'Linux interview questions (50) ^', 'Linux Lab: complete all challenges']],
]);

export const GIT = T('git', 'Git and GitHub', 'file', 'data', 1, [
  ['basics', 'Git basics', ['Repository, working tree, staging ^', 'init, add, commit, status, log', 'diff', '.gitignore']],
  ['branch', 'Branching and merging', ['Create and switch branches', 'Merge and fast-forward', 'Resolve a merge conflict', 'Rebase basics']],
  ['undo', 'Undoing things', ['restore and reset', 'revert', 'amend', 'reflog', 'stash']],
  ['remote', 'Remotes', ['clone', 'fetch, pull, push', 'Upstream branches', 'Tags and releases']],
  ['account', 'GitHub account and repo setup', ['Profile and profile README (BN-Nasser)', 'Create a repo with README, .gitignore, licence', 'Repo settings and visibility', 'SSH keys and fine-grained tokens', '2FA ^']],
  ['collab', 'Collaboration', ['Forks and pull requests', 'Code review', 'Issues, labels, milestones', 'Discussions ^']],
  ['history', 'Good commits and history', ['Conventional Commits ^', 'Small focused commits', 'Squash and clean history', 'Semantic versioning ^']],
  ['projects', 'GitHub Projects', ['Boards and issue templates', 'Plan a small project with issues']],
  ['actions', 'GitHub Actions', ['Workflow syntax', 'CI for Python: tests and lint', 'Secrets in Actions', 'Caching and matrix builds', 'Deploy GitHub Pages']],
  ['security', 'Security', ['Never commit .env or keys ^', 'Dependabot and security alerts', 'Branch protection', 'Remove a leaked secret from history']],
  ['pkgs', 'Packaging and releases', ['Releases and release notes', 'GitHub Packages and container registry ^']],
  ['portfolio', 'Documentation and portfolio', ['Write a strong README', 'Badges', 'GitHub Pages site', 'Pin repos and polish the profile']],
  ['oss', 'Open source contribution', ['Find a good first issue', 'Read CONTRIBUTING.md ^', 'Make your first pull request']],
  ['cli', 'GitHub CLI and API', ['gh basics', 'REST API basics']],
  ['internals', 'Git internals (optional)', ['Objects, hashes, trees ^', 'Packfiles ^']],
  ['interview', 'Workflows and interviews', ['GitHub Flow vs trunk-based ^', 'Git interview questions ^', 'Git Lab: complete all challenges']],
]);

export const PYDATA = T('pydata', 'Python and Data', 'notebook', 'nb', 1, [
  ['env', 'Environment and Jupyter', ['Run the Termux setup script and open JupyterLab', 'Notebook shortcuts and cell types', 'Charts self-test passes (matplotlib)']],
  ['core', 'Python core', ['Types, strings, collections', 'Control flow and functions', 'Modules and packages', 'File I/O and JSON', 'Errors and exceptions', 'Classes and dataclasses', 'Virtual environments and pip']],
  ['numpy', 'NumPy', ['Arrays and dtypes', 'Indexing and slicing', 'Broadcasting', 'Vectorization']],
  ['pandas', 'pandas', ['Series and DataFrame', 'Selecting and filtering', 'groupby and aggregation', 'merge and join', 'Missing data', 'Dates and time series', 'Reading CSV, Excel, SQL']],
  ['viz', 'Visualization', ['matplotlib basics', 'seaborn', 'plotly (optional)', 'Arabic labels in charts (reshaper and font)']],
  ['eda', 'EDA project', ['Pick a dataset from the Data Hub', 'Clean and explore', 'Write findings in a notebook', 'Push the notebook to GitHub']],
]);

export const DOCKER = T('docker', 'Docker', 'debug', 'plan', 1, [
  ['review', 'Review path (already learned)', ['Containers vs VMs ^', 'Images, containers, volumes, networks ^', 'Dockerfile essentials ^', 'Compose essentials ^']],
  ['d-arch', 'Deep course: architecture', ['Daemon, containerd, runc ^', 'Namespaces and cgroups ^']],
  ['d-images', 'Deep course: images and registries', ['Layers and the build cache', 'Docker Hub, GHCR, private registries', 'Tags and digests']],
  ['d-run', 'Deep course: running containers', ['run, exec, logs, ports, env', 'Restart policies and resource limits', 'Healthchecks']],
  ['d-file', 'Deep course: Dockerfile', ['Instructions overview', 'ENTRYPOINT vs CMD', 'Multi-stage builds', '.dockerignore', 'Non-root users']],
  ['d-opt', 'Deep course: optimization', ['Smaller images (slim, alpine, distroless)', 'Layer ordering for cache', 'BuildKit']],
  ['d-vol', 'Deep course: volumes and bind mounts', ['Volumes vs bind mounts', 'Backups of volumes']],
  ['d-net', 'Deep course: networking', ['bridge, host, none', 'User-defined networks and DNS', 'Publishing ports']],
  ['d-compose', 'Deep course: Compose', ['Services, networks, volumes', 'Env files and profiles', 'depends_on and healthchecks', 'Compose for FastAPI + Postgres (mini-RAG)']],
  ['d-sec', 'Deep course: security', ['Rootless and least privilege', 'Secrets', 'Image scanning', 'Supply chain basics ^']],
  ['d-swarm', 'Deep course: Swarm (concepts)', ['Services and stacks ^', 'Scaling and rolling updates ^']],
  ['d-debug', 'Deep course: troubleshooting', ['Debug a crashing container', 'Debug a networking issue']],
  ['d-interview', 'Deep course: interview', ['Docker interview questions ^']],
]);

export const RAG = T('rag', 'mini-RAG and GenAI', 'chart', 'data', 1, [
  ['intro', 'Course start (bakrianoo/mini-rag, Arabic)', ['About the course and what we build ^', 'Setup tools: Python, conda, VS Code', 'Project architecture (episode 4)']],
  ['api', 'FastAPI basics', ['Welcome to FastAPI', 'Nested routes and env values', 'Uploading a file', 'File processing']],
  ['mongo', 'Docker and MongoDB phase (as the course does)', ['Docker and MongoDB with Motor', 'Mongo schemas and models', 'Mongo indexing', 'Data pipeline enhancements', 'Checkpoint 1']],
  ['llm', 'LLM and vectors', ['LLM factory', 'Vector DB factory', 'Semantic search', 'Augmented answers', 'Checkpoint and fix issues', 'Ollama local LLM server']],
  ['pg', 'Postgres and pgvector phase (episode 20 onwards, to confirm)', ['Move to Postgres and pgvector', 'SQLAlchemy, Alembic', 'Celery and Redis (as course shows)']],
  ['prod', 'Production parts', ['Monitoring: Prometheus, Grafana ^', 'Nginx and deployment ^']],
  ['own', 'Your own mini-RAG', ['Arabic documents test set', 'Evaluation: simple retrieval checks', 'README and GitHub repo']],
]);

export const MLOPS = T('mlops', 'Deployment and MLOps', 'chart', 'plan', 1, [
  ['serve', 'Serving', ['FastAPI model service', 'Containerize the service', 'Environment and config']],
  ['ci', 'CI and testing', ['pytest for the service', 'GitHub Actions pipeline']],
  ['mon', 'Monitoring', ['Logging and metrics ^', 'Model and data drift concepts ^']],
  ['ver', 'Versioning', ['Data and model versioning ^', 'Experiment tracking ^']],
  ['deploy', 'Deploy', ['Deploy to a cloud service (concepts) ^', 'Cost and reliability notes ^']],
]);

export const LLM = T('llm', 'Build an LLM from scratch', 'notebook', 'nb', 1, [
  ['tok', 'Tokenization', ['Text to tokens', 'BPE basics']],
  ['attn', 'Attention', ['Self attention', 'Multi-head attention']],
  ['gpt', 'GPT model', ['Transformer block', 'Training loop in PyTorch', 'Generate text']],
  ['ft', 'Fine-tuning', ['Loading pretrained weights', 'Fine-tune on a small task']],
]);

export const OCR = T('ocr', 'Arabic OCR with VLMs', 'file', 'plan', 1, [
  ['data', 'Data', ['Collect Arabic document samples', 'Label and split data']],
  ['ft', 'Finetune a VLM', ['Pick the VLM and recipe from the course', 'Train and evaluate']],
  ['offer', 'Freelance offer', ['Package the model as a service', 'Write the offer page']],
]);

export const K8S = T('k8s', 'Kubernetes (optional until job-post tally)', 'sql', 'lx', 1, [
  ['arch', 'Architecture', ['Control plane and nodes ^', 'kubectl and contexts']],
  ['pods', 'Pods and workloads', ['Pods and probes', 'Deployments and rollouts', 'StatefulSet, DaemonSet, Jobs']],
  ['net', 'Services and networking', ['Services and DNS', 'Ingress', 'NetworkPolicy ^']],
  ['cfg', 'Config and storage', ['ConfigMaps and Secrets', 'PV, PVC, StorageClass']],
  ['sched', 'Scheduling and scaling', ['Requests, limits, taints, affinity', 'HPA and autoscaling']],
  ['sec', 'Security', ['RBAC', 'Pod security ^']],
  ['ops', 'Operations', ['Helm and Kustomize', 'Troubleshooting CrashLoopBackOff and Pending', 'GitOps ^']],
]);

export const DEVOPS = T('devops', 'DevOps', 'sql', 'lx', 1, [
  ['culture', 'Foundations', ['DevOps culture and the SDLC ^', 'Linux and networking tie-ins ^']],
  ['ci', 'CI/CD', ['CI pipelines', 'Deployment strategies (rolling, blue/green, canary) ^']],
  ['iac', 'Infrastructure as code', ['Terraform concepts ^', 'Ansible concepts ^']],
  ['cloud', 'Cloud concepts', ['Compute, storage, networking, IAM ^', 'Regions and availability zones ^']],
  ['mon', 'Monitoring and reliability', ['Metrics, logs, traces ^', 'SLO, SLI, error budgets ^', 'Incident response ^']],
  ['sec', 'DevSecOps', ['Dependency and image scanning ^', 'Secrets management ^']],
]);

export const FREELANCE = T('freelance', 'Freelance and interviews', 'file', 'bad', 1, [
  ['profile', 'Profile and offer', ['Freelance profile (one page)', 'First offer: Arabic OCR service', 'Portfolio links']],
  ['posts', 'Job post analysis', ['Collect 30 job posts', 'Tally skills', 'Decide on Kubernetes']],
  ['interview', 'Interviews', ['SQL interview bank ^', 'Linux interview bank ^', 'ML and DL interview bank ^', 'GenAI and RAG interview bank ^', 'System design basics ^']],
]);


// ---- Added in 2.9.22: LangChain, LangGraph, LangSmith (real libraries, offline; models are fakes or SIMULATED). Steps match lessons_lang_*.js ----
// ---- Added in 2.9.23: MiniMind (36 lessons) and LearnHarness (10 lessons) courses. Steps match lessons_mm.js ----
export const LANGCHAIN = T('langchain', 'LangChain', 'notebook', 'nb', 1, [
  ['start', 'Foundations', ['What LangChain is', 'Messages and roles', 'Prompt templates', 'Output parsers']],
  ['lcel', 'Chains with LCEL', ['The pipe operator (LCEL)', 'RunnableLambda and RunnablePassthrough', 'Parallel and branching', 'Batch and stream', 'Retries and fallbacks']],
  ['tools', 'Structured output and tools', ['Structured output with Pydantic', 'Defining tools', 'Tool calling']],
  ['rag', 'Retrieval (RAG)', ['Documents and chunking', 'Embeddings and a vector store', 'A RAG chain']],
  ['mem', 'Memory and callbacks', ['Chat history', 'Callbacks: watching a chain run']],
  ['real', 'Going real (optional)', ['Swapping in a real model']],
]);
export const LANGGRAPH = T('langgraph', 'LangGraph', 'notebook', 'nb', 1, [
  ['basics', 'Graph basics', ['State and nodes', 'Edges: running nodes in order', 'Conditional edges and loops', 'Reducers: how updates are merged']],
  ['agents', 'Agents', ['An agent loop built by hand', 'The ready-made agent: create_react_agent', 'Streaming what happens']],
  ['memory', 'Memory and human in the loop', ['Checkpointers and threads', 'Human in the loop: interrupt and resume', 'Breakpoints and editing state']],
  ['multi', 'Multi-step systems', ['Fan-out with Send (map-reduce)', 'Subgraphs', 'Routing with Command (a supervisor)']],
]);
export const LANGSMITH = T('langsmith', 'LangSmith', 'notebook', 'nb', 1, [
  ['trace', 'Tracing', ['What LangSmith is, and your first trace', 'Nested runs: reading a trace tree', 'Tracing a LangChain chain', 'Errors, tags and metadata']],
  ['eval', 'Evaluation', ['Datasets and examples', 'Writing evaluators', 'Running an experiment', 'Latency and cost from traces']],
  ['cloud', 'The real cloud', ['Connecting to the real LangSmith (not run here)']],
]);
export const MYSQL = T('mysql', 'MySQL (default SQL course)', 'sql', 'sql', 1, [
  ['intro', 'Getting started with MySQL', ['Databases, tables and MySQL data types', 'Creating tables: AUTO_INCREMENT, PRIMARY KEY, ENGINE']],
  ['select', 'SELECT and filtering', ['SELECT, aliases, ORDER BY and LIMIT', 'WHERE, AND / OR, IN, BETWEEN and LIKE', 'NULL: IS NULL and IFNULL']],
  ['funcs', 'MySQL functions', ['String functions: CONCAT, UPPER, SUBSTRING', 'Date functions: YEAR, MONTH, DATEDIFF, DATE_FORMAT', 'IF, CASE and IFNULL']],
  ['agg', 'Aggregation', ['COUNT, SUM, AVG and GROUP BY', 'HAVING and GROUP_CONCAT']],
  ['join', 'Joins', ['INNER JOIN', 'LEFT JOIN and finding missing rows']],
  ['sub', 'Subqueries, CTEs and window functions', ['Subqueries: IN, EXISTS and scalar', 'WITH (CTE) in MySQL 8', 'Window functions: ROW_NUMBER and RANK']],
  ['dml', 'Changing data', ['INSERT, UPDATE and DELETE', 'ON DUPLICATE KEY UPDATE and REPLACE']],
  ['ddl', 'Table design', ['ALTER TABLE and constraints', 'Foreign keys and normalization']],
  ['index', 'Indexes', ['Indexes: CREATE INDEX and SHOW INDEX']],
  ['tx', 'Transactions and views', ['Transactions and views']],
]);
export const PGSQL = T('pgsql', 'PostgreSQL (differences from MySQL)', 'sql', 'sql', 1, [
  ['diff', 'Differences from MySQL', ['Identity, types and quoting: MySQL vs PostgreSQL', 'ILIKE, LIMIT/OFFSET and RETURNING', 'Dates and times: INTERVAL, date_trunc, to_char', 'Upsert: ON CONFLICT (instead of ON DUPLICATE KEY UPDATE)']],
  ['types', 'PostgreSQL-only types and tools', ['Arrays and JSONB', 'generate_series, DISTINCT ON and FILTER']],
  ['sql', 'CTEs and windows', ['CTEs and window functions in PostgreSQL']],
  ['idx', 'Indexes', ['Indexes and EXPLAIN in PostgreSQL']],
  ['tx', 'Transactions', ['Transactions: DDL is transactional too']],
  ['func', 'Functions', ['Functions in PL/pgSQL and SQL']],
]);
export const MINIMIND = T('minimind', 'MiniMind: train a small LLM from zero', 'notebook', 'nb', 1, [
  ['over', 'Overview', ['What MiniMind is', 'Repo map: every folder and script', 'Environment and the Quick Start order']],
  ['tok', 'Tokenizer', ['BPE with ByteLevel, and training one', 'Special tokens and the chat template']],
  ['model', 'Model structure', ['Config and the Dense model layout', 'RMSNorm and the SwiGLU feed-forward', 'RoPE, and YaRN for longer context', 'Attention: grouped-query heads and the KV cache', 'MoE: the router and the experts', 'Loss, the output head and the generation loop']],
  ['data', 'Data', ['Pretrain data and the PretrainDataset', 'SFT data and the loss mask', 'RL data: DPO pairs, RLAIF and agent RL', 'Data quality: sizes, cleaning and distillation data']],
  ['train', 'Training', ['The pretraining loop', 'Full SFT: from continuation to conversation', 'Shared utilities: LR schedule, checkpointing, DDP and logging', 'Evaluation: chat tests and benchmarks']],
  ['other', 'LoRA and distillation', ['LoRA from scratch', 'Merging LoRA and converting models', 'Distillation: a teacher writes the answers']],
  ['align', 'RL alignment', ['DPO: learning from better and worse', 'PPO: a critic learns alongside the actor', 'GRPO and CISPO: group comparison without a critic', 'Rollout engines: generating inside the training loop']],
  ['agent', 'Tools and agentic RL', ['Tool calling: data, format and mock tools', 'Adaptive thinking: one model, two modes', 'Agentic RL: rewards over a whole episode', 'eval_toolcall: measuring tool use']],
  ['serve', 'Inference and serving', ['CLI inference and the weight zoo', 'The OpenAI-compatible server', 'The web demo and API clients', 'Third-party engines: ollama, vllm, llama.cpp']],
  ['extra', 'Extras and the family', ['Beyond the main branch: dLM and linear attention', 'The family: MiniMind-V and MiniMind-O']],
]);
export const LEARNH = T('learnharness', 'LearnHarness: the learn-by-teaching method', 'chart', 'data', 1, [
  ['start', 'The loop', ['The idea: learn by teaching', 'Measure: the probe', 'Plan: the dependency map']],
  ['method', 'The method', ['Teach: predict, explain, check', 'Think out loud', 'Practice: varied problems on purpose']],
  ['graph', 'Knowledge graph', ['The persistent knowledge graph']],
  ['use', 'Using it', ['Using it on a computer', 'Bringing your own material', 'A phone-first study routine']],
]);
export const TEMPLATES = [SETUP, MYSQL, PGSQL, SQL, LINUX, GIT, PYDATA, DOCKER, RAG, MLOPS, LLM, OCR, K8S, DEVOPS, FREELANCE, LANGCHAIN, LANGGRAPH, LANGSMITH, MINIMIND, LEARNH];

// Course map (single source of truth from the plan), shown as notes in Overview > Plan.
export const COURSE_ORDER = ['Linux', 'SQL', 'Docker', 'mini-RAG', 'Deployment and MLOps', 'Build an LLM', 'Arabic OCR', 'Temporal or Kubernetes (optional)'];
export const COURSE_NOTES = [
  'SQL: take the PostgreSQL part only and skip MySQL, because mini-RAG uses Postgres.',
  'mini-RAG: follow it as the course does (starts with Mongo, moves to Postgres at episode 20). Do not make your own Postgres version.',
  'Docker: review only, no new Docker course unless you take the deep course.',
  'Linux: the terminal course is the single source. The tools episode in mini-RAG is setup only.',
  'ML, DL, GenAI and Docker are finished: light review on army days only.',
  'No new course before the previous one is finished.',
];
export const COURSES_IN_PROGRESS = [
  { name: 'SQL course', where: 'to confirm (episode or section)' },
  { name: 'Linux terminal course', where: 'to confirm (episode or section)' },
  { name: 'mini-RAG', where: 'to confirm (episode or section)' },
];

// Rotation: only the facts he gave. Dates after Dec 2 are entered by him in the app.
export const ROTATION_DEFAULT = { homeUntil: '2026-12-01', armyFrom: '2026-12-02', blocks: [] };
