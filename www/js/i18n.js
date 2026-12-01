// UI strings. The interface is English only. Lesson and plan content may carry Arabic text of its own.
const S = {
  en: {
    home: 'Home', projects: 'Projects', sql: 'SQL', notebook: 'Notebook', python: 'Python', jupTab: 'Jupyter', linux: 'Linux', data: 'Data', settings: 'Settings', overview: 'Overview',
    left: 'left', done: 'done', modules: 'modules', steps: 'steps', continue: 'Continue where you stopped', recent: 'Recently touched', nothing: 'Nothing yet. Open an area and tick a step.',
    armyOnly: 'Army-friendly steps only', armyOn: 'Army filter on', armyOff: 'Army filter off', army: 'Army-friendly',
    todo: 'To do', doing: 'In progress', skipped: 'Skipped', add: 'Add', addStep: 'Add a step', addModule: 'Add a module', edit: 'Edit', del: 'Delete', cancel: 'Cancel', save: 'Save', split: 'Split', dup: 'Duplicate', moveUp: 'Move up', moveDown: 'Move down',
    note: 'Note', proof: 'Proof link or text', title: 'Title', mark: 'Mark as', pendingUpdate: 'New wording from an app update', accept: 'Use new', keepMine: 'Keep mine',
    real: 'REAL', sim: 'SIMULATED', ref: 'REFERENCE',
    runq: 'Run', clear: 'Clear', explainq: 'Explain', plan: 'Plan', debug: 'Debug', schema: 'Schema', lessons: 'Lessons', exercises: 'Exercises', drills: 'Drills', cli: 'CLI', pg: 'Postgres', my: 'MySQL (compat)', editor: 'Editor', check: 'Check answer', hint: 'Hint', solution: 'Show solution', correct: 'Correct', notyet: 'Not the same result yet', rows: 'rows', saved: 'Saved', history: 'History', saveQuery: 'Save query',
    reset: 'Reset', challenges: 'Challenges', terminal: 'Terminal',
    importFile: 'Import file', export: 'Export', builtin: 'Built-in sets', mydata: 'My data', open: 'Open in SQL Studio',
    language: 'Language', glow: 'Glow', off: 'Off', soft: 'Soft', strong: 'Strong', backup: 'Backup and restore', backupNow: 'Back up now', pickFolder: 'Choose backup folder', restore: 'Restore', exportBackup: 'Export backup file', importBackup: 'Import backup file', lastBackup: 'Last backup', never: 'never', github: 'GitHub', account: 'Account', token: 'Token', tokenSet: 'Token saved on this phone (encrypted)', tokenNone: 'No token saved', replaceToken: 'Replace token', removeToken: 'Remove token', saveToken: 'Save token', about: 'About',
    termux: 'Termux', jupyter: 'Open JupyterLab', openTermux: 'Open Termux', copy: 'Copy', copied: 'Copied',
    restoreOffer: 'Backups found in your backup folder. Restore the newest one?', restoreNow: 'Restore', startFresh: 'Start fresh',
    newTemplate: 'New roadmap content is available', apply: 'Apply',
    tryOn: 'Try on', updatedSteps: 'steps added by the update',
  },
};
let lang = 'en';
export function setLang(l) { lang = 'en'; }
export function getLang() { return lang; }
export function t(k) { return (S[lang] && S[lang][k]) || S.en[k] || k; }
export const STRINGS = S;
