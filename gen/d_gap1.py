import re
from d_ops import C
from d_cfg import X
def G(step, title, body, task, lang, starter, checks, hint, sol, at, ab, ax):
    for r, m in checks:
        assert re.search(r, sol, re.M), (step, 'solution fails check', r)
        assert not all(re.search(r, starter, re.M) for r, m in checks) or not starter, (step, 'starter passes')
    C(step, title, body + '\n\nCHECKED BY PATTERN: nothing is executed.', [X(task, lang, starter, checks, hint, sol)], at, ab, [ax])

G('linux.basics.1','What Linux and Ubuntu are',
'**Linux** is a kernel: the core that talks to the hardware. A **distribution** (Ubuntu, Debian, Fedora) adds the tools, a package manager and defaults around it. Ubuntu is Debian-based, releases every 6 months, and an **LTS** release gets 5 years of updates, so servers use LTS.\n\nUseful first commands: `uname -r` (kernel version), `cat /etc/os-release` (which distro), `lsb_release -a`.',
'Write the command that prints the name and version of the distribution from the file `/etc/os-release`.','sh','',
[(r'cat\s+/etc/os-release','Read /etc/os-release with cat')],'cat /etc/os-release','cat /etc/os-release\n',
'إيه هو لينكس وأوبونتو','لينكس هو الـ kernel: القلب اللي بيكلم الجهاز. التوزيعة (Ubuntu و Debian و Fedora) بتضيف الأدوات ومدير الحزم حواليه. أوبونتو مبنية على Debian وبتصدر كل 6 شهور، ونسخة LTS بتاخد تحديثات 5 سنين فالسيرفرات بتستخدمها. أوامر البداية: uname -r لنسخة الـ kernel و cat /etc/os-release لاسم التوزيعة.',
'اكتب الأمر اللي بيطبع اسم ونسخة التوزيعة من الملف /etc/os-release.')

G('linux.basics.2','The shell and the prompt',
'The **shell** (bash on Ubuntu) reads a command, runs it and prints the result. The prompt `user@host:~$` shows who you are, which machine, the current folder (`~` is your home) and `$` for a normal user (`#` means root).\n\nA command is `name [options] [arguments]`: `ls -l /etc` has the option `-l` and the argument `/etc`. Two commands on one line are joined with `;`, and `&&` runs the second only if the first succeeded.',
'Write one line that creates a folder `lab` and, only if that worked, enters it with cd.','sh','',
[(r'mkdir\s+lab\s*&&\s*cd\s+lab','Use: mkdir lab && cd lab')],'Join the two commands with &&','mkdir lab && cd lab\n',
'الـ shell والـ prompt','الـ shell (اسمه bash في أوبونتو) بيقرا الأمر وينفذه ويطبع النتيجة. الـ prompt بيعرّفك مين انت وأنهي جهاز وأنهي مجلد (~ هو مجلد البيت) و $ يعني مستخدم عادي و # يعني root. الأمر شكله: اسم ثم خيارات ثم معطيات. && بينفذ الأمر التاني بس لو الأول نجح.',
'اكتب سطر واحد بيعمل مجلد lab ولو نجح يدخله بـ cd.')

G('linux.basics.3','man pages and --help',
'Every standard command documents itself. `man ls` opens the manual (move with arrows, search with `/word`, quit with `q`). `ls --help` prints a short summary. `man -k copy` searches manual titles, `type cmd` tells if it is built into the shell, and `tldr` or `info` may exist too.',
'Write the command that searches the manual page titles for the word `copy`.','sh','',
[(r'man\s+-k\s+copy|apropos\s+copy','Use man -k copy (or apropos copy)')],'man -k searches by keyword','man -k copy\n',
'صفحات man و --help','كل أمر عنده توثيق. man ls بيفتح الدليل (الأسهم للتحرك و /كلمة للبحث و q للخروج). ls --help بيطبع ملخص. man -k copy بيدوّر في عناوين الدليل.',
'اكتب الأمر اللي بيدوّر في عناوين صفحات الدليل عن كلمة copy.')

G('linux.basics.4','Tab completion and history',
'Press **Tab** to finish a command or path, twice to list options. **Up/Down** walk through earlier commands. `history` lists them, `!!` repeats the last one, `!n` runs number n, and **Ctrl+R** searches history as you type. `sudo !!` re-runs the last command with sudo.',
'Write the command that repeats the previous command with sudo in front of it.','sh','',
[(r'sudo\s+!!','Use sudo !!')],'!! means the last command','sudo !!\n',
'الإكمال بـ Tab والتاريخ','Tab بيكمّل الأمر أو المسار (مرتين بيعرض الاختيارات). الأسهم بتمشي في الأوامر القديمة. history بيعرضها و !! بيكرر آخر أمر و Ctrl+R بيدوّر في التاريخ. sudo !! بيعيد آخر أمر مع sudo.',
'اكتب الأمر اللي بيعيد الأمر السابق مع sudo قدّامه.')

G('linux.fs.1','The directory tree (/etc /var /home /usr /tmp)',
'Everything lives under one root `/`. Key folders: `/etc` configuration files, `/var` data that changes (logs in `/var/log`), `/home` user files, `/usr` installed programs, `/bin` and `/sbin` core commands, `/tmp` temporary files, `/proc` and `/sys` live kernel information, `/dev` devices, `/opt` third-party software, `/root` the root user home.',
'Write the command that lists the log directory (use the long format `-l`).','sh','',
[(r'ls\s+(-\w*l\w*\s+)+/var/log\b|ls\s+/var/log\s+-\w*l','Use ls -l /var/log')],'ls -l /var/log','ls -l /var/log\n',
'شجرة المجلدات','كل حاجة تحت الجذر /. المهم: /etc الإعدادات، /var بيانات بتتغير (السجلات في /var/log)، /home ملفات المستخدمين، /usr البرامج، /tmp مؤقت، /proc و /sys معلومات حية من الـ kernel، /dev الأجهزة، /opt برامج خارجية.',
'اكتب الأمر اللي بيعرض محتوى مجلد السجلات بالصيغة الطويلة -l.')

G('linux.fs.3','Absolute vs relative paths',
'An **absolute** path starts at `/` and means the same from anywhere: `/home/omar/data`. A **relative** path starts from where you are: `data/x.csv`. `.` is here, `..` is the parent, `~` is home, `-` (with cd) is the previous folder. From `/home/omar/data`, `../notes` means `/home/omar/notes`.',
'Write a command that copies `a.txt` from your current folder into the parent folder using a relative path.','sh','',
[(r'cp\s+a\.txt\s+\.\./?\s*$','Use cp a.txt ..')],'The parent folder is ..','cp a.txt ..\n',
'مسار مطلق ومسار نسبي','المسار المطلق بيبدأ من / ومعناه واحد من أي مكان. النسبي بيبدأ من مكانك. النقطة هنا والنقطتين الأب و ~ البيت. من /home/omar/data المسار ../notes يعني /home/omar/notes.',
'اكتب أمر بينسخ a.txt من المجلد الحالي للمجلد الأب بمسار نسبي.')

G('linux.fs.4','Hidden files and dotfiles',
'A name that starts with `.` is hidden: `.bashrc`, `.ssh`, `.git`. `ls` skips them; `ls -a` shows all and `ls -A` hides only `.` and `..`. Dotfiles hold your settings, so back them up and never commit secrets such as `.env`.',
'Write the command that lists all files, including hidden ones, in long format.','sh','',
[(r'ls\s+(-la|-al|-l\s+-a|-a\s+-l|-lA|-Al)\b','Use ls -la')],'Combine -l and -a','ls -la\n',
'الملفات المخفية','أي اسم بيبدأ بنقطة مخفي: .bashrc و .ssh و .git. ls مش بيعرضها، و ls -a بيعرض الكل. ملفات النقطة فيها إعداداتك فاعمل لها نسخة احتياطية ومتحطش أسرار زي .env على GitHub.',
'اكتب الأمر اللي بيعرض كل الملفات بما فيها المخفية بالصيغة الطويلة.')

G('linux.files.3','Hard and symbolic links',
'A **symbolic link** (symlink) is a small file that points to a path: `ln -s target linkname`. Delete the target and the link breaks. A **hard link** (`ln target linkname`) is a second name for the same data on disk; the data stays until every name is removed. Hard links cannot cross filesystems or point to folders. `ls -l` shows symlinks as `link -> target`.',
'Write the command that makes a symlink named `current` that points to the folder `releases/v2`.','sh','',
[(r'ln\s+-s\w*\s+releases/v2\s+current\s*$','Use ln -s releases/v2 current (target first, link name second)')],'ln -s TARGET LINKNAME','ln -s releases/v2 current\n',
'الروابط الصلبة والرمزية','الرابط الرمزي ملف صغير بيشاور على مسار: ln -s الهدف اسم_الرابط. لو مسحت الهدف الرابط بيتكسر. الرابط الصلب اسم تاني لنفس البيانات، والبيانات بتفضل لحد ما كل الأسماء تتمسح. بيتكتب الهدف الأول واسم الرابط التاني.',
'اكتب الأمر اللي بيعمل رابط رمزي اسمه current بيشاور على المجلد releases/v2.')

G('linux.files.4','Wildcards and globbing',
'The shell expands patterns before the command runs: `*` any characters, `?` exactly one, `[abc]` one of those, `{a,b}` brace list. `ls *.csv`, `rm report-?.txt`, `cp file.{txt,bak}` (brace expansion is not a glob but works the same way). Quote a pattern (`"*.csv"`) to stop expansion, for example when you pass it to `find -name`.',
'Write a command that removes every `.log` file in the current folder.','sh','',
[(r'rm\s+(-\w+\s+)?\*\.log\s*$','Use rm *.log')],'*.log matches every file ending in .log','rm *.log\n',
'الـ wildcards','الـ shell بيفرد الأنماط قبل ما الأمر يشتغل: * أي حروف، ? حرف واحد، [abc] واحد منهم، {a,b} قايمة. اكتب النمط بين تنصيص لو عاوز تمنع الفرد، مثلاً مع find -name.',
'اكتب أمر بيمسح كل ملفات .log في المجلد الحالي.')

G('linux.view.2','nano basics',
'`nano file` is the easy editor: type normally. The bottom bar lists shortcuts, where `^` means Ctrl. **Ctrl+O** saves (Enter to confirm the name), **Ctrl+X** exits, **Ctrl+W** searches, **Ctrl+K** cuts a line, **Ctrl+U** pastes. Use it for quick edits on a server over SSH.',
'Write the command that opens the file `/etc/hosts` in nano as the administrator.','sh','',
[(r'sudo\s+nano\s+/etc/hosts','Use sudo nano /etc/hosts')],'System files need sudo','sudo nano /etc/hosts\n',
'أساسيات nano','nano محرر سهل: اكتب عادي. الشريط تحت فيه الاختصارات و ^ يعني Ctrl. Ctrl+O حفظ و Ctrl+X خروج و Ctrl+W بحث و Ctrl+K قص سطر و Ctrl+U لصق.',
'اكتب الأمر اللي بيفتح /etc/hosts في nano بصلاحية الأدمن.')

G('linux.view.3','vim basics (modes, save, quit)',
'vim has **modes**. **Normal** mode (default) moves and edits with keys. Press `i` to enter **Insert** mode and type; `Esc` returns to Normal. In Normal mode type `:w` write (save), `:q` quit, `:wq` save and quit, `:q!` quit without saving, `/word` search, `dd` delete a line, `yy` copy a line, `p` paste, `u` undo. If you are stuck: Esc, then `:q!`.',
'Write the vim command (typed in Normal mode) that saves and quits.','sh',':',
[(r'^:wq\s*$|^:x\s*$','Use :wq')],'Colon, w, q',':wq\n',
'أساسيات vim','vim له أوضاع. الوضع العادي بتتحرك وتعدل بالمفاتيح. i يدخلك وضع الكتابة و Esc يرجعك. في الوضع العادي :w حفظ و :q خروج و :wq حفظ وخروج و :q! خروج من غير حفظ. لو علقت: Esc ثم :q!',
'اكتب أمر vim (في الوضع العادي) اللي بيحفظ ويخرج.')
