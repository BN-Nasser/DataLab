D = {}; G = {}
D['docker.review.1'] = """A **container** shares the host's kernel and isolates a process. A **virtual machine** runs a whole guest operating system on virtual hardware.

| | Container | Virtual machine |
|---|---|---|
| Starts in | seconds | minutes |
| Size | megabytes | gigabytes |
| Isolation | process level (kernel shared) | full OS |

**What does this mean?** Containers are lighter and faster; VMs isolate more strongly. Containers on Linux hosts use Linux kernel features."""
G['docker.review.1'] = [dict(type='compare', left=dict(title='Container', lines=['App + libraries','Container engine','Host OS (shared kernel)','Hardware']), right=dict(title='Virtual machine', lines=['App + libraries','Guest OS (full)','Hypervisor','Hardware']), caption='A VM carries its own OS; a container shares the host kernel.')]
D['docker.review.2'] = """Four building blocks:

| Object | What it is |
|---|---|
| **Image** | read-only template: your app plus what it needs |
| **Container** | a running instance of an image |
| **Volume** | storage that outlives a container |
| **Network** | how containers talk to each other |

```
docker run -d --name web -p 8080:80 nginx
docker ps
```

**What does this mean?** `-p 8080:80` publishes the container's port 80 on port 8080 of your machine."""
D['docker.review.3'] = """A **Dockerfile** is the recipe for an image.

```
FROM python:3.12-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install -r requirements.txt
COPY . .
CMD ["python", "app.py"]
```

**What does this mean?** `FROM` picks the base, `COPY` adds files, `RUN` executes while building, `CMD` is the command when the container starts. Build with `docker build -t myapp .`."""
D['docker.review.4'] = """**Compose** describes several containers in one file.

```
services:
  web:
    build: .
    ports: ["8000:8000"]
  db:
    image: postgres:16
    environment:
      POSTGRES_PASSWORD: example
```

**What does this mean?** `docker compose up -d` starts both; `docker compose down` stops them. Services reach each other by name (`db`)."""
D['docker.d-arch.1'] = """When you type `docker run`, several programs cooperate.

| Part | Role |
|---|---|
| `docker` CLI | the client you type into |
| `dockerd` | the daemon: builds images, manages containers |
| `containerd` | manages the container lifecycle |
| `runc` | the low-level tool that actually creates the container process |

**What does this mean?** The CLI sends your request to the daemon, which passes it down to containerd and finally runc."""
G['docker.d-arch.1'] = [dict(type='flow', nodes=['docker CLI','dockerd','containerd','runc','container'], hl=[4], caption='A request travels down to the process that becomes the container.')]
D['docker.d-arch.2'] = """Two Linux kernel features create a container.

| Feature | Gives |
|---|---|
| **Namespaces** | isolation: the process sees its own processes, network, hostname and filesystem |
| **cgroups** | limits: how much CPU and memory it may use |

**What does this mean?** A container is just a normal process that the kernel has told "you only see this much, and you may use this much"."""
D['docker.d-images.1'] = """An image is built in **layers**. Each Dockerfile instruction adds one read-only layer.

**What does this mean?** Docker caches layers. If an instruction and everything before it are unchanged, the cached layer is reused and the build is fast. When one layer changes, every layer after it is rebuilt. Order matters: put things that change rarely first (installing dependencies), things that change often last (your code)."""
G['docker.d-images.1'] = [dict(type='stack', layers=['COPY . .   (changes often)','RUN pip install   (changes rarely)','COPY requirements.txt','FROM python:3.12-slim'], hl=[0], caption='Top layer is rebuilt on every code change; the layers below come from cache.')]
D['docker.d-images.2'] = """A **registry** stores images. Docker Hub is the default. GitHub Container Registry (`ghcr.io`) keeps images beside your code. Companies run **private** registries.

```
docker pull nginx
docker tag myapp ghcr.io/user/myapp:1.0
docker push ghcr.io/user/myapp:1.0
```

**What does this mean?** The image name has the form `registry/owner/name:tag`. Private ones need `docker login`."""
D['docker.d-images.3'] = """A **tag** (`nginx:1.27`) is a label that can move to a new image. A **digest** (`nginx@sha256:...`) is a fingerprint that never changes.

**What does this mean?** `latest` is just a tag and may change under you. For production use a fixed version tag or the digest so you get exactly the same image every time."""
D['docker.d-run.1'] = """The commands you use every day.

| Command | Does |
|---|---|
| `docker run -d --name web -p 8080:80 nginx` | start in the background, publish a port |
| `docker run -e KEY=value ...` | set an environment variable |
| `docker exec -it web sh` | open a shell inside a running container |
| `docker logs -f web` | follow the output |
| `docker stop web` / `docker rm web` | stop / delete |

**What does this mean?** `-d` detached, `-it` interactive terminal, `-p host:container`."""
D['docker.d-run.2'] = """Keep containers healthy and fair.

```
docker run -d --restart unless-stopped --memory 256m --cpus 0.5 myapp
```

| Policy | Restarts |
|---|---|
| `no` | never |
| `on-failure` | when it exits with an error |
| `unless-stopped` | always, except when you stopped it |

**What does this mean?** Limits stop one container from using all the memory of the machine."""
D['docker.d-run.3'] = """A **healthcheck** tells Docker how to test that the app really works.

```
HEALTHCHECK --interval=30s --timeout=3s CMD curl -f http://localhost:8000/health || exit 1
```

**What does this mean?** `docker ps` then shows *healthy* or *unhealthy*. A process can be running yet broken; the healthcheck finds that."""
D['docker.d-file.1'] = """The main Dockerfile instructions.

| Instruction | Purpose |
|---|---|
| `FROM` | base image |
| `WORKDIR` | set the working folder |
| `COPY` / `ADD` | copy files in |
| `RUN` | run a command while building |
| `ENV` | set an environment variable |
| `EXPOSE` | document the port |
| `CMD` / `ENTRYPOINT` | what runs at start |

**What does this mean?** Prefer `COPY` over `ADD`. `EXPOSE` documents but does not publish; `-p` publishes."""
D['docker.d-file.2'] = """Both define what runs at start.

| | Role | Overridden by |
|---|---|---|
| `ENTRYPOINT` | the fixed program | `--entrypoint` only |
| `CMD` | default arguments | anything after the image name |

```
ENTRYPOINT ["python", "app.py"]
CMD ["--port", "8000"]
```

**What does this mean?** `docker run myapp --port 9000` replaces only CMD, so it runs `python app.py --port 9000`. Use exec form (a JSON list) so signals reach your program."""
D['docker.d-file.3'] = """A **multi-stage build** compiles in one stage and copies only the result into a small final image.

```
FROM python:3.12 AS build
RUN pip wheel -r requirements.txt -w /wheels

FROM python:3.12-slim
COPY --from=build /wheels /wheels
RUN pip install --no-index --find-links=/wheels /wheels/*
```

**What does this mean?** Build tools stay in the first stage and never reach the final image, which is smaller and has fewer security risks."""
D['docker.d-file.4'] = """`.dockerignore` lists files that must not be sent to the build: `.git`, `node_modules`, `.env`, local data.

**What does this mean?** The build is faster, the image is smaller, and secrets do not leak into layers."""
D['docker.d-file.5'] = """Containers run as **root** by default. Create and use a normal user.

```
RUN useradd -m app
USER app
```

**What does this mean?** If the app is attacked, the attacker has fewer rights. Make sure the user can read the files it needs."""
D['docker.d-opt.1'] = """Smaller images download faster and have fewer vulnerabilities.

| Base | Size | Note |
|---|---|---|
| full (`python:3.12`) | large | everything included |
| `slim` | smaller | Debian without extras |
| `alpine` | smallest common | uses musl; some packages need care |
| distroless | minimal | no shell, harder to debug |

**What does this mean?** Start with `slim`; move to alpine or distroless when you understand the trade-offs."""
D['docker.d-opt.2'] = """Put instructions in order from least to most often changed. Copy `requirements.txt` and install dependencies **before** copying the source code.

**What does this mean?** Editing one source file then only rebuilds the last layers; the slow dependency layer stays cached."""
D['docker.d-opt.3'] = """**BuildKit** is Docker's modern builder: parallel steps, better caching, build secrets and cache mounts.

```
docker buildx build -t myapp .
RUN --mount=type=cache,target=/root/.cache/pip pip install -r requirements.txt
```

**What does this mean?** The pip cache is kept between builds without ending up in the image."""
D['docker.d-vol.1'] = """Container storage is deleted with the container. Two ways to keep data:

| | Volume | Bind mount |
|---|---|---|
| Managed by | Docker | you (a host path) |
| Best for | databases, persistent data | development (live code) |
| Create | `-v data:/var/lib/data` | `-v ./src:/app/src` |

**What does this mean?** Use a volume for data you must keep. Use a bind mount to edit code on your computer and see it inside the container."""
G['docker.d-vol.1'] = [dict(type='compare', left=dict(title='Volume', lines=['Docker-managed folder','survives docker rm','good for databases']), right=dict(title='Bind mount', lines=['a folder you choose','edits show instantly','good for development']), caption='Same idea, different owner of the folder.')]
D['docker.d-vol.2'] = """Back up a volume by running a temporary container that archives it.

```
docker run --rm -v data:/d -v $(pwd):/b alpine tar czf /b/data.tgz -C /d .
```

**What does this mean?** The first mount is the volume, the second is a folder on your machine. Restore by extracting the archive into a fresh volume. For databases prefer their own dump tool (`pg_dump`)."""
D['docker.d-net.1'] = """Network drivers.

| Driver | Meaning |
|---|---|
| `bridge` | default: containers get private addresses behind the host |
| `host` | the container uses the host's network directly |
| `none` | no network |

**What does this mean?** Bridge is the safe default. Host skips port publishing but removes isolation."""
D['docker.d-net.2'] = """On a **user-defined** bridge network, containers find each other by **name** through Docker's built-in DNS.

```
docker network create app-net
docker run -d --network app-net --name db postgres
docker run -d --network app-net --name web myapp   # reaches the database at host "db"
```

**What does this mean?** Never rely on container IP addresses: they change. Use names."""
D['docker.d-net.3'] = """Publishing makes a container port reachable from outside: `-p HOST:CONTAINER`.

```
-p 8080:80              # all interfaces
-p 127.0.0.1:8080:80    # this machine only
```

**What does this mean?** Bind to `127.0.0.1` for services that only you should reach. Publish only the ports that need it."""
D['docker.d-compose.1'] = """A Compose file has three main sections: `services` (containers), `networks` and `volumes`.

```
services:
  db:
    image: postgres:16
    volumes: [dbdata:/var/lib/postgresql/data]
volumes:
  dbdata:
```

**What does this mean?** Compose creates one network for the project, so services call each other by service name."""
D['docker.d-compose.2'] = """Keep settings out of the Compose file.

```
services:
  web:
    env_file: .env
    profiles: ["dev"]
```

**What does this mean?** `.env` holds values (and stays out of Git). **Profiles** start optional services only when asked: `docker compose --profile dev up`."""
D['docker.d-compose.3'] = """`depends_on` controls the start order, but "started" does not mean "ready".

```
depends_on:
  db:
    condition: service_healthy
db:
  healthcheck:
    test: ["CMD", "pg_isready"]
```

**What does this mean?** Add a healthcheck to the database and wait for `service_healthy` so the app does not start before the database can accept connections."""
D['docker.d-compose.4'] = """A common stack: a FastAPI app plus Postgres.

```
services:
  api:
    build: .
    ports: ["8000:8000"]
    environment:
      DATABASE_URL: postgresql://app:secret@db:5432/app
    depends_on:
      db: { condition: service_healthy }
  db:
    image: postgres:16
    environment: { POSTGRES_USER: app, POSTGRES_PASSWORD: secret, POSTGRES_DB: app }
    volumes: [pgdata:/var/lib/postgresql/data]
volumes:
  pgdata:
```

**What does this mean?** The host in the URL is `db`, the service name. Keep real passwords in an env file."""
D['docker.d-sec.1'] = """Reduce what a container can do.

- Run as a non-root user.
- Drop capabilities: `--cap-drop ALL`.
- Read-only filesystem: `--read-only`.
- No privileged mode: avoid `--privileged`.

**What does this mean?** **Least privilege**: give a container only what it needs. Rootless Docker also runs the daemon without root."""
D['docker.d-sec.2'] = """Never put secrets in an image, `ENV` or Git. Pass them at run time or use Docker/Compose **secrets**.

**What does this mean?** Anyone who gets the image or runs `docker inspect` can read environment variables. Secrets mounted as files (`/run/secrets/name`) are safer."""
D['docker.d-sec.3'] = """**Image scanning** checks an image's packages against a list of known vulnerabilities (for example `docker scout`, `trivy`).

**What does this mean?** Scan in CI, fix high-severity findings by updating the base image, and rebuild regularly."""
D['docker.d-sec.4'] = """**Supply chain** safety means trusting what goes into your images.

- Use official or verified base images.
- Pin versions or digests.
- Keep a list of what is inside (SBOM).
- Sign images and verify the signature.

**What does this mean?** An image is only as safe as its base and its dependencies."""
D['docker.d-swarm.1'] = """**Swarm** is Docker's built-in way to run containers across several machines.

| Term | Meaning |
|---|---|
| Node | a machine in the swarm (manager or worker) |
| Service | the desired state: image, replicas, ports |
| Stack | a group of services from a Compose file |

```
docker swarm init
docker stack deploy -c compose.yml app
```

**What does this mean?** You declare what you want; Swarm keeps it true."""
D['docker.d-swarm.2'] = """Scale a service and update it without downtime.

```
docker service scale app_web=5
docker service update --image myapp:2.0 app_web
```

**What does this mean?** Swarm replaces replicas one by one (a **rolling update**) and can roll back if the new version fails."""
D['docker.d-debug.1'] = """A container that keeps stopping: use this order.

1. `docker ps -a` and look at the exit code (137 means killed, often out of memory).
2. `docker logs name` for the last error.
3. `docker inspect name` for the command, environment and mounts.
4. Run it with a shell: `docker run -it --entrypoint sh image`.

**What does this mean?** Most crashes are a wrong command, a missing file, a missing variable or a port clash."""
D['docker.d-debug.2'] = """When containers cannot talk:

1. Are they on the **same network**? (`docker network inspect`)
2. Are you using the **service name**, not `localhost`? Inside a container, `localhost` is the container itself.
3. Does the app listen on `0.0.0.0`, not `127.0.0.1`?
4. Is the port **published** if you call from the host?

**What does this mean?** Test from inside: `docker exec -it web sh` then `ping db` or `curl http://db:5432`."""
D['docker.d-interview.1'] = """Typical answers.

- **Image vs container?** An image is the template; a container is a running instance.
- **Container vs VM?** A container shares the host kernel, so it is lighter.
- **CMD vs ENTRYPOINT?** ENTRYPOINT is the fixed program; CMD gives default arguments.
- **Volume vs bind mount?** Docker-managed storage versus a host path.
- **Make an image smaller?** Slim base, multi-stage build, `.dockerignore`, fewer layers.

**What does this mean?** Give the definition in one sentence, then a real example."""
