// Python autocomplete for the notebook editors. Static and offline: Python keywords and builtins, names defined in the
// notebook cells (def, class, assignments, imports, loop and with targets), module members (pandas, numpy, matplotlib, ...)
// and methods of the common types (DataFrame, Series, str, list, dict, ndarray). Not a language server: it guesses the type
// of a variable from how it was assigned. Suggestions show in a bar above the keyboard keys, so nothing covers the text.
const W = s => s.split(/\s+/).filter(Boolean);
const KW = W('and as assert async await break class continue def del elif else except finally for from global if import in is lambda None nonlocal not or pass raise return try while with yield True False match case');
const BUILTIN = W('abs all any bin bool bytes callable chr dict dir divmod enumerate eval filter float format frozenset getattr hasattr hash help hex id input int isinstance issubclass iter len list map max min next object oct open ord pow print range repr reversed round set setattr slice sorted str sum super tuple type vars zip');
const STR = W('capitalize casefold center count encode endswith find format index isalnum isalpha isdigit islower isnumeric isspace istitle isupper join ljust lower lstrip partition replace rfind rindex rjust rpartition rsplit rstrip split splitlines startswith strip swapcase title upper zfill');
const LIST = W('append clear copy count extend index insert pop remove reverse sort');
const DICT = W('clear copy fromkeys get items keys pop popitem setdefault update values');
const SET = W('add clear copy difference difference_update discard intersection intersection_update isdisjoint issubset issuperset pop remove symmetric_difference union update');
const DF = W('agg aggregate all any apply applymap argmax argmin assign astype at bfill columns copy corr count cov cummax cummin cumprod cumsum describe diff drop drop_duplicates dropna dtypes duplicated empty eval explode ffill fillna filter first groupby head iat idxmax idxmin iloc index info insert interpolate isin isna isnull items iterrows itertuples join keys last loc mask max mean median melt memory_usage merge min mode nlargest nsmallest notna notnull nunique pct_change pipe pivot pivot_table plot pop prod query quantile rank rename rename_axis reindex replace reset_index resample round sample select_dtypes set_index shape shift size skew sort_index sort_values squeeze std stack sum T tail take to_clipboard to_csv to_dict to_excel to_json to_markdown to_numpy to_parquet to_sql to_string transform transpose unstack update value_counts values var where xs');
const SER = W('abs add agg aggregate all any apply argmax argmin astype between bfill clip copy corr count cummax cummin cumprod cumsum describe diff drop drop_duplicates dropna dt dtype dtypes duplicated explode ffill fillna filter head idxmax idxmin iloc index isin isna isnull items keys loc map mask max mean median min mode name nlargest nsmallest notna nunique pct_change plot quantile rank rename replace reset_index round sample shape size sort_index sort_values squeeze std str sum tail to_dict to_frame to_list to_numpy tolist transform unique value_counts values var where');
const PDSTR = W('capitalize cat contains count endswith extract extractall find findall get join len lower lstrip match pad partition repeat replace rstrip slice split startswith strip swapcase title upper zfill');
const PDDT = W('date day day_name dayofweek dayofyear days_in_month hour is_month_end is_month_start isocalendar minute month month_name normalize quarter second strftime time tz_convert tz_localize weekday year');
const GBY = W('agg aggregate apply count cumcount cumsum describe filter first get_group groups head last max mean median min ngroup nunique rank size std sum tail transform var');
const ARR = W('T all any argmax argmin argsort astype clip copy cumprod cumsum dot dtype fill flatten max mean min ndim nonzero prod ravel repeat reshape round shape size sort squeeze std sum swapaxes take tolist transpose var view');
const MOD = {
  pd: W('Categorical DataFrame DatetimeIndex Index IntervalIndex MultiIndex NA NaT Series Timedelta Timestamp concat crosstab cut date_range factorize get_dummies isna isnull melt merge notna notnull option_context options pivot pivot_table qcut read_clipboard read_csv read_excel read_html read_json read_parquet read_sql read_sql_query read_table set_option get_option reset_option to_datetime to_numeric to_timedelta unique value_counts'),
  np: W('abs add all allclose any arange arccos arcsin arctan arctan2 argmax argmin argsort array array_equal array_split asarray average bincount ceil clip column_stack concatenate copy corrcoef cos count_nonzero cov cross cumprod cumsum deg2rad degrees diag diff dot e empty exp expand_dims eye flatnonzero flip floor full hstack identity inf interp isclose isfinite isin isinf isnan linalg linspace load log log10 log2 logical_and logical_not logical_or logspace mean median meshgrid min max nan nanmax nanmean nanmedian nanmin nanstd nansum newaxis ones ones_like outer percentile pi power prod ptp quantile radians random ravel repeat reshape round save savetxt searchsorted sign sin sort split sqrt square squeeze stack std subtract sum tan tile trace transpose tril triu unique var vstack where zeros zeros_like'),
  'np.random': W('RandomState binomial choice default_rng exponential normal permutation poisson rand randint randn random random_sample seed shuffle uniform'),
  plt: W('annotate axhline axvline axis bar barh boxplot clf close colorbar contour errorbar figure fill_between grid gca gcf hist imshow legend loglog pie plot rcParams savefig scatter semilogy show stackplot step style subplot subplots suptitle table text tight_layout title twinx xlabel xlim xscale xticks ylabel ylim yscale yticks'),
  sns: W('barplot boxplot catplot clustermap countplot displot heatmap histplot jointplot kdeplot lineplot lmplot load_dataset pairplot regplot relplot scatterplot set_style set_theme stripplot swarmplot violinplot'),
  os: W('chdir environ getcwd listdir makedirs mkdir path remove rename rmdir sep walk'),
  'os.path': W('abspath basename dirname exists getsize isdir isfile join normpath split splitext'),
  sys: W('argv exit getsizeof maxsize modules path platform stderr stdin stdout version'),
  math: W('acos asin atan atan2 ceil comb cos degrees e exp fabs factorial floor fmod gcd hypot inf isclose isfinite isinf isnan lcm log log10 log2 nan perm pi pow prod radians sin sqrt tan tau trunc'),
  re: W('IGNORECASE MULTILINE DOTALL VERBOSE compile escape findall finditer fullmatch match search split sub subn'),
  json: W('dump dumps load loads JSONDecodeError'),
  random: W('choice choices gauss randint random randrange sample seed shuffle uniform'),
  statistics: W('mean median median_high median_low mode pstdev pvariance quantiles stdev variance'),
  itertools: W('accumulate chain combinations combinations_with_replacement count cycle groupby islice permutations product repeat starmap zip_longest'),
  collections: W('Counter OrderedDict defaultdict deque namedtuple ChainMap'),
  functools: W('lru_cache partial reduce wraps cache cached_property'),
  datetime: W('date datetime time timedelta timezone MAXYEAR MINYEAR'),
  time: W('perf_counter sleep time monotonic strftime localtime'),
  string: W('ascii_letters ascii_lowercase ascii_uppercase digits punctuation whitespace'),
  sqlite3: W('connect Row Error OperationalError IntegrityError'),
  csv: W('DictReader DictWriter reader writer QUOTE_ALL QUOTE_MINIMAL'),
  pathlib: W('Path PurePath'),
  scipy: W('stats optimize linalg signal spatial interpolate integrate special sparse'),
  'scipy.stats': W('norm t chi2 ttest_ind ttest_1samp ttest_rel pearsonr spearmanr shapiro mannwhitneyu f_oneway zscore describe linregress kurtosis skew binom poisson expon uniform'),
  sklearn: W('cluster datasets ensemble linear_model metrics model_selection neighbors pipeline preprocessing svm tree decomposition impute'),
};
const FROM_IMPORT = {
  pandas: MOD.pd, numpy: MOD.np, math: MOD.math, os: MOD.os, re: MOD.re, json: MOD.json, random: MOD.random, itertools: MOD.itertools, collections: MOD.collections, functools: MOD.functools, datetime: MOD.datetime, statistics: MOD.statistics, pathlib: MOD.pathlib, csv: MOD.csv, time: MOD.time,
  matplotlib: W('pyplot cm colors dates patches ticker rcParams'), 'matplotlib.pyplot': MOD.plt, 'scipy.stats': MOD['scipy.stats'], scipy: MOD.scipy, sklearn: MOD.sklearn,
  'sklearn.model_selection': W('train_test_split cross_val_score GridSearchCV KFold StratifiedKFold cross_validate RandomizedSearchCV'),
  'sklearn.linear_model': W('LinearRegression LogisticRegression Ridge Lasso ElasticNet SGDClassifier'),
  'sklearn.metrics': W('accuracy_score confusion_matrix classification_report f1_score mean_squared_error mean_absolute_error precision_score recall_score r2_score roc_auc_score'),
  'sklearn.preprocessing': W('StandardScaler MinMaxScaler OneHotEncoder LabelEncoder'),
  'sklearn.ensemble': W('RandomForestClassifier RandomForestRegressor GradientBoostingClassifier GradientBoostingRegressor'),
  'sklearn.cluster': W('KMeans DBSCAN AgglomerativeClustering'), 'sklearn.tree': W('DecisionTreeClassifier DecisionTreeRegressor'),
};
const MODULES = W('pandas numpy matplotlib seaborn scipy sklearn statsmodels sympy networkx os sys math re json random statistics itertools collections functools datetime time string sqlite3 csv pathlib io typing dataclasses textwrap heapq bisect copy decimal fractions glob shutil hashlib base64 urllib zipfile pickle operator enum abc contextlib logging unittest warnings traceback');
const ALIASES = { pandas: 'pd', numpy: 'np', 'matplotlib.pyplot': 'plt', seaborn: 'sns' };
const GENERIC = [...new Set([...KW, ...BUILTIN])];

// Names the notebook defines: { names:Set, types:{name:type}, aliases:{alias:module} }
export function scan(sources) {
  const names = new Set(), types = {}, aliases = { pd: 'pd', np: 'np', plt: 'plt', sns: 'sns' }; let used = 0;
  for (let src of sources) {
    if (used > 300000) break; src = String(src || ''); used += src.length; if (src.length > 100000) src = src.slice(0, 100000);
    let m; const re = /^[ \t]*(?:async\s+)?(?:def|class)\s+([A-Za-z_]\w*)/gm; while ((m = re.exec(src))) names.add(m[1]);
    const im = /^[ \t]*import\s+([^\n#;]+)/gm;
    while ((m = im.exec(src))) for (const part of m[1].split(',')) { const q = /^\s*([\w.]+)(?:\s+as\s+(\w+))?\s*$/.exec(part); if (q) { const nm = q[2] || q[1].split('.')[0]; names.add(nm); aliases[nm] = q[1].startsWith('numpy.random') ? 'np.random' : (q[2] ? (ALIASES[q[1]] || q[1]) : q[1].split('.')[0]); } }
    const fm = /^[ \t]*from\s+([\w.]+)\s+import\s+([^\n#;]+)/gm;
    while ((m = fm.exec(src))) for (const part of m[2].replace(/[()]/g, '').split(',')) { const q = /^\s*(\w+)(?:\s+as\s+(\w+))?\s*$/.exec(part); if (q) { const nm = q[2] || q[1]; names.add(nm); if (m[1] === 'matplotlib' && q[1] === 'pyplot') aliases[nm] = 'plt'; if (m[1] === 'numpy' && q[1] === 'random') aliases[nm] = 'np.random'; } }
    const as = /^[ \t]*([A-Za-z_]\w*(?:\s*,\s*[A-Za-z_]\w*)*)\s*(?::[^=\n]+)?=(?!=)\s*([^\n]*)/gm;
    while ((m = as.exec(src))) { const rhs = m[2].trim(); const lhs = m[1].split(',').map(x => x.trim()); lhs.forEach(n => names.add(n)); if (lhs.length === 1) { const t = typeOf(rhs, types); if (t) types[lhs[0]] = t; } }
    const fo = /^[ \t]*(?:async\s+)?for\s+([A-Za-z_][\w\s,()]*)\s+in\b/gm; while ((m = fo.exec(src))) m[1].replace(/[()]/g, '').split(',').forEach(n => { n = n.trim(); if (n) names.add(n); });
    const wa = /\bas\s+([A-Za-z_]\w*)\s*[:,]/g; while ((m = wa.exec(src))) names.add(m[1]);
    const pa = /^[ \t]*def\s+\w+\s*\(([^)]*)\)/gm; while ((m = pa.exec(src))) m[1].split(',').forEach(a => { const n = /^\s*\*{0,2}([A-Za-z_]\w*)/.exec(a); if (n) names.add(n[1]); });
  }
  return { names, types, aliases };
}
function typeOf(rhs, types) {
  let m;
  if (/^(?:pd|pandas)\.(?:read_\w+|DataFrame|concat|merge|pivot_table|pivot|get_dummies|crosstab)\(/.test(rhs)) return 'df';
  if (/^(?:pd|pandas)\.Series\(/.test(rhs)) return 'ser';
  if (/^(?:np|numpy)\.(?:array|arange|linspace|zeros|ones|empty|full|eye|random\.\w+|asarray)\(/.test(rhs)) return 'arr';
  if (/^["']|^f["']|^str\(|^input\(/.test(rhs)) return 'str';
  if (/^\[|^list\(|^sorted\(/.test(rhs)) return 'list';
  if (/^\{[^:}]*:|^dict\(|^\{\}$/.test(rhs)) return 'dict';
  if (/^\{|^set\(/.test(rhs)) return 'set';
  if (/^\w+\s*\.\s*groupby\(/.test(rhs)) return 'gby';
  if ((m = /^(\w+)\[\s*["'][^"']+["']\s*\]\s*$/.exec(rhs)) && types[m[1]] === 'df') return 'ser';
  if ((m = /^(\w+)\s*\.\s*(?:copy|head|tail|sort_values|reset_index|dropna|fillna|drop|rename|merge|query|assign|drop_duplicates|sample|set_index|astype)\(/.exec(rhs)) && types[m[1]]) return types[m[1]];
  if (/\.(?:value_counts|describe|unique)\(/.test(rhs)) return 'ser';
  return '';
}
const BYTYPE = { df: DF, ser: SER, str: STR, list: LIST, dict: DICT, set: SET, arr: ARR, gby: GBY };
const rank = (cands, pre) => {
  const p = pre.toLowerCase(), a = [], b = [];
  for (const c of cands) { const l = c.toLowerCase(); if (l === p) continue; if (c.startsWith(pre)) a.push(c); else if (l.startsWith(p)) b.push(c); }
  return [...a, ...b];
};
// text: editor text, caret: cursor index, info: scan() result. Returns { from, items } or null.
export function suggest(text, caret, info, max = 12) {
  const ls = text.lastIndexOf('\n', caret - 1) + 1, line = text.slice(ls, caret);
  if (/^\s*#/.test(line)) return null;
  const noStr = line.replace(/\\./g, '').replace(/"[^"]*"|'[^']*'/g, ''); if (/["'#]/.test(noStr)) return null;
  let m;
  if ((m = /^\s*from\s+([\w.]+)\s+import\s+(?:[\w\s,]*,\s*)?(\w*)$/.exec(line))) { const it = rank(FROM_IMPORT[m[1]] || [], m[2]).slice(0, max); return it.length ? { from: caret - m[2].length, items: it } : null; }
  if ((m = /^\s*from\s+([\w.]*)$/.exec(line)) || (m = /^\s*import\s+(?:[\w.]+(?:\s+as\s+\w+)?\s*,\s*)*([\w.]*)$/.exec(line))) {
    const pre = m[1]; if (!pre) return /^\s*import\s+$/.test(line) ? { from: caret, items: MODULES.slice(0, max) } : null;
    const it = rank(MODULES, pre).slice(0, max); return it.length ? { from: caret - pre.length, items: it } : null;
  }
  if ((m = /^\s*import\s+([\w.]+)\s+as\s+(\w*)$/.exec(line))) { const a = ALIASES[m[1]]; return a && a.startsWith(m[2]) && a !== m[2] ? { from: caret - m[2].length, items: [a] } : null; }
  if ((m = /([A-Za-z_]\w*(?:\.[A-Za-z_]\w*|\([^()]*\)|\[[^\[\]]*\])*)\.(\w*)$/.exec(line))) {
    const chain = m[1], pre = m[2]; let cands = null;
    const base = /^[A-Za-z_]\w*/.exec(chain)[0], rest = chain.slice(base.length), mod = info.aliases[base];
    if (!rest) { if (mod && MOD[mod]) cands = MOD[mod]; }
    else if (/^\.\w+$/.test(rest) && mod && MOD[mod + rest]) cands = MOD[mod + rest];
    if (!cands) {
      const t = info.types[base];
      if (/\.str$/.test(chain)) cands = PDSTR; else if (/\.dt$/.test(chain)) cands = PDDT;
      else if (!rest && t) cands = BYTYPE[t];
      else if (t === 'df' && /^\[\s*["'][^"']+["']\s*\]$/.test(rest)) cands = SER;
      else if (t === 'df' && /^\.groupby\([^)]*\)(\[[^\]]*\])?$/.test(rest)) cands = GBY;
      else if (!rest && /^(df|data|frame)\w*$/i.test(base)) cands = DF;
      else if (/^["']/.test(chain)) cands = STR;
    }
    if (!cands) return null; const it = rank(cands, pre).slice(0, max); return it.length ? { from: caret - pre.length, items: it } : null;
  }
  m = /(^|[^\w.])([A-Za-z_]\w*)$/.exec(line); if (!m) return null; const pre = m[2]; if (pre.length < 2) return null;
  const seen = new Set(), out = [];
  for (const c of [...rank([...info.names], pre), ...rank(GENERIC, pre)]) { if (!seen.has(c)) { seen.add(c); out.push(c); if (out.length >= max) break; } }
  return out.length ? { from: caret - pre.length, items: out } : null;
}

export const acState = { on: true };
