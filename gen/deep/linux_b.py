D = {}; G = {}
def T(k, s): D[k] = s
T('linux.basics.1', """**Linux** is a kernel: the core that talks to the hardware. A **distribution** (Ubuntu, Debian, Fedora) adds the tools, a package manager and defaults.

| Layer | Example |
|---|---|
| Applications | Firefox, nginx, Python |
| Tools and shell | bash, ls, grep |
| Kernel | Linux |
| Hardware | CPU, disk, network |

**What does this mean?** Ubuntu is Linux plus a chosen set of software. Most servers, Android phones and containers run on a Linux kernel.""")
G['linux.basics.1'] = [dict(type='stack', layers=['Applications','Shell and tools','Linux kernel','Hardware'], hl=[2], caption='The kernel sits between programs and hardware.')]
T('linux.basics.2', """The **shell** (bash on Ubuntu) reads a command, runs it and prints the result.

```
omar@server:~$ ls
```

| Part | Meaning |
|---|---|
| `omar` | who you are |
| `server` | which machine |
| `~` | current folder (`~` is your home) |
| `$` | normal user (`#` means root) |

**What does this mean?** A command is the program name, then options, then arguments: `ls -l /etc`.""")
T('linux.basics.3', """Commands document themselves.

| Try | Gives |
|---|---|
| `man ls` | the full manual (arrows move, `/word` searches, `q` quits) |
| `ls --help` | a short summary |
| `whatis ls` | one line |

**What does this mean?** Before searching the web, read `--help`: it shows the exact options of the version you have.""")
T('linux.basics.4', """Save typing.

| Key or command | Does |
|---|---|
| Tab | finish a command or path (twice lists options) |
| Up / Down | earlier commands |
| `history` | list them |
| `!!` | repeat the last command |
| Ctrl+R | search history |

**What does this mean?** If Tab does nothing, there is no match or more than one: press Tab twice to see the choices.""")
T('linux.fs.1', """Everything lives under one root `/`.

| Folder | Holds |
|---|---|
| `/etc` | configuration files |
| `/var` | data that changes (logs in `/var/log`) |
| `/home` | user files |
| `/usr` | installed programs |
| `/tmp` | temporary files |
| `/bin`, `/sbin` | essential commands |

**What does this mean?** There are no drive letters: other disks are mounted onto folders of this one tree.""")
G['linux.fs.1'] = [dict(type='flow', nodes=['/','etc','var','home','usr'], hl=[0], caption='All folders hang from the root /.')]
T('linux.fs.3', """An **absolute** path starts at `/` and means the same from anywhere: `/home/omar/data`. A **relative** path starts from where you are: `data/x.csv`.

| Symbol | Means |
|---|---|
| `.` | this folder |
| `..` | the parent folder |
| `~` | your home |

Example: you are in `/home/omar`. `cd ../sara` goes to `/home/sara`.

**What does this mean?** `pwd` shows where you are. In scripts, absolute paths are safer.""")
T('linux.fs.4', """A name that starts with `.` is hidden: `.bashrc`, `.ssh`, `.git`.

| Command | Shows |
|---|---|
| `ls` | normal files only |
| `ls -a` | all, including `.` and `..` |
| `ls -A` | all except `.` and `..` |

**What does this mean?** Dotfiles hold settings. Be careful with `rm -rf .*`: it can match `..`.""")
T('linux.files.3', """Two kinds of link.

| | Symbolic link | Hard link |
|---|---|---|
| Create | `ln -s target link` | `ln target link` |
| Is | a small file pointing to a path | another name for the same data |
| Delete the original | the link breaks | the data stays |
| Across disks | yes | no |

**What does this mean?** Use symlinks in almost all cases, for example `ln -s /opt/app-1.2 /opt/app` to switch versions.""")
T('linux.files.4', """The shell expands patterns **before** the command runs.

| Pattern | Matches |
|---|---|
| `*` | any characters |
| `?` | exactly one character |
| `[abc]` | one of a, b, c |
| `{a,b}` | a list: `file.{txt,md}` |

```
ls *.csv
rm report-?.txt
```

**What does this mean?** `rm *` runs on the expanded list, so run `ls` with the same pattern first to check.""")
T('linux.view.2', """`nano file` is the easy editor: type normally. The bottom bar lists shortcuts; `^` means Ctrl.

| Keys | Does |
|---|---|
| Ctrl+O, Enter | save |
| Ctrl+X | exit |
| Ctrl+W | search |
| Ctrl+K / Ctrl+U | cut / paste a line |

**What does this mean?** If you exit with unsaved changes, nano asks whether to save.""")
T('linux.view.3', """vim has **modes**.

| Mode | How | Does |
|---|---|---|
| Normal | default, `Esc` | move and edit with keys |
| Insert | press `i` | type text |
| Command | press `:` | `:w` save, `:q` quit, `:wq` both, `:q!` quit without saving |

**What does this mean?** Stuck? Press `Esc`, then type `:q!`. Useful keys in Normal mode: `dd` delete a line, `u` undo, `/word` search.""")
G['linux.view.3'] = [dict(type='flow', nodes=['Normal','i: Insert','Esc: Normal',':wq: save and quit'], hl=[0], caption='Esc always returns to Normal mode.')]
T('linux.view.4', """`diff a.txt b.txt` shows the lines that differ.

```
< old line     (from the first file)
> new line     (from the second file)
```

`diff -u a b` prints the unified format used by git and patches: `-` lines removed, `+` lines added.

**What does this mean?** No output means the files are identical. `diff -r dir1 dir2` compares folders.""")
T('linux.search.3', """A **regex** describes a text pattern.

| Symbol | Matches |
|---|---|
| `.` | any one character |
| `*` | zero or more of the previous |
| `+` | one or more (extended) |
| `?` | optional (extended) |
| `^` `$` | start / end of line |
| `[0-9]` | a digit |

```
grep -E '^[0-9]+$' numbers.txt     # lines made only of digits
```

**What does this mean?** `-E` turns on extended regex. Quote the pattern so the shell does not touch it.""")
T('linux.search.4', """Find programs and files.

| Command | Does |
|---|---|
| `which python3` | the path that would run |
| `type -a cmd` | every match (aliases, builtins, files) |
| `locate name` | searches a prebuilt index (fast); update with `sudo updatedb` |

**What does this mean?** If `which` shows an unexpected path, check `echo $PATH`: an earlier folder wins.""")
T('linux.text.4', """Chain small tools: **filter, extract, sort, count, rank**.

```
grep " 404 " access.log | awk '{print $1}' | sort | uniq -c | sort -rn | head
```

| Step | Does |
|---|---|
| `grep " 404 "` | keep 404 lines |
| `awk '{print $1}'` | take the first field (the IP) |
| `sort` | group equal values |
| `uniq -c` | count each |
| `sort -rn` | biggest first |
| `head` | top 10 |

**What does this mean?** Build it one pipe at a time and look at the output after each step.""")
T('linux.pipes.1', """Every process has three streams.

| Stream | Number | Default |
|---|---|---|
| stdin | 0 | keyboard |
| stdout | 1 | screen |
| stderr | 2 | screen |

```
cmd > out.txt        # stdout to a file
cmd 2> err.txt       # stderr to a file
cmd > all.txt 2>&1   # both together
```

**What does this mean?** Errors and normal output look the same on screen but can be separated.""")
G['linux.pipes.1'] = [dict(type='flow', nodes=['stdin 0','command','stdout 1','stderr 2'], hl=[1], caption='Three streams around every command.')]
T('linux.perm.1', """`whoami` prints your user. `id` prints your user id, group id and all groups.

| File | Holds |
|---|---|
| `/etc/passwd` | accounts |
| `/etc/group` | groups |

**What does this mean?** Normal users start with a UID of 1000 or more; root is UID 0. Permissions are checked against your user and groups.""")
T('linux.perm.4', """The **umask** removes permission bits from new files. Files start from 666 and folders from 777.

| umask | New file | New folder |
|---|---|---|
| 022 | 644 | 755 |
| 077 | 600 | 700 |

Example: 666 minus 022 = 644 (owner read-write, others read).

**What does this mean?** Use 077 when new files must be private.""")
T('linux.perm.6', """Special bits.

| Bit | Number | Effect |
|---|---|---|
| setuid | 4000 | the program runs as its owner (`passwd` runs as root) |
| setgid | 2000 | runs as the group, or new files in a folder inherit its group |
| sticky | 1000 | in a shared folder only the owner may delete their files (`/tmp`) |

**What does this mean?** `ls -l` shows `s` or `t` in the permission string. Be careful with setuid: a bug in such a program is a security hole.""")
T('linux.proc.1', """See what runs.

| Command | Shows |
|---|---|
| `ps aux` | every process (user, PID, CPU%, MEM%, command) |
| `ps -ef --forest` | parents and children |
| `top` | live view (`P` sorts by CPU, `M` by memory, `q` quits) |
| `htop` | a friendlier top |

**What does this mean?** Every process has a PID. Find a process by name with `pgrep name`.""")
T('linux.proc.2', """`kill PID` sends **SIGTERM** (15): "please stop", and the program can clean up. `kill -9 PID` sends **SIGKILL**: the kernel ends it at once, with no cleanup.

| Signal | Number | Use |
|---|---|---|
| SIGTERM | 15 | polite stop |
| SIGKILL | 9 | last resort |
| SIGHUP | 1 | reload config (many daemons) |
| SIGINT | 2 | Ctrl+C |

**What does this mean?** Try 15 first and wait a few seconds; use 9 only if the process ignores it.""")
T('linux.proc.3', """End a command with `&` to run it in the **background**.

| Command | Does |
|---|---|
| `cmd &` | start in the background |
| `jobs` | list jobs |
| `fg %1` | bring job 1 to the front |
| Ctrl+Z | suspend the running one |
| `bg` | resume it in the background |

**What does this mean?** Background jobs still die when you close the terminal; see nohup and tmux.""")
T('linux.proc.4', """`nohup cmd &` keeps a command alive after you log out and writes to `nohup.out`.

**tmux** is better for long sessions.

| Command | Does |
|---|---|
| `tmux new -s work` | start a session |
| Ctrl+B then D | detach (it keeps running) |
| `tmux attach -t work` | come back |
| `tmux ls` | list sessions |

**What does this mean?** Start a long job in tmux, detach, close the connection, and return later.""")
T('linux.pkg.1', """The apt commands on Ubuntu.

| Command | Does |
|---|---|
| `sudo apt update` | refresh the package list (installs nothing) |
| `sudo apt install pkg` | install |
| `sudo apt remove pkg` | remove, keep config |
| `sudo apt purge pkg` | remove with config |
| `apt search word` | search |
| `sudo apt upgrade` | update installed packages |

**What does this mean?** Run `update` before `install` so you get the latest version information.""")
T('linux.pkg.2', """`apt` sits on top of **dpkg**, which handles single `.deb` files.

```
sudo dpkg -i file.deb
sudo apt -f install     # fix missing dependencies
dpkg -l | grep name
dpkg -L pkg             # files of a package
```

**What does this mean?** dpkg does not download dependencies; apt does. Prefer apt when the package is in a repository.""")
T('linux.pkg.3', """**snap** installs self-contained, auto-updating apps.

```
snap list
sudo snap install code --classic
sudo snap remove name
snap find word
```

**What does this mean?** A snap carries its own libraries, so it works on many systems but is larger and starts slower. `--classic` allows full system access.""")
T('linux.pkg.4', """Extra software comes from **repositories** listed in `/etc/apt/sources.list` and `/etc/apt/sources.list.d/`.

Each repository is signed: you add its public key so apt can check that packages are genuine.

**What does this mean?** Add only repositories you trust. A bad repository can install anything on your system.""")
T('linux.script.1', """A script starts with a **shebang** that names the interpreter.

```
#!/bin/bash
name="Omar"
echo "Hello $name"      # Hello Omar
echo 'Hello $name'      # Hello $name
```

| Rule | Why |
|---|---|
| no spaces around `=` | `a=1` works, `a = 1` fails |
| read with `$name` | |
| double quotes expand variables, single quotes do not | |

**What does this mean?** Make it runnable with `chmod +x script.sh`, then `./script.sh`. Quote variables: `"$file"`.""")
T('linux.env.2', """`PATH` is a list of folders, separated by `:`, that the shell searches for commands. `echo $PATH` shows it.

```
export PATH="$HOME/bin:$PATH"
```

**What does this mean?** The shell takes the first match, from the left. This line puts your own folder first for this session. To keep it, put it in `~/.bashrc`.""")
T('linux.env.3', """| File | Runs |
|---|---|
| `~/.bashrc` | for every new interactive terminal: aliases, prompt, PATH |
| `~/.profile` | at login |

After editing, apply the change without reopening the terminal: `source ~/.bashrc`.

**What does this mean?** If a change does not appear, you probably edited the file but did not reload it.""")
T('linux.storage.1', """Disk space and disks.

| Command | Shows |
|---|---|
| `df -h` | free space per filesystem |
| `du -sh folder` | size of a folder |
| `du -sh * | sort -h` | items ranked by size |
| `lsblk` | disks and partitions |

**What does this mean?** `df` asks the filesystem, `du` adds up files. If they disagree, a deleted file may still be held open by a process.""")
T('linux.storage.2', """A disk must be **mounted** on a folder to be used.

```
sudo mount /dev/sdb1 /mnt/data
sudo umount /mnt/data
findmnt
```

To mount at boot, add a line to `/etc/fstab`, preferably by UUID (`blkid` shows it).

**What does this mean?** A wrong line in fstab can stop the boot. Test with `sudo mount -a` before rebooting.""")
T('linux.net.1', """Network basics.

| Command | Shows |
|---|---|
| `ip addr` | your addresses |
| `ip route` | the default gateway |
| `ping -c 4 host` | reachability (4 packets) |
| `traceroute host` (or `tracepath`) | the hops on the way |

**What does this mean?** Test in order: your own address, the gateway, an IP outside (`ping 1.1.1.1`), then a name. The first failing step shows the problem.""")
T('linux.net.3', """`ssh user@host` logs in. Safer than passwords: a **key pair**.

```
ssh-keygen -t ed25519
ssh-copy-id user@host
scp file.txt user@host:/tmp/
```

| File | Share it? |
|---|---|
| `~/.ssh/id_ed25519` (private) | never |
| `~/.ssh/id_ed25519.pub` (public) | yes, put it on servers |

**What does this mean?** The server holds your public key and checks that you own the private one.""")
T('linux.net.4', """`ss -tulpn` lists listening sockets with the program using each (needs sudo for process names).

| Flag | Meaning |
|---|---|
| `-t` | TCP |
| `-u` | UDP |
| `-l` | listening |
| `-p` | process |
| `-n` | numbers, no name lookup |

**What does this mean?** `127.0.0.1:8000` is reachable only from this machine; `0.0.0.0:8000` from the network.""")
T('linux.net.5', """DNS turns names into IPs.

```
dig example.com
dig +short example.com
dig MX example.com
```

`/etc/hosts` is checked first: a line `10.0.0.5 db.local` makes that name work without DNS.

**What does this mean?** If the IP works but the name does not, the problem is DNS, not the network.""")
T('linux.svc.1', """**systemd** starts and watches services.

| Command | Does |
|---|---|
| `systemctl status nginx` | state and last log lines |
| `sudo systemctl start|stop|restart|reload nginx` | control it |
| `sudo systemctl enable nginx` | start at boot |
| `systemctl list-units --failed` | what is broken |

**What does this mean?** `restart` stops and starts; `reload` re-reads the config without dropping connections.""")
T('linux.svc.2', """systemd keeps logs in a journal.

| Command | Shows |
|---|---|
| `journalctl -u nginx` | one service |
| `-f` | follow live |
| `-n 50` | last 50 lines |
| `--since "1 hour ago"` | recent |
| `-p err` | errors only |

**What does this mean?** Combine them: `journalctl -u nginx -p err --since today`.""")
T('linux.svc.3', """Classic logs sit in `/var/log`: `syslog`, `auth.log` (logins), `nginx/`, `dpkg.log`.

**logrotate** (config in `/etc/logrotate.d/`) renames, compresses and deletes old logs on a schedule, so they do not fill the disk.

**What does this mean?** `app.log` becomes `app.log.1`, then `app.log.2.gz`, and the oldest is removed.""")
T('linux.git.1', """Git basics.

```
git init
git status
git add file         # or: git add .
git commit -m "message"
git log --oneline
```

**What does this mean?** A commit is a snapshot of all tracked files, not a diff. First `add` chooses what goes in; `commit` records it.""")
T('linux.git.2', """Branches.

```
git switch -c feature    # create and enter
git switch main
git merge feature
```

A **conflict** means both sides changed the same lines. Git marks them with `<<<<<<<`, `=======`, `>>>>>>>`. Edit the file to the final text, then `git add` and `git commit`.

**What does this mean?** Keep `main` working; do your work on a branch.""")
T('linux.docker.1', """Containers are normal Linux processes made to feel isolated.

| Feature | Does |
|---|---|
| **Namespaces** | limit what a process can see: its own PIDs, network, mounts, hostname, users |
| **cgroups** | limit what it can use: CPU, memory |

**What does this mean?** Namespaces give a private view; cgroups give a budget.""")
T('linux.docker.2', """An image is a stack of read-only **layers**, one per Dockerfile instruction. A running container adds a thin writable layer on top (copy-on-write).

**What does this mean?** Layers are shared between images, which saves disk and download time. Changes written in a container are lost when it is removed, unless they are in a volume.""")
G['linux.docker.2'] = [dict(type='stack', layers=['container writable layer','app code layer','dependencies layer','base image layer'], hl=[0], caption='Only the top layer is writable.')]
T('linux.docker.3', """| | VM | Container |
|---|---|---|
| Runs | a full guest OS on virtual hardware | a process on the host kernel |
| Size | gigabytes | megabytes |
| Start | minutes | seconds |
| Isolation | strong | lighter |

**What does this mean?** Containers are not a small VM. A kernel problem on the host affects every container.""")
T('linux.admin.1', """Troubleshoot a full disk.

1. `df -h`: find the full filesystem.
2. `sudo du -xh / --max-depth=1 | sort -h | tail`: find the big folder, then go deeper.
3. Usual causes: logs, old Docker data, caches, core dumps.
4. Clean safely, then check `df -h` again.

**What does this mean?** If space does not return after deleting a file, a process still holds it open: `lsof +L1`, then restart that process.""")
T('linux.admin.2', """High CPU or memory.

| Command | Shows |
|---|---|
| `top` (press `P` or `M`) | heavy processes |
| `ps aux --sort=-%cpu | head` | top CPU |
| `free -h` | memory (look at **available**, not free) |
| `vmstat 1` | trends every second |

**What does this mean?** Linux uses spare memory for cache, so "free" is small on a healthy system. Heavy swap use is the warning sign.""")
T('linux.admin.3', """A service will not start.

1. `systemctl status svc`: last log lines and the exit code.
2. `journalctl -u svc -n 100 --no-pager`.
3. Run the command from the unit file by hand and read the error.
4. Check config syntax, file permissions, the port already used (`ss -tulpn`), missing files.

**What does this mean?** Fix one thing, retry, and read the new error. The reason is almost always in the first error line.""")
T('linux.admin.4', """Practice answering in 30 seconds.

| Question | Core answer |
|---|---|
| Process vs thread? | a process has its own memory; threads share it |
| Hard vs symbolic link? | same data vs pointer to a path |
| `chmod 755`? | owner rwx, others r-x |
| What uses a port? | `ss -tulpn` |
| Disk full? | `df -h`, then `du` |

**What does this mean?** Answer, then give a command you would run.""")
T('linux.admin.5', """The Linux Lab tab has challenges in a **SIMULATED** terminal: a safe practice shell, not a real Linux.

For each challenge: read the goal, type the command, read the result, and explain why it works.

**What does this mean?** Finish them in order. Nothing you type can harm your phone.""")
