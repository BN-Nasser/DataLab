// DevOps config lessons: you WRITE a config file (CI workflow, Terraform, Ansible, Dockerfile) and a checker validates its structure.
// CHECKED BY PATTERN (not run): nothing is executed, no real pipeline or cloud is touched.
const L = (step, title, body, ex) => ({ step, engine: 'cfg', title, body, ex: ex.map((e, i) => ({ id: step + '#' + (i + 1), ...e })) });
const need = (t, list) => { for (const [re, msg] of list) if (!re.test(t)) return msg; return null; };
export const LESSONS_CFG = [
  L('devops.ci.1', 'CI pipelines', `A **CI pipeline** runs on every push: check out the code, install, test. On GitHub it is a YAML file in \`.github/workflows/\`.

\`\`\`yaml
name: ci
on: [push]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - run: pytest
\`\`\``, [
    { task: 'Write a GitHub Actions workflow named **ci** that runs **on push**, has a job **test** on **ubuntu-latest**, checks out the code with **actions/checkout@v4** and runs **pytest**.', lang: 'yaml', starter: 'name: ci\n', test: t => need(t, [[/^name:\s*ci\s*$/m, 'Add  name: ci'], [/^on:\s*(\[?\s*push|\n\s+push)/m, 'Add the trigger: on: [push]'], [/^jobs:\s*$/m, 'Add a jobs: section'], [/^\s+test:\s*$/m, 'Add a job called test'], [/runs-on:\s*ubuntu-latest/, 'Add runs-on: ubuntu-latest'], [/uses:\s*actions\/checkout@v4/, 'Add a step: - uses: actions/checkout@v4'], [/run:\s*pytest/, 'Add a step: - run: pytest']]), hint: 'Indent with spaces (2 per level). Steps start with "- ".', solution: 'name: ci\non: [push]\njobs:\n  test:\n    runs-on: ubuntu-latest\n    steps:\n      - uses: actions/checkout@v4\n      - run: pytest\n' },
    { task: 'Extend it: add a **matrix** of Python versions **3.11** and **3.12** (strategy: matrix: python: [...]) to the job.', lang: 'yaml', starter: 'name: ci\non: [push]\njobs:\n  test:\n    runs-on: ubuntu-latest\n    steps:\n      - uses: actions/checkout@v4\n      - run: pytest\n', test: t => need(t, [[/strategy:/, 'Add strategy: under the job'], [/matrix:/, 'Add matrix: under strategy'], [/3\.11/, 'Include 3.11'], [/3\.12/, 'Include 3.12']]), hint: 'strategy:\n  matrix:\n    python: ["3.11", "3.12"]', solution: 'name: ci\non: [push]\njobs:\n  test:\n    runs-on: ubuntu-latest\n    strategy:\n      matrix:\n        python: ["3.11", "3.12"]\n    steps:\n      - uses: actions/checkout@v4\n      - run: pytest\n' },
  ]),
  L('devops.iac.1', 'Terraform concepts', `**Infrastructure as code**: you describe servers, buckets, networks in files; Terraform makes reality match. Core words: **provider**, **resource**, **variable**, **plan**, **apply**.

\`\`\`hcl
resource "aws_s3_bucket" "data" {
  bucket = "my-data-bucket"
}
\`\`\``, [
    { task: 'Write a Terraform **resource** of type **aws_s3_bucket** named **logs** with **bucket = "my-logs-bucket"**.', lang: 'hcl', test: t => need(t, [[/resource\s+"aws_s3_bucket"\s+"logs"\s*\{/, 'Start with: resource "aws_s3_bucket" "logs" {'], [/bucket\s*=\s*"my-logs-bucket"/, 'Add: bucket = "my-logs-bucket"'], [/\}\s*$/, 'Close the block with }']]), hint: 'resource "TYPE" "NAME" { ... }', solution: 'resource "aws_s3_bucket" "logs" {\n  bucket = "my-logs-bucket"\n}\n' },
    { task: 'Add a **variable** named **region** with **type = string** and **default = "eu-central-1"**.', lang: 'hcl', test: t => need(t, [[/variable\s+"region"\s*\{/, 'Start with: variable "region" {'], [/type\s*=\s*string/, 'Add: type = string'], [/default\s*=\s*"eu-central-1"/, 'Add: default = "eu-central-1"']]), hint: 'variable "region" { type = string  default = "..." }', solution: 'variable "region" {\n  type    = string\n  default = "eu-central-1"\n}\n' },
  ]),
  L('devops.iac.2', 'Ansible concepts', `**Ansible** configures machines over SSH using YAML **playbooks**. It is **idempotent**: running it twice changes nothing the second time.

\`\`\`yaml
- hosts: web
  tasks:
    - name: Install nginx
      apt:
        name: nginx
        state: present
\`\`\``, [
    { task: 'Write a playbook for **hosts: web** with a task named **Install nginx** using the **apt** module, **name: nginx**, **state: present**.', lang: 'yaml', test: t => need(t, [[/hosts:\s*web/, 'Add: hosts: web'], [/tasks:/, 'Add a tasks: list'], [/-\s*name:\s*Install nginx/, 'Add a task: - name: Install nginx'], [/apt:/, 'Use the apt module'], [/name:\s*nginx/, 'Add name: nginx'], [/state:\s*present/, 'Add state: present']]), hint: 'The task list items start with "- name:".', solution: '- hosts: web\n  tasks:\n    - name: Install nginx\n      apt:\n        name: nginx\n        state: present\n' },
  ]),
  L('devops.sec.2', 'Secrets management', `Never commit passwords or tokens. Keep them in a secret store or CI secrets and read them as environment variables. In GitHub Actions: \`\${{ secrets.NAME }}\`.`, [
    { task: 'In a workflow step named **deploy**, pass the secret **API_TOKEN** to the command as an env var **API_TOKEN** (use the secrets context), running **./deploy.sh**.', lang: 'yaml', test: t => need(t, [[/-\s*name:\s*deploy/, 'Add a step: - name: deploy'], [/env:/, 'Add an env: block'], [/API_TOKEN:\s*\$\{\{\s*secrets\.API_TOKEN\s*\}\}/, 'Set API_TOKEN: ${{ secrets.API_TOKEN }}'], [/run:\s*\.\/deploy\.sh/, 'Add run: ./deploy.sh']]), hint: 'env:\n  API_TOKEN: ${{ secrets.API_TOKEN }}', solution: '- name: deploy\n  env:\n    API_TOKEN: ${{ secrets.API_TOKEN }}\n  run: ./deploy.sh\n' },
    { task: 'A teammate wrote **password = "hunter2"** in code. Write the one **.gitignore** line that keeps a local **.env** file out of Git.', lang: 'text', test: t => /^\.env\s*$/m.test(t) ? null : 'Add a line with exactly:  .env', hint: 'Just: .env', solution: '.env\n' },
  ]),
  L('devops.sec.1', 'Dependency and image scanning', `Scanners find known-vulnerable packages and images (for example **pip-audit**, **npm audit**, **trivy**). Run them in CI so a vulnerable dependency fails the build.`, [
    { task: 'Add a CI step named **audit** that runs **pip-audit**.', lang: 'yaml', test: t => need(t, [[/-\s*name:\s*audit/, 'Add: - name: audit'], [/run:\s*pip-audit/, 'Add: run: pip-audit']]), hint: '- name: audit\n  run: pip-audit', solution: '- name: audit\n  run: pip-audit\n' },
  ]),
];
