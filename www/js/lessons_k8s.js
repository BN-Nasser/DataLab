// Kubernetes lessons on the SIMULATED cluster (KubeSim): kubectl-level only, no real cluster.
import { KubeSim } from './kubesim.js';
export function mkKubeSim() { return new KubeSim(); }
const L = (step, title, body, ex) => ({ step, engine: 'k8s', title, body, ex: ex.map((e, i) => ({ id: step + '#' + (i + 1), ...e })) });
const web = d => { d.run('kubectl create deployment web --image=nginx:1.27 --replicas=3'); };
export const LESSONS_K8S = [
  L('k8s.arch.2', 'kubectl and contexts', `**kubectl** talks to a cluster API. A **context** = cluster + user + namespace. Always check which context you are in before changing anything.

\`\`\`
kubectl config get-contexts
kubectl config use-context prod-eu
kubectl get nodes
\`\`\``, [
    { why: "kubectl config get-contexts lists every cluster login kubectl knows, so you can see which clusters you can talk to.", task: 'List your contexts.', check: (d, l) => /^kubectl config get-contexts/.test(l), hint: 'kubectl config get-contexts', sol: 'kubectl config get-contexts' },
    { why: "use-context switches the active cluster and current-context confirms it; every kubectl command that follows goes to prod-eu.", task: 'Switch to the context **prod-eu**, then show the current context.', check: (d, l, o) => /^kubectl config current-context/.test(l) && d.ctx === 'prod-eu', hint: 'kubectl config use-context prod-eu', sol: 'kubectl config use-context prod-eu\nkubectl config current-context' },
    { why: "Switching back and running get nodes shows the nodes of kind-lab, proving the context really controls which cluster answers.", task: 'Switch back to **kind-lab** and list the nodes.', setup: d => d.run('kubectl config use-context prod-eu'), check: (d, l, o) => /^kubectl get nodes/.test(l) && d.ctx === 'kind-lab', hint: 'use-context kind-lab, then get nodes', sol: 'kubectl config use-context kind-lab\nkubectl get nodes' },
  ]),
  L('k8s.pods.1', 'Pods and probes', `A **pod** is the smallest unit: one or more containers sharing network and storage. Probes (liveness, readiness) tell Kubernetes when to restart or send traffic.

\`\`\`
kubectl run hello --image=nginx:1.27
kubectl get pods
kubectl describe pod hello
kubectl logs hello
\`\`\``, [
    { why: "kubectl run creates a single pod from the image, and get pods shows it scheduled and running.", task: 'Run a pod named **hello** with image **nginx:1.27**, then list pods.', check: (d, l, o) => /^kubectl get po/.test(l) && /hello/.test(o) && /Running/.test(o), hint: 'kubectl run hello --image=nginx:1.27', sol: 'kubectl run hello --image=nginx:1.27\nkubectl get pods' },
    { why: "kubectl logs streams the pod's stdout, the first place to look when you want to know what a container did.", task: 'Show the logs of **hello**.', setup: d => d.run('kubectl run hello --image=nginx:1.27'), check: (d, l, o) => /^kubectl logs hello/.test(l) && /listening/.test(o), hint: 'kubectl logs hello', sol: 'kubectl logs hello' },
    { why: "kubectl delete pod removes it by name; with no controller behind it, the pod is gone for good.", task: 'Delete the pod **hello**.', setup: d => d.run('kubectl run hello --image=nginx:1.27'), check: (d, l) => /^kubectl delete pod hello/.test(l) && d.pods.length === 0, hint: 'kubectl delete pod hello', sol: 'kubectl delete pod hello' },
  ]),
  L('k8s.pods.2', 'Deployments and rollouts', `A **Deployment** keeps N identical pods running and does rolling updates. If an update goes bad, you roll back.

\`\`\`
kubectl create deployment web --image=nginx:1.27 --replicas=3
kubectl scale deployment web --replicas=5
kubectl set image deployment/web nginx=nginx:1.28
kubectl rollout status deployment/web
kubectl rollout undo deployment/web
\`\`\``, [
    { why: "A deployment owns a replica set, so asking for --replicas=3 makes Kubernetes create and keep three identical pods alive.", task: 'Create a deployment **web** with image **nginx:1.27** and **3** replicas, then list pods.', check: (d, l, o) => /^kubectl get po/.test(l) && (o.match(/web-/g) || []).length === 3, hint: '--replicas=3', sol: 'kubectl create deployment web --image=nginx:1.27 --replicas=3\nkubectl get pods' },
    { why: "kubectl scale changes the desired count; the deployment controller adds pods until five are running.", task: 'Scale **web** to **5** replicas.', setup: web, check: (d, l) => /^kubectl scale/.test(l) && d.dep.web.rep === 5 && d.pods.length === 5, hint: 'kubectl scale deployment web --replicas=5', sol: 'kubectl scale deployment web --replicas=5' },
    { why: "set image triggers a rolling update, and rollout status blocks until the new pods are healthy, so you see the update complete.", task: 'Update the image of **web** to **nginx:1.28** and check the rollout status.', setup: web, check: (d, l, o) => /^kubectl rollout status/.test(l) && d.dep.web.img === 'nginx:1.28' && /successfully/.test(o), hint: 'kubectl set image deployment/web nginx=nginx:1.28', sol: 'kubectl set image deployment/web nginx=nginx:1.28\nkubectl rollout status deployment/web' },
    { why: "rollout undo returns to the previous revision, the built-in escape hatch when a pushed image is broken.", task: 'Someone pushed **nginx:broken**. Roll **web** back to the previous image.', setup: d => { web(d); d.run('kubectl set image deployment/web nginx=nginx:broken'); }, check: (d, l) => /^kubectl rollout undo/.test(l) && d.dep.web.img === 'nginx:1.27', hint: 'kubectl rollout undo deployment/web', sol: 'kubectl rollout undo deployment/web' },
  ]),
  L('k8s.net.1', 'Services and DNS', `A **Service** gives pods one stable address. Types: **ClusterIP** (inside the cluster), **NodePort** (opens a port on each node), **LoadBalancer** (cloud). Inside the cluster you reach it by DNS name: \`web.default.svc\`.

\`\`\`
kubectl expose deployment web --port=80
kubectl get svc
\`\`\``, [
    { why: "expose creates a ClusterIP service with a stable virtual IP that load-balances across the deployment's pods; get svc lists it.", task: 'Expose deployment **web** on port **80**, then list services.', setup: web, check: (d, l, o) => /^kubectl get svc|^kubectl get service/.test(l) && /web\s+ClusterIP/.test(o), hint: 'kubectl expose deployment web --port=80', sol: 'kubectl expose deployment web --port=80\nkubectl get svc' },
    { why: "--type=NodePort additionally opens a port on every node, which makes the service reachable from outside the cluster.", task: 'Expose **web** as a **NodePort** service on port 80.', setup: web, check: (d, l) => /^kubectl expose/.test(l) && d.svc.web && d.svc.web.type === 'NodePort', hint: '--type=NodePort', sol: 'kubectl expose deployment web --port=80 --type=NodePort' },
  ]),
  L('k8s.cfg.1', 'ConfigMaps and Secrets', `**ConfigMaps** hold plain settings, **Secrets** hold sensitive values. Both are injected as env vars or files. Secrets are only base64-encoded by default, so protect access with RBAC.

\`\`\`
kubectl create configmap app-config --from-literal=MODE=prod
kubectl create secret generic db-pass --from-literal=PASSWORD=s3cret
\`\`\``, [
    { why: "--from-literal builds the ConfigMap entry directly from the command line, so MODE=prod becomes configuration pods can consume.", task: 'Create a ConfigMap **app-config** with **MODE=prod**.', check: (d, l) => /^kubectl create/.test(l) && d.cm['app-config'] && d.cm['app-config'].MODE === 'prod', hint: '--from-literal=MODE=prod', sol: 'kubectl create configmap app-config --from-literal=MODE=prod' },
    { why: "A generic secret stores the value base64-encoded and hidden from casual get output; that is why secrets, not ConfigMaps, hold passwords.", task: 'Create a generic secret **db-pass** with **PASSWORD=s3cret**, then list secrets.', check: (d, l, o) => /^kubectl get secret/.test(l) && /db-pass/.test(o), hint: 'kubectl create secret generic db-pass --from-literal=PASSWORD=s3cret', sol: 'kubectl create secret generic db-pass --from-literal=PASSWORD=s3cret\nkubectl get secrets' },
  ]),
  L('k8s.sched.2', 'HPA and autoscaling', `The **Horizontal Pod Autoscaler** adds or removes pods based on load (CPU by default). It needs resource requests and a metrics server.

\`\`\`
kubectl autoscale deployment web --min=2 --max=10
kubectl get hpa
\`\`\``, [
    { why: "kubectl autoscale creates a HorizontalPodAutoscaler that watches load and keeps the replica count between 2 and 10 on its own.", task: 'Autoscale **web** between **2** and **10** pods, then list the HPA.', setup: web, check: (d, l, o) => /^kubectl get hpa/.test(l) && /web/.test(o) && d.hpa.web.max === 10, hint: 'kubectl autoscale deployment web --min=2 --max=10', sol: 'kubectl autoscale deployment web --min=2 --max=10\nkubectl get hpa' },
  ]),
  L('k8s.ops.1', 'Helm and Kustomize', `**Helm** installs packaged apps (charts) with one command and keeps releases.

\`\`\`
helm repo add bitnami https://charts.bitnami.com/bitnami
helm install mynginx bitnami/nginx
helm list
\`\`\``, [
    { why: "helm install deploys the packaged chart as a named release, and helm list shows every release Helm manages in the cluster.", task: 'Install the chart **bitnami/nginx** as release **mynginx**, then list releases.', check: (d, l, o) => /^helm list/.test(l) && /mynginx/.test(o), hint: 'helm install mynginx bitnami/nginx', sol: 'helm install mynginx bitnami/nginx\nhelm list' },
    { why: "helm uninstall removes the release and everything the chart created, in one command.", task: 'Uninstall the release **mynginx**.', setup: d => d.run('helm install mynginx bitnami/nginx'), check: (d, l) => /^helm uninstall/.test(l) && !d.helm.mynginx, hint: 'helm uninstall mynginx', sol: 'helm uninstall mynginx' },
  ]),
  L('k8s.ops.2', 'Troubleshooting CrashLoopBackOff and Pending', `Debug order: **get** (status), **describe** (events), **logs** (app errors). CrashLoopBackOff = the app keeps crashing. ImagePullBackOff = wrong image name or no access.

\`\`\`
kubectl get pods
kubectl describe pod <name>
kubectl logs <name>
\`\`\``, [
    { why: "get pods shows the STATUS column, so CrashLoopBackOff or Pending is visible at a glance before any deep dive.", task: 'A pod **api** is failing. Find its status with **get pods**.', setup: d => d.run('kubectl run api --image=nginx:broken'), check: (d, l, o) => /^kubectl get po/.test(l) && /CrashLoopBackOff/.test(o), hint: 'kubectl get pods', sol: 'kubectl get pods' },
    { why: "logs shows what the container printed before dying, which usually names the actual error.", task: 'Read the **logs** of pod **api** to see the error.', setup: d => d.run('kubectl run api --image=nginx:broken'), check: (d, l, o) => /^kubectl logs api/.test(l) && /config missing/.test(o), hint: 'kubectl logs api', sol: 'kubectl logs api' },
    { why: "describe ends with the Events section: scheduler and kubelet messages like failed pulls or probe failures that logs alone cannot show.", task: 'Show the **events** for pod **api** (describe).', setup: d => d.run('kubectl run api --image=nginx:broken'), check: (d, l, o) => /^kubectl describe pod api/.test(l) && /BackOff/.test(o), hint: 'kubectl describe pod api', sol: 'kubectl describe pod api' },
    { why: "The pod was created with a bad image, so the fix is to delete it and recreate it with a working one; get pods then shows it Running.", task: 'Fix it: delete the failing pod **api** and run it again with image **nginx:1.27**. Then list pods.', setup: d => d.run('kubectl run api --image=nginx:broken'), check: (d, l, o) => /^kubectl get po/.test(l) && /api\s+1\/1\s+Running/.test(o), hint: 'kubectl delete pod api, then kubectl run api --image=nginx:1.27', sol: 'kubectl delete pod api\nkubectl run api --image=nginx:1.27\nkubectl get pods' },
  ]),
];
