import { readFileSync, existsSync } from 'node:fs';
const files = ['base','scan','actions','dms','model','runtime','queue','icons','view','app'];
const exposed = ['SweepError','delay','readAccount','scanProfile','locateProfileVideo','performAction','assertTarget','canonical','selectRows','eligible','exportData','historyRow','mergeItems','checkPage','withLease','Journal','Batch','SECTIONS','ACTIONS','mount','Site','preferences','formatTime','planRows','recoverRows','dmMatch','dmRead','dmProfile','dmInspect','scanDMs','deleteDM','dmJournal'];
export function load(overrides = {}) {
  const body = files.map(f => new URL('../src/' + f + '.js', import.meta.url)).filter(existsSync).map(f=>readFileSync(f,'utf8')).join('\n');
  const exports = exposed.map(k => k+': typeof '+ k +' === "undefined" ? undefined : '+k).join(',');
  const bindings = Object.keys(overrides).filter(x=>x!=='delay');
  const fn = new Function('override',...bindings, '"use strict";\n' + body + '\nif (override) delay=override;return {' + exports + '};');
  return fn(overrides.delay, ...bindings.map(k=>overrides[k]));
}
