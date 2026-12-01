D = {}; G = {}
D['devops.culture.1'] = """DevOps joins development and operations so software is built, released and run by one shared process.

Software life cycle: plan, code, build, test, release, deploy, operate, monitor, and back to plan.

**What does this mean?** Small, frequent, automated changes are safer than rare big ones. Everybody owns quality."""
G['devops.culture.1'] = [dict(type='flow', nodes=['Plan','Code','Build','Test','Release','Deploy','Monitor'], hl=[], caption='A loop: monitoring feeds the next plan.')]
D['devops.culture.2'] = """Most DevOps problems are Linux and network problems.

- Processes, files, permissions, logs (`journalctl`, `ps`).
- DNS, ports, firewalls, TLS (`dig`, `ss`, `curl -v`).

**What does this mean?** When a deployment fails, ask: is the process running, is the port open, can it resolve the name, is the file readable?"""
D['devops.ci.1'] = """**Continuous Integration** builds and tests every change automatically.

Typical pipeline: checkout, install, lint, test, build, publish artifact.

**What does this mean?** A red pipeline blocks a bad change before it reaches users. Keep the pipeline fast (minutes) and reliable."""
G['devops.ci.1'] = [dict(type='flow', nodes=['Push','Lint','Test','Build','Artifact'], hl=[2], caption='Each stage must pass before the next starts.')]
D['devops.ci.2'] = """Ways to release safely.

| Strategy | How | Rollback |
|---|---|---|
| Rolling | replace instances one by one | redeploy old version |
| Blue-green | two environments, switch traffic | switch back |
| Canary | send a small share of traffic to the new version first | send it back to 0 |

**What does this mean?** Canary limits the damage of a bad release to a few users."""
D['devops.iac.1'] = """**Infrastructure as Code** describes servers and networks in files. Terraform is a common tool.

```
terraform init
terraform plan     # shows what would change
terraform apply    # makes the change
```

**What does this mean?** The **state** file records what exists. Always read the plan before apply."""
D['devops.iac.2'] = """Ansible configures machines over SSH using YAML **playbooks**. It needs no agent on the server.

```
- hosts: web
  tasks:
    - name: install nginx
      apt: { name: nginx, state: present }
```

**What does this mean?** Tasks are **idempotent**: running the playbook twice gives the same result."""
D['devops.cloud.1'] = """The four basics of any cloud.

| Area | Example |
|---|---|
| Compute | virtual machines, containers, functions |
| Storage | object storage, disks, databases |
| Networking | virtual networks, load balancers, DNS |
| IAM | who may do what |

**What does this mean?** Give each user and service only the permissions it needs."""
D['devops.cloud.2'] = """A **region** is a geographic area. An **availability zone** (AZ) is a separate data centre inside a region.

**What does this mean?** Spread your app across at least two AZs so one failure does not stop it. Choose a region close to your users and check the data rules of your country."""
D['devops.mon.1'] = """Three kinds of signals.

| Signal | Answers |
|---|---|
| Metrics | how much, how fast (numbers over time) |
| Logs | what happened (events) |
| Traces | where the time went across services |

**What does this mean?** Metrics tell you something is wrong, traces show where, logs explain why."""
D['devops.mon.2'] = """Measure reliability.

| Term | Meaning |
|---|---|
| SLI | the measurement (percent of requests under 300 ms) |
| SLO | the target (99.9 percent) |
| Error budget | how much failure is allowed (0.1 percent) |

**What does this mean?** While budget remains, ship features; when it is used up, focus on reliability."""
D['devops.mon.3'] = """When something breaks.

1. Detect and tell the team.
2. Reduce the damage first (roll back, switch off the feature).
3. Find the cause.
4. Write a **blameless** post-mortem: timeline, cause, fixes.

**What does this mean?** Fix the system, not the person. Fixing quickly comes before understanding fully."""
D['devops.sec.1'] = """Scan what you ship: dependencies (`pip-audit`, `npm audit`, Dependabot) and container images (`trivy`).

**What does this mean?** Run the scans in CI and fail the build on serious findings. Update regularly."""
D['devops.sec.2'] = """Secrets are passwords, tokens and keys.

- Never in Git or images.
- Keep them in a secrets manager or the CI secret store.
- Rotate them and give each its own limited access.

**What does this mean?** If a secret was ever committed, treat it as leaked and replace it, even after deleting the commit."""
