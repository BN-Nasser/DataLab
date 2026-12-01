D = {}; G = {}
D['k8s.arch.1'] = """A Kubernetes cluster has a **control plane** (the brain) and **nodes** (the workers that run containers).

| Part | Role |
|---|---|
| API server | the front door; every command goes through it |
| etcd | the database that stores the cluster state |
| scheduler | picks a node for each new Pod |
| controllers | keep the real state equal to the wanted state |
| kubelet | on each node, starts the containers |

**What does this mean?** You declare what you want; the controllers keep making it true."""
G['k8s.arch.1'] = [dict(type='compare', left=dict(title='Control plane', lines=['API server','etcd','scheduler','controllers']), right=dict(title='Worker node', lines=['kubelet','container runtime','Pods']), caption='The control plane decides; nodes run the Pods.')]
D['k8s.arch.2'] = """`kubectl` is the command line for the API server. A **context** is a saved choice of cluster, user and namespace.

```
kubectl config get-contexts
kubectl config use-context dev
kubectl get pods -n web
kubectl describe pod NAME
```

**What does this mean?** Always check the current context before a destructive command, so you do not delete in production by mistake."""
D['k8s.pods.1'] = """A **Pod** is the smallest unit: one or more containers sharing a network address. **Probes** let Kubernetes check health.

| Probe | If it fails |
|---|---|
| liveness | restart the container |
| readiness | stop sending traffic to it |
| startup | wait longer before the other probes |

```
readinessProbe:
  httpGet: { path: /health, port: 8000 }
```

**What does this mean?** Readiness protects users from a Pod that is not ready; liveness fixes a stuck one."""
D['k8s.pods.2'] = """A **Deployment** keeps a number of identical Pods running and updates them safely.

```
kubectl create deployment web --image=nginx --replicas=3
kubectl set image deployment/web nginx=nginx:1.27
kubectl rollout status deployment/web
kubectl rollout undo deployment/web
```

**What does this mean?** A rollout replaces Pods gradually so the app stays up. `rollout undo` goes back to the previous version."""
G['k8s.pods.2'] = [dict(type='flow', nodes=['Deployment','ReplicaSet','Pod','Pod','Pod'], hl=[0], caption='A Deployment owns a ReplicaSet, which owns the Pods.')]
D['k8s.pods.3'] = """Other workload types.

| Kind | Use |
|---|---|
| StatefulSet | stable names and storage (databases) |
| DaemonSet | one Pod on every node (log agents) |
| Job | run once until it finishes |
| CronJob | a Job on a schedule |

**What does this mean?** Use a Deployment for stateless apps and pick another kind only when you need its guarantee."""
D['k8s.net.1'] = """Pods come and go, and their IPs change. A **Service** gives a stable address and balances traffic.

| Type | Reachable from |
|---|---|
| ClusterIP | inside the cluster (default) |
| NodePort | a port on every node |
| LoadBalancer | the internet, through a cloud balancer |

**What does this mean?** Inside the cluster use DNS: `web.default.svc.cluster.local`, or simply `web` in the same namespace."""
D['k8s.net.2'] = """An **Ingress** routes outside HTTP(S) traffic to Services by host and path. An Ingress controller (for example nginx) must be installed.

```
rules:
- host: app.example.com
  http:
    paths:
    - path: /api
      pathType: Prefix
      backend: { service: { name: api, port: { number: 80 } } }
```

**What does this mean?** One entry point, many services, plus TLS certificates in one place."""
D['k8s.net.3'] = """By default every Pod may talk to every Pod. A **NetworkPolicy** limits that.

**What does this mean?** Start with "deny all", then allow only what is needed, for example the web Pods may reach the database Pods on port 5432. It needs a network plugin that enforces policies."""
D['k8s.cfg.1'] = """Keep settings out of the image.

| Object | For |
|---|---|
| ConfigMap | normal settings |
| Secret | passwords and tokens |

**What does this mean?** Both can be passed as environment variables or mounted as files. Secrets are only base64-encoded by default, not encrypted, so limit who can read them."""
D['k8s.cfg.2'] = """Storage that outlives Pods.

| Object | Meaning |
|---|---|
| PersistentVolume (PV) | a piece of storage |
| PersistentVolumeClaim (PVC) | a request for storage by a Pod |
| StorageClass | how new storage is created |

**What does this mean?** A Pod asks with a PVC; the StorageClass creates a PV that fits. The data stays when the Pod is deleted."""
D['k8s.sched.1'] = """Control where and how Pods run.

| Setting | Meaning |
|---|---|
| requests | what the scheduler reserves |
| limits | the most the container may use |
| taints | a node refuses Pods unless they tolerate it |
| affinity | prefer or require certain nodes or Pods |

**What does this mean?** Requests decide placement; limits stop overuse. Going over the memory limit kills the container (OOMKilled)."""
D['k8s.sched.2'] = """The **Horizontal Pod Autoscaler** changes the number of replicas by load.

```
kubectl autoscale deployment web --cpu-percent=70 --min=2 --max=10
```

**What does this mean?** If average CPU is above 70 percent, add Pods up to 10; when it drops, remove them down to 2. It needs CPU requests set and a metrics server."""
D['k8s.sec.1'] = """**RBAC** decides who may do what.

| Object | Role |
|---|---|
| Role / ClusterRole | a list of allowed actions |
| RoleBinding / ClusterRoleBinding | gives that list to a user or service account |

**What does this mean?** Give the least access needed, per namespace when possible. Check with `kubectl auth can-i delete pods`."""
D['k8s.sec.2'] = """Pod security limits what a container may do: run as non-root, no privileged mode, read-only filesystem, drop capabilities, no host network.

**What does this mean?** The Pod Security Standards (privileged, baseline, restricted) are enforced per namespace. Aim for *restricted* for normal apps."""
D['k8s.ops.1'] = """Two ways to manage many YAML files.

| Tool | Idea |
|---|---|
| **Helm** | templates plus values; installs a packaged "chart" |
| **Kustomize** | patches plain YAML for each environment |

```
helm install web ./chart -f values-prod.yaml
kubectl apply -k overlays/prod
```

**What does this mean?** Same app, different settings for dev and prod, without copying files."""
D['k8s.ops.2'] = """Two common problems.

| Status | Usual causes | First command |
|---|---|---|
| CrashLoopBackOff | app crashes, bad command, missing config | `kubectl logs POD --previous` |
| Pending | not enough CPU or memory, no node matches, PVC unbound | `kubectl describe pod POD` |

**What does this mean?** `describe` shows Events at the bottom, which usually name the reason."""
D['k8s.ops.3'] = """**GitOps** means Git is the source of truth for the cluster. A tool such as Argo CD or Flux watches the repository and applies changes.

**What does this mean?** To deploy you merge a pull request. Rolling back is a `git revert`, and the history shows who changed what."""
