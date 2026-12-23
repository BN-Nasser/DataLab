// Simulator challenge sets for the Lab (SIMULATED, not real git/docker/kubernetes).
// Challenges are sequential: each builds on the state the previous ones left behind.
import { GitSim } from './gitsim.js';
import { DockerSim } from './dockersim.js';
import { KubeSim } from './kubesim.js';

export const GIT_CH = [
  { id: 'g1', title: 'Start a repository', task: 'Turn the empty ~/proj folder into a git repository.', hint: 'git init', sol: 'git init', check: s => !!s.inited },
  { id: 'g2', title: 'First file', task: 'Create a file called app.py with any content.', hint: 'echo "print(1)" > app.py', sol: 'echo "print(1)" > app.py', check: s => 'app.py' in s.wt },
  { id: 'g3', title: 'Stage it', task: 'Stage app.py so it is ready to be committed.', hint: 'git add file', sol: 'git add app.py', check: s => s.idx['app.py'] !== undefined },
  { id: 'g4', title: 'First commit', task: 'Commit the staged file with a message.', hint: 'git commit -m "message"', sol: 'git commit -m "initial commit"', check: s => !!s.headId() },
  { id: 'g5', title: 'A feature branch', task: 'Create a new branch called feature.', hint: 'git branch name', sol: 'git branch feature', check: s => 'feature' in s.br },
  { id: 'g6', title: 'Switch to it', task: 'Move onto the feature branch.', hint: 'git switch feature', sol: 'git switch feature', check: s => s.cur() === 'feature' },
  { id: 'g7', title: 'Commit on the branch', task: 'Add a second line to app.py, stage it and commit it, all on feature.', hint: 'echo "..." >> app.py, then add, then commit', sol: 'echo "print(2)" >> app.py\ngit add app.py\ngit commit -m "feature work"', check: s => s.br['feature'] && s.br['feature'] !== s.br['main'] },
  { id: 'g8', title: 'Merge back', task: 'Switch back to main and merge feature into it.', hint: 'git switch main, then git merge feature', sol: 'git switch main\ngit merge feature', check: s => s.cur() === 'main' && s.br['main'] && s.br['main'] === s.br['feature'] },
  { id: 'g9', title: 'Tag the release', task: 'Tag the current commit as v1.0.', hint: 'git tag v1.0', sol: 'git tag v1.0', check: s => !!s.tags['v1.0'] && s.tags['v1.0'] === s.headId() },
  { id: 'g10', title: 'Stash a change', task: 'Add a third line to app.py, then stash the uncommitted change away.', hint: 'echo "..." >> app.py, then git stash', sol: 'echo "print(3)" >> app.py\ngit stash', check: s => s.stash.length > 0 && !s.dirty() },
  { id: 'g11', title: 'Bring it back', task: 'Pop the stash so the change is back in the working tree.', hint: 'git stash pop', sol: 'git stash pop', check: s => s.stash.length === 0 && s.dirty() },
  { id: 'g12', title: 'Share it', task: 'Add a remote called origin, then push main with upstream tracking.', hint: 'git remote add origin url, then git push -u origin main', sol: 'git remote add origin https://example.com/proj.git\ngit push -u origin main', check: s => s.upstream['main'] === 'origin/main' },
];

export const DK_CH = [
  { id: 'd1', title: 'Pull an image', task: 'Download the nginx image.', hint: 'docker pull nginx', sol: 'docker pull nginx', check: s => 'nginx:latest' in s.imgs },
  { id: 'd2', title: 'Run a web server', task: 'Run nginx detached as a container named web, publishing host port 8080 to container port 80.', hint: 'docker run -d --name web -p 8080:80 nginx', sol: 'docker run -d --name web -p 8080:80 nginx', check: s => s.ct.some(c => c.name === 'web' && c.up && c.ports.includes('8080:80')) },
  { id: 'd3', title: 'List running containers', task: 'Show only the running containers and confirm web is up.', hint: 'docker ps', sol: 'docker ps', check: (s, last, out) => /^docker\s+ps\b/.test(last) && /web/.test(out) && /Up/.test(out) },
  { id: 'd4', title: 'Read its logs', task: 'Print the logs of the web container.', hint: 'docker logs web', sol: 'docker logs web', check: (s, last, out) => /^docker\s+logs\b/.test(last) && /ready|started/i.test(out) },
  { id: 'd5', title: 'A volume for data', task: 'Create a volume called pgdata.', hint: 'docker volume create pgdata', sol: 'docker volume create pgdata', check: s => s.vols.includes('pgdata') },
  { id: 'd6', title: 'A database container', task: 'Run postgres:16 detached as db, with POSTGRES_PASSWORD set and pgdata mounted at /var/lib/postgresql/data.', hint: 'docker run -d --name db -e POSTGRES_PASSWORD=... -v pgdata:/var/lib/postgresql/data postgres:16', sol: 'docker run -d --name db -e POSTGRES_PASSWORD=secret -v pgdata:/var/lib/postgresql/data postgres:16', check: s => s.ct.some(c => c.name === 'db' && c.up && c.env.POSTGRES_PASSWORD && c.vol.length) },
  { id: 'd7', title: 'Stop the web server', task: 'Stop the web container without removing it.', hint: 'docker stop web', sol: 'docker stop web', check: s => s.ct.some(c => c.name === 'web' && !c.up) },
  { id: 'd8', title: 'Start it again', task: 'Start the stopped web container.', hint: 'docker start web', sol: 'docker start web', check: s => s.ct.some(c => c.name === 'web' && c.up) },
  { id: 'd9', title: 'Build your own image', task: 'Write a Dockerfile that starts FROM python:3.12-slim, then build it tagged as myapp.', hint: 'echo "FROM python:3.12-slim" > Dockerfile, then docker build -t myapp .', sol: 'echo "FROM python:3.12-slim" > Dockerfile\ndocker build -t myapp .', check: s => 'myapp:latest' in s.imgs },
  { id: 'd10', title: 'Clean up', task: 'Stop the db container, then remove it.', hint: 'docker stop db, then docker rm db', sol: 'docker stop db\ndocker rm db', check: (s, last) => /^docker\s+rm\s+db\b/.test(last) && !s.ct.some(c => c.name === 'db') },
];

export const K8S_CH = [
  { id: 'k1', title: 'See the cluster', task: 'List the nodes and confirm the control plane is Ready.', hint: 'kubectl get nodes', sol: 'kubectl get nodes', check: (s, last, out) => /get\s+nodes?/.test(last) && /Ready/.test(out) },
  { id: 'k2', title: 'Deploy a web app', task: 'Create a deployment called web using the nginx image with 2 replicas.', hint: 'kubectl create deployment web --image=nginx --replicas=2', sol: 'kubectl create deployment web --image=nginx --replicas=2', check: s => s.dep['web'] && s.dep['web'].rep === 2 && s.pods.filter(p => p.dep === 'web').length === 2 },
  { id: 'k3', title: 'Scale it', task: 'Scale the web deployment to 3 replicas.', hint: 'kubectl scale deployment web --replicas=3', sol: 'kubectl scale deployment web --replicas=3', check: s => s.dep['web'] && s.dep['web'].rep === 3 && s.pods.filter(p => p.dep === 'web').length === 3 },
  { id: 'k4', title: 'Expose it', task: 'Expose the web deployment on port 80 as a NodePort service.', hint: 'kubectl expose deployment web --port=80 --type=NodePort', sol: 'kubectl expose deployment web --port=80 --type=NodePort', check: s => s.svc['web'] && s.svc['web'].type === 'NodePort' },
  { id: 'k5', title: 'Watch the pods', task: 'List the pods and confirm the web pods are Running.', hint: 'kubectl get pods', sol: 'kubectl get pods', check: (s, last, out) => /get\s+(pods|po)\b/.test(last) && /web-/.test(out) && /Running/.test(out) },
  { id: 'k6', title: 'Roll out a new version', task: 'Update the web deployment to the image nginx:1.27.', hint: 'kubectl set image deployment/web nginx=nginx:1.27', sol: 'kubectl set image deployment/web nginx=nginx:1.27', check: s => s.dep['web'] && s.dep['web'].img === 'nginx:1.27' },
  { id: 'k7', title: 'Check the rollout', task: 'Ask for the rollout status of the web deployment.', hint: 'kubectl rollout status deployment/web', sol: 'kubectl rollout status deployment/web', check: (s, last, out) => /rollout\s+status/.test(last) && /successfully rolled out/.test(out) },
  { id: 'k8', title: 'Roll back', task: 'Undo the last rollout so web is back on the previous image.', hint: 'kubectl rollout undo deployment/web', sol: 'kubectl rollout undo deployment/web', check: s => s.dep['web'] && s.dep['web'].img === 'nginx' && (s.rev['web'] || 0) >= 3 },
  { id: 'k9', title: 'Store config', task: 'Create a configmap called app-config with the key mode=prod.', hint: 'kubectl create configmap app-config --from-literal=mode=prod', sol: 'kubectl create configmap app-config --from-literal=mode=prod', check: s => s.cm['app-config'] && s.cm['app-config'].mode === 'prod' },
  { id: 'k10', title: 'Tear it down', task: 'Delete the web deployment (its pods go with it).', hint: 'kubectl delete deployment web', sol: 'kubectl delete deployment web', check: (s, last) => /delete\s+deployment/.test(last) && !s.dep['web'] && !s.pods.some(p => p.dep === 'web') },
];

export const SIM_KINDS = {
  git: { label: 'Git', mk: () => new GitSim(), CH: GIT_CH, note: 'SIMULATED git: a repo model in memory (branches, merge with conflicts, stash, tags, a fake remote). Nothing leaves the app.' },
  dk: { label: 'Docker', mk: () => new DockerSim(), CH: DK_CH, note: 'SIMULATED Docker: images, containers, volumes, networks and a tiny Dockerfile build. No real containers run.' },
  k8s: { label: 'Kubernetes', mk: () => new KubeSim(), CH: K8S_CH, note: 'SIMULATED Kubernetes: a one-node cluster model (pods, deployments, services, rollouts, configmaps, a tiny helm). No real cluster.' },
};
