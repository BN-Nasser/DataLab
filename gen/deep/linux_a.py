D = {}; G = {}
D['linux.fs.2'] = """Three commands move you around and show where you are.

| Command | What it does |
|---|---|
| `pwd` | print the working directory (where you are now) |
| `cd dir` | change into `dir` |
| `ls` | list what is in the current directory |

```
pwd            # /home/omar
cd docs        # now in /home/omar/docs
ls -la         # long format, including hidden files
cd ..          # up one level
cd ~           # home from anywhere (also just: cd)
cd -           # back to the previous folder
```

**Paths.** An **absolute** path starts with `/` (`/var/log`). A **relative** path starts from where you are (`docs/notes.txt`). `.` is the current folder, `..` the parent, `~` your home. **ls flags:** `-l` details, `-a` hidden files (names starting with a dot), `-h` human sizes, combined as `ls -lah`. **Common mistake:** a space in a name needs quotes (`cd "My Files"`)."""
G['linux.fs.2'] = [dict(type='tree', root=dict(label='/', kids=[dict(label='home', kids=[dict(label='omar', kids=[dict(label='docs')])]), dict(label='var', kids=[dict(label='log')]), dict(label='etc')]), caption='The folder tree. After cd ~/docs, pwd prints /home/omar/docs; cd .. moves one box up.')]
D['linux.files.1'] = """`touch` creates an empty file (or just updates the time of an existing one). `mkdir` creates a folder. Without `-p`, `mkdir` fails if the parent folders do not exist; with `-p` it creates the whole chain and does not complain when a folder already exists.

```
mkdir -p ~/work/api/src     # work, api and src in one go
touch ~/work/api/main.py    # empty file
ls -R ~/work                # see the result
```

**Why `-p` is the habit:** scripts that must be safe to run twice use `mkdir -p`, because it never fails on "already exists". **Common mistake:** `touch` does not open an editor; use `nano file` to type content."""
G['linux.files.1'] = [dict(type='tree', root=dict(label='work', kids=[dict(label='api', kids=[dict(label='src'), dict(label='main.py')])]), caption='mkdir -p ~/work/api/src builds the first three boxes at once. touch adds main.py.')]
D['linux.files.2'] = """Three commands change files. **There is no recycle bin in the shell: `rm` is permanent.**

| Command | Meaning |
|---|---|
| `cp a b` | copy a to b (`-r` for folders) |
| `mv a b` | move a to b; if b is in the same folder it is a rename |
| `rm f` | delete a file; `rm -r d` deletes a folder and everything in it |

```
cp notes.txt backup.txt       # copy
mv backup.txt docs/           # move into folder docs
mv notes.txt todo.txt         # rename
rm -r old/                    # delete folder old
```

**Safety habits.** Run `ls` with the same pattern first (`ls *.log` before `rm *.log`). Use `rm -i` to be asked each time. Never run `rm -r` with a variable that might be empty. `cp` overwrites silently, so use `cp -n` to avoid that."""
G['linux.files.2'] = [dict(type='flow', nodes=['notes.txt','cp','notes.txt + backup.txt'], hl=[1], caption='cp keeps the original. mv would leave only the new name. rm leaves nothing.')]
D['linux.view.1'] = """Four commands read files without opening an editor.

| Command | Shows |
|---|---|
| `cat f` | the whole file |
| `head -n 3 f` | the first 3 lines |
| `tail -n 3 f` | the last 3 lines (`tail -f f` follows new lines live) |
| `wc -l f` | the number of lines |

```
head -n 2 ~/logs/error.log
tail -n 20 /var/log/syslog
wc -l ~/logs/access.log
```

Use `head` and `tail` on big files: `cat` on a 2 GB log floods the screen. `tail -f` is how you watch a log while a program runs."""
G['linux.view.1'] = [dict(type='table', title='error.log (5 lines)', cols=['line','text'], rows=[['1','start'],['2','ERROR disk'],['3','ok'],['4','ERROR net'],['5','done']], hl_rows=[0,1], dim_rows=[2,3,4], caption='head -n 2 shows lines 1 and 2. tail -n 2 would show lines 4 and 5.')]
D['linux.search.1'] = """`find where -name pattern` walks a folder tree and prints every path whose name matches.

```
find ~ -name "*.txt"              # all .txt files under home
find ~/logs -name "*.log" -size +1M   # big logs only
find . -type d -name "src"        # folders called src
```

**Quote the pattern.** Without quotes the shell expands `*.txt` in the current folder before `find` sees it, and you get wrong results. Useful tests: `-type f` (files) or `d` (directories), `-size`, `-mtime -1` (changed in the last day). Add `-exec` or pipe to `xargs` to act on what you find."""
G['linux.search.1'] = [dict(type='flow', nodes=['start folder: ~','walk every subfolder','keep names matching *.txt','print paths'], hl=[2], caption='find visits everything below the start folder and filters by the test you give.')]
D['linux.search.2'] = """`grep pattern file` prints the lines that contain the pattern.

| Flag | Meaning |
|---|---|
| `-i` | ignore upper/lower case |
| `-n` | show line numbers |
| `-v` | invert: lines that do NOT match |
| `-c` | only count matching lines |
| `-r` | search all files in a folder |
| `-E` | extended regex (`a\\|b`, `+`, `?`) |

```
grep ERROR ~/logs/error.log
grep -c ERROR ~/logs/error.log       # just the number
grep "40[13]" ~/logs/access.log      # 401 or 403
grep -rn "TODO" ~/project            # all files, with line numbers
```

**Tip:** quote patterns with spaces or special characters. `grep` is the most used tool for logs."""
G['linux.search.2'] = [dict(type='table', title="grep ERROR error.log", cols=['line','text','match'], rows=[['1','start','no'],['2','ERROR disk full','YES'],['3','ok','no'],['4','ERROR net down','YES']], hl_rows=[1,3], dim_rows=[0,2], caption='grep prints matching lines only. With -c it prints just the count: 2.')]
D['linux.text.1'] = """The Unix idea: small tools that each do one thing, joined with pipes. This chain finds the busiest IP in a log.

```
cut -d' ' -f1 access.log | sort | uniq -c | sort -rn | head -3
```

1. `cut -d' ' -f1` takes the first space-separated column (the IP).
2. `sort` puts equal IPs next to each other.
3. `uniq -c` counts runs of equal lines. **It only counts neighbours, which is why `sort` must come first.**
4. `sort -rn` sorts the counts as numbers, biggest first.
5. `head -3` keeps the top three.

`tr 'a-z' 'A-Z'` swaps characters and `wc -l` counts lines."""
G['linux.text.1'] = [dict(type='flow', nodes=['cut: take IP column','sort: group equals','uniq -c: count','sort -rn: biggest first'], hl=[2], caption='Each stage reads the previous output. Remove one stage and the result is wrong.')]
D['linux.text.2'] = """`sed` edits text as it flows through. The two forms to know:

```
sed 's/cat/dog/g' pets.txt    # substitute: s/old/new/flags
sed '/DEBUG/d' app.log         # delete lines that match
sed -i 's/a/b/g' file          # edit the file itself (in place)
```

`s/old/new/` replaces the first match on each line; the `g` flag replaces all matches. `sed` prints the changed text to the screen and leaves the file alone unless you pass `-i`. Use another delimiter when the text contains slashes: `sed 's|/usr|/opt|g'`."""
G['linux.text.2'] = [dict(type='table', title="sed 's/cat/dog/g'", cols=['before','after'], rows=[['the cat sat','the dog sat'],['cat and cat','dog and dog'],['dog','dog']], hl_cols=[1], caption='Every cat becomes dog. Lines without cat pass through unchanged.')]
D['linux.text.3'] = """`awk` splits each line into fields: `$1` is the first, `$2` the second, `$0` the whole line, `NF` the number of fields. `-F,` sets the separator (default is whitespace).

```
awk -F, '$3 > 100 {print $1}' sales.csv     # condition { action }
awk '{sum += $2} END {print sum}' data.txt  # total of column 2
```

The pattern is `condition { action }`: the action runs only on lines where the condition is true. With no condition it runs on every line. `END { ... }` runs once at the end, which is how you print totals."""
G['linux.text.3'] = [dict(type='table', title="awk -F, '$3 > 100 {print $1}'", cols=['$1','$2','$3','printed?'], rows=[['Cairo','a','150','Cairo'],['Giza','b','80','-'],['Luxor','c','200','Luxor']], hl_rows=[0,2], dim_rows=[1], caption='Fields come from the commas. The action runs only where $3 is greater than 100.')]
D['linux.pipes.2'] = """Redirection sends a command's input and output to files.

| Operator | Meaning |
|---|---|
| `>` | write output to a file (**overwrites** it) |
| `>>` | append output to the end of the file |
| `<` | read input from a file |
| `2>` | send error messages (stream 2) to a file |

```
echo hello > a.txt     # file now: hello
echo world >> a.txt    # file now: hello, world
sort < names.txt       # same as: sort names.txt
ls /nope 2> err.txt    # errors into a file
```

**Common mistake:** `>` destroys the old content without asking. Use `>>` when you mean to add. `cmd > out.txt 2>&1` sends both normal output and errors to one file."""
G['linux.pipes.2'] = [dict(type='stack', layers=['keyboard / file  ->  stdin (0)','program','stdout (1)  ->  screen or  > file','stderr (2)  ->  screen or  2> file'], hl=[1], caption='Every program has three streams. Redirection re-points them.')]
D['linux.pipes.3'] = """A pipe `a | b` connects the output of `a` to the input of `b`, with no temporary file. `tee file` copies the stream to a file and still passes it on, like a T-junction.

```
cat todo.txt | sort | uniq            # sorted unique lines
ls -l | tee list.txt | wc -l           # save the listing AND count it
```

Build pipelines one stage at a time: run the first command, look at the output, add the next stage. When something is wrong you can see which stage broke it."""
G['linux.pipes.3'] = [dict(type='flow', nodes=['cat todo.txt','|  sort','|  uniq','screen'], hl=[1,2], caption='Output flows left to right. Each | hands text to the next program.')]
D['linux.pipes.4'] = """Some commands do not read from a pipe; they take file names as arguments. `xargs` converts lines of input into arguments.

```
find ~ -name "*.txt" | xargs wc -l      # wc -l file1 file2 file3 ...
find . -name "*.tmp" | xargs rm          # delete what find found
```

For names with spaces use `find ... -print0 | xargs -0 ...`. Always test with `echo` first (`... | xargs echo rm`) before running something destructive."""
D['linux.pipes.5'] = """`$(command)` runs the command and puts its output into the line.

```
echo "Today is $(date +%F)"
tar -czf "backup-$(date +%F).tar.gz" notes/
```

A **here-document** feeds several lines to a command until a marker line:

```
cat > out.txt <<EOF
hello
world
EOF
```

Everything between `<<EOF` and the closing `EOF` becomes the input. Quote the marker (`<<'EOF'`) if the text contains `$` signs you do not want expanded."""
D['linux.perm.2'] = """`ls -l` shows permissions as ten characters: `-rwxr-xr--`.

| Part | Meaning |
|---|---|
| 1st char | type: `-` file, `d` directory |
| next 3 | owner: r w x |
| next 3 | group |
| last 3 | others |

Each of r, w, x has a number: **r = 4, w = 2, x = 1**. Add them per group: `rwx` = 7, `rw-` = 6, `r--` = 4. So `chmod 640 f` is owner 6 (rw), group 4 (r), others 0.

```
chmod 600 notes.txt    # only you can read and write
chmod u+x run.sh       # add execute for the owner
chmod -R g+w project   # group may write, recursively
```

Symbolic form: who (`u g o a`), operator (`+ - =`), what (`r w x`). Scripts need the `x` bit to run."""
G['linux.perm.2'] = [dict(type='table', title='chmod 640 notes.txt', cols=['','owner','group','others'], rows=[['symbol','rw-','r--','---'],['number','4+2 = 6','4','0']], hl_cols=[1,2,3], caption='r=4, w=2, x=1. Add the numbers inside each group.')]
D['linux.perm.3'] = """Every file has an owner and a group. `chown user:group file` changes both; `chgrp group file` changes only the group; `-R` applies it to a whole folder tree. Only root can give a file to someone else.

```
sudo chown omar:omar notes.txt
sudo chown -R omar:omar ~/project   # typical fix after copying files as root
ls -l                                # check owner and group columns
```

**Why it matters:** wrong ownership is the classic cause of "permission denied" after files are copied or created by root."""
D['linux.perm.5'] = """`sudo command` runs one command with root (administrator) rights after asking for your password. `su` switches to another user for a whole session.

```
cat /etc/shadow         # Permission denied
sudo cat /etc/shadow    # works, because root may read it
```

**Rules of thumb.** Use `sudo` only when the error says permission denied. Never put `sudo` in front of commands you do not understand; root can delete the system. Read the error first: often the real problem is a wrong path or owner, not a lack of power."""
D['linux.proc.5'] = """`cron` runs commands on a schedule. Edit your table with `crontab -e`. Each line has five time fields, then the command:

```
# min hour day-of-month month day-of-week  command
30   2    *            *     *            /home/user/backup.sh
0    9    *            *     1            /home/user/clean.sh
```

The first runs every day at 02:30, the second every Monday (1) at 09:00. `*` means every, `*/5` means every 5, `1,15` means those values. Use full paths in cron commands because cron has a very small PATH."""
G['linux.proc.5'] = [dict(type='table', title='30 2 * * *  command', cols=['minute','hour','day','month','weekday'], rows=[['30','2','*','*','*'],['at :30','at 02h','every day','every month','any weekday']], hl_rows=[0], caption='Five fields, then the command. Read left to right.')]
D['linux.script.2'] = """A condition lets a script choose.

```bash
if [ -f "$1" ]; then
  echo found
else
  echo missing
fi
```

Common tests inside `[ ]`: `-f` file exists, `-d` directory exists, `-z` string is empty, `-n` not empty, `a = b` strings equal, `n -gt 3` number greater than 3. **Always quote variables** (`"$1"`), and keep the spaces inside the brackets. `[[ ]]` is the bash version with extra features and fewer quoting traps."""
G['linux.script.2'] = [dict(type='flow', nodes=['[ -f "$1" ]','true: echo found','false: echo missing','fi'], hl=[0], caption='The test decides which branch runs.')]
D['linux.script.3'] = """A `for` loop repeats commands for each item in a list.

```bash
for f in *.txt; do
  echo "$f"
done

for i in 1 2 3; do echo "round $i"; done
```

The glob `*.txt` is expanded by the shell into the matching file names, then the loop body runs once for each. `while` repeats while a condition holds: `while read line; do ...; done < file` processes a file line by line. Quote `"$f"` so names with spaces work."""
G['linux.script.3'] = [dict(type='table', title='for f in *.txt', cols=['round','f'], rows=[['1','a.txt'],['2','b.txt'],['3','notes.txt']], hl_cols=[1], caption='The body runs once per item. f holds the current one.')]
D['linux.script.4'] = """Scripts receive arguments as numbered variables.

| Variable | Meaning |
|---|---|
| `$0` | script name |
| `$1`, `$2` ... | first, second argument |
| `$@` | all arguments |
| `$#` | how many arguments |

```bash
greet() { echo "Hi $1"; }
greet "$@"
```

Inside a function `$1` is the function's own first argument, not the script's. Call a function by its name, and pass things with `"$@"` to forward all of them unchanged."""
D['linux.script.5'] = """Every command returns an **exit code**: `0` means success, anything else means failure. `$?` holds the last code.

```bash
#!/usr/bin/env bash
set -euo pipefail
if [ -z "${1:-}" ]; then
  echo "usage: run.sh NAME"
  exit 1
fi
```

`set -e` stops at the first failing command, `-u` makes an unset variable an error, `-o pipefail` makes a pipeline fail if any stage fails. Together they turn silent mistakes into loud, early stops. `exit 1` ends the script with failure so callers (CI, cron) notice."""
D['linux.script.6'] = """A real backup script ties the pieces together: variables, a dated archive, a safe start and a message.

```bash
#!/usr/bin/env bash
set -euo pipefail
SRC="$HOME/notes"
OUT="backup-$(date +%F).tar.gz"
tar -czf "$OUT" "$SRC"
echo "done: $OUT"
```

`date +%F` gives `2026-01-05` style names, so each day produces a new, sortable file. Improve it later: write to another disk, delete archives older than 7 days, and send the result to a log."""
D['linux.script.7'] = """When a script misbehaves, make it show its work. `set -x` prints each command (prefixed with `+`) before running it. `bash -x script.sh` does the same without editing the file.

```bash
set -x
echo hi        # shows: + echo hi   then   hi
set +x         # turn tracing off
```

Read the trace to see what each variable expanded to. Most script bugs are an empty variable, a missing quote, or a wrong path, and the trace shows them immediately."""
D['linux.env.1'] = """A shell variable lives only in the current shell. `export` makes it an **environment variable** that programs started from this shell can read.

```bash
NAME=Omar                    # local to this shell
export API_URL=http://localhost:8000   # visible to child programs
printenv API_URL             # read it
```

Apps read configuration (ports, keys, URLs) from the environment. To keep a value for every new terminal, put the `export` line in `~/.bashrc`. Never put real secrets in files you commit."""
D['linux.env.4'] = """Put your own shortcuts in `~/.bashrc` so every new shell has them.

```bash
alias ll='ls -alh'
mkcd() { mkdir -p "$1" && cd "$1"; }
```

An **alias** is plain text replacement for interactive use. A **function** can take arguments and run several commands, so `mkcd` has to be a function. After editing, reload with `source ~/.bashrc`."""
D['linux.storage.3'] = """`tar` bundles many files into one archive; `gzip` compresses. Flags: **c** create, **x** extract, **z** gzip, **f** file name, **v** verbose, **t** list contents.

```
tar -czf logs.tar.gz logs/           # create
tar -tzf logs.tar.gz                 # peek inside
tar -xzf logs.tar.gz -C restore      # extract into folder restore
zip -r logs.zip logs/ ; unzip logs.zip   # the zip equivalent
```

`-C dir` changes into `dir` before extracting. Always list (`-t`) an unknown archive before extracting it."""
D['linux.storage.4'] = """`rsync` copies only what changed, so repeated backups are fast. `scp` is a simple one-shot copy over SSH.

```
rsync -av ~/notes/ /backup/notes/            # -a archive, -v verbose
rsync -av --delete ~/notes/ /backup/notes/   # exact mirror
rsync -av ~/notes/ user@host:/backup/        # to another machine
```

**The trailing slash matters:** `src/` means "the contents of src", while `src` copies the folder itself. `--delete` removes files from the destination that no longer exist in the source, so test with `-n` (dry run) first."""
D['linux.net.2'] = """`curl` makes HTTP requests from the terminal. The script-safe combination is `-fsSL`:

| Flag | Meaning |
|---|---|
| `-f` | fail on HTTP errors instead of saving the error page |
| `-s` | silent (no progress bar) |
| `-S` | but still show errors |
| `-L` | follow redirects |
| `-o file` | save to a file |
| `-H 'Header: v'` | add a header |

```
curl -fsSL -o data.json https://example.com/data.json
curl -H "Accept: application/json" https://api.github.com/users/octocat
```

`wget URL` is a simpler downloader."""
D['linux.net.6'] = """`ufw` is Ubuntu's simple firewall. The safe pattern: block everything incoming by default, then allow only what you need, **allow SSH first** so you cannot lock yourself out, then switch it on.

```
sudo ufw default deny incoming
sudo ufw allow 22/tcp      # SSH
sudo ufw allow 80/tcp      # web
sudo ufw enable
sudo ufw status
```

Enabling the firewall before allowing SSH on a remote server cuts your own connection."""
G['linux.net.6'] = [dict(type='flow', nodes=['internet','firewall: deny by default','allowed: 22, 80','your server'], hl=[1], caption='Only ports you allow pass through. Everything else is dropped.')]
D['linux.svc.4'] = """A systemd unit file describes a service in three sections.

```ini
[Unit]
Description=My app

[Service]
ExecStart=/usr/bin/python3 /opt/app/main.py
Restart=on-failure

[Install]
WantedBy=multi-user.target
```

`[Unit]` says what it is, `[Service]` how to run it and when to restart it, `[Install]` when to start it (here: normal multi-user boot). Save it in `/etc/systemd/system/app.service`, then `sudo systemctl daemon-reload` and `sudo systemctl enable --now app`."""
G['linux.svc.4'] = [dict(type='flow', nodes=['write app.service','daemon-reload','enable --now','systemctl status'], hl=[1,2], caption='systemd reads the file after daemon-reload, then enable --now starts it now and at every boot.')]
D['linux.git.3'] = """A **remote** is a copy of the repository on a server (GitHub). `origin` is the default name.

```
git clone URL            # copy a repo and set origin
git remote -v            # list remotes
git push -u origin main  # upload; -u remembers the branch
git pull                 # fetch + merge new work from origin
```

If a push is rejected, the remote has commits you do not have: `git pull`, resolve any conflict, then push again."""
G['linux.git.3'] = [dict(type='flow', nodes=['your computer','git push  ->','origin (GitHub)','<- git pull'], hl=[1,3], caption='push sends your commits up. pull brings commits from others down.')]
