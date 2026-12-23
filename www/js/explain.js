// Plain-language Python error explainer (rule based, offline). Input: traceback text. Output: {title, why, fix, line}
export function explainPy(tb) {
  const lines = String(tb || '').trim().split('\n'); const last = lines[lines.length - 1] || '';
  const ln = (/File "<(?:cell|trace)>", line (\d+)/g); let line = null, m; while ((m = ln.exec(tb))) line = +m[1];
  const type = (/^(\w+(?:\.\w+)*)(?::|$)/.exec(last) || [])[1] || 'Error'; const msg = last.slice(type.length + 1).trim();
  const R = (title, why, fix) => ({ title, why, fix, line, type });
  let x;
  if (type === 'NameError' && (x = /name '(\w+)' is not defined/.exec(msg))) return R(`"${x[1]}" does not exist yet`, 'Python met a name it has never seen. Usually a typo, a variable used before it is created, or a missing import.', `Check the spelling of ${x[1]}. If it should be a variable, assign it above this line. If it is a library, add "import ${x[1]}". If you restarted Python, run the earlier cells again.`);
  if (type === 'SyntaxError' || type === 'IndentationError' || type === 'TabError') return R(type === 'SyntaxError' ? 'Python cannot read this line' : 'Indentation is wrong', type === 'SyntaxError' ? 'The code is not valid Python grammar. Common causes: missing colon after if/for/def, unclosed bracket or quote, "=" used instead of "==" in a condition.' : 'Lines inside a block (after a colon) must be indented by the same amount, and lines outside must not be.', 'Look at the line shown and the one above it. Check: colon at the end of if/for/while/def lines, every ( [ { " has its closing partner, 4 spaces per level.');
  if (type === 'TypeError') {
    if ((x = /unsupported operand type\(s\) for ([^:]+): '(\w+)' and '(\w+)'/.exec(msg))) return R('You mixed two types', `The operator ${x[1]} cannot combine ${x[2]} and ${x[3]}. Example: "5" + 3 (text plus number).`, 'Convert one side: int("5") + 3, or str(3) when you want to join text.');
    if (/can only concatenate str/.test(msg)) return R('Text plus number', 'You tried to join a string with a number using +.', 'Use str(number), or an f-string: f"total: {number}".');
    if (/not callable/.test(msg)) return R('Something that is not a function was called', 'You wrote name(...) but the name holds a value, not a function. Often a variable has the same name as a function (like sum or list).', 'Rename the variable so it does not hide a function, then run again from the top.');
    if (/takes \d+ positional arguments? but \d+ (was|were) given|missing \d+ required positional/.test(msg)) return R('Wrong number of arguments', msg, 'Compare the call with the def line: same number of values, in the same order.');
    if (/not subscriptable/.test(msg)) return R('Cannot use [ ] on this', msg, 'The value is not a list, dict or string. Print it and check its type with type(x).');
    if (/not iterable/.test(msg)) return R('Cannot loop over this', msg, 'for loops need a list, string, dict, range and so on. A number or None is not iterable.');
    return R('Wrong type', msg, 'Print the values involved with type(x) to see what Python really has.');
  }
  if (type === 'IndexError') return R('Index outside the list', 'You asked for a position that does not exist. A list of 3 items has positions 0, 1, 2.', 'Check len(your_list). Remember counting starts at 0, and -1 is the last item.');
  if (type === 'KeyError') return R(`Key ${msg} not found`, 'The dictionary (or DataFrame column) has no such key.', 'Print list(d.keys()) or df.columns. Check spelling and capital letters. Use d.get(key) to avoid the error.');
  if (type === 'ZeroDivisionError') return R('Division by zero', 'The number you divide by is 0.', 'Check the value before dividing: if b != 0: ... else: ...');
  if (type === 'AttributeError') { x = /'(\w+)' object has no attribute '(\w+)'/.exec(msg); return R(x ? `${x[1]} has no ".${x[2]}"` : 'Missing attribute', msg, 'Check spelling and the type: print(type(x)) and dir(x). A common cause is a variable that holds None because a function returned nothing.'); }
  if (type === 'ModuleNotFoundError' || type === 'ImportError') return R('Library not found', msg + '. In this in-app Python, only the bundled libraries exist (numpy, pandas, matplotlib, scipy, scikit-learn, seaborn, sqlite3 and the standard library). There is no pip install here.', 'Use a bundled library, or use real Python in Termux for other packages.');
  if (type === 'ValueError') return R('Right type, wrong value', msg, 'Example: int("abc") fails because "abc" is not a number. Check the input data.');
  if (type === 'FileNotFoundError') return R('File not found', msg, 'Files live in the project (Files tab). Check the exact name, and that you created or imported the file in this project.');
  if (type === 'RecursionError') return R('Function calls itself forever', 'A recursive function has no stopping case.', 'Add a base case that returns without calling itself.');
  if (type === 'AssertionError') return R('A check failed', msg || 'The test for this exercise did not pass.', 'Read the message, then print your results and compare with what the task asks.');
  if (type === 'EOFError') return R('input() had no data', 'This app has no keyboard prompt for input(). It reads lines from the Input box.', 'Type the answers in the Input box (one line per input() call) and run again.');
  if (type === 'RuntimeError' && /Trace stopped/.test(msg)) return R('Trace is limited', msg, 'Trace a smaller piece of code (fewer loop turns).');
  return R(type, msg || 'See the last line of the traceback.', 'Read the traceback from the bottom: the last line says what went wrong, the line number above says where.');
}
