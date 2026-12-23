const fs = require('fs');
const vm = require('vm');
const assert = require('assert');
const path = require('path');
const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
const script = html.slice(html.lastIndexOf('<script>') + 8, html.lastIndexOf('</script>'));
const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]);
const elements = Object.fromEntries(ids.map(id => [id, {
  value: '', checked: false, innerHTML: '', textContent: '', hidden: false,
  addEventListener() {}, focus() {},
}]));
const document = { getElementById: id => elements[id], querySelectorAll: () => [] };
const firebase = {initializeApp() {}};
const saved = {};
const localStorage = {getItem: key => saved[key] ?? null, setItem: (key,value) => {saved[key]=value;}};
const calls = [];
const fetch = async url => {
  calls.push(url);
  const historical = url.includes('/2026-12-20?');
  return {ok:true,json:async()=>historical
    ? {date:'2026-12-18',rates:{TRY:55.0372,USD:1.0704}}
    : {date:'2026-12-22',rates:{TRY:55.0132,USD:1.069}}};
};
const context = vm.createContext({document, window: {firebase}, firebase, localStorage, fetch, AbortController, console, setTimeout, clearTimeout, Date, Intl});
vm.runInContext(script, context);
const run = code => vm.runInContext(code, context);
(async()=>{
assert.doesNotMatch(html, /id="login"|firebase-auth\.js|id="signIn"/);
assert.match(elements.catalog.innerHTML, /Edscha ALÜ\. RAY/);
await run('loadExchangeRates()');
assert.equal(elements.eurRate.value,'55,0132');
assert.equal(elements.usdRate.value,'51,4623');
assert.match(elements.rateMeta.textContent,/22\.12\.2026 tarihli/);
elements.rateDate.value='2026-12-20';
await run('loadExchangeRates()');
assert.equal(elements.eurRate.value,'55,0372');
assert.match(elements.rateMeta.textContent,/18\.12\.2026 tarihli/);
assert.ok(calls.some(url=>url.includes('/2026-12-20?')));
assert.equal(run('CATALOG.length'), 244);
assert.equal(run('CATALOG.filter(x=>x.price!==null).length'), 224);
assert.equal(run('CATALOG.find(x=>x.id==="xlsm_16").currency'), 'USD');
assert.equal(run('CATALOG.find(x=>x.id==="xlsm_211").price'), 30);
assert.equal(run('CATALOG.find(x=>x.id==="xlsm_227").price'), 9.7);
assert.equal(run('CATALOG.find(x=>x.id==="xlsm_276").price'), 285);
elements.eurRate.value = '55,5';
elements.patchWidth.value = '125';
elements.patchHeight.value = '15';
elements.patchQty.value = '1';
run('renderPatch()');
assert.match(elements.patchStats.innerHTML, /0,1875 m²/);
assert.match(elements.patchStats.innerHTML, /100,94 ₺/);
assert.match(elements.patchStats.innerHTML, /651,97 ₺/);
elements.patchWidth.value = '10';
elements.patchHeight.value = '10';
elements.patchQty.value = '3';
run('renderPatch()');
assert.match(elements.patchStats.innerHTML, /360,00 ₺/);
elements.patchQty.value = '1,5';
run('renderPatch()');
assert.match(elements.patchWarning.textContent, /tam adet/);
elements.dorseSides.value = '2';
elements.dorseSystem.value = 'buckle';
elements.dorseLength.value = '13,60';
elements.dorseHeight.value = '2,15';
elements.dorseBuckles.value = '16';
elements.dorseHooks.value = '16';
run('renderDorse()');
assert.match(elements.dorseTotal.innerHTML, /888,86 €/);
assert.match(elements.dorseTotal.innerHTML, /49\.331,51 ₺/);
elements.dorseSystem.value = 'none';
run('renderDorse()');
assert.match(elements.dorseTotal.innerHTML, /567,26 €/);
console.log('TOKS FİYAT catalog, automatic rates and calculators passed');
})().catch(error=>{console.error(error);process.exitCode=1;});
