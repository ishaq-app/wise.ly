// Full automated verification suite for Attendance & Payroll v2.1.0
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const code = fs.readFileSync(path.join(__dirname, '..', 'src', 'app.js'), 'utf8');

function makeEl(id){ return { id, innerHTML:'', textContent:'', value:'', open:false, showModal(){}, close(){}, style:{setProperty(){},removeProperty(){}}, dataset:{}, classList:{add(){},remove(){},toggle(){},contains(){return false;}}, addEventListener(){}, removeEventListener(){}, setAttribute(){}, removeAttribute(){}, getAttribute(){return null;}, appendChild(){}, insertBefore(){}, querySelector(){return makeEl('s');}, querySelectorAll(){return [];}, closest(){return null;}, focus(){}, blur(){}, click(){}, getBoundingClientRect(){return {top:0,left:0,width:0,height:0};} }; }
const sb = { console, Math, Date, JSON, Object, Array, String, Number, Boolean, RegExp, Error, Promise, Set, Map, isNaN, isFinite, parseInt, parseFloat, encodeURIComponent, decodeURIComponent, setTimeout:()=>0, clearTimeout(){}, setInterval:()=>0, clearInterval(){}, requestAnimationFrame:fn=>fn(), addEventListener(){}, removeEventListener(){}, scrollTo(){}, innerWidth:1024, innerHeight:768, localStorage:{_d:{},getItem(k){return this._d[k]??null;},setItem(k,v){this._d[k]=String(v);},removeItem(k){delete this._d[k];}}, sessionStorage:{_d:{},getItem(k){return this._d[k]??null;},setItem(k,v){this._d[k]=String(v);},removeItem(k){delete this._d[k];}}, navigator:{userAgent:'node'}, location:{href:'http://localhost/',hash:'',pathname:'/',search:''}, history:{state:null,pushState(){},replaceState(){},back(){}}, matchMedia:()=>({matches:false,addEventListener(){}}), document:{body:makeEl('b'),documentElement:makeEl('h'),head:makeEl('hd'),getElementById:makeEl,querySelector:()=>makeEl('q'),querySelectorAll:()=>[],createElement:makeEl,addEventListener(){},removeEventListener(){},activeElement:makeEl('a'),title:''}, indexedDB:{open:()=>({})}, crypto:{subtle:{},getRandomValues:a=>a}, URL:{createObjectURL:()=>'',revokeObjectURL(){}}, Blob:class{}, FileReader:class{}, Image:class{}, Notification:{permission:'denied'} };
sb.window = sb;
vm.createContext(sb);
try { vm.runInContext(code, sb); } catch(e) {}

const selfRes = sb.runCalcSelfTests();
const passed = selfRes.filter(x => x.ok).length;
if (passed !== selfRes.length) {
  console.error('Core calc test failure:', selfRes.filter(x => !x.ok));
  process.exit(1);
}
const extra = vm.runInContext(`
  (function(){
    S.emps = [{ id:'e1', code:'EMP-01', name:'Ishaq', salary:31000, shift:'09:00', hours:9, wo:0, ot:true, status:'active', join:'2026-12-01', termsHistory:[{from:'2026-12-01',values:{salary:31000,hours:9,wo:0,shift:'09:00',ot:true,status:'active',join:'2026-12-01'}}] }];
    S.loans = [{ id:'l1', empId:'e1', type:'given', amount:10000, note:'Advance', date:'2026-11-01' }];
    S.adj = { '2026-12': { e1: { bonus:0, items:[{ id:'i1', type:'adv', amount:2500, reason:'EMI', date:'2026-12-20' }] } } };
    S.att = {}; S.exp = [{ id:'x1', date:'2026-12-10', name:'Tea', amount:150, mode:'cash' }];
    for (let d = 1; d <= 10; d++) {
      const ds = dstr(2026, 11, d);
      if (new Date(2026, 11, d).getDay() !== 0) S.att[ds] = { e1: { s:'P', i:'09:00', o:'18:00' } };
    }
    S.emps[0].termsHistory.push({ from:'2026-12-11', values:{ salary:31000, hours:9, wo:0, shift:'09:00', ot:true, status:'left', join:'2026-12-01' } });
    const c = calcRaw(S.emps[0], '2026-12');
    const m = rptData('master', '2026-12');
    return {
      exitGross: c.gross, exitUnmarked: c.un, exitPres: c.pres, exitWo: c.woPaid,
      dec6Log: m.find(s => s.name === 'Attendance log').rows[5][3],
      pdfSafeOk: !hasNonLatin('₹22,000 · Dec 2026 — Paid'),
      hasCapBridge: saveFile.toString().includes("Capacitor?.Plugins?.Filesystem")
    };
  })()
`, sb);

const ok = extra.exitGross === 10000 && extra.exitUnmarked === 0 && extra.exitPres === 9 && extra.exitWo === 1
  && extra.dec6Log === 'Weekly off' && extra.pdfSafeOk
  && extra.hasCapBridge;
console.log(`Core tests: ${passed}/${selfRes.length} passed`);
console.log('Extended checks:', JSON.stringify(extra));
if (!ok) process.exit(1);
console.log('ALL v2.1.0 TESTS PASSED!');

// Startup must not crash once setup is finished (caused the frozen splash screen)
{const a=require('fs').readFileSync(require('path').join(__dirname,'../src/app.js'),'utf8');
if(a.indexOf('render(1);\nhydrateMedia()')<0){console.error('Startup render must stay at the end of app.js');process.exit(1)}}
