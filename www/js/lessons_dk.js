// Docker lessons on the SIMULATED docker (DockerSim): command-level only, no real containers.
import { DockerSim } from './dockersim.js';
export function mkDockerSim() { return new DockerSim(); }
const L = (step, title, body, ex) => ({ step, engine: 'docker', title, body, ex: ex.map((e, i) => ({ id: step + '#' + (i + 1), ...e })) });
const S = (...c) => d => { for (const x of c) d.run(x); };
export const LESSONS_DK = [
  L('docker.review.2', 'Images, containers, volumes, networks', `An **image** is a read-only template. A **container** is a running (or stopped) instance. **Volumes** keep data outside the container. **Networks** let containers talk.

\`\`\`
docker pull alpine:3.20
docker images
docker run hello-world
docker ps -a
\`\`\``, [
    { why: "pull downloads the image to the local cache and docker images lists what is cached, proving the pull worked.", task: 'Pull the image **alpine:3.20** and list your images.', check: (d, l, o) => /^docker images/.test(l) && /alpine/.test(o), hint: 'docker pull alpine:3.20  then  docker images', sol: 'docker pull alpine:3.20\ndocker images' },
    { why: "hello-world runs and exits immediately; only docker ps -a shows stopped containers, so the -a flag is what reveals it.", task: 'Run **hello-world**, then list **all** containers (including stopped).', check: (d, l, o) => /^docker ps\s+-a/.test(l) && /hello-world/.test(o), hint: 'docker run hello-world  then  docker ps -a', sol: 'docker run hello-world\ndocker ps -a' },
    { why: "Volumes exist independently of containers: create makes a named volume and volume ls confirms it is there.", task: 'Create a volume named **data** and list volumes.', check: (d, l, o) => /^docker volume ls/.test(l) && /data/.test(o), hint: 'docker volume create data', sol: 'docker volume create data\ndocker volume ls' },
  ]),
  L('docker.d-run.1', 'run, exec, logs, ports, env', `**docker run -d --name web -p 8080:80 nginx** starts nginx in the background, publishes host port 8080 to container port 80. **-e KEY=value** sets env. **docker logs web**, **docker exec web env**, **docker stop web**, **docker rm web**.`, [
    { why: "-d detaches into the background, --name gives the container a handle, and -p 8080:80 maps host port 8080 to nginx's port 80.", task: 'Start **nginx** in the background named **web**, publishing host port **8080** to container port 80.', check: d => d.ct.some(c => c.name === 'web' && c.up && c.ports.includes('8080:80')), hint: 'docker run -d --name web -p 8080:80 nginx', sol: 'docker run -d --name web -p 8080:80 nginx' },
    { why: "docker logs reads what the container wrote to stdout/stderr, the standard way to see what a background container is doing.", task: 'Show the logs of the running container **web**.', setup: S('docker run -d --name web -p 8080:80 nginx'), check: (d, l, o) => /^docker logs/.test(l) && /nginx/.test(o), hint: 'docker logs web', sol: 'docker logs web' },
    { why: "-e sets an environment variable the postgres image requires, and docker exec db env runs env inside the container so you can verify it was set.", task: 'Start **postgres:16** named **db** with the env var **POSTGRES_PASSWORD=secret**, then print its env with exec.', check: (d, l, o) => /^docker exec/.test(l) && /POSTGRES_PASSWORD=secret/.test(o), hint: 'docker run -d --name db -e POSTGRES_PASSWORD=secret postgres:16  then  docker exec db env', sol: 'docker run -d --name db -e POSTGRES_PASSWORD=secret postgres:16\ndocker exec db env' },
    { why: "A host port can belong to only one container: 8080 is taken by web, so the fix is publishing the second nginx on the free port 8081.", task: 'DEBUG: a second container wants port 8080 but fails. Find out why and start it on port **8081** as **web2**.', setup: S('docker run -d --name web -p 8080:80 nginx'), check: d => d.ct.some(c => c.name === 'web2' && c.up && c.ports.includes('8081:80')), hint: 'The first container already uses 8080. Use -p 8081:80.', sol: 'docker run -d --name web2 -p 8081:80 nginx' },
    { why: "A running container cannot be removed: stop shuts it down first, then rm deletes it.", task: 'Stop and remove the container **web**.', setup: S('docker run -d --name web -p 8080:80 nginx'), check: d => !d.ct.some(c => c.name === 'web'), hint: 'docker stop web  then  docker rm web', sol: 'docker stop web\ndocker rm web' },
  ]),
  L('docker.review.3', 'Dockerfile essentials', `A **Dockerfile** lists build steps: **FROM** base image, **WORKDIR**, **COPY** files, **RUN** commands at build time, **CMD** the start command. Build with **docker build -t name .**

\`\`\`
FROM python:3.12-slim
WORKDIR /app
COPY . .
CMD ["python", "main.py"]
\`\`\`
In this lab create the file with: echo "FROM alpine:3.20" > Dockerfile (use >> to add lines).`, [
    { why: "FROM picks the base image, WORKDIR sets the working directory, CMD is the default command; docker build -t myapp tags the resulting image so you can run it by name.", task: 'Write a Dockerfile (FROM python:3.12-slim, WORKDIR /app, CMD) and build it as **myapp**.', check: (d, l) => /^docker build/.test(l) && 'myapp:latest' in d.imgs, hint: 'echo "FROM python:3.12-slim" > Dockerfile, echo "WORKDIR /app" >> Dockerfile, ..., docker build -t myapp .', sol: 'echo "FROM python:3.12-slim" > Dockerfile\necho "WORKDIR /app" >> Dockerfile\necho "CMD python main.py" >> Dockerfile\ndocker build -t myapp .' },
  ]),
  L('docker.d-net.2', 'User-defined networks and DNS', `Containers on the same **user-defined network** reach each other by name. Create one with **docker network create app-net**, then run with **--network app-net**.`, [
    { why: "Containers on the same user-defined network resolve each other by container name, so attaching web to app-net is what makes it reachable by the name web.", task: 'Create a network **app-net** and start nginx named **web** on it.', check: d => d.nets.includes('app-net') && d.ct.some(c => c.name === 'web' && c.net === 'app-net'), hint: 'docker network create app-net  then  docker run -d --name web --network app-net nginx', sol: 'docker network create app-net\ndocker run -d --name web --network app-net nginx' },
  ]),
  L('docker.d-vol.1', 'Volumes vs bind mounts', `A **named volume** (-v data:/var/lib/...) is managed by Docker and survives container removal. Use it for databases.`, [
    { why: "-v pgdata:/var/lib/postgresql/data mounts a named volume where postgres keeps its files, so the data survives even when the container is removed.", task: 'Run **postgres:16** named **db** with the volume **pgdata** mounted at /var/lib/postgresql/data and password env set.', check: d => d.ct.some(c => c.name === 'db' && c.vol.some(v => v.startsWith('pgdata:'))), hint: 'docker run -d --name db -e POSTGRES_PASSWORD=x -v pgdata:/var/lib/postgresql/data postgres:16', sol: 'docker run -d --name db -e POSTGRES_PASSWORD=x -v pgdata:/var/lib/postgresql/data postgres:16' },
  ]),
];
