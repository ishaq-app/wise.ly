
let _dirHandle=null,_idleTimer=null,_appLocked=false;
let _popping=false,_lastSnapKey='',_modalPushed=false,_ignoreNextPop=false,_exitArmUntil=0;
const q=s=>document.querySelector(s),p=n=>String(n).padStart(2,'0'),KEY='upay_v1_1',OLD_KEY='upay_v1';
const DEF={cur:'₹',ot:1,inT:'09:00',name:'My Store',theme:'auto'};
let S=null;try{S=JSON.parse(localStorage.getItem(KEY)||localStorage.getItem(OLD_KEY))}catch(e){}
S=S||{emps:[],att:{},adj:{},set:{}};S.set={...DEF,...S.set};S.adj=S.adj||{};S.hol=S.hol||{};delete S.loans;for(const m of Object.values(S.adj))for(const a of Object.values(m))for(const it of a.items||[])if(it.type==='adv')it.type='adv';
const MEDIA_KEY='upay_media_v1';
const _mediaCache={logo:'',photos:{}};
function loadMediaLS(){
  try{
    const raw=localStorage.getItem(MEDIA_KEY);
    if(!raw)return;
    const m=JSON.parse(raw);
    if(m&&typeof m==='object'){
      if(m.logo&&!S.set.logo)S.set.logo=m.logo;
      if(m.photos&&typeof m.photos==='object'){
        for(const e of (S.emps||[])){if(!e.photo&&m.photos[e.id])e.photo=m.photos[e.id]}
      }
    }
  }catch(_){}
}
function saveMediaLS(){
  try{
    const photos={};
    for(const e of (S.emps||[])){if(e.photo&&e.photo.length<250000)photos[e.id]=e.photo}
    const logo=(S.set.logo&&S.set.logo.length<350000)?S.set.logo:'';
    localStorage.setItem(MEDIA_KEY,JSON.stringify({logo,photos}));
  }catch(_){}
}
loadMediaLS();
let _idbSaveTimer=null;
function stripMediaForLS(state){
  const copy={...state,set:{...state.set},emps:(state.emps||[]).map(e=>{const {photo,...rest}=e;return rest})};
  delete copy.set.logo;
  return copy;
}
function persistFullIDB(){
  clearTimeout(_idbSaveTimer);
  _idbSaveTimer=setTimeout(async()=>{
    try{
      if(!window.indexedDB)return;
      await dbSet('system:state',JSON.stringify(stripMediaForLS(S)));
    }catch(_){}
  },250);
}
const save=()=>{
  try{
    localStorage.setItem(KEY,JSON.stringify(stripMediaForLS(S)));
    window.__storageSaveFailed=false;
    persistFullIDB();
    return true;
  }catch(e){
    window.__storageSaveFailed=true;
    if(!window.__storageWarned){
      window.__storageWarned=true;
      setTimeout(()=>toast('Storage is full or unavailable. Export a backup and free browser storage.'),0);
    }
    return false;
  }
};
window.addEventListener('beforeunload',e=>{if(window.__storageSaveFailed){e.preventDefault();e.returnValue=''}});
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dstr=(y,m,d)=>y+'-'+p(m+1)+'-'+p(d),pd=s=>{const[a,b,c]=s.split('-').map(Number);return new Date(a,b-1,c)};
const today=()=>{const d=new Date();return dstr(d.getFullYear(),d.getMonth(),d.getDate())};
const tm=t=>{const[h,m]=t.split(':').map(Number);return h*60+m},addT=(t,m)=>{const x=(tm(t)+m)%1440;return p(x/60|0)+':'+p(x%60)};
const hm=m=>Math.floor(m/60)+'h '+m%60+'m',M=n=>(n<0?'−':'')+S.set.cur+Math.abs(Math.round(n)).toLocaleString(S.set.nf=='intl'?'en-US':'en-IN');
const dfl=e=>{const i=e.shift||S.set.inT;return{s:'P',i,o:addT(i,Math.round(e.hours*60))}};const emp=id=>S.emps.find(e=>e.id==id),SL={P:'Present',A:'Absent',L:'Leave',H:'Half',U:'Unpaid'},DN=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const st={page:'dash',day:today(),ym:today().slice(0,7),view:'day',af:'all',brush:'cycle'};
const mlabel=ym=>{const[y,m]=ym.split('-').map(Number);return new Date(y,m-1).toLocaleDateString('en-IN',{month:'long',year:'numeric'})};
const fdate=s=>fmtD(s,1);


function head(sub,title,ac=''){const nt=['Home','Attendance','Team','Payroll','Accounts'].includes(title);return`<header class="hd${nt?' nt':''}"><div><p>${sub}</p>${nt?'':`<h1>${title}</h1>`}</div><div class="ac">${ac}</div></header>`}
const none=(f='')=>`<div class="card empty"><i class="ms">group_add</i><h2>No employees yet</h2><p>Add your team to start marking attendance.</p><button class="btn" onclick="empDlg()"><i class="ms">add</i>Add employee</button></div>`;
const monthNav=()=>`<div class="mn"><button class="ib" onclick="mo(-1)"><i class="ms">chevron_left</i></button><b>${mlabel(st.ym)}</b><button class="ib" onclick="mo(1)"><i class="ms">chevron_right</i></button></div>`;
function mo(d){const[y,m]=st.ym.split('-').map(Number),n=new Date(y,m-1+d,1);st.ym=n.getFullYear()+'-'+p(n.getMonth()+1);render(1)}
function dn(d){const t=pd(st.day);t.setDate(t.getDate()+d);st.day=dstr(t.getFullYear(),t.getMonth(),t.getDate());render(1)}
const NAV=[['dash','dashboard','Home'],['att','event_available','Attendance'],['emp','group','Team'],['acc','payments','Accounts']];
function go(k){if(k==='pay'){st.atab='pay';k='acc'}else if(k==='reports'){st.htab='rep';k='dash'}if(k!='set'||st.page=='set'){st.ce=false;st.cd=null;st.sp=null}st.page=k;window.scrollTo(0,0);render(1)}
function render(a){applyLook();document.body.classList.toggle('setup',!S.set.done);if(!S.set.done){q('#nav').className=q('#top').className='';q('#nav').innerHTML='';q('#top').innerHTML='';q('#main').className='an';q('#main').innerHTML=setupPage();stg(q('#main').children);return}q('#main').className=q('#nav').className=q('#top').className=a?'an':'';q('#nav').innerHTML='<div class="logo"><i class="ms">storefront</i></div>'+NAV.map(([k,i,l])=>`<button class="ni ${st.page==k?'on':''}" onclick="go('${k}')"><span class="ind"><i class="ms">${i}</i></span><span>${l}</span></button>`).join('');q('#top').innerHTML=topbar();q('#main').innerHTML=pages[st.page]();document.querySelectorAll('.ib,.fab').forEach(b=>{if(!b.getAttribute('aria-label'))b.setAttribute('aria-label',b.getAttribute('title')||b.textContent.trim().replace(/_/g,' ')||'Action')});stg(q('#main').children);document.querySelectorAll('.grid,.eg,.pc,.pay tbody').forEach(g=>stg(g.children));fitStats();if(a)cnt();requestAnimationFrame(syncBarDepth);if(typeof pushNavState==='function')pushNavState()}
const pages={};








let _lastFocus=null;
function open(h){
  clearTimeout(shutT);
  const d=q('#dlg');
  if(!d.open)_lastFocus=document.activeElement;
  d.classList.remove('out','dragging','snap-back');
  d.style.transform='';
  d.style.removeProperty('--drag-y');
  d.innerHTML='<div class="dc"><div class="sheet-handle" role="button" aria-label="Drag down to close"><i></i></div>'+h+'</div>';
  d.scrollTop=0;
  if(!d.open){d.showModal();if(!_modalPushed&&window.history&&history.pushState){try{history.pushState({upayModal:1},'');_modalPushed=true}catch(_){}}}
  if(typeof bindSheetDrag==='function')bindSheetDrag(d);
  if(d.querySelector('.sl'))setTimeout(()=>{try{document.activeElement&&document.activeElement.blur()}catch(_){}},0);
}
let shutT;
const shut=(fromDragY)=>{
  const d=q('#dlg');
  if(!d.open)return;
  d.classList.remove('dragging','snap-back');
  if(typeof fromDragY==='number'&&fromDragY>0)d.style.setProperty('--drag-y',fromDragY+'px');
  else d.style.removeProperty('--drag-y');
  d.classList.add('out');
  clearTimeout(shutT);
  const dur=window.innerWidth<720?240:180;
  shutT=setTimeout(()=>{
    d.classList.remove('out');
    d.style.transform='';
    d.style.removeProperty('--drag-y');
    d.close();if(_modalPushed&&window.history&&history.state&&history.state.upayModal){_modalPushed=false;_ignoreNextPop=true;try{history.back()}catch(_){_ignoreNextPop=false}}else{_modalPushed=false}
    if(_lastFocus&&typeof _lastFocus.focus==='function'){try{_lastFocus.focus()}catch(_){}_lastFocus=null}
  },dur);
};q('#dlg').onclick=e=>{if(e.target.id=='dlg')shut()};
let toastT,toastUndo=null;
function runToastUndo(){const fn=toastUndo;toastUndo=null;clearTimeout(toastT);const t=q('#toast');t.classList.remove('on');if(fn)fn()}
function toast(m,undoFn){
  const t=q('#toast');if(!t)return;
  toastUndo=typeof undoFn==='function'?undoFn:null;
  t.innerHTML=esc(m)+(toastUndo?'<button type="button" class="tu" onclick="runToastUndo()">Undo</button>':'');
  t.classList.add('on');
  clearTimeout(toastT);
  toastT=setTimeout(()=>{t.classList.remove('on');toastUndo=null},toastUndo?5000:2400);
}
function ask(msg,fn){window._a=fn;open(`<h2>Are you sure?</h2><p>${esc(msg)}</p><div class="da"><button class="btn o" onclick="shut()">Cancel</button><button class="btn d" onclick="shut();_a()">Confirm</button></div>`)}



function copyTxt(id){const t=q('#'+id);if(!t)return;if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(t.value).then(()=>toast('Copied')).catch(()=>_legacyCopy(t))}else _legacyCopy(t)}
function _legacyCopy(t){try{t.focus();t.select();t.setSelectionRange(0,t.value.length);const ok=document.execCommand('copy');toast(ok?'Copied':'Select and copy manually')}catch(e){toast('Select and copy manually')}}




function theme(){const h=document.documentElement;h.classList.add('tt');setTimeout(()=>h.classList.remove('tt'),400);const t=S.set.theme;if(t=='auto')document.documentElement.removeAttribute('data-theme');else document.documentElement.setAttribute('data-theme',t)}

const fnm=D=>'Payslip-'+(D.e.name.replace(/[^\w]+/g,'-').replace(/^-|-$/g,'')||'staff')+'-'+st.ym;


/* ===================== v1.6.0: industry-grade export helpers ===================== */
function brandHex(){
  const a=ACC[S.set.accent]||ACC.teal;
  return (a&&a.l&&a.l[0])||'#00695c';
}
function hexToRgb(hex){
  const h=String(hex||'#00695c').replace('#','');
  const full=h.length===3?h.split('').map(c=>c+c).join(''):h;
  const n=parseInt(full,16)||0x00695c;
  return[(n>>16)&255,(n>>8)&255,n&255];
}
function hexToArgb(hex){return'FF'+String(hex||'#00695c').replace('#','').toUpperCase()}
function tintHex(hex,ratio=0.88){
  const[r,g,b]=hexToRgb(hex);
  const tr=Math.round(r+(255-r)*ratio),tg=Math.round(g+(255-g)*ratio),tb=Math.round(b+(255-b)*ratio);
  return'#'+[tr,tg,tb].map(x=>x.toString(16).padStart(2,'0')).join('');
}
function colLetter(n){let s='';let i=n+1;while(i>0){const r=(i-1)%26;s=String.fromCharCode(65+r)+s;i=Math.floor((i-1)/26)}return s}
function inWords(num){
  const n=Math.abs(Math.round(+num||0));
  if(n===0)return'Zero';
  const a=['','One','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten','Eleven','Twelve','Thirteen','Fourteen','Fifteen','Sixteen','Seventeen','Eighteen','Nineteen'];
  const b=['','','Twenty','Thirty','Forty','Fifty','Sixty','Seventy','Eighty','Ninety'];
  const two=x=>x<20?a[x]:b[Math.floor(x/10)]+(x%10?' '+a[x%10]:'');
  const three=x=>x>=100?a[Math.floor(x/100)]+' Hundred'+(x%100?' '+two(x%100):''):two(x);
  const parts=[];
  const cr=Math.floor(n/10000000),lk=Math.floor((n%10000000)/100000),th=Math.floor((n%100000)/1000),rem=n%1000;
  if(cr)parts.push(three(cr)+' Crore');
  if(lk)parts.push(two(lk)+' Lakh');
  if(th)parts.push(two(th)+' Thousand');
  if(rem)parts.push(three(rem));
  return((num<0?'Minus ':'')+parts.join(' ')).trim();
}
const curSelect=(v,oc)=>`<label class="f">Currency<select ${oc}>${[['₹','Indian rupee'],['$','US dollar'],['€','Euro'],['£','British pound'],['AED','UAE dirham'],['SAR','Saudi riyal'],['¥','Yen / Yuan'],['৳','Taka'],['Rs','Rupee (Rs)']].map(([c,n])=>`<option value="${c}" ${v===c?'selected':''}>${c} · ${n}</option>`).join('')}</select></label>`;
const remCfg=()=>({on:true,att:'18:30',pay:'11:00',payDay:1,...S.set.rem});
function setRem(k,v){S.set.rem={...remCfg(),[k]:v};save();render();window.scheduleSmartReminders?.()}
function eventDlg(){open(`<h2>New reminder</h2><label class="f">Title<input id="ev-t" maxlength="60"></label><label class="f">Date<input id="ev-d" type="date" value="${today()}"></label><label class="f">Time<input id="ev-h" type="time" value="10:00"></label><label><input type="checkbox" id="ev-m"> Every month</label><div class="da"><button class="btn" onclick="saveEvent()">Save</button></div>`)}
function saveEvent(){const title=q('#ev-t').value.trim(),date=q('#ev-d').value,time=q('#ev-h').value;if(!title||!date||!time)return toast('Fill in title, date and time');(S.set.events=S.set.events||[]).push({title,date,time,monthly:q('#ev-m').checked});save();shut();render();window.scheduleSmartReminders?.()}
function delEvent(i){S.set.events.splice(i,1);save();render();window.scheduleSmartReminders?.()}
function extraSettings(){const r=remCfg();setTimeout(showFolder);return GC('Backup & restore',`${BD()?'<p class="muted">Folder: <b id="bkdir">…</b></p><div class="ac"><button class="btn o" onclick="pickBackupFolder()"><i class="ms">folder_open</i>Select folder</button><button class="btn" onclick="backupFile()"><i class="ms">backup</i>Back up now</button><button class="btn t" onclick="restoreFromFolder()"><i class="ms">history</i>Restore</button></div>':'<button class="btn" onclick="bkDlg()">Backup & restore</button>'}`)+GC('Reminders',`<label><input type="checkbox" ${r.on?'checked':''} onchange="setRem('on',this.checked)"> Notifications on</label><label class="f">Attendance time<input type="time" value="${r.att}" onchange="setRem('att',this.value)"></label><label class="f">Payroll day of month<input type="number" min="1" max="28" value="${r.payDay}" onchange="setRem('payDay',Math.min(28,Math.max(1,+this.value||1)))"></label><label class="f">Payroll time<input type="time" value="${r.pay}" onchange="setRem('pay',this.value)"></label>${(S.set.events||[]).map((e,i)=>`<div class="adj-row"><div><b>${esc(e.title)}</b><small>${esc(e.date)} ${esc(e.time)}${e.monthly?' · monthly':''}</small></div><button class="ib xs" onclick="delEvent(${i})" aria-label="Delete"><i class="ms">close</i></button></div>`).join('')}<button class="btn o" onclick="eventDlg()"><i class="ms">add_alert</i>Add reminder</button>`)}
function curWord(){return S.set.cur==='₹'?'Rupees':S.set.cur==='$'?'Dollars':S.set.cur==='€'?'Euros':S.set.cur==='£'?'Pounds':''}
function netInWords(n){const w=inWords(n),cw=curWord();return(cw?cw+' ':'')+w+' Only'}

function slipData(id){
  const e=emp(id),c=calc(e,st.ym);
  const regPay=Math.max(0,c.gross-Math.round(c.rate*((c.ot*(e.ot!==false?Math.max(0,+S.set.ot||0):0))+(c.wk*(e.ot!==false?Math.max(0,S.set.weeklyOt!==undefined?+S.set.weeklyOt:(+S.set.ot||0)):0))+(c.holidayWork*(e.ot!==false?Math.max(0,(S.set.holidayMult!==undefined?+S.set.holidayMult:2)-(S.set.holidayPaid!==false?1:0)):0)))));
  const otPay=Math.max(0,c.gross-regPay);
  const earnings=[['Basic / Regular Pay',regPay]];
  if(otPay>0)earnings.push(['Overtime / Holiday / Off Pay',otPay]);
  if(c.bonus>0)earnings.push(['Bonus / Incentives',c.bonus]);
  const deductions=[];
  if(Array.isArray(c.items)&&c.items.length){
    c.items.forEach(it=>deductions.push([(it.type==='credit'?'Store Credit':'Deduction')+(it.reason?' — '+it.reason:''),+it.amount||0]));
  }else{
    if(c.ded>0)deductions.push(['Other Deductions',c.ded]);
    if(c.adv>0)deductions.push(['Advance Recovery',c.adv]);
    if(c.credit>0)deductions.push(['Store Credit',c.credit]);
  }
  if(!deductions.length)deductions.push(['No deductions',0]);
  const totEarn=c.gross+c.bonus,totDed=c.ded+c.adv+(c.credit||0);
  return {
    e,c,earnings,deductions,totEarn,totDed,
    inWords:netInWords(c.net),
    secs:[
      ['Employee Details',[['Employee ID',e.code||'—'],['Role',e.role||'Staff'],['Joined',e.join?dmy(e.join):'—'],['Status',c.status==='paid'?'Paid & Locked':c.status==='approved'?'Approved':'Draft']]],
      ['Attendance Summary',[['Working days',c.pres],['Weekly offs',c.woPaid||0],['Holidays',c.holiday],['Absent',c.ab],['Paid leave',c.lv],['Half days',c.half],['Unpaid leave',c.unpaid],['Unmarked / Incomplete',c.un+' / '+c.incomplete],['Extra time',hm(c.xm)]]],
      ['Earnings',earnings.map(([l,v])=>[l,M(v)]).concat([['Total Earnings',M(totEarn)]])],
      ['Deductions',deductions.map(([l,v])=>[l,M(v)]).concat([['Total Deductions',M(totDed)]])],
      ['Payment Record',[['Payment status',c.status||'draft'],['Payment mode',c.payMode||'Not recorded'],['Reference',c.payRef||'Not recorded']]]
    ]
  };
}
const pdfSafe=s=>String(s??'').replace(/₹/g,'Rs.').replace(/[·•]/g,'|').replace(/[—–−]/g,'-').replace(/→/g,'->').replace(/[“”]/g,'"').replace(/[‘’]/g,"'").replace(/★/g,'*').replace(/…/g,'...');
const hasNonLatin=s=>/[^\x00-\xff]/.test(pdfSafe(s));
const safeXlCur=()=>{const c=String(S.set.cur||'₹').replace(/["\\]/g,'').slice(0,4)||'₹';return'"'+c+'"'};

function slip(id){
  const _e=emp(id);if(!_e)return;
  const _c=calc(_e,st.ym);
  if(_c.un>0||_c.incomplete>0){
    const parts=[];
    if(_c.un>0)parts.push(`${_c.un} unmarked day${_c.un>1?'s':''}`);
    if(_c.incomplete>0)parts.push(`${_c.incomplete} incomplete time record${_c.incomplete>1?'s':''}`);
    open(`<h2>Attendance incomplete</h2><p style="margin:8px 0 12px"><b>${esc(_e.name)}</b> has <b>${parts.join(' and ')}</b> in ${mlabel(st.ym)}.</p><p class="muted">Marking attendance for every elapsed day is compulsory before payslips can be generated.</p><div class="da"><button class="btn o" onclick="shut()">Close</button><button class="btn" onclick="shut();st.view='mon';go('att')"><i class="ms">event_available</i>Mark attendance</button></div>`);
    return;
  }
  window._sid=id;
  const D=slipData(id),{e,c}=D;
  const txt=[
    `${S.set.name} — PAYSLIP (${mlabel(st.ym)})`,
    coInfo(),
    `Employee: ${e.name} (${e.code||'—'}) · ${e.role||'Staff'}`,
    `Status: ${c.status||'draft'} · Mode: ${c.payMode||'—'} · Ref: ${c.payRef||'—'}`,
    '',
    'ATTENDANCE: '+`Working ${c.pres} | Weekly Off ${c.woPaid||0} | Hol ${c.holiday} | A ${c.ab} | L ${c.lv} | H ${c.half} | U ${c.unpaid} | Extra ${hm(c.xm)}`,
    'EARNINGS:',
    ...D.earnings.map(([l,v])=>`  ${l}: ${M(v)}`),
    `  Total Earnings: ${M(D.totEarn)}`,
    'DEDUCTIONS:',
    ...D.deductions.map(([l,v])=>`  ${l}: ${M(v)}`),
    `  Total Deductions: ${M(D.totDed)}`,
    '',
    `NET PAY: ${M(c.net)}`,
    `(${D.inWords})`
  ].filter(Boolean).join('\n');
  open(`<div class="sl"><div class="slh"><div class="av">${e.photo?`<img src="${e.photo}" alt="">`:esc(e.name.trim()[0]||'?').toUpperCase()}</div><div><b>${esc(e.name)}</b><small>${esc(e.code||'')} · ${esc(e.role||'Staff')}</small><small>${esc(S.set.name)} · ${mlabel(st.ym)}</small></div><button type="button" class="ib xs" aria-label="Share payslip" title="Share / WhatsApp" onclick="shareSlip()"><i class="ms">share</i></button><span class="chip ${c.paid?'ok':''}">${c.paid?'Paid':'Pending'}</span></div><div class="net2"><small>Net pay · ${esc(c.payMode||'Mode not recorded')}</small><b>${M(c.net)}</b><small style="display:block;margin-top:4px;font-size:12px;opacity:.92">${esc(D.inWords)}</small></div>${D.secs.map(([t,r])=>`<h3>${t}</h3>`+r.map(([l,v])=>`<div class="ps"><span>${l}</span><b>${esc(v)}</b></div>`).join('')).join('')}</div><div class="da"><button class="btn o" onclick="shut()">Close</button><button class="btn t" onclick="slipXlsx()"><i class="ms">table_view</i>Save XLSX</button><button class="btn" onclick="slipPdf()"><i class="ms">picture_as_pdf</i>Save PDF</button></div>`);setTimeout(()=>{try{if(document.activeElement&&/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName))document.activeElement.blur()}catch(_){}},20);
}



async function shareSlip(){
  try{
    const D=slipData(_sid),{e,c}=D;
    const msg=[
      `${S.set.name||'Company'} — Payslip (${mlabel(st.ym)})`,
      `Employee: ${e.name}${e.code?' ('+e.code+')':''}`,
      `Working days: ${c.pres} | Weekly offs: ${c.woPaid||0} | Holidays: ${c.holiday}`,
      `Gross: ${M(c.gross)}${c.bonus?' | Bonus: '+M(c.bonus):''}${c.ded||c.adv||c.credit?' | Deduct & Credit: -'+M(c.ded+c.adv+(c.credit||0)):''}`,
      `Net Payable: ${M(c.net)} (${D.inWords})`,
      `Status: ${(c.status||'draft').toUpperCase()}`
    ].join('\n');
    if(window.Capacitor?.Plugins?.Share?.share){
      await window.Capacitor.Plugins.Share.share({title:`Payslip ${e.name} ${mlabel(st.ym)}`,text:msg,dialogTitle:'Share payslip'});
      return;
    }
    if(navigator.share){
      await navigator.share({title:`Payslip ${e.name} ${mlabel(st.ym)}`,text:msg});
      return;
    }
    if(navigator.clipboard?.writeText){
      await navigator.clipboard.writeText(msg);
      toast('Payslip summary copied — paste into WhatsApp');
      return;
    }
    toast('Sharing is not supported on this device');
  }catch(err){
    if(err&&err.name!=='AbortError')toast('Could not share payslip');
  }
}

async function slipXlsx(){
  const D=slipData(_sid),{e,c}=D;
  const rows=[
    ['— COMPANY —',''],['Company',S.set.name||''],['Month',mlabel(st.ym)],['Employee',e.name],['Employee ID',e.code||''],['Role',e.role||'Staff'],
    ['Status',c.status||'draft'],['Working days',c.pres],['Weekly offs',c.woPaid||0],['Holidays',c.holiday],['Absent',c.ab],
    ['Paid leave',c.lv],['Half days',c.half],['Unpaid leave',c.unpaid],['Extra time',hm(c.xm)],
    ['',''],['EARNINGS','AMOUNT'],...D.earnings.map(([l,v])=>[l,v]),['Total Earnings',D.totEarn],
    ['',''],['DEDUCTIONS','AMOUNT'],...D.deductions.map(([l,v])=>[l,v]),['Total Deductions',D.totDed],
    ['',''],['NET PAYABLE',c.net],['In Words',inWords(c.net)]
  ];
  await toXlsx([{name:'Payslip',title:'Employee Payslip',sub:`${S.set.name} · ${mlabel(st.ym)} · ${e.name}`,head:['Field','Value'],w:[28,28],kv:true,rows}],fnm(D));
}

function slipHtml(){
  const D=slipData(_sid),{e,c}=D,brand=brandHex(),soft=tintHex(brand,0.9);
  const maxRows=Math.max(D.earnings.length,D.deductions.length);
  const edRows=Array.from({length:maxRows},(_,i)=>{
    const er=D.earnings[i],dr=D.deductions[i];
    return`<tr><td>${er?esc(er[0]):''}</td><td class="num">${er?esc(M(er[1])):''}</td><td class="sep">${dr?esc(dr[0]):''}</td><td class="num">${dr?esc(M(dr[1])):''}</td></tr>`;
  }).join('');
  const html=`<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Payslip – ${esc(e.name)} (${st.ym})</title><style>
  @page{size:A4;margin:14mm}*{box-sizing:border-box}body{font:13px/1.45 "Segoe UI",system-ui,sans-serif;color:#141d1a;margin:0;background:#f4f7f6}
  .sheet{max-width:740px;margin:20px auto;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 8px 30px #00000014;border:1px solid #d5e0dc}
  .hd{background:${brand};color:#fff;padding:24px 28px;display:flex;justify-content:space-between;align-items:center;gap:16px}
  .hd h1{margin:0;font-size:22px;letter-spacing:-.01em}.hd p{margin:4px 0 0;font-size:12px;opacity:.9}
  .hd img{width:62px;height:62px;object-fit:cover;border-radius:18px;border:2px solid #ffffff55;flex:none}
  .pill{display:inline-block;margin-top:8px;padding:4px 12px;border-radius:99px;background:#ffffff24;font-size:11px;font-weight:700;letter-spacing:.05em;text-transform:uppercase}
  .bd{padding:24px 28px}
  .meta{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;background:${soft};border:1px solid #d5e0dc;border-radius:12px;padding:14px 16px;margin-bottom:18px}
  .meta small{display:block;font-size:10px;text-transform:uppercase;letter-spacing:.06em;color:#4f605a;font-weight:700}.meta b{font-size:13px}
  .att{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:20px}
  .att div{border:1px solid #dce6e2;border-radius:10px;padding:8px 10px;text-align:center}.att small{display:block;font-size:10px;color:#586963;text-transform:uppercase;font-weight:700}.att b{font-size:15px}
  table{width:100%;border-collapse:collapse;margin-bottom:18px;border:1px solid #dce6e2}
  th{background:${soft};color:#141d1a;font-size:11px;text-transform:uppercase;letter-spacing:.05em;padding:9px 12px;text-align:left;border-bottom:1px solid #c6d4cf}
  td{padding:9px 12px;border-bottom:1px solid #edf2f0}.num{text-align:right;font-variant-numeric:tabular-nums}.sep{border-left:1px solid #dce6e2}
  tfoot td{font-weight:800;background:#f5f9f7;border-top:2px solid #c6d4cf;border-bottom:0}
  .net{background:${brand};color:#fff;border-radius:14px;padding:18px 22px;display:flex;justify-content:space-between;align-items:center;gap:16px}
  .net small{display:block;font-size:11px;opacity:.9;text-transform:uppercase;letter-spacing:.06em}.net b{font-size:26px;font-variant-numeric:tabular-nums}
  .words{font-size:12px;opacity:.92;margin-top:4px;font-style:italic}
  .sigs{display:grid;grid-template-columns:1fr 1fr;gap:48px;margin-top:44px;padding-top:12px}
  .sig{border-top:1px solid #99aaa4;padding-top:6px;font-size:11px;color:#4f605a}
  .ft{margin-top:22px;font-size:10px;color:#6b7b75;display:flex;justify-content:space-between}
  .nopr{text-align:center;margin:18px 0 28px}.btn{padding:11px 28px;border:0;border-radius:99px;background:${brand};color:#fff;font:700 14px system-ui;cursor:pointer}
  @media print{body{background:#fff}.sheet{margin:0;box-shadow:none;border:0;border-radius:0}.nopr{display:none}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}}
  </style></head><body><div class="sheet"><div class="hd"><div><h1>${esc(S.set.name)}</h1><p>${esc(coInfo()||'Small Business Payroll')}</p><span class="pill">Payslip · ${mlabel(st.ym)} · ${c.paid?'PAID':esc((c.status||'draft').toUpperCase())}</span></div>${S.set.logo?`<img src="${S.set.logo}" alt="">`:''}</div><div class="bd">
  <div class="meta"><div><small>Employee Name</small><b>${esc(e.name)}</b></div><div><small>Employee ID</small><b>${esc(e.code||'—')}</b></div><div><small>Designation</small><b>${esc(e.role||'Staff')}</b></div><div><small>Joined Date</small><b>${esc(e.join?dmy(e.join):'—')}</b></div><div><small>Payment Mode</small><b>${esc(c.payMode||'Not recorded')}</b></div><div><small>Payment Ref.</small><b>${esc(c.payRef||'—')}</b></div></div>
  <div class="att"><div><small>Working Days</small><b>${c.wd}</b></div><div><small>Present</small><b>${c.pres}</b></div><div><small>Absent</small><b>${c.ab}</b></div><div><small>Paid Leave</small><b>${c.lv}</b></div><div><small>Half Days</small><b>${c.half}</b></div><div><small>Unpaid Leave</small><b>${c.unpaid}</b></div><div><small>Holidays</small><b>${c.holiday}</b></div><div><small>Extra Time</small><b>${hm(c.xm)}</b></div></div>
  <table><thead><tr><th>Earnings</th><th class="num">Amount</th><th class="sep">Deductions</th><th class="num">Amount</th></tr></thead><tbody>${edRows}</tbody><tfoot><tr><td>Total Earnings</td><td class="num">${esc(M(D.totEarn))}</td><td class="sep">Total Deductions</td><td class="num">${esc(M(D.totDed))}</td></tr></tfoot></table>
  <div class="net"><div><small>Net Pay Payable</small><div class="words">${esc(D.inWords)}</div></div><b>${esc(M(c.net))}</b></div>
  <div class="sigs"><div class="sig">Authorised Signatory${S.set.owner?' · '+esc(S.set.owner):''}</div><div class="sig">Employee Signature · ${esc(e.name)}</div></div>
  <div class="ft"><span>Computer-generated payslip</span><span>Generated ${dmy(today())}</span></div>
  </div></div><div class="nopr"><button class="btn" onclick="print()">Print / Save PDF</button></div></body></html>`;
  saveFile(fnm(D)+'.html',html);
}

async function slipPdf(){
  const D=slipData(_sid);
  if(!window.jspdf||hasNonLatin(S.set.name)||hasNonLatin(D.e.name)||hasNonLatin(D.e.role)){
    if(window.jspdf)toast('Non-Latin script detected — opened Unicode printable view');
    return slipHtml();
  }
  await prepLogo();
  const{jsPDF}=window.jspdf,d=new jsPDF({unit:'pt',format:'a4'}),W=595,m=36,cw=W-2*m;
  const brand=brandHex(),[br,bg,bb]=hexToRgb(brand),[sr,sg,sb]=hexToRgb(tintHex(brand,0.9));
  const rs=s=>pdfSafe(s).replace(/[^ -ÿ]/g,'');
  // Header band
  d.setFillColor(br,bg,bb);d.rect(0,0,W,104,'F');
  d.setTextColor(255);d.setFont('helvetica','bold');d.setFontSize(20);d.text(rs(S.set.name)||'Company',m,40);
  d.setFont('helvetica','normal');d.setFontSize(9);d.text(d.splitTextToSize(rs(coInfo()),cw-90)[0]||'',m,58);
  d.setFillColor(255,255,255);d.roundedRect(m,70,220,20,10,10,'F');
  d.setTextColor(br,bg,bb);d.setFont('helvetica','bold');d.setFontSize(8.5);
  d.text(rs('PAYSLIP  ·  '+mlabel(st.ym).toUpperCase()+'  ·  '+(D.c.paid?'PAID':(D.c.status||'DRAFT').toUpperCase())),m+10,83);
  logoPdf(d,W+4,22,60);
  // Employee metadata box
  let y=124;
  d.setFillColor(sr,sg,sb);d.setDrawColor(210,222,218);d.roundedRect(m,y,cw,74,10,10,'FD');
  const meta=[['EMPLOYEE NAME',D.e.name],['EMPLOYEE ID',D.e.code||'-'],['DESIGNATION',D.e.role||'Staff'],['JOINED DATE',D.e.join?dmy(D.e.join):'-'],['PAYMENT MODE',D.c.payMode||'Not recorded'],['REFERENCE',D.c.payRef||'-']];
  meta.forEach(([l,v],i)=>{
    const x=m+14+(i%3)*(cw/3),yy=y+18+Math.floor(i/3)*32;
    d.setFont('helvetica','bold');d.setFontSize(6.8);d.setTextColor(80,98,92);d.text(l,x,yy);
    d.setFont('helvetica','bold');d.setFontSize(10.5);d.setTextColor(20,29,26);d.text(rs(v).slice(0,24),x,yy+13);
  });
  // Attendance 4x2 grid
  y+=92;
  d.setFont('helvetica','bold');d.setFontSize(8);d.setTextColor(br,bg,bb);d.text('ATTENDANCE SUMMARY',m,y);y+=8;
  const att=[['WORKING DAYS',D.c.pres],['WEEKLY OFFS',D.c.woPaid||0],['HOLIDAYS',D.c.holiday],['ABSENT',D.c.ab],['PAID LEAVE',D.c.lv],['HALF DAYS',D.c.half],['UNPAID LEAVE',D.c.unpaid],['EXTRA TIME',hm(D.c.xm)]];
  const aw=(cw-18)/4;
  att.forEach(([l,v],i)=>{
    const x=m+(i%4)*(aw+6),yy=y+Math.floor(i/4)*42;
    d.setFillColor(246,249,248);d.setDrawColor(220,230,226);d.roundedRect(x,yy,aw,36,6,6,'FD');
    d.setFont('helvetica','bold');d.setFontSize(6.5);d.setTextColor(95,112,106);d.text(l,x+aw/2,yy+13,{align:'center'});
    d.setFont('helvetica','bold');d.setFontSize(11);d.setTextColor(20,29,26);d.text(rs(v),x+aw/2,yy+28,{align:'center'});
  });
  // Two-column Earnings vs Deductions table
  y+=106;
  const hw=cw/2;
  d.setFillColor(sr,sg,sb);d.setDrawColor(202,216,211);d.rect(m,y,cw,24,'FD');
  d.line(m+hw,y,m+hw,y+24);
  d.setFont('helvetica','bold');d.setFontSize(8.5);d.setTextColor(20,29,26);
  d.text('EARNINGS',m+10,y+15);d.text('AMOUNT',m+hw-10,y+15,{align:'right'});
  d.text('DEDUCTIONS',m+hw+10,y+15);d.text('AMOUNT',m+cw-10,y+15,{align:'right'});
  y+=24;
  const rows=Math.max(D.earnings.length,D.deductions.length,3);
  for(let i=0;i<rows;i++){
    const er=D.earnings[i],dr=D.deductions[i];
    d.setDrawColor(225,233,230);d.rect(m,y,cw,24,'S');d.line(m+hw,y,m+hw,y+24);
    d.setFont('helvetica','normal');d.setFontSize(9.5);d.setTextColor(20,29,26);
    if(er){d.text(rs(er[0]),m+10,y+15);d.text(rs(M(er[1])),m+hw-10,y+15,{align:'right'})}
    if(dr){d.text(rs(dr[0]),m+hw+10,y+15);d.text(rs(M(dr[1])),m+cw-10,y+15,{align:'right'})}
    y+=24;
  }
  d.setFillColor(240,246,244);d.setDrawColor(198,212,207);d.rect(m,y,cw,26,'FD');d.line(m+hw,y,m+hw,y+26);
  d.setFont('helvetica','bold');d.setFontSize(9.5);
  d.text('Total Earnings',m+10,y+16);d.text(rs(M(D.totEarn)),m+hw-10,y+16,{align:'right'});
  d.text('Total Deductions',m+hw+10,y+16);d.text(rs(M(D.totDed)),m+cw-10,y+16,{align:'right'});
  // Net Pay box + Amount in words
  y+=46;
  d.setFillColor(br,bg,bb);d.roundedRect(m,y,cw,64,12,12,'F');
  d.setTextColor(255);d.setFont('helvetica','bold');d.setFontSize(9);d.text('NET PAY PAYABLE',m+18,y+24);
  d.setFont('helvetica','italic');d.setFontSize(8.5);d.text(d.splitTextToSize(rs(D.inWords),cw-190)[0]||'',m+18,y+44);
  d.setFont('helvetica','bold');d.setFontSize(22);d.text(rs(M(D.c.net)),m+cw-18,y+40,{align:'right'});
  // Signature blocks
  y+=120;
  d.setDrawColor(150,165,160);
  d.line(m,y,m+180,y);d.line(m+cw-180,y,m+cw,y);
  d.setFont('helvetica','normal');d.setFontSize(8.5);d.setTextColor(80,98,92);
  d.text(rs('Authorised Signatory'+(S.set.owner?' - '+S.set.owner:'')),m,y+14);
  d.text(rs('Employee Signature - '+D.e.name),m+cw-180,y+14);
  // Footer
  d.setFontSize(8);d.setTextColor(120);
  d.text(rs('Computer-generated payslip · '+S.set.name),m,808);
  d.text('Generated '+dmy(today()),W-m,808,{align:'right'});
  saveFile(fnm(D)+'.pdf',d.output('arraybuffer'));
}
const stg=els=>[...els].forEach((el,i)=>el.style.setProperty('--i',Math.min(i,10)));
function cnt(){if(S.set.anim===false||matchMedia('(prefers-reduced-motion:reduce)').matches)return;document.querySelectorAll('.st b').forEach(b=>{const m=b.textContent.match(/[\d,]+/);if(!m)return;const to=+m[0].replace(/,/g,''),pre=b.textContent.slice(0,m.index),suf=b.textContent.slice(m.index+m[0].length);if(!(to>0))return;const t0=performance.now();(function f(t){const k=Math.min(1,(t-t0)/800),v=Math.round(to*(1-Math.pow(1-k,3)));b.textContent=pre+v.toLocaleString(S.set.nf=='intl'?'en-US':'en-IN')+suf;if(k<1)requestAnimationFrame(f)})(t0)})}
document.addEventListener('pointerdown',e=>{const b=e.target.closest('.btn,.ib,.fab,.seg button,.ni .ind,.ch');if(!b)return;const r=b.getBoundingClientRect(),s=Math.max(r.width,r.height)*2,x=document.createElement('span');x.className='rp';x.style.cssText='width:'+s+'px;height:'+s+'px;left:'+(e.clientX-r.left-s/2)+'px;top:'+(e.clientY-r.top-s/2)+'px';b.appendChild(x);setTimeout(()=>x.remove(),600)});

q('#dlg').addEventListener('keydown',e=>{if(e.key=='Enter'&&e.target.tagName=='INPUT'&&e.target.type!='file'){const b=q('#dlg .da .btn:last-child');if(b&&b.tagName=='BUTTON')b.click()}});
const TT={dash:'Home',att:'Attendance',emp:'Team',acc:'Accounts',set:'Settings'};
const isDark=()=>S.set.theme=='dark'||(S.set.theme=='auto'&&matchMedia('(prefers-color-scheme:dark)').matches);
function topbar(){const t=today(),rec=S.att[t]||{},n=AE().length,pr=AE().filter(e=>(rec[e.id]&&(rec[e.id].s=='P'||rec[e.id].s=='H'))||(pd(t).getDay()===termsAt(e,t).wo&&!rec[e.id])).length;
return`<div class="tb"><div class="tl ${S.set.logo?'has':''}">${S.set.logo?`<img src="${S.set.logo}" alt="">`:'<i class="ms">storefront</i>'}</div><div class="tt"><small>${esc(S.set.name)}</small><b>${TT[st.page]}</b></div><span class="sp"></span>${n?`<button class="chip2" aria-label="Today's attendance: ${pr} of ${n}" onclick="st.day='${t}';st.view='day';go('att')"><i class="ms">how_to_reg</i><span>${pr}/${n}</span><em>today</em></button>`:''}${S.set.pinHash?`<button class="ib" title="Lock app" aria-label="Lock app" onclick="lockApp()"><i class="ms">lock</i></button>`:''}<button class="ib set ${st.page=='set'?'on':''}" title="Settings" aria-label="Settings" onclick="go('set')"><i class="ms">settings</i></button></div>`}

function syncBarDepth(){
  const topEl=q('#top'),navEl=q('#nav');
  if(!S.set.done){
    document.body.removeAttribute('data-top-under');
    document.body.removeAttribute('data-bot-under');
    if(topEl)topEl.dataset.s='';
    if(navEl)navEl.dataset.s='';
    return;
  }
  const y=window.scrollY||0;
  const maxY=Math.max(0,document.documentElement.scrollHeight-window.innerHeight);
  const hasUnderTop=y>8;
  const hasUnderBot=maxY>12&&y<maxY-12;
  if(topEl)topEl.dataset.s=hasUnderTop?'1':'';
  if(navEl)navEl.dataset.s=hasUnderBot?'1':'';
  document.body.dataset.topUnder=hasUnderTop?'1':'';
  document.body.dataset.botUnder=hasUnderBot?'1':'';
}
window.addEventListener('scroll',syncBarDepth,{passive:true});
window.addEventListener('resize',syncBarDepth,{passive:true});

let _pd={},_dirty={};
const idb=()=>new Promise((res,rej)=>{const r=indexedDB.open('upay_docs',1);r.onupgradeneeded=()=>r.result.createObjectStore('d');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});
async function dbSet(k,v){const d=await idb();return new Promise((res,rej)=>{const t=d.transaction('d','readwrite');v==null?t.objectStore('d').delete(k):t.objectStore('d').put(v,k);t.oncomplete=res;t.onerror=()=>rej(t.error)})}
async function dbGet(k){const d=await idb();return new Promise(res=>{const r=d.transaction('d').objectStore('d').get(k);r.onsuccess=()=>res(r.result);r.onerror=()=>res(null)})}
function shrink(file,max,qy,sq){return new Promise((res,rej)=>{const u=URL.createObjectURL(file),im=new Image();im.onload=()=>{const w=im.width,h=im.height,s=Math.min(w,h),sw=sq?s:w,sh=sq?s:h,sx=sq?(w-s)/2:0,sy=sq?(h-s)/2:0,k=Math.min(1,max/Math.max(sw,sh)),c=document.createElement('canvas');c.width=Math.round(sw*k);c.height=Math.round(sh*k);c.getContext('2d').drawImage(im,sx,sy,sw,sh,0,0,c.width,c.height);URL.revokeObjectURL(u);res(c.toDataURL('image/jpeg',qy))};im.onerror=()=>rej();im.src=u})}
const nextCode=()=>'EMP-'+p(Math.max(S.seq||0,...S.emps.map(e=>parseInt((e.code||'').replace(/\D/g,''))||0))+1);
const endOf=e=>addT(e.shift||S.set.inT,Math.round(e.hours*60)),durOf=(s,t)=>{let m=tm(t)-tm(s);if(m<=0)m+=1440;return m};
function pv(k){const el=q('#pv-'+k);if(!el)return;const v=_pd[k];el.innerHTML=v?'<img src="'+v+'" alt="">':(k=='photo'?'<i class="ms">person</i>':'<i class="ms">image</i><span>No file</span>')}
async function pick(k,i){const f=i.files[0];i.value='';if(!f)return;if(!f.type.startsWith('image/'))return toast('Please choose an image file');try{_pd[k]=await shrink(f,k=='photo'?320:1100,k=='photo'?.8:.72,k=='photo');_dirty[k]=1;pv(k)}catch(x){toast('Could not read that image')}}
function clr(k){_pd[k]=null;_dirty[k]=1;pv(k)}
async function loadDocs(id){try{for(const k of['aadhaar','doc']){const v=await dbGet(id+':'+k);if(v&&!_dirty[k]){_pd[k]=v;pv(k)}}}catch(x){}}
function dur(){const s=q('#fi').value,t=q('#fe').value;q('#fdur').textContent=s&&t?'Duty length: '+hm(durOf(s,t))+(tm(t)<=tm(s)?' (overnight shift)':''):''}
function empDlgBase(id){const e=id?emp(id):{code:nextCode(),name:'',role:'',salary:'',hours:S.set.dhrs||9,wo:S.set.dwo??0};_pd={photo:e.photo||null,aadhaar:null,doc:null};_dirty={};const sh=e.shift||S.set.inT,en=id?endOf(e):addT(sh,Math.round((S.set.dhrs||9)*60));
open(`<h2>${id?'Edit':'Add'} employee</h2><div class="ph"><div class="av big" id="pv-photo"></div><div class="ac"><label class="btn t"><i class="ms">add_a_photo</i>Photo<input type="file" accept="image/*" hidden onchange="pick('photo',this)"></label><button class="btn o" onclick="clr('photo')">Remove</button></div></div>
<div class="g2"><label class="f">Employee ID (assigned automatically)<input id="fc" value="${esc(e.code||'')}" readonly tabindex="-1" style="opacity:.75"></label><label class="f">Gender<select id="fg">${['','Male','Female','Other'].map(g=>`<option value="${g}" ${e.gender==g?'selected':''}>${g||'Select'}</option>`).join('')}</select></label></div>
<label class="f">Full name<input id="fn" value="${esc(e.name)}"></label><label class="f">Role<input id="fr" value="${esc(e.role||'')}" placeholder="e.g. Cashier, Sales, Manager"></label>
<div class="g2"><label class="f">Date of birth<input id="fd" type="date" value="${e.dob||''}"></label><label class="f">Joined date<input id="fj" type="date" value="${e.join||''}"></label></div>
<div class="g2"><label class="f">Contact number<input id="fp" type="tel" inputmode="tel" value="${esc(e.phone||'')}"></label><label class="f">Email ID<input id="fm" type="email" value="${esc(e.email||'')}"></label></div>
<label class="f">Monthly salary<input id="fs" type="number" min="0" value="${e.salary}"></label>
<div class="g2"><label class="f">Duty starts<input id="fi" type="time" value="${sh}" oninput="dur()"></label><label class="f">Duty ends<input id="fe" type="time" value="${en}" oninput="dur()"></label></div><p id="fdur" class="hint2"></p>
<label class="f">Weekly off<select id="fw">${DN.map((d,i)=>`<option value="${i}" ${e.wo==i?'selected':''}>${d}</option>`).join('')}<option value="-1" ${e.wo<0?'selected':''}>None</option></select></label>
<label class="f">Employment status<select id="fst">${[['active','Active'],['inactive','Inactive'],['left','Left the company']].map(([v,l])=>`<option value="${v}" ${(e.status||'active')==v?'selected':''}>${l}</option>`).join('')}</select></label><label class="ck"><input type="checkbox" id="fot" ${e.ot===false?'':'checked'}><span>Eligible for overtime pay</span></label>
<h3 class="sec">Documents</h3>${[['aadhaar','Aadhaar card'],['doc','Other document']].map(([k,l])=>`<div class="f">${l} (image)<div class="dp" id="pv-${k}"></div><div class="ac"><label class="btn t"><i class="ms">upload</i>Upload<input type="file" accept="image/*" hidden onchange="pick('${k}',this)"></label><button class="btn o" onclick="clr('${k}')">Remove</button></div></div>`).join('')}
<div class="da sk"><button class="btn o" onclick="shut()">Cancel</button><button class="btn" onclick="saveEmp('${id||''}')">Save</button></div>`);dur();['photo','aadhaar','doc'].forEach(pv);if(id)loadDocs(id)}



function loadScript(u){return new Promise((res,rej)=>{if(document.querySelector('script[src="'+u+'"]'))return res();const s=document.createElement('script');s.src=u;s.onload=res;s.onerror=rej;document.head.appendChild(s)})}
const dmy=s=>s?fmtD(s):'',ageOf=s=>s?Math.floor((Date.now()-pd(s))/31557600000):'';
async function docFlags(){const o={};for(const e of S.emps){try{o[e.id]=[!!await dbGet(e.id+':aadhaar'),!!await dbGet(e.id+':doc')]}catch(_){o[e.id]=[false,false]}}return o}

async function expPdf(){if(!S.emps.length)return toast('No employees to export');if(!window.jspdf||hasNonLatin(S.set.name)||S.emps.some(e=>hasNonLatin(e.name)||hasNonLatin(e.role))){if(window.jspdf)toast('Non-Latin script detected — opened Unicode printable view');return printEmployees()}toast('Preparing PDF...');await prepLogo();
const{jsPDF}=window.jspdf,d=new jsPDF({unit:'pt',format:'a4'}),W=595,G=hexToRgb(brandHex()),K=[20,29,26],rs=s=>String(s??'').replace(/₹/g,'Rs. ').replace(/−/g,'-').replace(/[^\x20-\xff]/g,''),
fit=(t,w)=>{let s=rs(t);if(d.getTextWidth(s)<=w)return s;while(s.length>1&&d.getTextWidth(s+'..')>w)s=s.slice(0,-1);return s+'..'},
band=sub=>{d.setFillColor(...G);d.rect(0,0,W,78,'F');d.setTextColor(255);d.setFont('helvetica','bold');d.setFontSize(18);d.text(rs(S.set.name)||'Employees',40,38);d.setFont('helvetica','normal');d.setFontSize(10);d.text(sub,40,57);logoPdf(d,W,12,54)};
band('Employee directory · '+dmy(today()));
const tot=S.emps.reduce((a,e)=>a+e.salary,0),avg=S.emps.reduce((a,e)=>a+e.hours,0)/S.emps.length;
[['EMPLOYEES',String(S.emps.length)],['MONTHLY PAYROLL',rs(M(tot))],['AVG DUTY / DAY',hm(Math.round(avg*60))]].forEach(([l,v],i)=>{const x=40+i*177.5;d.setFillColor(232,240,236);d.roundedRect(x,98,160,56,14,14,'F');d.setTextColor(90);d.setFont('helvetica','normal');d.setFontSize(8);d.text(l,x+14,118);d.setTextColor(...K);d.setFont('helvetica','bold');d.setFontSize(16);d.text(v,x+14,142)});
const cols=[['ID',40,46],['NAME',86,112],['ROLE',198,84],['CONTACT',282,80],['JOINED',362,72],['DUTY',434,62]],
th=y=>{d.setFillColor(...G);d.roundedRect(40,y,515,22,8,8,'F');d.setTextColor(255);d.setFont('helvetica','bold');d.setFontSize(7.5);cols.forEach(([t,x])=>d.text(t,x+6,y+14));d.text('SALARY',549,y+14,{align:'right'})};
let y=176;th(y);y+=38;
S.emps.forEach((e,i)=>{if(y>780){d.addPage();th(40);y=78}if(i%2==0){d.setFillColor(238,244,241);d.rect(40,y-14,515,24,'F')}
d.setTextColor(...K);d.setFont('helvetica','bold');d.setFontSize(8.5);d.text(fit(e.code||'',cols[0][2]-6),46,y);d.setFont('helvetica','normal');
[[e.name,1],[e.role||'-',2],[e.phone||'-',3],[dmy(e.join)||'-',4],[(e.shift||S.set.inT)+'-'+endOf(e),5]].forEach(([t,c])=>d.text(fit(t,cols[c][2]-8),cols[c][1]+6,y));d.text(rs(M(e.salary)),549,y,{align:'right'});y+=24});
for(const e of S.emps){d.addPage();band('Employee profile');
if(e.photo){try{d.addImage(await sqImg(e.photo,192),'PNG',40,100,96,96)}catch(_){}}else{d.setFillColor(222,232,227);d.roundedRect(40,100,96,96,31,31,'F');d.setTextColor(...G);d.setFont('helvetica','bold');d.setFontSize(34);d.text(rs((e.name.trim()[0]||'?')).toUpperCase()||'?',88,160,{align:'center'})}
d.setTextColor(...K);d.setFont('helvetica','bold');d.setFontSize(22);d.text(fit(e.name,390)||'Employee',156,128);d.setFont('helvetica','normal');d.setFontSize(11);d.setTextColor(90);d.text(rs(e.role||'Staff'),156,148);
d.setFillColor(167,240,224);d.roundedRect(156,160,74,22,11,11,'F');d.setTextColor(0,32,27);d.setFont('helvetica','bold');d.setFontSize(10);d.text(rs(e.code||''),193,175,{align:'center'});
const cells=[['GENDER',e.gender],['DATE OF BIRTH',e.dob?dmy(e.dob)+' ('+ageOf(e.dob)+' yrs)':''],['JOINED DATE',dmy(e.join)],['CONTACT NUMBER',e.phone],['EMAIL ID',e.email],['MONTHLY SALARY',M(e.salary)],['DUTY TIME',(e.shift||S.set.inT)+' - '+endOf(e)+' ('+hm(Math.round(e.hours*60))+')'],['WEEKLY OFF',e.wo<0?'None':DN[e.wo]],['STATUS',stTxt(e)],['OVERTIME PAY',e.ot===false?'Not eligible':'Eligible']];
cells.forEach(([l,v],i)=>{const x=40+(i%2)*265,yy=222+Math.floor(i/2)*50;d.setFillColor(238,244,241);d.roundedRect(x,yy,250,40,10,10,'F');d.setFont('helvetica','normal');d.setFontSize(7.5);d.setTextColor(100);d.text(l,x+12,yy+15);d.setFont('helvetica','bold');d.setFontSize(11);d.setTextColor(...K);d.text(fit(v||'-',226),x+12,yy+31)});
d.setFont('helvetica','bold');d.setFontSize(9);d.setTextColor(...G);d.text('DOCUMENTS',40,482);d.setDrawColor(200);d.line(40,488,555,488);
d.setFillColor(238,244,241);d.roundedRect(40,504,515,62,14,14,'F');d.setFont('helvetica','bold');d.setFontSize(10);d.setTextColor(...G);d.text('IDENTITY DOCUMENTS',54,526);d.setFont('helvetica','normal');d.setFontSize(9);d.setTextColor(90);d.text('Document images are intentionally excluded from PDF exports for employee privacy.',54,545)}
const n=d.getNumberOfPages();for(let i=1;i<=n;i++){d.setPage(i);d.setFont('helvetica','normal');d.setFontSize(8);d.setTextColor(120);d.text(rs(S.set.name)+' · Confidential employee records',40,825);d.text('Page '+i+' of '+n+' · '+dmy(today()),555,825,{align:'right'})}
saveFile('Employees-'+today()+'.pdf',d.output('arraybuffer'))}
Object.assign(st,{q:'',sq:false,sort:'code',dir:1});
const SORTS={code:'Employee ID',name:'Name',role:'Role',join:'Joined date',salary:'Salary'};

function _nextDayStr(ds){const d=pd(ds);d.setDate(d.getDate()+1);return dstr(d.getFullYear(),d.getMonth(),d.getDate())}
function empExitDlg(id){
  const e=emp(id);if(!e)return;
  open(`<h2>Mark ${esc(e.name)} as Left</h2><p class="muted" style="margin-bottom:12px">Attendance will stop expecting marks after their last working day. Past days stay intact.</p><label class="f">Last working day<input id="ex-date" type="date" value="${esc(e.exitDate||today())}"></label><label class="f">Exit note (optional)<input id="ex-note" value="${esc(e.exitNote||'')}" placeholder="e.g. Resigned, final settlement cleared"></label><div class="da"><button class="btn o" onclick="shut();render()">Cancel</button><button class="btn d" onclick="confirmEmpExit('${id}')">Save exit date</button></div>`);
}
function confirmEmpExit(id){
  const e=emp(id);if(!e)return;
  const ds=q('#ex-date')?.value||today();
  const note=(q('#ex-note')?.value||'').trim();
  const eff=_nextDayStr(ds);
  if(!e.initialTerms)e.initialTerms={salary:e.salary,hours:e.hours,wo:e.wo,shift:e.shift||S.set.inT,ot:e.ot!==false,status:e.status||'active',join:e.join||''};
  e.termsHistory=Array.isArray(e.termsHistory)?e.termsHistory:[];
  const cur=termsAt(e,ds);
  e.termsHistory=e.termsHistory.filter(h=>h.from<=ds);
  e.termsHistory.push({from:eff,values:{...cur,status:'left'}});
  e.status='left';e.exitDate=ds;e.exitNote=note;
  audit('Employee left',`${e.code||e.name} · last day ${ds}${note?' · '+note:''}`);
  save();shut();render();toast(`${e.name} marked Left (last day ${dmy(ds)})`);
}
function setEmpStatus(id,status){
  const e=emp(id);if(!e)return;
  if(!['active','inactive','left'].includes(status))return;
  if(status==='left')return empExitDlg(id);
  const eff=today();
  if(!e.initialTerms)e.initialTerms={salary:e.salary,hours:e.hours,wo:e.wo,shift:e.shift||S.set.inT,ot:e.ot!==false,status:e.status||'active',join:e.join||''};
  e.termsHistory=Array.isArray(e.termsHistory)?e.termsHistory:[];
  const cur=termsAt(e,eff);
  e.termsHistory=e.termsHistory.filter(h=>h.from<eff);
  e.termsHistory.push({from:eff,values:{...cur,status}});
  e.status=status;
  if(status==='active'){delete e.exitDate;delete e.exitNote;}
  audit('Employee status changed',`${e.code||e.name} · ${status}`);
  save();render();toast(`${e.name} marked ${status}`);
}
function empExportDlg(fmt){
  const list=S.emps;
  if(!list.length)return toast('No employees to export');
  open(`<h2>Export employees (${fmt.toUpperCase()})</h2><div style="display:flex;gap:8px;margin-bottom:10px"><button type="button" class="btn o xs" onclick="document.querySelectorAll('.emp-ex-cb').forEach(c=>c.checked=true)">Select all</button><button type="button" class="btn o xs" onclick="document.querySelectorAll('.emp-ex-cb').forEach(c=>c.checked=false)">Clear</button></div><div style="max-height:42vh;overflow:auto;display:grid;gap:8px;margin-bottom:14px">${list.map(e=>`<label class="card row" style="padding:10px 12px;display:flex;align-items:center;gap:10px;cursor:pointer"><input type="checkbox" class="emp-ex-cb" value="${e.id}" checked style="width:18px;height:18px"><div><b>${esc(e.name)}</b><small style="display:block;color:var(--t2)">${esc(e.code||'')} · ${esc(e.status||'active')}</small></div></label>`).join('')}</div><div class="da"><button class="btn o" onclick="shut()">Cancel</button><button class="btn" onclick="runEmpExport('${fmt}')">Export selected</button></div>`);
}
async function runEmpExport(fmt){
  const ids=[...document.querySelectorAll('.emp-ex-cb:checked')].map(c=>c.value);
  if(!ids.length)return toast('Select at least one employee');
  const sel=S.emps.filter(e=>ids.includes(e.id));
  const head=['Employee ID','Name','Role','Status','Salary','Shift','Hours','Weekly off','Phone','Email','Joining'];
  const rows=sel.map(e=>[e.code||'',e.name,e.role||'Staff',e.status||'active',e.salary,e.shift||S.set.inT,e.hours,e.wo>=0?DN[e.wo]:'None',e.phone||'',e.email||'',e.join?dmy(e.join):'']);
  const sh={name:'Employees',title:'Employee Directory',sub:`${S.set.name} · ${sel.length} selected`,head,w:[11,22,14,10,12,9,7,11,14,22,12],rows};
  shut();
  if(fmt==='pdf')await toPdf([sh],'Employees.pdf');
  else await toXlsx([sh],'Employees.xlsx');
}

function teamList(){if(!st.fs)st.fs='active';const k=st.q.trim().toLowerCase();let L=S.emps.filter(e=>(st.fs=='all'||(e.status||'active')==st.fs)&&(!k||[e.name,e.code,e.role,e.phone,e.email].some(v=>String(v||'').toLowerCase().includes(k))));
const key=e=>st.sort=='salary'?e.salary:st.sort=='code'?(parseInt((e.code||'').replace(/\D/g,''))||0):st.sort=='join'?(e.join||''):String(e[st.sort]||'').toLowerCase();
L=[...L].sort((a,b)=>{const x=key(a),y=key(b);return(x<y?-1:x>y?1:0)*st.dir});
if(!L.length)return'<div class="card empty"><i class="ms">search_off</i><h2>No matches</h2><p>Try a different search.</p></div>';
return`<div class="eg">${L.map(e=>`<div class="card"><div class="ct"><div class="av">${e.photo?`<img src="${e.photo}" alt="">`:esc(e.name.trim()[0]||'?').toUpperCase()}</div><div class="ci"><b>${esc(e.name)}</b>${stChip(e)}<small>${esc(e.code||'')} · ${esc(e.role||'Staff')}</small><small>${e.phone?esc(e.phone)+' · ':''}${M(e.salary)}/mo</small><small>${e.shift||S.set.inT}–${endOf(e)} · Off: ${e.wo<0?'None':DN[e.wo]}</small></div><select class="st-sel st-${e.status||'active'} top-st" aria-label="Employee status" onchange="setEmpStatus('${e.id}',this.value)"><option value="active" ${(e.status||'active')==='active'?'selected':''}>Active</option><option value="inactive" ${e.status==='inactive'?'selected':''}>Inactive</option><option value="left" ${e.status==='left'?'selected':''}>Left</option></select></div><div class="chips"><button class="ch" onclick="empView('${e.id}')"><i class="ms">badge</i>Details</button><button class="ch" onclick="empDlg('${e.id}')"><i class="ms">edit</i>Edit</button></div></div>`).join('')}</div>`}



async function expXlsx(){
  if(!S.emps.length)return toast('No employees to export');
  const fl=await docFlags(),sheets=rptData('emp',st.ym);
  const sh=sheets[0];
  sh.head.push('Aadhaar uploaded','Other document');
  sh.w.push(16,16);
  sh.rows=sh.rows.map((r,i)=>[...r,fl[S.emps[i].id][0]?'Yes':'No',fl[S.emps[i].id][1]?'Yes':'No']);
  return toXlsx([sh],'Employees-'+today()+'.xlsx');
}
st.fs='active';
const AE=()=>S.emps.filter(e=>(e.status||'active')=='active'),PE=ym=>S.emps.filter(e=>(e.status||'active')=='active'||Object.keys(S.att).some(k=>k.startsWith(ym)&&S.att[k][e.id])),
stTxt=e=>({active:'Active',inactive:'Inactive',left:'Left the company'}[e.status||'active']),stChip=e=>(e.status||'active')=='active'?'':`<span class="chip ${e.status=='left'?'lf':''}">${e.status=='left'?'Left':'Inactive'}</span>`,
coInfo=()=>[(S.set.addr||'').replace(/\s*\n+\s*/g,', '),S.set.gst?'GSTIN '+S.set.gst:'',S.set.cphone,S.set.cemail].filter(Boolean).join(' | ');

function logoPng(file){return new Promise((res,rej)=>{const u=URL.createObjectURL(file),im=new Image();im.onload=()=>{const s=Math.min(im.width,im.height),c=document.createElement('canvas');c.width=c.height=Math.min(256,s);c.getContext('2d').drawImage(im,(im.width-s)/2,(im.height-s)/2,s,s,0,0,c.width,c.height);URL.revokeObjectURL(u);res({url:c.toDataURL('image/png'),ar:1})};im.onerror=()=>rej();im.src=u})}



function sqImg(src,px){return new Promise(res=>{const i=new Image();i.onload=()=>{const c=document.createElement('canvas');c.width=c.height=px;const x=c.getContext('2d'),r=px*.32,s=Math.min(i.width,i.height);x.beginPath();x.moveTo(r,0);x.arcTo(px,0,px,px,r);x.arcTo(px,px,0,px,r);x.arcTo(0,px,0,0,r);x.arcTo(0,0,px,0,r);x.closePath();x.clip();x.drawImage(i,(i.width-s)/2,(i.height-s)/2,s,s,0,0,px,px);res(c.toDataURL('image/png'))};i.onerror=()=>res(src);i.src=src})}
async function prepLogo(){window._lgSq=S.set.logo?await sqImg(S.set.logo,192):null}
function logoPdf(d,W,y,sz){if(window._lgSq)try{d.addImage(window._lgSq,'PNG',W-40-sz,y,sz,sz)}catch(_){}}
function coEdit(){st.cd={name:S.set.name||'',owner:S.set.owner||'',cphone:S.set.cphone||'',cemail:S.set.cemail||'',addr:S.set.addr||'',gst:S.set.gst||'',estd:S.set.estd||'',grace:S.set.grace||0,logo:S.set.logo||'',logoAR:S.set.logoAR||1};st.ce=true;render()}
function coCancel(){st.ce=false;st.cd=null;render()}
function coSave(){const d=st.cd;d.name=d.name.trim();d.owner=d.owner.trim();d.cphone=d.cphone.trim();d.cemail=d.cemail.trim();d.addr=d.addr.trim();d.gst=d.gst.trim().toUpperCase();d.grace=Math.max(0,Math.min(180,parseInt(d.grace)||0));
if(!d.name)return toast('Enter the company name');if(d.gst&&!/^\d{2}[A-Z]{5}\d{4}[A-Z][A-Z\d]Z[A-Z\d]$/.test(d.gst))return toast('GSTIN should be 15 characters, e.g. 27ABCDE1234F1Z5');
if(d.cphone&&!/^[+\d][\d\s-]{6,16}$/.test(d.cphone))return toast('Enter a valid contact number');if(d.cemail&&!/^\S+@\S+\.\S+$/.test(d.cemail))return toast('Enter a valid email address');
Object.assign(S.set,d);
try{saveMediaLS();if(window.indexedDB)dbSet('meta:logo',d.logo||null).catch(()=>{})}catch(_){}
save();st.ce=false;st.cd=null;render();toast('Company details saved')}


async function pickLogo(i){const f=i.files[0];i.value='';const dd=st.cd||st.sd;if(!f||!dd)return;if(!f.type.startsWith('image/'))return toast('Please choose an image file');try{const r=await logoPng(f);dd.logo=r.url;dd.logoAR=r.ar;render();toast(st.cd?'Logo ready. Tap Save to apply':'Logo added')}catch(_){toast('Could not read that image')}}
function sChk(d,s){const g=d.gst.trim().toUpperCase();if(s==1&&!d.name.trim())return'Enter your company name';if(s==2){if(g&&!/^\d{2}[A-Z]{5}\d{4}[A-Z][A-Z\d]Z[A-Z\d]$/.test(g))return'GSTIN should be 15 characters, e.g. 27ABCDE1234F1Z5';if(d.cphone.trim()&&!/^[+\d][\d\s-]{6,16}$/.test(d.cphone.trim()))return'Enter a valid contact number';if(d.cemail.trim()&&!/^\S+@\S+\.\S+$/.test(d.cemail.trim()))return'Enter a valid email address'}return''}
function sNext(){const e=sChk(st.sd,st.ss);if(e)return toast(e);if(st.ss>=3)return sFinish();st.ss++;window.scrollTo(0,0);render(1)}
function sBack(){st.ss=Math.max(0,st.ss-1);render(1)}
function sFinish(){const d=st.sd;S.set={...S.set,name:d.name.trim(),owner:d.owner.trim(),estd:d.estd||'',cphone:d.cphone.trim(),cemail:d.cemail.trim(),addr:d.addr.trim(),gst:d.gst.trim().toUpperCase(),grace:Math.max(0,Math.min(180,parseInt(d.grace)||0)),ot:+d.ot,cur:d.cur.trim()||'₹',logo:d.logo,logoAR:d.logoAR,done:true};try{saveMediaLS();if(window.indexedDB)dbSet('meta:logo',d.logo||null).catch(()=>{})}catch(_){}save();st.sd=null;st.ss=0;st.page='emp';window.scrollTo(0,0);render(1);toast('Setup complete. Add your first employee.')}
function setupPage(){if(!st.sd){st.sd={name:'',owner:'',estd:'',cphone:'',cemail:'',addr:'',gst:'',grace:0,ot:1,cur:'₹',logo:'',logoAR:1};st.ss=0}
const d=st.sd,s=st.ss,I=(l,k,t='text',x='')=>`<label class="f">${l}<input type="${t}" value="${esc(d[k]??'')}" ${x} oninput="st.sd.${k}=this.value"></label>`;
if(s==0)return`<div class="wel"><div class="tl big"><i class="ms">storefront</i></div><h1>Welcome</h1><p>Set up your company once, then add your team and start tracking attendance and payroll.</p></div><button class="btn lgb" onclick="sNext()">Get started<i class="ms">arrow_forward</i></button><button class="btn o lgb" onclick="bkDlg()"><i class="ms">restore</i>Restore from a backup</button>`;
const T=[['','',''],['Your company','This appears on payslips and reports.',`<div class="ph"><div class="tl lg2 ${d.logo?'has':''}">${d.logo?`<img src="${d.logo}" alt="">`:'<i class="ms">storefront</i>'}</div><div class="ac"><label class="btn t"><i class="ms">add_photo_alternate</i>Logo<input type="file" accept="image/*" hidden onchange="pickLogo(this)"></label><button class="btn o" onclick="st.sd.logo='';render()">Remove</button></div></div>${I('Company name','name','text','placeholder="e.g. My Store"')}${I('Owner name','owner')}<label class="f">Company establishment date (optional)<input type="date" value="${esc(d.estd||'')}" oninput="st.sd.estd=this.value"></label>`],
['Contact & tax','All optional. Shown on payslips.',`<div class="g2">${I('Contact number','cphone','tel')}${I('Email','cemail','email')}</div><label class="f">Address<textarea style="height:90px;font:inherit" oninput="st.sd.addr=this.value">${esc(d.addr||'')}</textarea></label>${I('GSTIN','gst','text','maxlength="15" placeholder="27ABCDE1234F1Z5" style="text-transform:uppercase"')}`],
['Payroll rules','You can change these later in Settings.',`<label class="f">Grace period for late arrival (minutes)<input type="number" min="0" max="180" inputmode="numeric" value="${esc(d.grace??0)}" oninput="st.sd.grace=this.value"></label><p class="sub" style="margin:-4px 0 14px">Arriving late within this time is not deducted from salary.</p><div class="f">Overtime pay<div class="seg">${[[0,'0 · None'],[1,'1×'],[1.5,'1.5×'],[2,'2×']].map(([v,l])=>`<button class="${+d.ot===v?'on':''}" onclick="st.sd.ot=${v};render()">${l}</button>`).join('')}</div></div>${curSelect((st.sd||st.cd||S.set).cur||S.set.cur,'onchange="const d=st.sd||st.cd||S.set;d.cur=this.value"')}`]][s];
return`<div class="card"><div class="dots">${[1,2,3].map(i=>`<i class="${i<=s?'on':''}"></i>`).join('')}</div><h2>${T[0]}</h2><p class="sub">${T[1]}</p>${T[2]}<div class="da"><button class="btn o" onclick="sBack()">Back</button><button class="btn" onclick="sNext()">${s==3?'Finish setup':'Next'}<i class="ms">${s==3?'check':'arrow_forward'}</i></button></div></div>`}
const ACC={blue:{l:['#0b5cad','#ffffff','#d3e4ff','#001c3b','#0b5cad','#2f80d1','#ffffff'],d:['#a4c8ff','#00315c','#0f4a82','#d3e4ff','#0d3d6e','#1a5aa0','#dbe9ff']},indigo:{l:['#4355b9','#ffffff','#dee0ff','#00105c','#4355b9','#6578d6','#ffffff'],d:['#bac3ff','#08218a','#293ca0','#dee0ff','#27358a','#3a4dae','#e2e4ff']},purple:{l:['#6a3fb0','#ffffff','#eaddff','#22005d','#6a3fb0','#8a63d2','#ffffff'],d:['#d0bcff','#381e72','#4f378a','#eaddff','#3f2a78','#5b43a0','#efe5ff']},rose:{l:['#b3245f','#ffffff','#ffd9e2','#3e001d','#b3245f','#d44a82','#ffffff'],d:['#ffb1c8','#5e1133','#7e2b4b','#ffd9e2','#6b1d3f','#92315a','#ffe3ea']},orange:{l:['#a14a00','#ffffff','#ffdcc2','#331200','#a14a00','#cf6a12','#ffffff'],d:['#ffb784','#4f2500','#6e3300','#ffdcc2','#6a3300','#8f4a0a','#ffe6d4']},green:{l:['#2e6b2a','#ffffff','#bff0b0','#002200','#2e6b2a','#4a8f43','#ffffff'],d:['#9fd88e','#0a3a00','#1f5217','#bff0b0','#1d4a17','#2d6a24','#d0f5c3']}},
ACN={teal:['Teal','#00695c'],blue:['Blue','#0b5cad'],indigo:['Indigo','#4355b9'],purple:['Purple','#6a3fb0'],rose:['Rose','#b3245f'],orange:['Orange','#a14a00'],green:['Green','#2e6b2a']};
function applyLook(){const h=document.documentElement,s=S.set,dk=isDark(),a=ACC[s.accent]||ACC.teal,V=['--p','--op','--pc','--opc','--h1','--h2','--oh'];
V.forEach((v,i)=>{if(a)h.style.setProperty(v,a[dk?'d':'l'][i]);else h.style.removeProperty(v)});
const am=dk&&s.amoled;[['--bg','#000'],['--sf','#0d1311'],['--sf2','#1a2420']].forEach(([v,c])=>{if(am)h.style.setProperty(v,c);else h.style.removeProperty(v)});
const c=h.classList;c.toggle('sh-md',s.shape=='md');c.toggle('sh-sq',s.shape=='sq');c.toggle('dn-c',s.dens=='cm');c.toggle('nl-a',s.dock=='ac');c.toggle('nochip',s.chip===false);c.toggle('nomk',s.mk===false);c.toggle('nomo',s.anim===false);c.toggle('f-sys',s.font=='sys');c.toggle('f-serif',s.font=='serif');
  const sz=+s.tsz||1;
  c.toggle('sz-sm',sz<=0.95);
  c.toggle('sz-md',sz>0.95&&sz<1.04);
  c.toggle('sz-lg',sz>=1.04&&sz<1.12);
  c.toggle('sz-xl',sz>=1.12);
  document.body.style.zoom='';
}
matchMedia('(prefers-color-scheme:dark)').addEventListener('change',()=>render());
function fmtD(s,wk){const d=pd(s),f=S.set.dfmt||'dmy',w=wk?d.toLocaleDateString('en-GB',{weekday:'short'})+', ':'';if(f=='iso')return w+s;if(f=='mdy')return w+d.toLocaleDateString('en-US',{month:'short',day:'2-digit',year:'numeric'});return w+d.toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric'})}
function setO(k,v){if(k=='tsz')v=+v;S.set[k]=v;save();if(k=='theme')theme();render()}
function tgl(k){S.set[k]=S.set[k]===false;save();render()}
function resetLook(){['accent','amoled','font','tsz','shape','dens','dock','chip','mk','anim','haptic','dfmt','nf','bkr'].forEach(k=>delete S.set[k]);S.set.theme='auto';save();theme();render()}
const GC=(t,c)=>`<div class="card" style="margin-bottom:12px"><h2>${t}</h2>${c}</div>`,FF=(l,c)=>`<div class="f">${l}${c}</div>`,
OS=(k,o,dv)=>`<div class="seg">${o.map(([v,l])=>`<button class="${(S.set[k]??dv)==v?'on':''}" onclick="setO('${k}','${v}')">${l}</button>`).join('')}</div>`,
SWr=(k,l,sub)=>`<div class="srow"><div><b>${l}</b><small>${sub}</small></div><button class="swt ${S.set[k]!==false?'on':''}" role="switch" aria-checked="${S.set[k]!==false}" onclick="tgl('${k}')"><i></i></button></div>`;
function cuPage(){const s=S.set;return GC('Colour & theme',FF('Theme',OS('theme',[['auto','Auto'],['light','Light'],['dark','Dark']],'auto'))+FF('Dark background',OS('amoled',[['','Standard'],['1','AMOLED black']],''))+FF('Accent colour',`<div class="sws">${Object.entries(ACN).map(([k,[l,c]])=>`<button class="swc ${(s.accent||'teal')==k?'on':''}" style="--c:${c}" onclick="setO('accent','${k}')"><i class="ms">check</i><span>${l}</span></button>`).join('')}</div>`))
+GC('Typography',FF('Font style',OS('font',[['','Expressive'],['sys','System'],['serif','Serif']],''))+FF('Text size',OS('tsz',[[0.92,'Small'],[1,'Default'],[1.08,'Large'],[1.16,'Extra large']],1)))
+GC('Shape & density',FF('Corner roundness',OS('shape',[['','Expressive'],['md','Balanced'],['sq','Sharp']],''))+FF('Density',OS('dens',[['','Comfortable'],['cm','Compact']],'')))
+GC('Navigation & header',FF('Dock labels',OS('dock',[['','Always'],['ac','Active only']],''))+SWr('chip','Present count in header','Shows how many are present today')+SWr('mk','Mark-all button in header','Quick “mark all present” for today'))
+GC('Home',SWr('bkr','Backup reminder','Remind me weekly to back up my data'))
+GC('Formats',FF('Date format',OS('dfmt',[['dmy','05 Jan 2026'],['mdy','Jan 05, 2026'],['iso','2026-01-05']],'dmy'))+FF('Number format',OS('nf',[['in','12,34,567'],['intl','1,234,567']],'in')))
+GC('Feel',SWr('anim','Animations','Page transitions, ripples and count-ups')+SWr('haptic','Haptic feedback','Light vibration on tap (supported phones)'))
+`<button class="btn o" onclick="ask('Reset all customisation options to their defaults?',resetLook)"><i class="ms">restart_alt</i>Reset customisation</button>`}



function coPage(){const s=S.set,ed=!!st.ce&&!!st.cd,d=st.cd||{},V=(l,v)=>`<div class="ps"><span>${l}</span><b style="text-align:right;white-space:pre-line">${v?esc(v):'<span style="color:var(--t2);font-weight:500">Not added</span>'}</b></div>`,
I=(l,k,t='text',x='')=>`<label class="f">${l}<input type="${t}" value="${esc(d[k]||'')}" ${x} oninput="st.cd.${k}=this.value"></label>`,lg=src=>`<div class="tl lg2 ${src?'has':''}">${src?`<img src="${src}" alt="">`:'<i class="ms">storefront</i>'}</div>`;
return'<div class="card">'+(ed?`<div class="ph">${lg(d.logo)}<div class="ac"><label class="btn t"><i class="ms">add_photo_alternate</i>Logo<input type="file" accept="image/*" hidden onchange="pickLogo(this)"></label><button class="btn o" onclick="st.cd.logo='';render()">Remove</button></div></div>${I('Company name','name')}${I('Owner name','owner')}<div class="g2">${I('Contact number','cphone','tel')}${I('Email','cemail','email')}</div><label class="f">Address<textarea style="height:90px;font:inherit" oninput="st.cd.addr=this.value">${esc(d.addr||'')}</textarea></label>${I('GSTIN','gst','text','maxlength="15" placeholder="27ABCDE1234F1Z5" style="text-transform:uppercase"')}<label class="f">Company establishment date<input type="date" value="${esc(d.estd||'')}" oninput="st.cd.estd=this.value"></label><label class="f">Grace period for late arrival (minutes)<input type="number" min="0" max="180" inputmode="numeric" value="${esc(d.grace??0)}" oninput="st.cd.grace=this.value"></label><div class="da"><button class="btn o" onclick="coCancel()">Cancel</button><button class="btn" onclick="coSave()"><i class="ms">check</i>Save</button></div>`
:`<div class="ph">${lg(s.logo)}<div><b style="font-size:20px">${esc(s.name)}</b></div><button class="btn t" style="margin-left:auto" onclick="coEdit()"><i class="ms">edit</i>Edit</button></div>${V('Owner',s.owner)}${V('Contact number',s.cphone)}${V('Email',s.cemail)}${V('Address',s.addr)}${V('GSTIN',s.gst)}${V('Established',s.estd?fmtD(s.estd):'')}${V('Grace period for late arrival',(s.grace||0)?s.grace+' minutes':'None')}`)+'</div>'}


/* ======================================================================
   ATTENDANCE & PAYROLL v1.3.0
   Reliability, payroll workflow, data protection, recovery and reports.
   Existing v1 data remains readable and is migrated in-place.
   ====================================================================== */

// Make sure state containers added in this version exist before rendering.
S = S && typeof S === 'object' && !Array.isArray(S) ? S : {emps:[],att:{},adj:{},hol:{},set:{}};
S.emps = Array.isArray(S.emps) ? S.emps : [];
S.att = S.att && typeof S.att === 'object' && !Array.isArray(S.att) ? S.att : {};
S.adj = S.adj && typeof S.adj === 'object' && !Array.isArray(S.adj) ? S.adj : {};
S.hol = S.hol && typeof S.hol === 'object' && !Array.isArray(S.hol) ? S.hol : {};
S.payroll = S.payroll && typeof S.payroll === 'object' ? S.payroll : {};
S.audit = Array.isArray(S.audit) ? S.audit : [];
S.leaveRequests = Array.isArray(S.leaveRequests) ? S.leaveRequests : [];
S.set = {...DEF, holidayPaid:true, holidayMult:2, weeklyOt:1, grace:0, ...S.set};

function isObj(v){return !!v && typeof v==='object' && !Array.isArray(v)}
function audit(action,detail=''){
  S.audit = Array.isArray(S.audit) ? S.audit : [];
  S.audit.unshift({at:new Date().toISOString(),action:String(action).slice(0,80),detail:String(detail||'').slice(0,220)});
  if(S.audit.length>500)S.audit.length=500;
}
function isPayrollLocked(ym,id){return !!(S.payroll&&S.payroll[ym]&&S.payroll[ym][id]&&S.payroll[ym][id].locked)}
function validClock(v){return typeof v==='string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v)}
function attendanceMinutes(r,e){
  if(!r)return 0;
  const hours=Math.max(0,Math.min(24,+e.hours||0));
  if(r.s==='L')return Math.round(hours*60);
  if(r.s==='H')return Math.round(hours*30);
  if(r.s!=='P'||!validClock(r.i)||!validClock(r.o)||r.i===r.o)return 0;
  let n=tm(r.o)-tm(r.i);if(n<0)n+=1440;return n;
}
// Display actual time worked; grace is applied only to payable regular time.
function mins(r,e){return attendanceMinutes(r,e)}
function termsBase(e){
  const src=e.initialTerms||e;
  return {salary:+src.salary||0,hours:+src.hours||0,wo:Number.isFinite(+src.wo)?+src.wo:0,shift:src.shift||S.set.inT,ot:src.ot!==false,status:src.status||'active',join:src.join||e.join||''};
}
function termsAt(e,ds){
  let t=termsBase(e);
  const hist=Array.isArray(e.termsHistory)?[...e.termsHistory].filter(x=>x&&x.from&&x.values&&x.from<=ds).sort((a,b)=>a.from.localeCompare(b.from)):[];
  for(const h of hist)t={...t,...h.values};
  return t;
}

function adjRecord(ym,id){
  return ((S.adj[ym]||{})[id])||{};
}
function adjTotals(a){
  const bonus=Math.max(0,+a.bonus||0);
  const items=Array.isArray(a.items)?a.items:[];
  if(items.length){
    const ded=items.filter(x=>x.type==='ded').reduce((s,x)=>s+Math.max(0,+x.amount||0),0);
    const adv=items.filter(x=>x.type==='adv').reduce((s,x)=>s+Math.max(0,+x.amount||0),0);
    const credit=items.filter(x=>x.type==='credit').reduce((s,x)=>s+Math.max(0,+x.amount||0),0);
    return{bonus,ded,adv,credit,items};
  }
  return{bonus,ded:Math.max(0,+a.ded||0),adv:Math.max(0,+a.adv||0),credit:Math.max(0,+a.credit||0),items:[]};
}
function signedDiff(aMin,bMin){
  let d=aMin-bMin;
  while(d>720)d-=1440;
  while(d<-720)d+=1440;
  return d;
}
function calcRaw(e,ym){
  const [y,m]=ym.split('-').map(Number),dim=new Date(y,m,0).getDate();
  const days=[];
  for(let d=1;d<=dim;d++){
    const ds=dstr(y,m-1,d),t=termsAt(e,ds),off=t.wo>=0&&new Date(y,m-1,d).getDay()===t.wo;
    days.push({d,ds,t,off,record:(S.att[ds]||{})[e.id]||null});
  }
  // Rule 1: Actual calendar days divisor (28 / 29 / 30 / 31)
  const calendarDays=dim;
  let wd=days.filter(x=>!x.off).length;
  let pres=0,ab=0,lv=0,half=0,unpaid=0,un=0,incomplete=0,holiday=0,woPaid=0;
  let reg=0,earlyArrMins=0,lateOutMins=0,lateDedMins=0,earlyLeaveMins=0,wkMins=0,holidayMins=0,grossRaw=0,baselineRate=0,wkExtra=0;
  const grace=Math.max(0,Math.min(180,+S.set.grace||0));
  const otMult=Math.max(0,+S.set.ot||0);
  const weeklyMult=Math.max(0,S.set.weeklyOt!==undefined?+S.set.weeklyOt:otMult);
  const holMult=Math.max(0,S.set.holidayMult!==undefined?+S.set.holidayMult:2);
  const holPaid=S.set.holidayPaid!==false;

  for(const x of days){
    const {ds,t,off,record:rec}=x;
    const exp=Math.round(Math.max(0,+t.hours||0)*60),salary=Math.max(0,+t.salary||0);
    // Daily rate = salary / actual calendar days; per-minute rate = daily rate / shift minutes
    const rate=exp>0&&calendarDays>0?salary/(exp*calendarDays):0;
    if(!baselineRate&&rate)baselineRate=rate;
    if(t.join&&ds<t.join)continue;
    if(t.status!=='active'&&!rec)continue;

    // Rule 4: Weekly off is FIXED paid (1x daily rate); working on weekoff earns normal shift pay on top
    // (full shift = 2x total for that day; OT & deductions apply only to the working shift portion)
    if(off){
      if(ds<=today()||!!rec){woPaid++;reg+=exp;grossRaw+=rate*exp}
      if(rec&&rec.s==='P'){
        if(!validClock(rec.i)||!validClock(rec.o)||rec.i===rec.o){incomplete++;continue}
        pres++;
        const sStart=validClock(t.shift)?tm(t.shift):tm(S.set.inT);
        const sEnd=(sStart+exp)%1440;
        const arrDiff=signedDiff(tm(rec.i),sStart),depDiff=signedDiff(tm(rec.o),sEnd);
        const earlyIn=arrDiff<0?-arrDiff:0,lateIn=arrDiff>0?arrDiff:0;
        const lateCut=lateIn>grace?lateIn:0;
        const earlyLeave=depDiff<0?-depDiff:0;
        const lateOut=depDiff>0?depDiff:0;
        const workReg=Math.max(0,exp-lateCut-earlyLeave);
        const actual=attendanceMinutes(rec,t);
        wkMins+=actual;wkExtra+=earlyIn+lateOut;
        earlyArrMins+=earlyIn;lateOutMins+=lateOut;lateDedMins+=lateCut;earlyLeaveMins+=earlyLeave;
        // Fixed weekly off base stays untouched; add the working shift pay + OT on top
        grossRaw+=rate*(workReg+(t.ot?(earlyIn+lateOut)*otMult:0));
      }
      continue;
    }

    // Rule 4: Public holidays are paid by default (1x daily rate)
    if(S.hol[ds]){
      if(ds>today()&&!rec)continue;
      holiday++;
      if(holPaid){reg+=exp;grossRaw+=rate*exp}
      if(rec&&rec.s==='P'){
        const actual=attendanceMinutes(rec,t);
        if(actual>0){
          pres++;holidayMins+=actual;
          if(t.ot){
            const extraMult=Math.max(0,holMult-(holPaid?1:0));
            grossRaw+=rate*actual*extraMult;
          }
        }else incomplete++;
      }else if(rec&&rec.s==='L'){lv++}
      else if(rec&&rec.s==='H'){half++;if(holPaid){reg-=exp/2;grossRaw-=rate*exp/2}}
      else if(rec&&rec.s==='U'){unpaid++;if(holPaid){reg-=exp;grossRaw-=rate*exp}}
      else if(rec&&rec.s==='A'){ab++;if(holPaid){reg-=exp;grossRaw-=rate*exp}}
      continue;
    }

    // Unmarked past/current day — compulsory before payslip generation
    if(!rec){
      if(ds<=today()&&t.status==='active')un++;
      continue;
    }
    if(rec.s==='A'){ab++;continue}
    if(rec.s==='U'){unpaid++;continue}
    if(rec.s==='L'){lv++;reg+=exp;grossRaw+=rate*exp;continue}
    // Rule 5: Half day = fixed 50%
    if(rec.s==='H'){half++;reg+=exp/2;grossRaw+=rate*exp/2;continue}

    if(rec.s==='P'){
      if(!validClock(rec.i)||!validClock(rec.o)||rec.i===rec.o){incomplete++;continue}
      pres++;
      const sStart=validClock(t.shift)?tm(t.shift):tm(S.set.inT);
      const sEnd=(sStart+exp)%1440;
      const inM=tm(rec.i),outM=tm(rec.o);

      // Arrival delta vs shift start (negative = early arrival, positive = late arrival)
      const arrDiff=signedDiff(inM,sStart);
      const earlyIn=arrDiff<0?-arrDiff:0;
      const lateIn=arrDiff>0?arrDiff:0;
      // Rule 2: Grace — deduct ALL late minutes once grace is crossed
      const lateCut=lateIn>grace?lateIn:0;

      // Departure delta vs shift end (negative = early leaving, positive = late logout / OT)
      const depDiff=signedDiff(outM,sEnd);
      // Rule 2: Early leaving — NO grace, deduct every minute left early
      const earlyLeave=depDiff<0?-depDiff:0;
      // Rule 3: OT starts immediately after shift end, per minute
      const lateOut=depDiff>0?depDiff:0;

      const payableRegular=Math.max(0,exp-lateCut-earlyLeave);
      reg+=payableRegular;
      earlyArrMins+=earlyIn;
      lateOutMins+=lateOut;
      lateDedMins+=lateCut;
      earlyLeaveMins+=earlyLeave;

      // Rule 2 & 3: Early arrival paid per minute (1x) + late logout paid per minute (OT multiplier)
      grossRaw+=rate*(payableRegular+(t.ot?(earlyIn+lateOut)*otMult:0));
    }
  }
  const a=adjRecord(ym,e.id);
  const {bonus,ded,adv,credit,items}=adjTotals(a);
  const gross=Math.round(grossRaw);
  const net=Math.round(gross+bonus-ded-adv-credit);
  const legacyPaid=!!a.paid,status=a.status||(legacyPaid?'paid':'draft');
  return {
    un,incomplete,wd,woPaid,calendarDays,pres,ab,lv,half,unpaid,holiday,rate:baselineRate,
    reg,ot:lateOutMins,earlyArr:earlyArrMins,lateDed:lateDedMins,earlyLeave:earlyLeaveMins,
    wk:wkMins,holidayWork:holidayMins,xm:earlyArrMins+lateOutMins-wkExtra+wkMins+holidayMins,
    gross,bonus,ded,adv,credit,items,paid:status==='paid',status,net,payMode:a.mode||'',payRef:a.ref||''
  };
}
function calc(e,ym){
  const lock=S.payroll&&S.payroll[ym]&&S.payroll[ym][e.id];
  if(lock&&lock.locked&&lock.snapshot)return {...lock.snapshot,status:'paid',paid:true};
  return calcRaw(e,ym);
}
function canEditDay(ds,id){const ym=ds.slice(0,7),e=emp(id),status=e?payrollStatus(e,ym):'draft';if(isPayrollLocked(ym,id)||status!=='draft'){toast('This payroll is approved or paid. Reopen it to Draft before changing attendance.');return false}return true}

// Attendance actions validate input and append a small audit trail.
function setS(id,s){
  if(!canEditDay(st.day,id))return;
  const ds=st.day,d=S.att[ds]=S.att[ds]||{},e=emp(id);if(!e)return;
  const prevObj=d[id]?{...d[id]}:null,prev=prevObj?prevObj.s:'unmarked';
  if(d[id]&&d[id].s===s)delete d[id];
  else d[id]=s==='P'?dfl(e):{s,part:s==='H'?'first':undefined};
  const next=d[id]?d[id].s:'unmarked';
  audit('Attendance changed',`${e.code||e.name}: ${prev} → ${next} · ${ds}`);
  save();render();
  toast(`${e.name}: ${SL[next]||next}`);
}
function setT(id,k,v){
  if(!canEditDay(st.day,id))return;
  if(k!=='i'&&k!=='o')return;
  if(!validClock(v))return toast('Enter a valid time');
  const r=(S.att[st.day]||{})[id];if(!r||r.s!=='P')return;
  const next={...r,[k]:v};
  if(!validClock(next.i)||!validClock(next.o)||next.i===next.o)return toast('Start and end times must be valid and different');
  r[k]=v;audit('Attendance time edited',`${(emp(id)||{}).code||id} · ${st.day}`);save();render();
}
function setHalfPart(id,v){if(!canEditDay(st.day,id))return;const r=(S.att[st.day]||{})[id];if(!r||r.s!=='H'||!['first','second'].includes(v))return;r.part=v;audit('Half-day period changed',`${(emp(id)||{}).code||id} · ${st.day} · ${v}`);save();render()}
function cyc(id,ds){
  if(ds>today())return toast('Cannot mark attendance beyond today');
  if(!canEditDay(ds,id))return;
  const isOff=pd(ds).getDay()===termsAt(emp(id),ds).wo,opts=isOff?['','P','H']:['','P','A','L','H','U'],d=S.att[ds]=S.att[ds]||{},prevObj=d[id]?{...d[id]}:null,cur=prevObj?prevObj.s:'',e=emp(id);
  const n=st.brush==='cycle'?opts[(opts.indexOf(cur)+1)%opts.length]:st.brush==='clear'?'':st.brush;
  if(isOff&&n&&!opts.includes(n))return toast('Weekly off: only Present or Half day');
    if(!n)delete d[id];else d[id]=n==='P'?dfl(e):{s:n,part:n==='H'?'first':undefined};
  audit('Monthly attendance changed',`${e?.code||id} · ${ds} · ${n||'unmarked'}`);save();render();
  toast(`${e?.name||'Employee'} (${ds}): ${n?SL[n]:'Unmarked'}`,()=>{const c2=S.att[ds]=S.att[ds]||{};if(prevObj)c2[id]=prevObj;else delete c2[id];audit('Monthly attendance undone',`${e?.code||id} · ${ds}`);save();render()});
}
function togHol(ds){
  const ym=ds.slice(0,7);
  const blockers=PE(ym).filter(e=>isPayrollLocked(ym,e.id)||payrollStatus(e,ym)!=='draft').map(e=>e.name);
  if(blockers.length)return toast(`Reopen payroll first (${blockers.slice(0,3).join(', ')}${blockers.length>3?' +'+(blockers.length-3):''}).`);
  if(S.hol[ds])delete S.hol[ds];else S.hol[ds]=1;
  audit('Holiday updated',`${ds} · ${S.hol[ds]?'marked':'removed'}`);save();render();
}

// Employee terms are effective-dated so later edits do not rewrite old payroll.
async function saveEmp(id){
  clearFieldErrs(q('#dlg'));
  const g=k=>q('#'+k)?.value.trim()||'',n=g('fn'),salary=Number(g('fs')),a=g('fi'),b=g('fe'),phone=g('fp'),email=g('fm');
  if(!n)return fieldErr('fn','Enter the employee name');
  if(!Number.isFinite(salary)||salary<=0)return fieldErr('fs','Enter a salary greater than zero');
  if(!validClock(a))return fieldErr('fi','Enter a valid duty start time');
  if(!validClock(b)||a===b)return fieldErr('fe','End time must be valid and different from start time');
  const minutes=durOf(a,b),hours=minutes/60;if(!(hours>0&&hours<=24))return fieldErr('fe','Duty duration must be between 1 minute and 24 hours');
  if(phone&&!/^[+\d][\d\s-]{6,16}$/.test(phone))return fieldErr('fp','Enter a valid contact number');
  if(email&&!/^\S+@\S+\.\S+$/.test(email))return fieldErr('fm','Enter a valid email address');
  const join=g('fj'),eff=g('feff')||(today().slice(0,7)+'-01');
  if(join&&pd(join).toString()==='Invalid Date')return toast('Enter a valid joining date');
  const vals={salary,hours,wo:+g('fw'),shift:a,ot:q('#fot').checked,status:g('fst')||'active',join};
  if(id){
    const e=emp(id);if(!e)return toast('Employee could not be found');
    if(!e.initialTerms)e.initialTerms={salary:e.salary,hours:e.hours,wo:e.wo,shift:e.shift||S.set.inT,ot:e.ot!==false,status:e.status||'active',join:e.join||''};
    e.termsHistory=Array.isArray(e.termsHistory)?e.termsHistory:[];
    const before=termsAt(e,eff);
    const changed=['salary','hours','wo','shift','ot','status','join'].some(k=>String(before[k]??'')!==String(vals[k]??''));
    if(changed){e.termsHistory=e.termsHistory.filter(h=>h.from<eff);e.termsHistory.push({from:eff,values:vals});e.termsHistory.sort((x,y)=>x.from.localeCompare(y.from));}
    Object.assign(e,{name:n,role:g('fr'),gender:g('fg'),dob:g('fd'),phone,email,photo:_pd.photo||'',code:e.code||g('fc')});
    Object.assign(e,termsAt(e,today()));
  }else{
    const code=nextCode(),eid=Math.random().toString(36).slice(2,8)+Date.now().toString(36);
    S.seq=Math.max(S.seq||0,parseInt(code.replace(/\D/g,''))||0);
    S.emps.push({id:eid,code,name:n,role:g('fr'),gender:g('fg'),dob:g('fd'),phone,email,photo:_pd.photo||'',...vals});
  }
  const eid=id||(S.emps[S.emps.length-1]||{}).id;let docWarning=false;
  saveMediaLS();if(_dirty.photo||(_pd.photo&&!id)){try{await dbSet('photo:'+eid,_pd.photo||null)}catch(_){docWarning=true}}
  for(const k of ['aadhaar','doc'])if(_dirty[k]){try{await dbSet(eid+':'+k,_pd[k])}catch(_){docWarning=true}}
  audit(id?'Employee record updated':'Employee added',`${id?(emp(id)?.code||id):((emp(eid)||{}).code||eid)} · effective ${eff}`);
  const ok=save();shut();render();toast(!ok?'Could not save all data. Export a backup and check browser storage.':docWarning?'Employee saved, but one or more document images failed to save.':'Employee saved');
}

// Payroll can be approved only after all elapsed attendance is complete.
// Marking as paid stores a frozen snapshot; future edits cannot silently alter it.
function payrollStatus(e,ym){const a=(S.adj[ym]||{})[e.id]||{};return a.status||(a.paid?'paid':'draft')}
function advancePayroll(id){
  const e=emp(id);if(!e)return;const ym=st.ym,c=calcRaw(e,ym),a=S.adj[ym]=S.adj[ym]||{};a[id]=a[id]||{};
  if(isPayrollLocked(ym,id)){ask('Reopen this paid payroll? This removes the frozen snapshot and returns it to Approved.',()=>{delete S.payroll[ym][id];a[id].paid=false;a[id].status='approved';audit('Payroll reopened',`${e.code||e.name} · ${ym}`);save();render()});return}
  if(c.un||c.incomplete){return toast(`Cannot approve: ${c.un} unmarked day(s), ${c.incomplete} incomplete time record(s). Resolve attendance first.`)}
  const status=payrollStatus(e,ym);
  if(status==='paid'&&!isPayrollLocked(ym,id)){ask('This is a legacy paid record without a frozen v1.3.0 snapshot. Reopen it to Draft to make corrections?',()=>{a[id].status='draft';a[id].paid=false;audit('Legacy payroll reopened',`${e.code||e.name} · ${ym}`);save();render()});return}
  if(status==='draft'){
    a[id].status='approved';a[id].approvedAt=new Date().toISOString();audit('Payroll approved',`${e.code||e.name} · ${ym}`);save();render();toast('Payroll approved. Mark it paid when the payment is made.');
  }else if(status==='approved'){
    ask(`Record ${M(c.net)} as paid to ${e.name}? This will lock the payroll calculation for ${ym}.`,()=>{
      const snap={...calcRaw(e,ym),status:'paid',paid:true};S.payroll[ym]=S.payroll[ym]||{};S.payroll[ym][id]={locked:true,paidAt:new Date().toISOString(),snapshot:snap};a[id].status='paid';a[id].paid=true;a[id].paidAt=new Date().toISOString();audit('Payroll marked paid and locked',`${e.code||e.name} · ${ym} · ${M(c.net)}`);save();render();
    });
  }
}

function updatePaySummaryDOM(id){
  const e=emp(id);if(!e)return;
  const c=calc(e,st.ym);
  document.querySelectorAll(`[data-pay-net="${id}"]`).forEach(el=>{el.textContent=M(c.net)});
  const R=PE(st.ym).map(x=>({e:x,c:calc(x,st.ym)})),T=k=>R.reduce((a,x)=>a+(+x.c[k]||0),0);
  const grid=q('#pay-totals');
  if(grid){
    grid.innerHTML=[[T('gross'),'Gross pay','pr'],[T('bonus'),'Bonuses','ok'],[T('ded')+T('adv')+T('credit'),'Deduct & credit','er'],[T('net'),'Net payable','pr'],[R.filter(x=>x.c.status!=='paid').reduce((a,x)=>a+x.c.net,0),'Not yet paid','wn']].map(([v,l,cls])=>`<div class="st ${cls}"><b>${M(v)}</b><span>${l}</span></div>`).join('');
    fitStats();
  }
}
function setAdj(id,k,v){
  if(isPayrollLocked(st.ym,id))return toast('Paid payroll is locked. Reopen it before changing adjustments.');
  const e=emp(id);if(!e)return;
  if(payrollStatus(e,st.ym)!=='draft')return toast('Reopen this payroll to Draft before changing adjustments.');
  const a=S.adj[st.ym]=S.adj[st.ym]||{};a[id]=a[id]||{};
  if(['bonus','ded','adv','credit'].includes(k)){const n=v===''?0:Number(v);if(!Number.isFinite(n)||n<0)return toast('Enter a valid non-negative amount');a[id][k]=n}
  else if(k==='mode'){if(!['','Cash','UPI','Bank transfer','Cheque'].includes(v))return toast('Choose a valid payment mode');a[id].mode=v}
  else if(k==='ref'){a[id].ref=String(v||'').trim().slice(0,80)}
  else return;
  audit('Payroll adjustment changed',`${e.code||e.name} · ${st.ym} · ${k}`);save();
  updatePaySummaryDOM(id);
}
function reopenPayroll(id){const e=emp(id);if(!e)return;ask(`Return ${e.name}'s payroll to Draft? Approval and payment lock will be removed.`,()=>{if(S.payroll[st.ym])delete S.payroll[st.ym][id];const ymAdj=S.adj[st.ym]=S.adj[st.ym]||{};const a=ymAdj[id]=ymAdj[id]||{};a.status='draft';a.paid=false;a.approvedAt=null;a.paidAt=null;audit('Payroll returned to Draft',`${e.code||e.name} · ${st.ym}`);save();render()})}

function PC(e,c){
  const mode=c.payMode||'',status=c.status||'draft';
  return `<div class="card"><div class="row" style="margin:0 0 10px"><div class="who"><b>${esc(e.name)}</b><small>${c.pres} present · ${c.ab} absent · ${c.un+c.incomplete} pending${(c.lateDedMins||0)+(c.earlyLeaveMins||0)>0?' · cut '+hm((c.lateDedMins||0)+(c.earlyLeaveMins||0)):''} · extra ${hm(c.xm)}</small><span class="status-pill ${status}">${status}</span></div><button class="ib" title="Advance payroll status" aria-label="Advance payroll status" onclick="advancePayroll('${e.id}')"><i class="ms">${status==='paid'?'lock':status==='approved'?'task_alt':'radio_button_unchecked'}</i></button><button class="ib" aria-label="Payslip" onclick="slip('${e.id}')"><i class="ms">receipt_long</i></button></div><div class="ps"><span>Gross</span><b>${M(c.gross)}</b></div><div class="grid" style="grid-template-columns:repeat(2,1fr);margin:12px 0"><label class="f" style="margin:0">Bonus +<input type="number" min="0" value="${c.bonus||''}" placeholder="0" ${status!=='draft'?'disabled':''} onchange="setAdj('${e.id}','bonus',this.value)"></label><label class="f" style="margin:0">Deduction −<input type="number" min="0" value="${(c.ded+c.adv+(c.credit||0))||''}" placeholder="0" disabled></label></div><button type="button" class="btn o" style="width:100%;margin-bottom:10px;min-height:40px" onclick="payEditDlg('${e.id}')"><i class="ms">tune</i>Edit bonus &amp; deductions</button><label class="f">Payment mode<select ${status!=='draft'?'disabled':''} onchange="setAdj('${e.id}','mode',this.value)">${['','Cash','UPI','Bank transfer','Cheque'].map(v=>`<option ${mode===v?'selected':''} value="${v}">${v||'Not recorded'}</option>`).join('')}</select></label><label class="f">Payment reference<input value="${esc(c.payRef||'')}" placeholder="UPI / bank / cheque reference" ${status!=='draft'?'disabled':''} onchange="setAdj('${e.id}','ref',this.value)"></label><div class="ps b"><span>Net pay</span><span data-pay-net="${e.id}">${M(c.net)}</span></div>${status!=='draft'?`<button class="btn o" style="margin-top:12px" onclick="reopenPayroll('${e.id}')">Reopen to Draft</button>`:''}</div>`;
}

// Team details hide identity-document images until the owner explicitly reveals them.
async function empView(id){
  const e=emp(id);if(!e)return;const age=e.dob?Math.floor((Date.now()-pd(e.dob))/31557600000):null;
  const R=(l,v)=>v?`<div class="ps"><span>${l}</span><b>${esc(v)}</b></div>`:'';
  open(`<div class="slh"><div class="av big">${e.photo?`<img src="${e.photo}" alt="">`:esc(e.name.trim()[0]||'?').toUpperCase()}</div><div><b style="font-size:20px">${esc(e.name)}</b><small>${esc(e.code||'')} · ${esc(e.role||'Staff')}</small></div></div><div style="margin-top:12px">${R('Gender',e.gender)}${R('Date of birth',e.dob?fdate(e.dob)+' ('+age+' yrs)':'')}${R('Joined',e.join?fdate(e.join):'')}${R('Contact',e.phone)}${R('Email',e.email)}${R('Monthly salary',M(e.salary))}${R('Duty',(e.shift||S.set.inT)+' – '+endOf(e)+' ('+hm(Math.round(e.hours*60))+')')}${R('Weekly off',e.wo<0?'None':DN[e.wo])}${R('Status',stTxt(e))}${R('Overtime pay',e.ot===false?'Not eligible':'Eligible')}</div><div class="sensitive" style="margin-top:14px"><b>Identity documents are hidden in this preview.</b><p class="muted">Stored document images are not included in standard employee PDF exports.</p><button class="btn o" style="margin-top:10px" onclick="revealDocs('${id}')">Reveal documents</button></div><div class="da"><button class="btn o" onclick="shut()">Close</button><button class="btn" onclick="empDlg('${id}')"><i class="ms">edit</i>Edit</button></div>`);
}
async function revealDocs(id){
  ask('Reveal this employee’s stored identity-document images on screen?',async()=>{
    let a=null,d=null;try{a=await dbGet(id+':aadhaar');d=await dbGet(id+':doc')}catch(_){return toast('Could not read employee documents')}
    const img=(label,v)=>`<div class="f"><b>${label}</b>${v?`<img class="dimg" src="${v}" alt="${label}">`:'<small>Not uploaded</small>'}</div>`;
    setTimeout(()=>open(`<h2>Employee documents</h2><p class="muted">Avoid screen-sharing or exporting this view. Close it when finished.</p>${img('Aadhaar card',a)}${img('Other document',d)}<div class="da"><button class="btn" onclick="shut()">Close</button></div>`),200);
  });
}

// Team terms now include an effective-from date. Keep original top-level details for display.

function clearFieldErrs(root){(root||document).querySelectorAll('.ferr').forEach(el=>el.classList.remove('ferr'));(root||document).querySelectorAll('.fmsg').forEach(el=>el.remove())}
function fieldErr(id,msg){
  const el=q('#'+id);if(!el){toast(msg);return false}
  el.classList.add('ferr');
  const m=document.createElement('span');m.className='fmsg';m.textContent=msg;
  const host=el.closest('.f')||el.parentElement;
  if(host)host.appendChild(m);
  try{el.scrollIntoView({behavior:'smooth',block:'center'});el.focus()}catch(_){}
  return false;
}

function empDlg(id){
  empDlgBase(id);
  if(!id)return;
  const box=q('#dlg .dc');if(!box)return;
  const anchor=box.querySelector('#fj')?.closest('.f');
  if(anchor){const wrap=document.createElement('label');wrap.className='f';wrap.innerHTML=`Changes to salary, shift, weekly off and employment status take effect from<input id="feff" type="date" value="${today().slice(0,7)+'-01'}"><small class="muted" style="display:block;margin-top:4px">Applies to the entire current month and future dates. Past months stay unchanged.</small>`;anchor.insertAdjacentElement('afterend',wrap)}
  const b=box.querySelector('#fn');if(b)b.setAttribute('autocomplete','off');
}

// Rebuild daily/monthly attendance UI with unpaid leave and half-day part selection.



// New team/payroll/report screens.
function addAdjItem(id){
  const e=emp(id);if(!e||payrollStatus(e,st.ym)!=='draft')return toast('Reopen payroll to Draft first');
  const type=q('#ai-type')?.value||'ded';
  const amt=Math.round(Number(q('#ai-amt')?.value));
  const reason=(q('#ai-rsn')?.value||'').trim().slice(0,100);
  if(!(amt>0))return fieldErr('ai-amt','Enter an amount greater than zero');
  const selLabel=q('#ai-type')?.selectedOptions?.[0]?.textContent?.trim()||'Deduction';
  const finalReason=reason||selLabel;
  const ymA=S.adj[st.ym]=S.adj[st.ym]||{};
  const a=ymA[id]=ymA[id]||{};
  if(!Array.isArray(a.items)){
    a.items=[];
    if(+a.ded>0)a.items.push({id:'l1'+Date.now(),type:'ded',amount:+a.ded,reason:'Previous deduction',date:today()});
    if(+a.adv>0)a.items.push({id:'l2'+Date.now(),type:'adv',amount:+a.adv,reason:'Previous advance',date:today()});
  }
  a.items.push({id:'it'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),type,amount:amt,reason:finalReason,date:today()});
  const t=adjTotals(a);a.ded=t.ded;a.adv=t.adv;a.credit=t.credit;
  audit('Advance/deduction added',`${e.code||e.name} · ${type} · ${M(amt)} · ${reason}`);
  save();payEditDlg(id);updatePaySummaryDOM(id);
}
function delAdjItem(id,itemId){
  const e=emp(id);if(!e||payrollStatus(e,st.ym)!=='draft')return;
  const a=(S.adj[st.ym]||{})[id];if(!a||!Array.isArray(a.items))return;
  a.items=a.items.filter(x=>x.id!==itemId);
  const t=adjTotals(a);a.ded=t.ded;a.adv=t.adv;a.credit=t.credit;
  audit('Advance/deduction removed',`${e.code||e.name} · ${st.ym}`);
  save();payEditDlg(id);updatePaySummaryDOM(id);
}

// === v2.3.0 Employee Store Credit (Employee Purchases) ===
function storeCreditDlg(empId){
  const list=PE(st.ym).length?PE(st.ym):S.emps;
  if(!list.length)return toast('Add an employee first');
  const eid=(empId&&emp(empId))?empId:list[0].id;
  const e=emp(eid);
  const c=calc(e,st.ym);
  const credits=(c.items||[]).filter(it=>it&&it.type==='credit').sort((a,x)=>String(x.date||'').localeCompare(String(a.date||'')));
  const total=credits.reduce((s,it)=>s+(+it.amount||0),0);
  const canEdit=c.status==='draft';
  const rowsHtml=credits.length
    ?`<div class="adj-items" style="max-height:28vh;overflow:auto">${credits.map(it=>`<div class="adj-row"><div><span class="adj-chip credit">Store credit</span><b>${esc(it.reason||'Store purchase')}</b><small>${esc(it.date||'')}</small></div><b>−${M(it.amount)}</b>${canEdit?`<button type="button" class="ib xs" aria-label="Remove credit" onclick="delStoreCredit('${eid}','${it.id}')"><i class="ms">close</i></button>`:''}</div>`).join('')}</div>`
    :`<p class="muted" style="font-size:13px;margin:8px 0">No store credits recorded for ${esc(e.name)} in ${mlabel(st.ym)} yet.</p>`;
  const empSel=list.map(x=>`<option value="${x.id}" ${x.id===eid?'selected':''}>${esc(x.name)}${x.code?' ('+esc(x.code)+')':''}</option>`).join('');
  const defDate=today().startsWith(st.ym)?today():st.ym+'-01';
  open(`<h2>Store credit · ${mlabel(st.ym)}</h2>
    <p class="muted" style="margin-bottom:10px">Log items or products purchased on credit. The total deducts automatically from ${esc(e.name)}’s payroll.</p>
    <label class="f">Employee<select id="sc-emp" onchange="storeCreditDlg(this.value)">${empSel}</select></label>
    <div class="ps" style="margin:6px 0 10px"><span>Total store credit this month</span><b style="color:${total>0?'var(--err)':'var(--t)'}">${total>0?'−'+M(total):M(0)}</b></div>
    ${canEdit?`<div class="g2"><label class="f">Date<input id="sc-date" type="date" value="${defDate}"></label><label class="f">Amount (${S.set.cur||'₹'})<input id="sc-amt" type="number" min="1" placeholder="e.g. 250"></label></div>
    <label class="f">Items / bill note<input id="sc-note" placeholder="e.g. Store items · Bill #245"></label>
    <button type="button" class="btn t" style="width:100%;margin-bottom:12px" onclick="addStoreCredit('${eid}')"><i class="ms">add_shopping_cart</i>Add store credit</button>`
    :`<div class="warn-card" style="margin-bottom:10px"><b>Payroll is ${c.status}</b><p>Reopen this employee’s payroll to Draft before adding or removing store credits.</p></div>`}
    <h3 class="sec" style="margin:6px 0">Credits in ${mlabel(st.ym)}</h3>
    ${rowsHtml}
    <div class="da"><button class="btn o" onclick="shut()">Close</button><button class="btn" onclick="payEditDlg('${eid}')"><i class="ms">tune</i>Payroll editor</button></div>`);
}
function addStoreCredit(empId){
  const e=emp(empId);if(!e)return;
  if(payrollStatus(e,st.ym)!=='draft')return toast('Reopen payroll to Draft first');
  const amt=Math.round(Number(q('#sc-amt')?.value));
  const note=(q('#sc-note')?.value||'').trim().slice(0,100);
  const dt=q('#sc-date')?.value||today();
  if(!(amt>0))return fieldErr('sc-amt','Enter an amount greater than zero');
  if(!note)return fieldErr('sc-note','Enter item name or bill note');
  const ymA=S.adj[st.ym]=S.adj[st.ym]||{};
  const a=ymA[empId]=ymA[empId]||{};
  if(!Array.isArray(a.items)){
    a.items=[];
    if(+a.ded>0)a.items.push({id:'l1'+Date.now(),type:'ded',amount:+a.ded,reason:'Previous deduction',date:today()});
    if(+a.adv>0)a.items.push({id:'l2'+Date.now(),type:'adv',amount:+a.adv,reason:'Previous advance',date:today()});
    if(+a.credit>0)a.items.push({id:'l3'+Date.now(),type:'credit',amount:+a.credit,reason:'Previous store credit',date:today()});
  }
  a.items.push({id:'sc'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),type:'credit',amount:amt,reason:note,date:dt});
  const t=adjTotals(a);a.ded=t.ded;a.adv=t.adv;a.credit=t.credit;
  audit('Store credit added',`${e.code||e.name} · ${M(amt)} · ${note} (${dt})`);
  save();storeCreditDlg(empId);updatePaySummaryDOM(empId);render();toast('Store credit added');
}
function delStoreCredit(empId,itemId){
  const e=emp(empId);if(!e||payrollStatus(e,st.ym)!=='draft')return;
  const a=(S.adj[st.ym]||{})[empId];if(!a||!Array.isArray(a.items))return;
  const it=a.items.find(x=>x.id===itemId);if(!it)return;
  ask(`Remove store credit of ${M(it.amount)} (${it.reason||'Store purchase'})? This updates the employee’s net pay.`,()=>{
    a.items=a.items.filter(x=>x.id!==itemId);
    const t=adjTotals(a);a.ded=t.ded;a.adv=t.adv;a.credit=t.credit;
    audit('Store credit removed',`${e.code||e.name} · ${M(it.amount)} · ${st.ym}`);
    save();storeCreditDlg(empId);updatePaySummaryDOM(empId);render();toast('Store credit removed');
  });
}

function payEditDlg(id){
  const e=emp(id);if(!e)return;const c=calc(e,st.ym),dis=c.status!=='draft'?'disabled':'';
  const itemsHtml=(c.items||[]).length?`<div class="adj-items">${c.items.map(it=>`<div class="adj-row"><div><span class="adj-chip ${it.type==='credit'?'credit':''}">${it.type==='credit'?'Store credit':'Deduction'}</span><b>${esc(it.reason||'Deduction')}</b><small>${esc(it.date||'')}</small></div><b>−${M(it.amount)}</b>${c.status==='draft'?`<button type="button" class="ib xs" aria-label="Remove entry" onclick="delAdjItem('${id}','${it.id}')"><i class="ms">close</i></button>`:''}</div>`).join('')}</div>`:'<p class="muted" style="margin:6px 0 10px">No deductions added yet.</p>';
  open(`<h2>${esc(e.name)} · ${mlabel(st.ym)}</h2>
  <p class="muted" style="margin-bottom:10px">Gross: <b>${M(c.gross)}</b> · ${c.calendarDays} cal. days · ${c.pres}P ${c.ab}A ${c.lv}L ${c.half}H ${c.unpaid}U</p>
  <h3 class="sec" style="margin:8px 0 6px">1. Bonus</h3>
  ${c.status==='draft'?`<div class="qc">${['Festival','Performance','Attendance','Overtime','Incentive'].map(t=>`<button type="button" onclick="pickChip(this);q('#bn').value='${t}'">${t}</button>`).join('')}</div><div class="qc">${[500,1000,2000].map(v=>`<button type="button" onclick="q('#pb').value=(+q('#pb').value||0)+${v};prevPayNet('${id}')">+${v}</button>`).join('')}<button type="button" onclick="q('#pb').value=${Math.round(e.salary/c.calendarDays)};prevPayNet('${id}')">1 day pay</button><button type="button" onclick="q('#pb').value='';prevPayNet('${id}')">Clear</button></div>`:''}
  <label class="f">Bonus amount (+)<input id="pb" type="number" min="0" value="${c.bonus||''}" placeholder="0" ${dis} oninput="prevPayNet('${id}')"></label><label class="f">Bonus note<input id="bn" maxlength="60" value="${esc((S.adj[st.ym]?.[id]||{}).bonusNote||'')}" ${dis}></label>
  <h3 class="sec" style="margin:12px 0 6px">2. Deduction</h3>
  ${itemsHtml}
  ${c.status==='draft'?`<div class="qc">${['Store credit','Advance','Late fine','Damage','Uniform','Other'].map((t,i)=>`<button type="button" class="${i?'':'on'}" onclick="pickChip(this);q('#ai-type').selectedIndex=${i}">${t}</button>`).join('')}</div><div class="adj-add"><select hidden id="ai-type" aria-label="Deduction category" onchange="const r=q('#ai-rsn');if(r&&!r.value.trim())r.placeholder=this.value==='credit'?'Item / bill note (e.g. Bill #245)':'Reason / note'"><option value="credit">Store credit</option><option value="ded">Advance payment</option><option value="ded">Fine / late penalty</option><option value="ded">Damage / breakage</option><option value="ded">Uniform / equipment</option><option value="ded">Other deduction</option></select><input id="ai-amt" type="number" min="1" placeholder="Amount"></div><div class="ac" style="margin-bottom:12px"><input id="ai-rsn" style="flex:1" placeholder="Note (e.g. Bill #245, Advance cash)"><button type="button" class="btn t" style="height:44px" onclick="addAdjItem('${id}')"><i class="ms">add</i>Add</button></div>`:''}
  <div class="ps"><span>Total deductions</span><b>−${M(c.ded+c.adv+(c.credit||0))}</b></div>
  <div class="g2" style="margin-top:10px"><label class="f">Payment mode<select id="pm" ${dis}>${['','Cash','UPI','Bank transfer','Cheque'].map(v=>`<option value="${v}" ${c.payMode===v?'selected':''}>${v||'Not recorded'}</option>`).join('')}</select></label><label class="f">Payment reference<input id="pr" value="${esc(c.payRef||'')}" placeholder="UPI / bank / cheque ref" ${dis}></label></div>
  <div class="net2" style="margin:10px 0 0"><small>Net pay (rounded nearest ${S.set.cur}1)</small><b id="pnet">${M(c.net)}</b></div>
  <div class="da"><button class="btn o" onclick="shut()">Close</button>${c.status==='draft'?`<button class="btn" onclick="savePayEdit('${id}')"><i class="ms">check</i>Save</button>`:`<button class="btn o" onclick="shut();reopenPayroll('${id}')">Reopen to Draft</button>`}</div>`);
}
function pickChip(b){b.parentNode.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b))}
function prevPayNet(id){
  const e=emp(id);if(!e)return;const c=calcRaw(e,st.ym);
  const b=Math.max(0,+q('#pb')?.value||0);
  const el=q('#pnet');if(el)el.textContent=M(Math.round(c.gross+b-c.ded-c.adv-(c.credit||0)));
}
function savePayEdit(id){
  setAdj(id,'bonus',q('#pb')?.value??'');
  if(q('#bn')){const m=S.adj[st.ym]=S.adj[st.ym]||{};(m[id]=m[id]||{}).bonusNote=q('#bn').value.trim()}
  setAdj(id,'mode',q('#pm')?.value??'');
  setAdj(id,'ref',q('#pr')?.value??'');
  shut();render();toast('Payroll adjustments saved');
}
function payBody(){
  if(!S.emps.length)return none();
  const R=PE(st.ym).map(e=>({e,c:calc(e,st.ym)})),T=k=>R.reduce((a,x)=>a+(+x.c[k]||0),0);
  const totals=`<div class="grid" id="pay-totals">${[[T('gross'),'Gross pay','pr'],[T('bonus'),'Bonuses','ok'],[T('ded')+T('adv')+T('credit'),'Deduct & credit','er'],[T('net'),'Net payable','pr'],[R.filter(x=>x.c.status!=='paid').reduce((a,x)=>a+x.c.net,0),'Not yet paid','wn']].map(([v,l,cls])=>`<div class="st ${cls}"><b>${M(v)}</b><span>${l}</span></div>`).join('')}</div>`;
  const warning=R.some(x=>x.c.un||x.c.incomplete)?`<div class="warn-card"><b>Payroll needs attendance review</b><p>${R.reduce((a,x)=>a+x.c.un,0)} unmarked day(s) and ${R.reduce((a,x)=>a+x.c.incomplete,0)} incomplete time record(s). Resolve them before approval.</p></div>`:'';
  const desktop=`<div class="card pay pt"><div class="sc"><table><tr><th>Employee</th><th class="num">Attendance</th><th class="num">Gross</th><th class="num">Adjustments</th><th class="num">Net</th><th>Status</th><th style="text-align:right">Actions</th></tr>`+
    R.map(({e,c})=>{const adjNet=c.bonus-c.ded-c.adv-(c.credit||0);return`<tr><td><b>${esc(e.name)}</b><small style="display:block;color:${c.un||c.incomplete?'var(--err)':'var(--t2)'}">${c.un||c.incomplete?`${c.un} unmarked · ${c.incomplete} incomplete`:(c.payMode||'Payment mode unset')}</small></td><td class="num">${c.pres}P · ${c.ab}A · ${c.lv+c.half+c.unpaid}L${c.xm?`<small style="display:block;color:var(--t2)">+${hm(c.xm)}</small>`:''}</td><td class="num">${M(c.gross)}</td><td class="num pay-adj-pill">${adjNet===0?'—':(adjNet>0?'+':'')+M(adjNet)}</td><td class="num net" data-pay-net="${e.id}">${M(c.net)}</td><td><button class="status-pill ${c.status}" style="border:0;cursor:pointer" title="Advance payroll status" onclick="advancePayroll('${e.id}')"><i class="ms" style="font-size:14px">${c.status==='paid'?'lock':c.status==='approved'?'task_alt':'radio_button_unchecked'}</i>${c.status}</button></td><td style="text-align:right;white-space:nowrap"><button class="ib" style="display:inline-grid;width:38px;height:38px" title="Edit adjustments" aria-label="Edit adjustments" onclick="payEditDlg('${e.id}')"><i class="ms">tune</i></button><button class="ib" style="display:inline-grid;width:38px;height:38px" title="View payslip" aria-label="View payslip" onclick="slip('${e.id}')"><i class="ms">receipt_long</i></button></td></tr>`}).join('')+`</table></div></div>`;
  return `<div class="mrow">${monthNav()}<button class="btn t" onclick="fmtDlg('pay')"><i class="ms">ios_share</i>Export</button></div>${warning}${totals}${desktop}<div class="pc">${R.map(({e,c})=>PC(e,c)).join('')}</div><p class="muted" style="margin-top:12px">Click a status pill to advance: Draft → Approved → Paid. Paid records are locked until explicitly reopened.</p>`;
}
// Manager-entered leave requests with approval before attendance is changed.





// Reports: attendance, payroll register and outstanding payment overview.




// New report destination in the navigation dock.


// Data backup now includes IndexedDB document images and supports browser downloads.
async function dbEntries(){
  const db=await idb();return new Promise((res,rej)=>{const tx=db.transaction('d','readonly'),os=tx.objectStore('d'),kr=os.getAllKeys(),vr=os.getAll();tx.oncomplete=()=>res(kr.result.map((k,i)=>({key:String(k),value:vr.result[i]})).filter(x=>!x.key.startsWith('system:')));tx.onerror=()=>rej(tx.error)});
}
async function dbReplace(entries){
  const db=await idb();return new Promise((res,rej)=>{const tx=db.transaction('d','readwrite'),os=tx.objectStore('d');os.clear();(entries||[]).forEach(x=>{if(x&&typeof x.key==='string'&&typeof x.value==='string')os.put(x.value,x.key)});tx.oncomplete=res;tx.onerror=()=>rej(tx.error);tx.onabort=()=>rej(tx.error||new Error('Document restore aborted'))});
}
async function buildBackup(){
  await hydrateMedia();
  const docs=await dbEntries();
  const docKeys=new Set(docs.map(x=>x[0]));
  if(S.set.logo&&!docKeys.has('meta:logo')){docs.push(['meta:logo',S.set.logo]);docKeys.add('meta:logo')}
  for(const e of (S.emps||[])){if(e.photo&&!docKeys.has('photo:'+e.id)){docs.push(['photo:'+e.id,e.photo]);docKeys.add('photo:'+e.id)}}
  return {format:'attendance-payroll-backup',schemaVersion:2,exportedAt:new Date().toISOString(),data:JSON.parse(JSON.stringify(S)),documents:docs};
}
function fileMime(name){const n=name.toLowerCase();return n.endsWith('.json')?'application/json':n.endsWith('.csv')?'text/csv':n.endsWith('.pdf')?'application/pdf':n.endsWith('.xlsx')?'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet':n.endsWith('.html')?'text/html':'application/octet-stream'}
async function saveFile(name,data){
  try{
    if(window.Capacitor?.Plugins?.Filesystem?.writeFile){
      const blob=data instanceof Blob?data:new Blob([data],{type:fileMime(name)});
      const b64=await new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(String(r.result).split(',')[1]||'');r.onerror=rej;r.readAsDataURL(blob)});
      const isBackup=/backup|restore|encrypted/i.test(name);
      const targetDir=isBackup?'DOCUMENTS':'CACHE';
      const targetPath=isBackup?'Wise.ly/'+name:name;
      const wr=await window.Capacitor.Plugins.Filesystem.writeFile({path:targetPath,data:b64,directory:targetDir,recursive:true});
      if(isBackup)toast('Saved to Documents/Wise.ly/'+name);
      if(window.Capacitor?.Plugins?.Share?.share&&wr?.uri){
        try{await window.Capacitor.Plugins.Share.share({title:name,url:wr.uri,dialogTitle:isBackup?'Backup saved — share or keep':'Save or share '+name})}catch(_){/* sheet closed; file is already written */}
        return true;
      }
      if(!isBackup)toast('Saved: '+name);return true;
    }
    if(window.claude&&typeof window.claude.use==='function'){
      try{const dl=await window.claude.use('downloads');if(dl&&typeof dl.save==='function'){await dl.save({filename:name,data});return true}}catch(_){/* use standard browser download below */}
    }
    const blob=data instanceof Blob?data:new Blob([data],{type:fileMime(name)}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.style.display='none';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);toast('Download started');return true;
  }catch(e){toast('Could not create the download. Check browser permissions and storage.');return false}
}
const BD=()=>window.Capacitor?.Plugins?.BackupDir;
async function pickBackupFolder(){try{const r=await BD().pick();showFolder();toast('Backup folder: '+r.name);return true}catch(_){toast('No folder selected');return false}}
async function restoreFromFolder(){
  try{if(!(await BD().get()).name&&!await pickBackupFolder())return;const files=(await BD().list()).files.sort().reverse();
    if(!files.length)return toast('No backups in this folder yet');window._bkFiles=files;
    open(`<h2>Restore a backup</h2>${files.slice(0,15).map((n,i)=>`<button class="btn o bkf" onclick="restoreNamed(${i})"><i class="ms">history</i>${esc(n.replace('Wisely-backup-','').replace('.json',''))}</button>`).join('')}`)}catch(_){toast('Could not read the folder. Choose it again.')}}
async function restoreNamed(i){try{await restore((await BD().read({name:window._bkFiles[i]})).data)}catch(_){toast('Could not open that backup')}}
async function showFolder(){try{const n=(await BD()?.get())?.name,el=q('#bkdir');if(el)el.textContent=n||'Not selected'}catch(_){}}
async function backupFile(){
  if(BD()){try{if(!(await BD().get()).name&&!await pickBackupFolder())return;
    const b=await buildBackup(),n='Wisely-backup-'+today()+'-'+new Date().toTimeString().slice(0,8).replace(/:/g,'')+'.json';
    await BD().write({name:n,data:JSON.stringify(b)});S.set.bk=Date.now();save();render();toast('Saved '+n)}
    catch(e){toast('Backup failed. Choose the folder again in Settings.')}return}
  try{const b=await buildBackup(),ok=await saveFile('Wisely-backup-'+today()+'.json',JSON.stringify(b));if(ok){S.set.bk=Date.now();audit('Backup exported',`${b.documents.length} document image(s)`);save();toast(`Backup exported · ${b.documents.length} document image(s) included`)}}
  catch(e){toast('Backup failed. Check browser storage permissions.')}
}
async function copyBackup(){
  try{const b=await buildBackup(),txt=JSON.stringify(b);if(navigator.clipboard&&navigator.clipboard.writeText)await navigator.clipboard.writeText(txt);else{q('#tx').value=txt;copyTxt('tx');return}S.set.bk=Date.now();audit('Backup copied',`${b.documents.length} document image(s)`);save();toast('Complete backup copied')}
  catch(e){toast('Could not copy the complete backup. Use Save backup file instead.')}
}


function bkDlg(){
  open(`<h2>Backup &amp; restore</h2><p class="muted" style="margin-bottom:12px">The complete backup contains app data and employee document images from IndexedDB. Keep the file private. Restoring replaces current app data.</p><div class="ac" style="margin-bottom:12px"><button class="btn" onclick="backupFile()"><i class="ms">download</i>Save complete backup</button>${BD()?'<button class="btn o" onclick="pickBackupFolder()"><i class="ms">folder_open</i>Backup folder</button>':''}<button class="btn t" onclick="copyBackup()"><i class="ms">content_copy</i>Copy backup JSON</button><label class="btn o"><i class="ms">upload_file</i>Open backup<input type="file" accept=".json,application/json" hidden onchange="loadFile(this)"></label></div><label class="f">Or paste backup JSON here<textarea id="tx" placeholder="Paste a previous backup file here" style="height:150px"></textarea></label><div class="da"><button class="btn o" onclick="shut()">Close</button><button class="btn d" onclick="restore()">Validate &amp; restore</button></div><p class="muted" style="margin-top:10px">Legacy v1 backups without a documents section can still be restored, but cannot restore images they never included.</p>`);
}
function validateBackup(raw){
  const wrapped=isObj(raw)&&raw.format==='attendance-payroll-backup';
  const d=wrapped?raw.data:raw;
  if(!isObj(d)||!Array.isArray(d.emps)||!isObj(d.att)||!isObj(d.adj||{})||!isObj(d.set||{}))throw new Error('Backup structure is not valid');
  const ids=new Set();
  for(const e of d.emps){if(!isObj(e)||typeof e.id!=='string'||!e.id||typeof e.name!=='string'||!e.name.trim()||!Number.isFinite(+e.salary)||+e.salary<0||!Number.isFinite(+e.hours)||+e.hours<=0||+e.hours>24)throw new Error('One or more employee records are invalid');if(ids.has(e.id))throw new Error('Duplicate employee IDs found');ids.add(e.id)}
  for(const [ds,records] of Object.entries(d.att)){if(!/^\d{4}-\d{2}-\d{2}$/.test(ds)||!isObj(records))throw new Error('Attendance records are invalid')}
  if(wrapped&&raw.documents!==undefined&&(!Array.isArray(raw.documents)||raw.documents.some(x=>!isObj(x)||typeof x.key!=='string'||typeof x.value!=='string')))throw new Error('Document backup section is invalid');
  return {data:{...d,adj:d.adj||{},hol:d.hol||{},payroll:d.payroll||{},audit:Array.isArray(d.audit)?d.audit:[],exp:Array.isArray(d.exp)?d.exp:[],leaveRequests:Array.isArray(d.leaveRequests)?d.leaveRequests:[]},documents:wrapped&&Array.isArray(raw.documents)?raw.documents:null};
}
async function restore(txt){
  let parsed;try{parsed=JSON.parse(txt!==undefined?txt:q('#tx').value)}catch(_){return toast('Backup JSON could not be parsed')}
  let checked;try{checked=validateBackup(parsed)}catch(e){return toast(e.message||'Invalid backup data')}
  const _rData=checked.data||parsed,_rEmps=(_rData.emps||[]).length,_rMonths=new Set(Object.keys(_rData.att||{}).map(d=>d.slice(0,7))).size,_rExp=(_rData.exp||[]).length,_rDate=parsed.exportedAt?new Date(parsed.exportedAt).toLocaleString('en-IN',{dateStyle:'medium',timeStyle:'short'}):'Unknown';
  const _runRestore=async()=>{
    // preview wrapper
    
    try{
      if(S.emps.length||Object.keys(S.att).length){const recovery=await buildBackup();const recoverySaved=await saveFile('Attendance-Payroll-before-restore-'+today()+'.json',JSON.stringify(recovery));if(!recoverySaved)throw new Error('Could not save a recovery copy; restore was cancelled')}
      if(checked.documents)await dbReplace(checked.documents);
      S={...checked.data,set:{...DEF,holidayPaid:true,holidayMult:2,weeklyOt:1,...checked.data.set},payroll:checked.data.payroll||{},audit:checked.data.audit||[],leaveRequests:checked.data.leaveRequests||[]};
      migrate();await hydrateMedia();const ok=save();if(!ok)throw new Error('Restored data could not be saved to browser storage');
      audit('Backup restored',checked.documents?`${checked.documents.length} document image(s) restored`:'Legacy backup · existing documents left unchanged');save();
      shut();theme();render(1);toast(checked.documents?'Backup restored with documents':'Backup restored; this legacy file contains no document images');
    }catch(e){toast('Restore failed: '+(e.message||'storage error'))}
  };
  window._pendingRestore=_runRestore;
  open(`<h2>Preview backup restore</h2><p class="muted" style="margin-bottom:12px">Review what this backup contains before replacing data on this device. A safety copy of your current data will be downloaded first.</p><div class="ps"><span>Backup date</span><b>${esc(_rDate)}</b></div><div class="ps"><span>Employees</span><b>${_rEmps}</b></div><div class="ps"><span>Attendance months</span><b>${_rMonths}</b></div><div class="ps"><span>Expenses</span><b>${_rExp}</b></div><div class="da"><button class="btn o" onclick="window._pendingRestore=null;shut()">Cancel</button><button class="btn d" onclick="const fn=window._pendingRestore;window._pendingRestore=null;shut();if(fn)fn()">Replace data</button></div>`);
}
async function loadFile(i){
  const f=i.files&&i.files[0];i.value='';if(!f)return;
  try{
    const text=await f.text();
    let parsed=null;try{parsed=JSON.parse(text)}catch(_){}
    if(parsed&&parsed.format==='attendance-payroll-encrypted-backup'){
      return promptDecryptBackup(parsed);
    }
    restore(text);
  }catch(_){toast('Could not read the backup file')}
}

// Settings additions: holiday rules, audit trail and clearer backup guidance.
const CH=(k,o,cur)=>`<div class="seg">${o.map(([v,l])=>`<button class="${+cur===v?'on':''}" onclick="setO('${k}',${v})">${l}</button>`).join('')}</div>`;
function printHtml(html){if(window.Capacitor?.isNativePlatform?.())return saveFile('Wisely-print-'+today()+'.html',html);const w=window.open('','_blank');if(w){w.document.open();w.document.write(html);w.document.close();return}
const f=document.createElement('iframe');f.style.cssText='position:fixed;width:0;height:0;border:0;opacity:0';f.onload=()=>{try{f.contentWindow.focus();f.contentWindow.print()}catch(_){toast('Printing is not available in this browser')}setTimeout(()=>f.remove(),60000)};document.body.appendChild(f);f.srcdoc=html}
function prPage(){
  const s=S.set;
  return extraSettings()+GC('Pay rules',`${curSelect(s.cur,'onchange="setO(\'cur\',this.value)"')}`+
    FF('Overtime pay (time beyond duty hours)',CH('ot',[[0,'0 · None'],[1,'1×'],[1.5,'1.5×'],[2,'2×']],s.ot))+
    FF('Weekly-off work pay',CH('weeklyOt',[[0,'0 · None'],[1,'1×'],[1.5,'1.5×'],[2,'2×']],s.weeklyOt??s.ot))+
    FF('Public holiday work pay (total multiple)',CH('holidayMult',[[1,'1×'],[1.5,'1.5×'],[2,'2×'],[3,'3×']],s.holidayMult??2))+
    FF('Public holiday pay',`<div class="seg"><button class="${s.holidayPaid!==false?'on':''}" onclick="setO('holidayPaid',true)">Paid holiday</button><button class="${s.holidayPaid===false?'on':''}" onclick="setO('holidayPaid',false)">Unpaid holiday</button></div>`)+
    `<label class="f">Late-arrival grace period (minutes)<input type="number" min="0" max="180" value="${s.grace||0}" onchange="setO('grace',Math.max(0,Math.min(180,parseInt(this.value)||0)))"></label><p class="muted">Grace offsets late minutes against regular duty time only. It does not create extra overtime. Actual time worked is retained separately.</p>`);
}
function printEmployees(){
  const html=`<!doctype html><html><head><meta charset="utf-8"><title>Employee directory</title><style>body{font:13px Arial;padding:24px}h1{font-size:22px}table{width:100%;border-collapse:collapse;margin-top:18px}th,td{border:1px solid #bbb;padding:7px;text-align:left}th{background:#e7f0ec}@media print{button{display:none}}</style></head><body><h1>${esc(S.set.name)} · Employee directory</h1><p>Generated ${today()} · ${S.emps.length} employees</p><table><tr><th>ID</th><th>Name</th><th>Role</th><th>Contact</th><th>Salary</th><th>Shift</th><th>Status</th></tr>${S.emps.map(e=>`<tr><td>${esc(e.code||'')}</td><td>${esc(e.name)}</td><td>${esc(e.role||'')}</td><td>${esc(e.phone||'')}</td><td>${esc(M(e.salary))}</td><td>${esc((e.shift||S.set.inT)+'–'+endOf(e))}</td><td>${esc(stTxt(e))}</td></tr>`).join('')}</table><button onclick="print()">Print / Save PDF</button></body></html>`;
  return printHtml(html);
}

/* ===================== v1.2.0 ===================== */
// ---- greetings (generic, rotates daily) ----
const GRT={m:['Good morning','Have a productive morning','Let’s make today count'],a:['Good afternoon','Hope your day is going well','Keep the momentum going'],e:['Good evening','Wrapping up the day','Almost there for today'],n:['Working late?','Burning the midnight oil','Quiet hours, steady work']};
function greet(){const d=new Date(),h=d.getHours(),L=GRT[h>=5&&h<12?'m':h>=12&&h<17?'a':h>=17&&h<22?'e':'n'],doy=Math.floor((d-new Date(d.getFullYear(),0,0))/864e5);return L[doy%L.length]}
// ---- reminders: birthdays, work anniversaries, company anniversary ----
function nextOcc(ds){const[y0,m,d]=ds.split('-').map(Number),t=pd(today());let y=t.getFullYear(),dt=new Date(y,m-1,d);if(dt<t){y++;dt=new Date(y,m-1,d)}return{dt,y,y0,days:Math.round((dt-t)/864e5)}}
function remindersCard(){const ev=[];
AE().forEach(e=>{if(e.dob){const o=nextOcc(e.dob);ev.push({days:o.days,dt:o.dt,icon:'cake',k:'',t:e.name+'’s birthday',s:'Turning '+(o.y-o.y0)})}
if(e.join){const o=nextOcc(e.join),yr=o.y-o.y0;if(yr>0)ev.push({days:o.days,dt:o.dt,icon:'workspace_premium',k:'j',t:e.name+'’s work anniversary',s:yr+' year'+(yr>1?'s':'')+' with the company'})}});
if(S.set.estd){const o=nextOcc(S.set.estd),yr=o.y-o.y0;if(yr>0)ev.push({days:o.days,dt:o.dt,icon:'celebration',k:'c',t:(S.set.name||'Company')+' anniversary',s:yr+' year'+(yr>1?'s':'')+' of the company'})}
const L=ev.filter(x=>x.days<=30).sort((a,b)=>a.days-b.days).slice(0,8);
return`<div class="card" style="margin-top:12px"><h2>Reminders</h2>${L.length?L.map(x=>`<div class="rem"><span class="ri ${x.k}"><i class="ms">${x.icon}</i></span><div><b>${esc(x.t)}</b><small>${esc(x.s)} · ${fmtD(dstr(x.dt.getFullYear(),x.dt.getMonth(),x.dt.getDate()))}</small></div><span class="chip ${x.days==0?'ok':''}">${x.days==0?'Today':x.days==1?'Tomorrow':'in '+x.days+' days'}</span></div>`).join(''):'<p class="muted">No birthdays or anniversaries in the next 30 days.</p>'}${S.set.estd?'':'<p class="muted" style="margin-top:10px">Add your company’s establishment date in Settings → Company details to see its anniversary here.</p>'}</div>`}
function dayLabel(s){const d=pd(s),f=S.set.dfmt||'dmy';if(d.getFullYear()!==new Date().getFullYear()||f=='iso')return fmtD(s,1);const w=d.toLocaleDateString('en-GB',{weekday:'short'});return w+', '+(f=='mdy'?d.toLocaleDateString('en-US',{month:'short',day:'2-digit'}):d.toLocaleDateString('en-GB',{day:'2-digit',month:'short'}))}
// ---- Home ----
function homeOverview(){const t=today(),rec=S.att[t]||{},c={P:0,A:0,L:0,H:0,U:0,N:0};AE().forEach(e=>{const r=rec[e.id];c[r?r.s:'N']++});
const n=AE().length,pe=PE(st.ym),pc=pe.map(e=>calc(e,st.ym)),net=pc.reduce((a,x)=>a+x.net,0),unpaidCnt=pc.filter(x=>x.status!=='paid').length,w=k=>n?c[k]/n*100:0,
hero=`<div class="hero"><p>${greet()} · ${esc(S.set.name)}</p><h1>${fdate(t)}</h1><p style="margin-top:10px">${n} employees · est. net payroll for ${mlabel(st.ym)}: <b>${M(net)}</b></p></div>`,
unmarkedToday=AE().filter(e=>!rec[e.id]&&pd(t).getDay()!=termsAt(e,t).wo&&!S.hol[t]),
attn=[];
if(n&&unmarkedToday.length)attn.push(`<div class="attn-row er"><div><b>${unmarkedToday.length} employee${unmarkedToday.length>1?'s':''} unmarked today</b><small>${esc(unmarkedToday.slice(0,3).map(e=>e.name).join(', '))}${unmarkedToday.length>3?' +'+(unmarkedToday.length-3)+' more':''}</small></div><button class="btn" onclick="st.day='${t}';st.view='day';st.af='N';go('att')">Mark now</button></div>`);
(()=>{
  const nowD=new Date(),dom=nowD.getDate();
  const prevD=new Date(nowD.getFullYear(),nowD.getMonth()-1,1);
  const payYm=dstr(prevD.getFullYear(),prevD.getMonth(),1).slice(0,7);
  const payEmps=PE(payYm);
  const unpaidPrev=payEmps.map(e=>calc(e,payYm)).filter(x=>x.status!=='paid');
  if(payEmps.length&&unpaidPrev.length){
    const dueLabel=dom<=5?`Pay window: 1–5 ${mlabel(dstr(nowD.getFullYear(),nowD.getMonth(),1).slice(0,7)).split(' ')[0]}`:`Overdue since 5 ${mlabel(dstr(nowD.getFullYear(),nowD.getMonth(),1).slice(0,7)).split(' ')[0]}`;
    attn.push(`<div class="attn-row ${dom<=5?'wn':'er'}"><div><b>${unpaidPrev.length} payroll${unpaidPrev.length>1?'s':''} unpaid for ${mlabel(payYm)}</b><small>${dueLabel} · ${M(unpaidPrev.reduce((a,x)=>a+x.net,0))} pending</small></div><button class="btn t" onclick="st.ym='${payYm}';st.atab='pay';go('acc')">Pay now</button></div>`);
  }
})();
if(n&&S.set.bkr!==false&&Date.now()-(S.set.bk||0)>6048e5)attn.push((()=>{const _days=S.set.bk?Math.floor((Date.now()-new Date(S.set.bk).getTime())/86400000):999;const _warn=_days>=7;const _lbl=!S.set.bk?'Last manual backup: never':_days===0?'Backed up today':`Last backup: ${_days} day${_days>1?'s':''} ago`;return`<div class="attn-row ${_warn?'wn':'pr'}"><div><b>${_warn?'Backup overdue':'Back up your data'}</b><small>${_lbl}</small></div><button class="btn ${_warn?'':'o'}" onclick="backupFile()">Back up</button></div>`;})());
const attnHtml=attn.length?`<div class="attn">${attn.join('')}</div>`:'';
if(!n)return hero+attnHtml+none();
const lv=c.L+c.H+c.U,woList=AE().filter(e=>pd(t).getDay()===termsAt(e,t).wo&&!S.hol[t]),woCnt=woList.length,f=k=>AE().filter(e=>k=='N'?!rec[e.id]&&pd(t).getDay()!=termsAt(e,t).wo&&!S.hol[t]:(rec[e.id]||{}).s==k).map(e=>esc(e.name)).join(', '),a=f('A'),u=f('N'),woN=woList.map(e=>esc(e.name)).join(', ');
const woW=n?(woCnt*100/n):0;
return hero+attnHtml+`<div class="grid"><div class="st ok"><b>${c.P}</b><span>Present today</span></div><div class="st wn"><b>${lv}</b><span>Leave / half day</span></div><div class="st pr"><b>${woCnt}</b><span>Weekly off</span></div><div class="st er"><b>${c.A}</b><span>Absent</span></div><div class="st"><b>${c.N}</b><span>Not marked</span></div></div>
<div class="card"><h2>Today’s attendance</h2><div class="bar"><i style="width:${w('P')}%;background:var(--p)"></i><i style="width:${w('L')+w('H')+w('U')}%;background:var(--ol)"></i><i style="width:${woW}%;background:#5c9ead"></i><i style="width:${w('A')}%;background:var(--err)"></i><i style="width:${w('N')}%;background:var(--sf2)"></i></div>
<div class="lg"><span><i class="dot" style="background:var(--p)"></i>Present</span><span><i class="dot" style="background:var(--ol)"></i>Leave/Half</span><span><i class="dot" style="background:#5c9ead"></i>Weekly off</span><span><i class="dot" style="background:var(--err)"></i>Absent</span><span><i class="dot" style="background:var(--sf2)"></i>Unmarked</span></div>${woN?`<p style="margin-bottom:8px;color:var(--t2)"><b>Weekly off:</b> ${woN}</p>`:''}${a?`<p style="margin-bottom:8px"><b>Absent:</b> ${a}</p>`:''}${u?`<p style="color:var(--t2)"><b>Not marked:</b> ${u}</p>`:''}</div>`+remindersCard()};
// ---- Attendance ----
function lateOtBadge(r,e,ds){
  if(!r||r.s!=='P'||!validClock(r.i)||!validClock(r.o)||r.i===r.o)return'';
  const t=termsAt(e,ds),grace=Math.max(0,Math.min(180,+S.set.grace||0)),exp=Math.round((+t.hours||0)*60);
  const sStart=validClock(t.shift)?tm(t.shift):tm(S.set.inT),sEnd=(sStart+exp)%1440;
  const arrDiff=signedDiff(tm(r.i),sStart),depDiff=signedDiff(tm(r.o),sEnd);
  const out=[];
  if(arrDiff>grace)out.push(`<span class="tbadge late">${arrDiff}m late</span>`);
  if(arrDiff<0)out.push(`<span class="tbadge ot">+${-arrDiff}m early</span>`);
  if(depDiff<0)out.push(`<span class="tbadge late">-${-depDiff}m left early</span>`);
  if(depDiff>0)out.push(`<span class="tbadge ot">+${depDiff}m OT</span>`);
  return out.join('');
}
pages.att=function(){if(!S.emps.length)return head('Track presence','Attendance')+none();
const tabs=`<div class="seg"><button class="${st.view=='day'?'on':''}" onclick="st.view='day';render()">Daily</button><button class="${st.view=='mon'?'on':''}" onclick="st.view='mon';render()">Monthly</button></div>`;
if(st.view=='day'){const rec=S.att[st.day]||{},dow=pd(st.day).getDay(),act=AE();
const cntF=k=>k==='all'?act.length:k==='N'?act.filter(e=>!rec[e.id]).length:k==='L'?act.filter(e=>rec[e.id]&&(rec[e.id].s==='L'||rec[e.id].s==='U'||rec[e.id].s==='H')).length:act.filter(e=>rec[e.id]&&rec[e.id].s===k).length;
const list=act.filter(e=>{const s=(rec[e.id]||{}).s||'N';if(st.af==='all')return true;if(st.af==='L')return s==='L'||s==='U'||s==='H';return s===st.af});
const sel=`<div class="mn dsel"><button class="ib" aria-label="Previous day" onclick="dn(-1)"><i class="ms">chevron_left</i></button><label class="dl"><b>${dayLabel(st.day)}</b><input type="date" value="${st.day}" aria-label="Choose date" onclick="try{this.showPicker()}catch(_){}" onchange="if(this.value){st.day=this.value;render()}"></label><button class="ib" aria-label="Next day" onclick="dn(1)"><i class="ms">chevron_right</i></button></div>`;
const chips=`<div class="fchips">${[['all','All'],['N','Unmarked'],['P','Present'],['A','Absent'],['L','Leave / half']].map(([k,l])=>`<button type="button" class="fc ${st.af===k?'on':''}" onclick="st.af='${k}';render()">${l}<b>${cntF(k)}</b></button>`).join('')}</div>`;
const toolbar=`<div class="drow">${sel}<button class="btn o hbtn" onclick="togHol('${st.day}')"><i class="ms">celebration</i>${S.hol[st.day]?'Remove holiday':'Holiday'}</button></div>`;
return head(`Mark who’s in · ${act.filter(e=>rec[e.id]).length}/${act.length} marked${S.hol[st.day]?' · Paid holiday':''}`,'Attendance',tabs)+toolbar+(st.day!=today()?`<button class="btn o" style="margin-bottom:14px;height:40px" onclick="st.day=today();render(1)"><i class="ms">today</i>Back to today</button>`:'')+chips+
(list.length?list.map(e=>{const r=rec[e.id]||{},off=dow==termsAt(e,st.day).wo;return`<div class="card row ${r.s||''}"><div class="who"><b>${esc(e.name)}</b><small>${esc(e.role||'')}${off?' · Weekly off':''}</small></div><div class="seg">${(off?['P','H']:['P','A','L','H']).map(s=>{const on=s=='L'?(r.s=='L'||r.s=='U'):r.s==s;return`<button class="${on?'on '+s:''}" onclick="${s=='L'?`setLeave('${e.id}')`:`setS('${e.id}','${s}')`}">${SL[s]}</button>`}).join('')}</div>${r.s=='H'?`<div class="tm"><label class="muted">Half</label><div class="seg lt"><button type="button" class="${(r.part||'first')==='first'?'on H':''}" onclick="setHalfPart('${e.id}','first')">First half</button><button type="button" class="${r.part==='second'?'on H':''}" onclick="setHalfPart('${e.id}','second')">Second half</button></div></div>`:''}${(r.s=='L'||r.s=='U')?`<div class="tm"><label class="muted">Leave type</label><div class="seg lt"><button class="${r.s=='L'?'on L':''}" onclick="setLeaveType('${e.id}','L')">Paid</button><button class="${r.s=='U'?'on U':''}" onclick="setLeaveType('${e.id}','U')">Unpaid</button></div></div>`:''}${r.s=='P'?`<div class="tm"><input type="time" aria-label="Clock in time" value="${r.i||''}" onchange="setT('${e.id}','i',this.value)"><span>→</span><input type="time" aria-label="Clock out time" value="${r.o||''}" onchange="setT('${e.id}','o',this.value)"><em>${hm(mins(r,e))}${lateOtBadge(r,e,st.day)}</em></div>`:''}</div>`}).join(''):'<div class="card empty"><i class="ms">filter_alt_off</i><h2>No employees match this filter</h2><p class="muted">Try choosing “All” to see everyone.</p></div>')}
const[y,m]=st.ym.split('-').map(Number),dim=new Date(y,m,0).getDate(),lead=new Date(y,m-1,1).getDay(),
LG=[['P','Present'],['A','Absent'],['L','Paid leave'],['H','Half day'],['U','Unpaid'],['W','Weekly off'],['★','Holiday']],
brushBar=`<div class="brush"><small>Tap mode</small>${[['cycle','Cycle'],['P','P · Present'],['A','A · Absent'],['L','L · Leave'],['H','H · Half'],['U','U · Unpaid'],['clear','Clear']].map(([k,l])=>`<button type="button" class="br ${k} ${st.brush===k?'on':''}" onclick="st.brush='${k}';render()">${l}</button>`).join('')}</div>`,
wkh=`<div class="wkh">${['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(w=>`<span>${w}</span>`).join('')}</div>`,
blocks=PE(st.ym).map(e=>{const c=calc(e,st.ym);let g='<i class="db ph"></i>'.repeat(lead);for(let d=1;d<=dim;d++){const ds=dstr(y,m-1,d),r=(S.att[ds]||{})[e.id],t=termsAt(e,ds),off=t.wo>=0&&new Date(y,m-1,d).getDay()===t.wo;const fut=ds>today();g+=`<button type="button" class="db ${r?r.s:off?'W':''} ${ds==today()?'td':''} ${fut?'fut':''}" ${fut?'disabled':''} onclick="cyc('${e.id}','${ds}')" aria-label="${esc(e.name)} ${ds}${fut?' (future date)':''}"><small>${d}</small><span>${r?r.s:off?'W':S.hol[ds]?'★':''}</span></button>`}
return`<div class="card mc"><div class="mch"><div><b>${esc(e.name)}</b><small>${esc(e.code||'')}${e.role?' · '+esc(e.role):''}</small></div><span class="chip ok">${c.pres} present</span></div>${wkh}<div class="dgrid">${g}</div></div>`}).join('');
return head('Whole month at a glance','Attendance',tabs)+`<div class="mrow">${monthNav()}<button class="btn t" onclick="fmtDlg('att')"><i class="ms">ios_share</i>Export</button></div>${brushBar}<div class="mcg">${blocks||'<p class="muted">No employees in this month.</p>'}</div>`};
// ---- Team search (expanding pill) ----
pages.emp=function(){const n=S.emps.length,
act=`<div class="sx ${st.sq?'on':''} ${st.q?'has':''}"><button class="ib tbtn" aria-label="Search team" onclick="sxOpen()"><i class="ms">search</i></button><input id="tq" type="text" placeholder="Search team" value="${esc(st.q)}" oninput="st.q=this.value;q('#tl').innerHTML=teamList();q('.sx').classList.toggle('has',!!st.q)"><button type="button" class="ib xs" aria-label="Close search" onpointerdown="event.preventDefault();event.stopPropagation();sxClear()" onclick="event.stopPropagation();sxClear()"><i class="ms">close</i></button></div>`;
return head(n+' on the team','Team',n?act:'')+(n?`<div class="xp"><button class="btn t" onclick="empExportDlg('xlsx')"><i class="ms">table_view</i>Export XLSX</button><button class="btn t" onclick="empExportDlg('pdf')"><i class="ms">picture_as_pdf</i>Export PDF</button></div><div class="seg" style="margin-bottom:14px">${[['all','All'],['active','Active'],['inactive','Inactive'],['left','Left']].map(([k,l])=>`<button type="button" class="${(st.fs||'active')===k?'on':''}" onclick="st.fs='${k}';render()">${l}</button>`).join('')}</div><div id="tl">${teamList()}</div><button class="fab" onclick="empDlg()"><i class="ms">add</i></button>`:none())};
function sxOpen(){const s=q('.sx');if(!s)return;st.sq=true;s.classList.add('on');setTimeout(()=>{const i=q('#tq');i&&i.focus()},260)}
function sxClose(){st.sq=false;const s=q('.sx');if(s){s.classList.remove('on');const i=q('#tq');i&&i.blur()}}
function sxClear(){st.q='';st.sq=false;const i=q('#tq');if(i){i.value='';i.blur()}const tl=q('#tl');if(tl)tl.innerHTML=teamList();const s=q('.sx');if(s){s.classList.remove('has');s.classList.remove('on')}}
document.addEventListener('pointerdown',e=>{if(st.sq&&!e.target.closest('.sx'))sxClose()});

// ---- export system: one data model, three formats ----
function fmtDlg(kind){const T={att:'attendance report',pay:'payroll report',exp:'expense report',emp:'team report',master:'master report'}[kind];
open(`<h2>Export ${T}</h2><p class="muted" style="margin-bottom:14px">${kind=='emp'?'All employees':mlabel(st.ym)} · choose a format</p><div class="fmts">${[['csv','table_chart','CSV','Plain data that opens anywhere'],['xlsx','grid_on','XLSX','Formatted for Excel and Google Sheets'],['pdf','picture_as_pdf','PDF','Print-ready document']].map(([f,i,t,s])=>`<button class="fmt" onclick="shut();doExport('${kind}','${f}')"><span class="ci2"><i class="ms">${i}</i></span><span class="ct2"><b>${t}</b><small>${s}</small></span></button>`).join('')}</div><div class="da"><button class="btn o" onclick="shut()">Cancel</button></div>`)}
const STL={P:'Present',A:'Absent',L:'Paid leave',H:'Half day',U:'Unpaid leave'};
function rptData(kind,ym){
  const[y,m]=ym.split('-').map(Number),dim=new Date(y,m,0).getDate(),E=PE(ym),C=E.map(e=>calc(e,ym)),sub=mlabel(ym)+' · Generated '+dmy(today()),sum=k=>C.reduce((a,c)=>a+(+c[k]||0),0),
  dayH=Array.from({length:dim},(_,i)=>String(i+1)),out={};

  // Attendance matrix
  out.att={
    name:'Attendance',title:'Attendance Report',sub,grid:true,days:dim,freezeCols:2,
    kpis:[['Employees',E.length],['Working days',sum('pres')],['Weekly offs',C.reduce((a,c)=>a+(c.woPaid||0),0)],['Absent',sum('ab')],['Holidays',sum('holiday')]],
    head:['Employee ID','Employee',...dayH,'Working days','Weekly offs','Absent','Paid leave','Half day','Unpaid','Holidays','Unmarked'],
    w:[11,22,...dayH.map(()=>3.4),10,9,8,9,8,8,8,9],
    rows:E.map((e,i)=>{
      const r=[e.code||'',e.name];
      for(let d=1;d<=dim;d++){
        const ds=dstr(y,m-1,d),a=(S.att[ds]||{})[e.id],t=termsAt(e,ds),off=t.wo>=0&&new Date(y,m-1,d).getDay()===t.wo;
        r.push(a?a.s:off?'W':S.hol[ds]?'★':'');
      }
      const c=C[i];
      return r.concat([c.pres,c.woPaid||0,c.ab,c.lv,c.half,c.unpaid,c.holiday,c.un]);
    })
  };

  // Detailed attendance log
  const logRows=[];
  E.forEach(e=>{
    for(let d=1;d<=dim;d++){
      const ds=dstr(y,m-1,d),a=(S.att[ds]||{})[e.id]||{},t=termsAt(e,ds),off=t.wo>=0&&new Date(y,m-1,d).getDay()===t.wo;
      const stLbl=a.s?(STL[a.s]||a.s):(off?'Weekly off':S.hol[ds]?'Holiday':ds>today()?'Upcoming':'Unmarked');
      logRows.push([e.code||'',e.name,dmy(ds),stLbl,a.i||'',a.o||'',a.part||'',S.hol[ds]?'Yes':'No']);
    }
  });
  out.log={name:'Attendance log',title:'Attendance Log',sub,head:['Employee ID','Employee','Date','Status','Start','End','Half-day part','Holiday'],w:[12,24,14,14,9,9,13,9],rows:logRows};

  // Payroll register with live SUM formula column indexes
  const mi=[11,12,13,14,15];
  const sumCols=[3,4,5,6,7,8,9,10,11,12,13,14,15];
  const unpaidAmt=C.filter(c=>c.status!=='paid').reduce((a,c)=>a+c.net,0);
  out.pay={
    name:'Payroll',title:'Payroll Register',sub,money:mi,statusCol:18,sumCols,freezeCols:2,
    kpis:[['Gross Pay',M(sum('gross'))],['Bonuses',M(sum('bonus'))],['Deduct & Adv.',M(sum('ded')+sum('adv'))],['Net Payable',M(sum('net'))],['Pending Payment',M(unpaidAmt)]],
    head:['Employee ID','Employee','Working days','Weekly offs','Absent','Paid leave','Half days','Unpaid leave','Holidays','Unmarked','Extra min','Gross','Bonus','Deductions','Advance','Net','Mode','Reference','Status'],
    w:[11,22,9,8,8,9,9,9,8,9,9,12,11,12,11,13,13,16,12],
    rows:E.map((e,i)=>{const c=C[i];return[e.code||'',e.name,c.pres,c.woPaid||0,c.ab,c.lv,c.half,c.unpaid,c.holiday,c.un,c.xm,c.gross,c.bonus,c.ded,c.adv,c.net,c.payMode||'',c.payRef||'',c.status]}),
    foot:['','TOTAL','',sum('pres'),sum('ab'),sum('lv'),sum('half'),sum('unpaid'),sum('holiday'),sum('un'),sum('xm'),sum('gross'),sum('bonus'),sum('ded'),sum('adv'),sum('net'),'','','']
  };

  // Team directory (with optional photo embedding for XLSX)
  out.team={
    name:'Team',title:'Team Directory',sub:'Generated '+dmy(today()),freezeCols:2,money:[8],sumCols:[8],
    kpis:[['Total Staff',S.emps.length],['Active',AE().length],['Monthly Payroll',M(AE().reduce((a,e)=>a+e.salary,0))],['Avg Duty Hrs',S.emps.length?(S.emps.reduce((a,e)=>a+e.hours,0)/S.emps.length).toFixed(1)+' h':'—']],
    head:['Employee ID','Name','Role','Gender','Date of birth','Joined','Contact','Email','Salary','Duty start','Duty end','Hours','Weekly off','Status','Overtime'],
    w:[11,22,18,9,13,13,15,26,13,9,9,7,12,13,9],
    rows:S.emps.map(e=>[e.code||'',e.name,e.role||'',e.gender||'',e.dob?dmy(e.dob):'',e.join?dmy(e.join):'',e.phone||'',e.email||'',e.salary,e.shift||S.set.inT,endOf(e),Math.round(e.hours*100)/100,e.wo<0?'None':DN[e.wo],stTxt(e),e.ot===false?'No':'Yes']),
    foot:['','TOTAL','','','','','','',S.emps.reduce((a,e)=>a+e.salary,0),'','','','','','']
  };

  // Expense report with mode KPIs & live SUM formula
  const XL=S.exp.filter(x=>x.date.startsWith(ym)).sort((a,b)=>a.date.localeCompare(b.date)),xs=k=>XL.filter(x=>!k||x.mode===k).reduce((a,x)=>a+x.amount,0);
  const _expCap=ym===today().slice(0,7)?today():ym+'-31';
  const _xlMtd=XL.filter(x=>x.date<=_expCap);
  const _mtdSum=_xlMtd.reduce((a,x)=>a+x.amount,0);
  const _byDay={};
  _xlMtd.forEach(x=>{_byDay[x.date]=(_byDay[x.date]||0)+x.amount});
  let _run=0;
  const _dailyRows=Object.keys(_byDay).sort().map(ds=>{_run+=_byDay[ds];return[dmy(ds),_byDay[ds],_run]});
  out.exp={
    name:'Expenses',title:'Expense Report',sub,dec:true,money:[3],sumCols:[3],freezeCols:0,
    kpis:[['Month-to-date Total',Mx(_mtdSum)],['Days Logged',_dailyRows.length],['Cash',Mx(xs('cash'))],['UPI',Mx(xs('upi'))],['Bank',Mx(xs('bank'))]],
    head:['Date','Expense','Mode','Amount'],w:[16,38,18,16],
    rows:XL.map(x=>[dmy(x.date),x.name,EXM[x.mode]||x.mode,x.amount]),
    foot:['',ym===today().slice(0,7)?'TOTAL (TO DATE)':'TOTAL','',_mtdSum]
  };
  out.expDaily={
    name:'Daily expenses',title:'Daily Expense Totals',sub,dec:true,money:[1,2],sumCols:[1],freezeCols:0,
    kpis:[['Days Logged',_dailyRows.length],['Total',Mx(_mtdSum)]],
    head:['Date','Day Total','Running Total'],w:[18,18,18],
    rows:_dailyRows,
    foot:['TOTAL',_mtdSum,_mtdSum]
  };

  // Executive Monthly Summary sheet
  const cnt=s=>C.filter(c=>c.status===s).length;
  out.sum={
    name:'Summary',title:'Executive Monthly Summary',sub,head:['Metric','Value'],w:[36,42],kv:true,
    kpis:[['Net Payroll',M(sum('net'))],['Expenses',Mx(xs())],['Combined Outflow',Mx(sum('net')+xs())],['Paid / Total',cnt('paid')+'/'+E.length]],
    rows:[
      ['Company',S.set.name||''],['Owner',S.set.owner||''],['Contact & Tax',coInfo()||'—'],
      ['Month',mlabel(ym)],['Generated',dmy(today())],
      ['— PAYROLL —',''],['Employees in Payroll Run',E.length],['Active Staff',AE().length],
      ['Gross Pay',M(sum('gross'))],['Bonuses',M(sum('bonus'))],
      ['Deductions',M(sum('ded'))],['Advance Recovery',M(sum('adv'))],
      ['Net Payable',M(sum('net'))],['Pending Unpaid Payroll',M(unpaidAmt)],
      ['— EXPENSES —',''],['Expenses (Total)',Mx(xs())],['Expenses · Cash',Mx(xs('cash'))],
      ['Expenses · UPI',Mx(xs('upi'))],['Expenses · Bank Transfer',Mx(xs('bank'))],
      ['Total Outflow (Payroll + Expenses)',Mx(sum('net')+xs())],
      ['Payroll Status (Draft / Approved / Paid)',cnt('draft')+' / '+cnt('approved')+' / '+cnt('paid')],
      ['— ATTENDANCE —',''],['Present Records',sum('pres')],['Absences',sum('ab')],
      ['Paid Leave',sum('lv')],['Half Days',sum('half')],
      ['Unpaid Leave',sum('unpaid')],['Holidays',sum('holiday')],
      ['Unmarked Past/Current Days',sum('un')],['Incomplete Time Records',sum('incomplete')]
    ]
  };
  const dedRows=[];
  E.forEach((e,i)=>{
    const c=C[i];
    if(Array.isArray(c.items)&&c.items.length){
      c.items.forEach(it=>dedRows.push([e.code||'',e.name,it.date?dmy(it.date):'',it.type==='credit'?'Store Credit':'Deduction',it.reason||'',+it.amount||0]));
    }else{
      if(c.ded>0)dedRows.push([e.code||'',e.name,'','Deduction','Legacy deduction',c.ded]);
      if(c.adv>0)dedRows.push([e.code||'',e.name,'','Advance','Legacy advance',c.adv]);
      if(c.credit>0)dedRows.push([e.code||'',e.name,'','Store Credit','Legacy store credit',c.credit]);
    }
  });
  out.ded={
    name:'Deduction Details',title:'Deductions & Advances',sub,money:[5],sumCols:[5],freezeCols:2,
    kpis:[['Entries',dedRows.length],['Total Amount',M(dedRows.reduce((a,r)=>a+(+r[5]||0),0))]],
    head:['Employee ID','Employee','Date','Type','Reason','Amount'],w:[11,22,14,16,32,14],
    rows:dedRows,
    foot:['','TOTAL','','','',dedRows.reduce((a,r)=>a+(+r[5]||0),0)]
  };
  const byName={};XL.forEach(x=>{const k=String(x.name||'Other').trim(),o=byName[k.toLowerCase()]||(byName[k.toLowerCase()]=[k,0,0]);o[1]++;o[2]+=+x.amount||0});
  const cats=Object.values(byName).sort((a,b)=>b[2]-a[2]);
  out.cat={name:'Expense Categories',title:'Expenses by Category',sub,dec:true,money:[2],sumCols:[2],head:['Expense','Entries','Amount'],w:[38,10,16],rows:cats,foot:['TOTAL',XL.length,cats.reduce((a,c)=>a+c[2],0)]};
  dedRows.sort((a,b)=>String(a[3]).localeCompare(b[3])||String(a[1]).localeCompare(b[1]));
  return kind=='att'?[out.att,out.log]:kind=='pay'?[out.pay,out.ded]:kind=='exp'?[out.exp,out.cat,out.expDaily]:kind=='emp'?[out.team]:[out.sum,out.pay,out.ded,out.att,out.log,out.exp,out.cat,out.expDaily,out.team];
}
const csvSafe=v=>{const s=String(v??'');return /^[=+\-@\t\r]/.test(s)?"'"+s:s};
const qv=v=>'"'+csvSafe(v).replace(/"/g,'""')+'"';
function toCsv(sheets){
  const meta=[
    [S.set.name||'Attendance & Payroll'],
    coInfo()?[coInfo()]:null,
    ['Generated',dmy(today())],
    []
  ].filter(Boolean).map(r=>r.map(qv).join(',')).join('\r\n');
  const body=sheets.map(s=>{
    const fmtRow=(r,isFoot)=>r.map((v,i)=>{
      if(typeof v==='number'&&s.money&&s.money.includes(i))return s.dec?v.toFixed(2):Math.round(v);
      return v;
    }).map(qv).join(',');
    return[
      qv(s.title.toUpperCase()+' — '+s.sub),
      s.head.map(qv).join(','),
      ...s.rows.map(r=>fmtRow(r,false)),
      ...(s.foot?[fmtRow(s.foot,true)]:[])
    ].join('\r\n');
  }).join('\r\n\r\n');
  return meta+'\r\n'+body;
}
async function doExport(kind,fmt){if(kind=='emp')return fmt=='csv'?exportEmployeesCsv():fmt=='xlsx'?expXlsx():expPdf();
const ym=st.ym,sheets=rptData(kind,ym),name={att:'Attendance',pay:'Payroll',exp:'Expenses',master:'Master-Report'}[kind]+'-'+ym;
if(fmt=='csv')return saveFile(name+'.csv','\ufeff'+toCsv(sheets));if(fmt=='xlsx')return toXlsx(sheets,name+'.xlsx');return toPdf(sheets,name+'.pdf')}
async function toXlsx(sheets,file){
  if(!String(file).toLowerCase().endsWith('.xlsx'))file=String(file)+'.xlsx';
  toast('Preparing XLSX workbook...');
  try{await loadScript('./vendor/exceljs.min.js')}
  catch(_){toast('Excel library unavailable. Saving CSV instead.');return saveFile(file.replace('.xlsx','.csv'),'\ufeff'+toCsv(sheets))}
  const wb=new ExcelJS.Workbook();
  wb.creator=S.set.name||'Attendance & Payroll';
  wb.created=new Date();
  const brand=brandHex(),bArgb=hexToArgb(brand),sArgb=hexToArgb(tintHex(brand,0.88)),dArgb=hexToArgb(tintHex(brand,0.78));
  const fill=c=>({type:'pattern',pattern:'solid',fgColor:{argb:c}});
  const bd={style:'thin',color:{argb:'FFCBD6D2'}},B={top:bd,left:bd,bottom:bd,right:bd};
  const cf=safeXlCur()+'#,##0',cf2=safeXlCur()+'#,##0.00';
  const SC={P:'FFB8EAB9',A:'FFFFC9C3',L:'FFB2F0E2',H:'FFFFD499',U:'FFD9DEE0',W:'FFE6EAE8','★':'FFFFE899'};
  const STF={paid:{bg:'FFB8EAB9',fg:'FF0B4A1A'},approved:{bg:'FFFFD499',fg:'FF6B3C00'},draft:{bg:'FFE5ECE9',fg:'FF33423D'}};
  const info=coInfo();
  for(const sh of sheets){
    const NC=sh.head.length,mon=i=>sh.money&&sh.money.includes(i),isG=i=>sh.grid&&i>=2&&i<2+sh.days;
    const hasKpi=Array.isArray(sh.kpis)&&sh.kpis.length>0;
    const headerRowIdx=hasKpi?5:3;
    const ws=wb.addWorksheet(sh.name,{views:[{state:'frozen',xSplit:sh.freezeCols||0,ySplit:headerRowIdx}],properties:{tabColor:{argb:bArgb}}});
    ws.columns=sh.w.map(w=>({width:w}));
    // Title banner
    ws.mergeCells(1,1,1,NC);
    let c=ws.getCell(1,1);
    c.value=(S.set.name||'Company')+' — '+sh.title;
    c.font={name:'Calibri',size:16,bold:true,color:{argb:'FFFFFFFF'}};
    c.fill=fill(bArgb);c.alignment={vertical:'middle',indent:1};
    ws.getRow(1).height=34;
    // Subtitle / company info banner
    ws.mergeCells(2,1,2,NC);
    c=ws.getCell(2,1);
    c.value=sh.sub+(info?'   |   '+info:'');
    c.font={name:'Calibri',size:9.5,color:{argb:'FF17221E'}};
    c.fill=fill(sArgb);c.alignment={vertical:'middle',indent:1};
    ws.getRow(2).height=20;
    // Optional KPI ribbon row
    if(hasKpi){
      const span=Math.max(1,Math.floor(NC/sh.kpis.length));
      ws.getRow(3).height=8;
      const kr=ws.getRow(4);kr.height=34;
      sh.kpis.forEach(([lbl,val],idx)=>{
        const c1=idx*span+1,c2=idx===sh.kpis.length-1?NC:Math.min(NC,c1+span-1);
        if(c2>c1)ws.mergeCells(4,c1,4,c2);
        const cell=ws.getCell(4,c1);
        cell.value=String(lbl).toUpperCase()+'\n'+String(val);
        cell.font={name:'Calibri',size:9.5,bold:true,color:{argb:'FF0F1E19'}};
        cell.fill=fill('FFF3F7F6');cell.border=B;
        cell.alignment={vertical:'middle',horizontal:'center',wrapText:true};
      });
    }
    // Column headers
    const hr=ws.getRow(headerRowIdx);
    sh.head.forEach((h,i)=>{
      const x=hr.getCell(i+1);x.value=h;
      x.font={name:'Calibri',bold:true,size:10,color:{argb:'FFFFFFFF'}};
      x.fill=fill(bArgb);
      x.alignment={vertical:'middle',horizontal:'center',wrapText:true};
      x.border=B;
    });
    hr.height=sh.grid?26:30;
    // Data rows
    const firstDataRow=headerRowIdx+1;
    sh.rows.forEach((r,ri)=>{
      const row=ws.getRow(firstDataRow+ri);
      r.forEach((v,i)=>{
        const x=row.getCell(i+1);
        x.value=v===''?null:v;
        x.border=B;x.font={name:'Calibri',size:10,color:{argb:'FF141D1A'}};
        if(ri%2)x.fill=fill('FFF2F6F5');
        x.alignment={vertical:'middle',horizontal:isG(i)?'center':mon(i)?'right':typeof v==='number'?'center':'left',indent:!isG(i)&&typeof v!=='number'?1:0};
        if(mon(i))x.numFmt=sh.dec?cf2:cf;
        if(isG(i)&&SC[v]){x.fill=fill(SC[v]);x.font={name:'Calibri',bold:true,size:10}}
        if(sh.statusCol===i&&STF[v]){x.fill=fill(STF[v].bg);x.font={name:'Calibri',bold:true,size:9.5,color:{argb:STF[v].fg}};x.alignment={vertical:'middle',horizontal:'center'};x.value=String(v).toUpperCase()}
        if(sh.kv&&i===0)x.font={name:'Calibri',bold:true,size:10,color:{argb:'FF2A3B36'}};
      });
      row.height=sh.grid?22:21;
    });
    // Live SUM formula footer row
    if(sh.foot){
      const lastDataRow=firstDataRow+Math.max(0,sh.rows.length-1);
      const fr=ws.getRow(firstDataRow+sh.rows.length);
      sh.foot.forEach((v,i)=>{
        const x=fr.getCell(i+1);
        if(sh.sumCols&&sh.sumCols.includes(i)&&sh.rows.length>0){
          const cl=colLetter(i);
          x.value={formula:`SUM(${cl}${firstDataRow}:${cl}${lastDataRow})`,result:typeof v==='number'?v:0};
        }else{
          x.value=v===''?null:v;
        }
        x.font={name:'Calibri',bold:true,size:10.5,color:{argb:'FF0F1E19'}};
        x.fill=fill(dArgb);
        x.border={top:{style:'medium',color:{argb:bArgb}},left:bd,bottom:{style:'double',color:{argb:bArgb}},right:bd};
        x.alignment={vertical:'middle',horizontal:mon(i)?'right':typeof v==='number'?'center':'left',indent:typeof v==='number'?0:1};
        if(mon(i))x.numFmt=sh.dec?cf2:cf;
      });
      fr.height=25;
    }
    if(!sh.kv)ws.autoFilter={from:{row:headerRowIdx,column:1},to:{row:headerRowIdx+sh.rows.length,column:NC}};
    ws.headerFooter={oddFooter:'&L'+(S.set.name||'Confidential')+' · Confidential&RPage &P of &N'};
    ws.pageSetup={paperSize:9,orientation:NC>10?'landscape':'portrait',fitToPage:true,fitToWidth:1,fitToHeight:0,printTitlesRow:`${headerRowIdx}:${headerRowIdx}`};
  }
  return saveFile(file,new Uint8Array(await wb.xlsx.writeBuffer()).buffer);
}
async function toPdf(sheets,file){
  if(!String(file).toLowerCase().endsWith('.pdf'))file=String(file)+'.pdf';
  if(!window.jspdf){
    try{await loadScript('./vendor/jspdf.umd.min.js')}catch(_){}
  }
  const brand=brandHex(),soft=tintHex(brand,0.9);
  const needsUnicode=hasNonLatin(S.set.name)||sheets.some(sh=>sh.rows.some(r=>r.some(v=>hasNonLatin(v))));
  if(!window.jspdf||needsUnicode){
    if(!window.jspdf)toast('Offline PDF generator unavailable — connect once to save PDF directly');
    else if(needsUnicode)toast('Non-Latin script detected — opened Unicode printable view');
    const html=`<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${esc(file)}</title><style>@page{size:A4 landscape;margin:10mm}body{font:11px/1.35 "Segoe UI",system-ui,sans-serif;padding:18px;color:#141d1a;margin:0}.hdr{background:${brand};color:#fff;padding:16px 20px;border-radius:12px;margin-bottom:14px}.hdr h1{font-size:18px;margin:0}.hdr p{font-size:11px;margin:3px 0 0;opacity:.9}.kpis{display:flex;gap:8px;flex-wrap:wrap;margin:10px 0 12px}.kpi{flex:1;min-width:110px;background:${soft};border:1px solid #d2ddd9;border-radius:10px;padding:8px 12px}.kpi small{display:block;font-size:9px;text-transform:uppercase;color:#4f605a;font-weight:700}.kpi b{font-size:14px}h2{font-size:13px;color:${brand};margin:20px 0 4px}table{border-collapse:collapse;width:100%;margin-bottom:16px;font-size:10.5px}th,td{border:1px solid #cbd6d2;padding:5px 7px;text-align:left}th{background:${brand};color:#fff;font-weight:700}tr:nth-child(even) td{background:#f3f7f6}tfoot td{font-weight:800;background:${soft};border-top:2px solid ${brand}}.num{text-align:right;font-variant-numeric:tabular-nums}.st-paid{background:#b8eab9!important;font-weight:700}.st-approved{background:#ffd499!important;font-weight:700}@media print{button{display:none}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}}</style></head><body><div class="hdr"><h1>${esc(S.set.name||'Report')}</h1><p>${esc(coInfo()||('Generated '+dmy(today())))}</p></div>${sheets.map(sh=>`<h2>${esc(sh.title)} · ${esc(sh.sub)}</h2>${sh.kpis?`<div class="kpis">${sh.kpis.map(([l,v])=>`<div class="kpi"><small>${esc(l)}</small><b>${esc(v)}</b></div>`).join('')}</div>`:''}<table><thead><tr>${sh.head.map((h,i)=>`<th class="${sh.money&&sh.money.includes(i)?'num':''}">${esc(h)}</th>`).join('')}</tr></thead><tbody>${sh.rows.map(r=>`<tr>${r.map((v,i)=>`<td class="${sh.money&&sh.money.includes(i)?'num':''} ${sh.statusCol===i?'st-'+v:''}">${esc(typeof v==='number'&&sh.money&&sh.money.includes(i)?(sh.dec?Mx(v):M(v)):v)}</td>`).join('')}</tr>`).join('')}</tbody>${sh.foot?`<tfoot><tr>${sh.foot.map((v,i)=>`<td class="${sh.money&&sh.money.includes(i)?'num':''}">${esc(typeof v==='number'&&sh.money&&sh.money.includes(i)?(sh.dec?Mx(v):M(v)):v)}</td>`).join('')}</tr></tfoot>`:''}</table>`).join('')}<button onclick="print()" style="padding:10px 24px;border:0;border-radius:99px;background:${brand};color:#fff;font-weight:700;cursor:pointer">Print / Save PDF</button></body></html>`;
    return printHtml(html);
  }
  toast('Preparing PDF...');await prepLogo();
  const{jsPDF}=window.jspdf,[br,bg,bb]=hexToRgb(brand),[sr,sg,sb]=hexToRgb(soft);
  const rs=s=>String(s??'').replace(/₹/g,'Rs. ').replace(/−/g,'-').replace(/★/g,'*').replace(/[^ -ÿ]/g,'');
  const SCp={P:[184,234,185],A:[255,201,195],L:[178,240,226],H:[255,212,153],U:[217,222,224],W:[230,234,232],'*':[255,232,153]};
  let d=null;
  const fit=(t,w)=>{let s=rs(t);if(d.getTextWidth(s)<=w)return s;while(s.length>1&&d.getTextWidth(s+'..')>w)s=s.slice(0,-1);return s+'..'};
  sheets.forEach(sh=>{
    const NC=sh.head.length,land=NC>8,W=land?842:595,H=land?595:842,mon=i=>sh.money&&sh.money.includes(i),isG=i=>sh.grid&&i>=2&&i<2+sh.days;
    if(!d)d=new jsPDF({unit:'pt',format:'a4',orientation:land?'l':'p'});else d.addPage('a4',land?'l':'p');
    const band=()=>{
      d.setFillColor(br,bg,bb);d.rect(0,0,W,68,'F');
      d.setTextColor(255);d.setFont('helvetica','bold');d.setFontSize(15);d.text(rs(S.set.name)||'Report',30,28);
      d.setFont('helvetica','normal');d.setFontSize(9.5);d.text(rs(sh.title+'  ·  '+sh.sub),30,45);
      d.setFontSize(7.5);d.text(d.splitTextToSize(rs(coInfo()),W-130)[0]||'',30,58);
      logoPdf(d,W+10,12,44);
    };
    band();
    let y=82;
    const m=30,av=W-2*m;
    // KPI summary cards on first page of each sheet
    if(Array.isArray(sh.kpis)&&sh.kpis.length){
      const gap=8,kw=(av-gap*(sh.kpis.length-1))/sh.kpis.length;
      sh.kpis.forEach(([l,v],i)=>{
        const x=m+i*(kw+gap);
        d.setFillColor(sr,sg,sb);d.setDrawColor(210,222,218);d.roundedRect(x,y,kw,40,8,8,'FD');
        d.setFont('helvetica','bold');d.setFontSize(6.5);d.setTextColor(75,92,86);d.text(rs(l).toUpperCase(),x+10,y+14);
        d.setFont('helvetica','bold');d.setFontSize(11);d.setTextColor(20,29,26);d.text(fit(v,kw-16),x+10,y+30);
      });
      y+=50;
    }
    const tw=sh.w.reduce((a,b)=>a+b,0),cw=sh.w.map(w=>w/tw*av),fs=NC>22?6.1:NC>12?7.2:8.8,rh=sh.grid?18:20;
    const th=()=>{
      d.setFillColor(br,bg,bb);d.rect(m,y,av,22,'F');
      d.setTextColor(255);d.setFont('helvetica','bold');d.setFontSize(fs);
      let x=m;
      sh.head.forEach((t,i)=>{
        d.text(fit(t,cw[i]-5),isG(i)?x+cw[i]/2:mon(i)?x+cw[i]-3:x+4,y+14,{align:isG(i)?'center':mon(i)?'right':'left'});
        x+=cw[i];
      });
      y+=22;
    };
    th();
    const row=(r,bold,bgc)=>{
      if(y+rh>H-38){d.addPage('a4',land?'l':'p');band();y=82;th()}
      if(bgc){d.setFillColor(...bgc);d.rect(m,y,av,rh,'F')}
      d.setFont('helvetica',bold?'bold':'normal');d.setFontSize(fs);d.setTextColor(20,29,26);
      let x=m;
      r.forEach((v,i)=>{
        if(isG(i)&&SCp[rs(v)]){d.setFillColor(...SCp[rs(v)]);d.rect(x+1,y+1,cw[i]-2,rh-2,'F')}
        if(!bold&&sh.statusCol===i){
          const sv=String(v);const stCol=sv==='paid'?[184,234,185]:sv==='approved'?[255,212,153]:[230,236,233];
          d.setFillColor(...stCol);d.roundedRect(x+2,y+2,cw[i]-4,rh-4,4,4,'F');
          d.setFont('helvetica','bold');
        }else if(!bold){d.setFont('helvetica','normal')}
        const t=typeof v==='number'&&mon(i)?(sh.dec?Mx(v):M(v)):(sh.statusCol===i&&!bold?String(v).toUpperCase():v);
        d.text(fit(t,cw[i]-5),isG(i)||sh.statusCol===i?x+cw[i]/2:mon(i)?x+cw[i]-3:x+4,y+rh/2+fs/3,{align:isG(i)||sh.statusCol===i?'center':mon(i)?'right':'left'});
        x+=cw[i];
      });
      y+=rh;
    };
    sh.rows.forEach((r,ri)=>row(r,false,ri%2===1?[243,247,246]:null));
    if(sh.foot){
      d.setDrawColor(br,bg,bb);d.line(m,y,m+av,y);
      row(sh.foot,true,[sr,sg,sb]);
    }
  });
  const n=d.getNumberOfPages();
  for(let i=1;i<=n;i++){
    d.setPage(i);
    const pw=d.internal.pageSize.getWidth(),ph=d.internal.pageSize.getHeight();
    d.setFont('helvetica','normal');d.setFontSize(7.5);d.setTextColor(120);
    d.text(rs(S.set.name)+' · Confidential · Generated '+dmy(today()),30,ph-16);
    d.text('Page '+i+' of '+n,pw-30,ph-16,{align:'right'});
  }
  return saveFile(file,d.output('arraybuffer'));
}
// ---- more accent colours (generated, contrast-checked) ----
const h2x=(h,s,l)=>{s/=100;l/=100;const a=s*Math.min(l,1-l),f=n=>{const k=(n+h/30)%12,c=l-a*Math.max(-1,Math.min(k-3,9-k,1));return Math.round(255*c).toString(16).padStart(2,'0')};return'#'+f(0)+f(8)+f(4)},
lum=x=>{const c=[1,3,5].map(i=>parseInt(x.slice(i,i+2),16)/255).map(v=>v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4));return .2126*c[0]+.7152*c[1]+.0722*c[2]},cr=(a,b)=>{const x=lum(a),y=lum(b);return(Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
function genAcc(h,s){const sL=Math.min(96,Math.max(s,62));let L=46,p=h2x(h,sL,L);while(cr(p,'#ffffff')<5.3&&L>14){L--;p=h2x(h,sL,L)}
return{l:[p,'#ffffff',h2x(h,Math.min(92,sL),88),h2x(h,sL,11),p,h2x(h,Math.min(92,sL),Math.min(L+10,56)),'#ffffff'],d:[h2x(h,Math.min(95,sL),80),h2x(h,sL,10),h2x(h,Math.min(82,sL*.85),24),h2x(h,Math.min(95,sL),92),h2x(h,Math.min(82,sL*.85),18),h2x(h,Math.min(85,sL*.88),30),h2x(h,Math.min(95,sL),95)]}}
[['cyan','Cyan',190,90],['sky','Sky',205,85],['mint','Mint',152,70],['lime','Lime',82,75],['amber','Amber',38,95],['red','Red',4,75],['fuchsia','Fuchsia',295,60],['brown','Brown',24,45]].forEach(([k,n,h,s])=>{ACC[k]=genAcc(h,s);ACN[k]=[n,ACC[k].l[0]]});

// ---- backups: automatic every 6 h (kept on this device), manual backup & restore ----
async function autoList(){try{const db=await idb();return await new Promise(res=>{const tx=db.transaction('d','readonly'),r=tx.objectStore('d').getAllKeys();tx.oncomplete=()=>res(r.result.map(String).filter(k=>k.startsWith('system:auto:')).sort().reverse());tx.onerror=()=>res([])})}catch(_){return[]}}
async function autoBackupTick(){if(S.set.autoBackup===false||!window.indexedDB)return;const last=+(S.set.autoBackupAt||0);if(Date.now()-last<21600000)return;
try{
  // Store lightweight data snapshot only (document images are already deduplicated in IndexedDB)
  const snap={format:'attendance-payroll-auto-snapshot',schemaVersion:3,exportedAt:new Date().toISOString(),data:stripMediaForLS(S)};
  await dbSet('system:auto:'+snap.exportedAt,JSON.stringify(snap));
  S.set.autoBackupAt=Date.now();
  try{await window.Capacitor?.Plugins?.Filesystem?.writeFile({path:'Wise.ly/auto-backup.json',data:JSON.stringify({...snap,format:'attendance-payroll-backup'}),directory:'DOCUMENTS',encoding:'utf8',recursive:true})}catch(_){}
  const ks=await autoList();for(const k of ks.slice(4))await dbSet(k,null);
  save();
}catch(_){if(!window.__autoBackupWarned){window.__autoBackupWarned=true;toast('Automatic backup could not be saved. Use Back up now.')}}}
function bkPage(){
  const fm=t=>t?new Date(t).toLocaleString('en-IN',{dateStyle:'medium',timeStyle:'short'}):'Never';
  return GC('Backup &amp; restore',
    `<p class="muted" style="margin-bottom:14px">Back up everything (company details, logo, employees, photos, attendance, payroll, expenses &amp; credits) into one file, or pick a saved backup file to restore it.</p>
    <div class="ps" style="margin-bottom:14px"><span>Last backup</span><b>${fm(S.set.bk)}</b></div>
    <div class="bkb">
      <button class="btn" onclick="${window.showDirectoryPicker?'saveBackupToFolder()':'backupFile()'}"><i class="ms">backup</i>Backup</button>
      <label class="btn o"><i class="ms">settings_backup_restore</i>Restore<input type="file" accept=".json,application/json" hidden onchange="loadFile(this)"></label>
    </div>`);
}
function migrate(){
  if(S.set.done===undefined&&(S.emps.length||Object.keys(S.att).length))S.set.done=true;
  S.emps.forEach(e=>{if(!e.code)e.code=nextCode();if(!Array.isArray(e.termsHistory))e.termsHistory=[];if(e.wo===undefined)e.wo=0;if(!e.shift)e.shift=S.set.inT||'09:00';if(!e.status)e.status='active';});
  S.payroll=S.payroll||{};S.exp=Array.isArray(S.exp)?S.exp.filter(x=>x&&typeof x.name==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x.date)&&Number.isFinite(+x.amount)):[];S.audit=Array.isArray(S.audit)?S.audit:[];S.leaveRequests=Array.isArray(S.leaveRequests)?S.leaveRequests:[];S.schemaVersion=2;
}




function auditPage(){
  const L=(S.audit||[]).slice(0,250);
  return GC('Recent activity',`<p class="muted" style="margin-bottom:12px">The most recent 250 of up to 500 locally stored changes are shown. This is a local activity history, not a tamper-proof audit system.</p>${L.length?`<div class="audit-list">${L.map(x=>`<div class="audit-item"><b>${esc(x.action)}</b><small>${esc(x.detail||'')} · ${new Date(x.at).toLocaleString('en-IN')}</small></div>`).join('')}</div>`:'<p class="muted">No changes recorded yet.</p>'}`)+`<button class="btn o" style="margin-top:12px" onclick="ask('Clear the local activity history?',()=>{S.audit=[];save();render()})">Clear activity history</button>`;
}
pages.set=function(){
  const L=[['co','storefront','Company details',S.set.name||''],['cu','palette','Customisation','Theme, colours, layout and feel'],['pr','payments','Payroll rules','Overtime, holidays, grace period and defaults'],['sec','lock','Security & privacy','PIN app lock and auto-lock timer'],['bk','backup','Backup & restore','Encrypted backups, folder sync and recovery'],['au','history','Activity history','Attendance, payroll and employee changes'],['ab','info','About & help','How it works & calculation self-tests']];
  if(!st.sp)return head('Choose a category','Settings')+`<div class="cats">${L.map(([k,i,t,sub])=>`<button class="cat" onclick="st.sp='${k}';window.scrollTo(0,0);render(1)"><span class="ci2"><i class="ms">${i}</i></span><span class="ct2"><b>${t}</b><small>${esc(sub)}</small></span><i class="ms">chevron_right</i></button>`).join('')}</div>`;
  const T=L.find(x=>x[0]===st.sp);if(!T){st.sp=null;return pages.set()}
  const page={co:coPage,cu:cuPage,pr:prPage,sec:secPage,bk:bkPage,au:auditPage,ab:abPage}[st.sp];
  return `<div class="ac" style="margin-bottom:16px"><button class="ib sbk" onclick="st.sp=null;st.ce=false;st.cd=null;render(1)"><i class="ms">arrow_back</i></button><h2 style="margin:0">${T[2]}</h2></div>`+page();
};

// Effective-date helper on employee editor, defaulting to today for existing staff.
// A migration normalises older v1 records without discarding their fields.

function exportEmployeesCsv(){
  const H=['Employee ID','Name','Role','Gender','Date of birth','Joined date','Contact','Email','Salary','Shift start','Shift end','Duty hours','Weekly off','Status','Overtime eligible'];
  const rows=S.emps.map(e=>[e.code||'',e.name,e.role||'',e.gender||'',e.dob||'',e.join||'',e.phone||'',e.email||'',e.salary,e.shift||S.set.inT,endOf(e),e.hours,e.wo<0?'None':DN[e.wo],stTxt(e),e.ot===false?'No':'Yes']);
  const quote=qv;return saveFile('Employees-'+today()+'.csv','\ufeff'+toCsv(rptData('emp',st.ym)));
}

// ---- About ----
function abPage(){const P=(t,b)=>`<p class="muted" style="margin-top:10px"><b>${t}</b> ${b}</p>`;
return GC('What this app does',`<p class="muted">A local attendance and payroll manager for a small business. You mark attendance, the app turns it into pay, and you review, approve and record each salary. Reports and exports are built from the same data.</p>`+P('Where your data lives.','Everything stays in this browser on this device. Nothing is uploaded. Use backups to protect it or to move to another device.'))
+GC('Everyday use',P('Setup.','Enter your company once. Then add employees under Team: an ID is assigned automatically, plus salary, shift, weekly off, overtime eligibility and optional photo and documents.')+P('Attendance.','Daily: pick a date and mark each active employee Present (with in and out times), Absent, Leave (then choose Paid or Unpaid) or Half day. Mark a public holiday for everyone with one tap. Monthly: a full calendar for each employee; tap any day to cycle its status. W marks the weekly off.')+P('Home.','Overview shows today’s counts, who is absent or not yet marked, and reminders for birthdays, work anniversaries and the company anniversary in the next 30 days. Reports shows the month in numbers and charts.')+P('Expenses.','In Accounts → Expense, add daily expenses with a name, amount and how it was paid (Cash, UPI or Bank transfer). Totals by mode appear on top.'))
+GC('How salary is calculated',`<p class="muted"><b>Per-minute rate</b> = monthly salary ÷ (duty hours × 60 × actual calendar days in the month: 28/29/30/31). Weekly offs and public holidays are paid by default.</p>`+P('Pay','= rate × payable minutes. Example: ₹30,000, 9 hours a day, 26 working days gives about ₹2.14 a minute, so a full day is about ₹1,154.')+P('Leave and half days.','Paid leave counts as a full duty day, a half day as half, unpaid leave as nothing. Unmarked days are not paid until you mark them.')+P('Grace period.','Arriving late within the grace time is not deducted. Later than that, all late minutes are deducted.')+P('Overtime.','Time beyond duty hours and work on a weekly off are paid at the multiples set in Payroll rules, only for employees marked eligible. Holiday work has its own multiple.')+P('Changes over time.','Salary, shift or weekly-off changes apply from the effective date you choose, so past months are not rewritten.'))
+GC('Payroll workflow',`<p class="muted">Each employee’s month moves Draft → Approved → Paid. While Draft you can edit bonus, deduction, advance, payment mode and reference. Paid months are locked and frozen: later changes to attendance or salary cannot alter them unless you deliberately reopen them. Payslips can be saved as PDF or a printable file.</p>`)
+GC('Accounts, expenses and reports',`<p class="muted">Accounts has two tabs. Payroll is the working table for the month. Expense is the daily expense book. Reports lives on Home and shows the month as numbers and charts: attendance mix, daily attendance, payroll against expenses, payroll status, expenses by mode and net pay by employee. Every export can be CSV, XLSX or PDF: Attendance, Payroll, Expenses, Employees, or the Master report with everything for the month in one file.</p>`)
+GC('Team records',`<p class="muted">Employees can be Active, Inactive or Left. Only active people appear in daily attendance, but months where a former employee has attendance stay in payroll and reports. Employees are archived rather than deleted so history is preserved.</p>`)
+GC('Customisation',`<p class="muted">Settings → Customisation changes theme, accent colour (${Object.keys(ACN).length} to choose from), fonts, text size, corner shape, density, dock labels, formats and animations. Logos and photos always stay squircle.</p>`)
+GC('Verification',`<p class="muted" style="margin-bottom:10px">Run built-in checks on the payroll engine (normal month, overnight shift, mid-month salary change, grace boundary, holiday overlap, leap-year February, CSV safety).</p><button class="btn t" onclick="runSelfTestsUI()"><i class="ms">fact_check</i>Run calculation self-tests</button><div id="self-tests"></div>`)+GC('Good to know',`<p class="muted">This is a single-device tool, not a cloud payroll service, and it does not replace professional tax or compliance checks. Optional PIN lock and AES-GCM encrypted backups are available in Settings. App version 1.7.0.</p>`)}

// ===================== v1.3.0 =====================
const Mx=n=>{const r=Math.round(n*100)/100;return Number.isInteger(r)?M(r):(r<0?'−':'')+S.set.cur+Math.abs(r).toLocaleString(S.set.nf=='intl'?'en-US':'en-IN',{minimumFractionDigits:2,maximumFractionDigits:2})};
const EXM={cash:'Cash',upi:'UPI',bank:'Bank transfer'},EXI={cash:'payments',upi:'qr_code_2',bank:'account_balance'};
// ---- leave: paid / unpaid chosen after tapping Leave ----
function setLeave(id){if(!canEditDay(st.day,id))return;if(pd(st.day).getDay()===termsAt(emp(id),st.day).wo)return toast('Weekly off: only Present or Half day');const d=S.att[st.day]=S.att[st.day]||{},e=emp(id);if(!e)return;const prev=d[id]?d[id].s:'unmarked';
if(d[id]&&(d[id].s==='L'||d[id].s==='U'))delete d[id];else d[id]={s:'L'};
audit('Attendance changed',`${e.code||e.name}: ${prev} → ${(d[id]||{}).s||'unmarked'} · ${st.day}`);save();render()}
function setLeaveType(id,t){if(!canEditDay(st.day,id))return;const r=(S.att[st.day]||{})[id],e=emp(id);if(!r||!e||(r.s!=='L'&&r.s!=='U'))return;const prev=r.s;r.s=t;
audit('Attendance changed',`${e.code||e.name}: ${prev} → ${t} · ${st.day}`);save();render()}
// ---- expenses ----
function expDate(){const t=today();return t.slice(0,7)===st.ym?t:st.ym+'-01'}
const EXP_PRESETS=['Tea / Snacks','Electricity','Transport','Supplies','Repairs','Rent'];
function expDlg(id){if(!Array.isArray(S.exp))S.exp=[];const defMode=S.set.lastExpMode||'cash';const x=id?S.exp.find(e=>e.id===id):{date:expDate(),name:'',amount:'',mode:defMode};if(!x)return;window._exm=x.mode;
open(`<h2>${id?'Edit':'Add'} expense</h2><label class="f">Date<input id="xd" type="date" value="${x.date}"></label><label class="f">Expense name<input id="xn" value="${esc(x.name)}" placeholder="e.g. Electricity bill"></label>${!id?`<div class="presets">${EXP_PRESETS.map(p=>`<button type="button" class="pre" onclick="q('#xn').value='${p}';q('#xa').focus()">${p}</button>`).join('')}</div>`:''}<label class="f">Amount<input id="xa" type="number" min="0" step="0.01" inputmode="decimal" value="${x.amount}" placeholder="0"></label><div class="f">Mode<div class="seg" id="xm">${Object.entries(EXM).map(([k,l])=>`<button type="button" class="${x.mode==k?'on':''}" onclick="setExm('${k}')">${l}</button>`).join('')}</div></div><div class="da"><button class="btn o" onclick="shut()">Cancel</button><button class="btn" onclick="saveExp('${id||''}')">Save</button></div>`);_glideSegPill(q('#xm'),true);setTimeout(()=>_glideSegPill(q('#xm'),true),40);setTimeout(()=>{const i=q('#xn');if(i&&!id)i.focus()},120)}
function _glideSegPill(box,instant){
  if(!box)return;
  const active=box.querySelector('button.on');
  if(!active)return;
  let pill=box.querySelector('.seg-pill');
  if(!pill){pill=document.createElement('span');pill.className='seg-pill';box.insertBefore(pill,box.firstChild)}
  box.classList.add('has-pill');
  const x=active.offsetLeft,y=active.offsetTop,w=active.offsetWidth,h=active.offsetHeight;
  if(!(w>0&&h>0))return;
  if(instant){
    pill.classList.remove('ready');
    pill.style.transform=`translate3d(${x}px,${y}px,0)`;
    pill.style.width=`${w}px`;
    pill.style.height=`${h}px`;
    pill.style.opacity='1';
    void pill.offsetWidth;
    pill.classList.add('ready');
  }else{
    if(!pill.classList.contains('ready'))pill.classList.add('ready');
    pill.style.transform=`translate3d(${x}px,${y}px,0)`;
    pill.style.width=`${w}px`;
    pill.style.height=`${h}px`;
    pill.style.opacity='1';
  }
}
function setExm(k){
  window._exm=k;
  const box=q('#xm');if(!box)return;
  box.querySelectorAll('button').forEach((b,i)=>b.classList.toggle('on',Object.keys(EXM)[i]===k));
  _glideSegPill(box,false);
}
function saveExp(id){
  if(!Array.isArray(S.exp))S.exp=[];
  clearFieldErrs(q('#dlg'));
  const date=q('#xd').value,name=q('#xn').value.trim(),amt=Math.round(parseFloat(q('#xa').value)*100)/100,mode=window._exm||'cash';
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date))return fieldErr('xd','Choose a valid date');
  if(!name)return fieldErr('xn','Enter the expense name');
  if(!(amt>0))return fieldErr('xa','Enter an amount greater than zero');
  S.set.lastExpMode=mode;
  if(id){const x=S.exp.find(e=>e.id===id);if(!x)return;Object.assign(x,{date,name,amount:amt,mode});audit('Expense edited',`${name} · ${Mx(amt)} · ${EXM[mode]} · ${date}`)}
  else{S.exp.push({id:'x'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),date,name,amount:amt,mode});audit('Expense added',`${name} · ${Mx(amt)} · ${EXM[mode]} · ${date}`)}
  save();shut();st.ym=date.slice(0,7);render();toast('Expense saved');
}
function delExp(id){
  const idx=S.exp.findIndex(e=>e.id===id);if(idx<0)return;
  const x={...S.exp[idx]};
  S.exp=S.exp.filter(e=>e.id!==id);
  audit('Expense deleted',`${x.name} · ${Mx(x.amount)} · ${x.date}`);
  save();render();
  toast(`Deleted “${x.name}”`,()=>{S.exp.splice(Math.min(idx,S.exp.length),0,x);audit('Expense restored',`${x.name} · ${Mx(x.amount)} · ${x.date}`);save();render()});
}
function expBody(){if(!Array.isArray(S.exp))S.exp=[];
const ym=st.ym,td=today(),mtdCap=ym===td.slice(0,7)?td:ym+'-31',L=S.exp.filter(x=>x.date.startsWith(ym)).sort((a,b)=>b.date.localeCompare(a.date)||b.id.localeCompare(a.id)),
dayTot=L.filter(x=>x.date===expDate()).reduce((a,x)=>a+x.amount,0),
mtdTot=L.filter(x=>x.date<=mtdCap).reduce((a,x)=>a+x.amount,0),
tot=k=>L.filter(x=>!k||x.mode===k).reduce((a,x)=>a+x.amount,0),
cards=[[dayTot,ym===td.slice(0,7)?'Today total':'Day total','ok'],[mtdTot,ym===td.slice(0,7)?'Month to date':'Month total','pr'],[tot('cash'),'Cash','ok'],[tot('upi'),'UPI','pr'],[tot('bank'),'Bank transfer','wn']].map(([v,l,cls])=>`<div class="st ${cls}"><b>${Mx(v)}</b><span>${l}</span></div>`).join(''),g={};L.forEach(x=>(g[x.date]=g[x.date]||[]).push(x));
const groups=Object.keys(g).sort().reverse().map(ds=>`<div class="card xg"><div class="xgh"><b>${fmtD(ds,1)}</b><span>${Mx(g[ds].reduce((a,x)=>a+x.amount,0))}</span></div>${g[ds].map(x=>`<div class="xrow"><span class="xi ${x.mode}"><i class="ms">${EXI[x.mode]||'payments'}</i></span><div class="xmain"><b>${esc(x.name)}</b><small>${EXM[x.mode]||x.mode}</small></div><b class="xamt">${Mx(x.amount)}</b><button class="ib xs" aria-label="Edit expense" onclick="expDlg('${x.id}')"><i class="ms">edit</i></button><button class="ib xs" aria-label="Delete expense" onclick="delExp('${x.id}')"><i class="ms">delete</i></button></div>`).join('')}</div>`).join('');
return`<div class="mrow">${monthNav()}<button class="btn t" onclick="fmtDlg('exp')"><i class="ms">ios_share</i>Export</button></div><div class="grid">${cards}</div>`+(L.length?groups:`<div class="card empty"><i class="ms">receipt_long</i><h2>No expenses in ${mlabel(ym)}</h2><p>Add daily expenses such as bills, supplies and repairs, and note how each was paid.</p><button class="btn" onclick="expDlg()"><i class="ms">add</i>Add expense</button></div>`)}
pages.acc=function(){const tabs=`<div class="seg"><button class="${st.atab=='exp'?'':'on'}" onclick="st.atab='pay';render()">Payroll</button><button class="${st.atab=='exp'?'on':''}" onclick="st.atab='exp';render()">Expense</button></div>`;
return head(st.atab=='exp'?'Daily expenses':'Review, approve and record salary payments','Accounts',tabs)+(st.atab=='exp'?expBody()+'<button class="fab" aria-label="Add expense" onclick="expDlg()"><i class="ms">add</i></button>':payBody())};
// ---- charts (inline SVG, no libraries) ----
const CC={P:'var(--p)',L:'#5c8fd6',H:'#e8a33d',U:'#9aa5a0',A:'var(--err)',N:'var(--ol)',X:'#e8a33d'};
function donut(items,center,sub){const tot=items.reduce((a,x)=>a+x.v,0),R=42,Cc=2*Math.PI*R;let off=0;
const segs=tot?items.filter(x=>x.v>0).map(x=>{const len=x.v/tot*Cc,vis=Math.max(0,len-(items.filter(y=>y.v>0).length>1?2.5:0)),s=`<circle cx="60" cy="60" r="${R}" fill="none" style="stroke:${x.c}" stroke-width="15" stroke-dasharray="${vis.toFixed(2)} ${(Cc-vis).toFixed(2)}" stroke-dashoffset="${(-off).toFixed(2)}" transform="rotate(-90 60 60)"/>`;off+=len;return s}).join(''):'';
return`<svg viewBox="0 0 120 120" class="donut" role="img" aria-label="${esc(sub)}"><circle cx="60" cy="60" r="${R}" fill="none" style="stroke:var(--sf2)" stroke-width="15"/>${segs}<text x="60" y="61" text-anchor="middle" class="dn1">${center}</text><text x="60" y="75" text-anchor="middle" class="dn2">${esc(sub)}</text></svg>`}
const legend=(items,fmt)=>`<div class="cl">${items.map(x=>`<span><i class="dot" style="background:${x.c}"></i>${esc(x.l)}<b>${fmt?fmt(x.v):x.v}</b></span>`).join('')}</div>`;
function cols(vals,o={}){const W=320,H=132,pt=12,pb=22,n=vals.length,bw=W/n,mx=Math.max(o.max||0,...vals,1),ih=H-pb-pt,gl=[0,.5,1].map(f=>`<line class="gl" x1="0" x2="${W}" y1="${(H-pb-ih*f).toFixed(1)}" y2="${(H-pb-ih*f).toFixed(1)}"/>`).join('');
const bars=vals.map((v,i)=>{const h=Math.max(v>0?3:1.5,ih*v/mx),w=bw*.64,x=i*bw+(bw-w)/2;return`<rect x="${x.toFixed(1)}" y="${(H-pb-h).toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="${Math.min(4,w/2).toFixed(1)}" style="fill:${o.hi&&o.hi(i)?'var(--p)':(o.color||'var(--p)')};opacity:${v>0?1:.35}"/>`}).join('');
const lab=vals.map((_,i)=>(i%5==0||i==n-1)?`<text class="ax" x="${(i*bw+bw/2).toFixed(1)}" y="${H-6}" text-anchor="middle">${i+1}</text>`:'').join('');
return`<svg viewBox="0 0 ${W} ${H}" class="cols" role="img" aria-label="${esc(o.label||'Chart')}">${gl}${bars}${lab}<text class="ax" x="${W-2}" y="${pt-2}" text-anchor="end">max ${o.fmt?o.fmt(mx):mx}</text></svg>`}
const hbars=(items,fmt)=>`<div class="hb">${items.map(x=>`<div class="hbr"><span class="hbl">${esc(x.l)}</span><div class="hbt"><i style="width:${Math.max(2,x.v/Math.max(...items.map(y=>y.v),1)*100)}%;background:${x.c||'var(--p)'}"></i></div><b>${fmt(x.v)}</b></div>`).join('')}</div>`;
const stackBar=items=>{const t=items.reduce((a,x)=>a+x.v,0)||1;return`<div class="bar" style="height:22px;margin:6px 0 12px">${items.map(x=>`<i style="width:${x.v/t*100}%;background:${x.c}"></i>`).join('')}</div>`};
const CCARD=(t,s,b)=>`<div class="card cc"><h2>${t}</h2><p class="sub2">${s}</p>${b}</div>`;
// ---- Home → Reports ----
function homeReports(){if(!S.emps.length)return none();
const ym=st.ym,[y,m]=ym.split('-').map(Number),dim=new Date(y,m,0).getDate(),E=PE(ym),C=E.map(e=>calc(e,ym)),sum=k=>C.reduce((a,c)=>a+(+c[k]||0),0),
X=S.exp.filter(x=>x.date.startsWith(ym)),xt=X.reduce((a,x)=>a+x.amount,0),xm=k=>X.filter(x=>x.mode===k).reduce((a,x)=>a+x.amount,0),net=sum('net'),cnt=s=>C.filter(c=>c.status===s).length,
cards=[[E.length,'Employees in this run','pr'],[sum('pres'),'Present records','ok'],[sum('ab'),'Absences','er'],[sum('lv')+sum('unpaid'),'Leave days','wn'],[sum('half'),'Half-days','wn'],[Mx(net),'Total net payroll','pr']].map(([b,s,cls])=>`<div class="st ${cls}"><b>${b}</b><span>${s}</span></div>`).join(''),
mix=[{l:'Present',v:sum('pres'),c:CC.P},{l:'Paid leave',v:sum('lv'),c:CC.L},{l:'Half day',v:sum('half'),c:CC.H},{l:'Unpaid leave',v:sum('unpaid'),c:CC.U},{l:'Absent',v:sum('ab'),c:CC.A},{l:'Unmarked',v:sum('un'),c:CC.N}],mt=mix.reduce((a,x)=>a+x.v,0),
pres=Array.from({length:dim},(_,i)=>{const ds=dstr(y,m-1,i+1);return E.filter(e=>{const r=(S.att[ds]||{})[e.id];return r&&(r.s==='P'||r.s==='H')}).length}),
xday=Array.from({length:dim},(_,i)=>{const ds=dstr(y,m-1,i+1);return X.filter(x=>x.date===ds).reduce((a,x)=>a+x.amount,0)}),
xmix=[{l:'Cash',v:xm('cash'),c:'var(--p)'},{l:'UPI',v:xm('upi'),c:'#5c8fd6'},{l:'Bank transfer',v:xm('bank'),c:'#e8a33d'}],
top=E.map((e,i)=>({l:e.name,v:C[i].net})).sort((a,b)=>b.v-a.v).slice(0,8),ti=today().slice(0,7)===ym?+today().slice(8):-1,
ps=[{l:'Draft',v:cnt('draft'),c:CC.U},{l:'Approved',v:cnt('approved'),c:CC.L},{l:'Paid',v:cnt('paid'),c:CC.P}],paidSum=C.filter(c=>c.status==='paid').reduce((a,c)=>a+c.net,0);
return`<div class="mrow">${monthNav()}<button class="btn t" onclick="fmtDlg('master')"><i class="ms">folder_zip</i>Master</button></div><div class="grid">${cards}</div><div class="rep-grid">`
+CCARD('Attendance mix','All attendance records for '+mlabel(ym),`<div class="dwrap">${donut(mix,mt,'records')}${legend(mix)}</div>`)
+CCARD('Daily attendance','Employees present each day (present and half-days)',cols(pres,{max:E.length,hi:i=>i+1===ti,label:'Daily attendance chart'}))
+CCARD('Payroll and expenses','Net payroll compared with money spent this month',hbars([{l:'Net payroll',v:net,c:'var(--p)'},{l:'Expenses',v:xt,c:CC.X}],Mx)+`<div class="ps"><span>Payroll + expenses</span><b>${Mx(net+xt)}</b></div>`)
+CCARD('Payroll status','Where each salary stands: '+E.length+' employees',stackBar(ps)+legend(ps)+`<div class="ps" style="margin-top:8px"><span>Paid so far</span><b>${Mx(paidSum)}</b></div>`)
+CCARD('Expenses by mode','How the '+Mx(xt)+' was paid',xt?`<div class="dwrap">${donut(xmix,Mx(xt),'spent')}${legend(xmix,Mx)}</div>`:'<p class="muted">No expenses recorded for this month.</p>')
+CCARD('Daily expenses','Amount spent each day',cols(xday,{color:CC.X,hi:null,fmt:Mx,label:'Daily expenses chart'}))
+CCARD('Net pay by employee','Highest to lowest',top.length?hbars(top,Mx):'<p class="muted">No payroll data.</p>')
+`<div class="card cc"><h2>Payroll workflow</h2><div class="ps"><span>Draft</span><b>${cnt('draft')}</b></div><div class="ps"><span>Approved</span><b>${cnt('approved')}</b></div><div class="ps"><span>Paid and locked</span><b>${cnt('paid')}</b></div><div class="ps"><span>Outstanding</span><b>${Mx(C.filter(c=>c.status!=='paid').reduce((a,c)=>a+c.net,0))}</b></div></div>`
+`<div class="card cc"><h2>Attendance review</h2><div class="ps"><span>Unmarked past/current days</span><b>${sum('un')}</b></div><div class="ps"><span>Incomplete time records</span><b>${sum('incomplete')}</b></div><div class="ps"><span>Overtime / weekly-off minutes</span><b>${sum('xm')}</b></div><div class="ps"><span>Holiday work minutes</span><b>${sum('holidayWork')}</b></div></div>`
+`<div class="card cc span2"><h2>Export reports</h2><p class="muted" style="margin-bottom:14px">Pick a report, then choose CSV, XLSX or PDF.</p><div class="xr"><button class="btn t" onclick="fmtDlg('att')"><i class="ms">event_available</i>Attendance</button><button class="btn t" onclick="fmtDlg('pay')"><i class="ms">payments</i>Payroll</button><button class="btn t" onclick="fmtDlg('exp')"><i class="ms">receipt_long</i>Expenses</button><button class="btn t" onclick="fmtDlg('emp')"><i class="ms">groups</i>Employees</button></div></div></div>`}
pages.dash=function(){const tabs=`<div class="seg"><button class="${st.htab=='rep'?'':'on'}" onclick="st.htab='ov';render()">Overview</button><button class="${st.htab=='rep'?'on':''}" onclick="st.htab='rep';render()">Reports</button></div>`;
return head(st.htab=='rep'?'Insights for '+mlabel(st.ym):'Today at a glance','Home',tabs)+(st.htab=='rep'?homeReports():homeOverview())};

function fitStats(){document.querySelectorAll('.st b').forEach(b=>{const n=b.textContent.length;b.style.fontSize=n>=10?'19px':n==9?'21px':n==8?'24px':''})}

try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(_){}


setTimeout(()=>autoBackupTick(),15000);setInterval(()=>autoBackupTick(),1800000);


/* ===================== v1.4.0: security, crypto, media & self-tests ===================== */
const _b64e=buf=>btoa(String.fromCharCode(...new Uint8Array(buf)));
const _b64d=str=>Uint8Array.from(atob(str),c=>c.charCodeAt(0));

// --- PIN App Lock (salted SHA-256 hash via Web Crypto) ---
async function hashPin(pin,salt){
  const data=new TextEncoder().encode(salt+':'+pin);
  const digest=await crypto.subtle.digest('SHA-256',data);
  return _b64e(digest);
}
function resetIdleTimer(){
  clearTimeout(_idleTimer);
  const mins=+(S.set.autoLockMins||0);
  if(!S.set.pinHash||!(mins>0)||_appLocked)return;
  _idleTimer=setTimeout(()=>lockApp(),mins*60000);
}
['pointerdown','keydown'].forEach(ev=>document.addEventListener(ev,resetIdleTimer,{passive:true}));
function lockApp(){
  if(!S.set.pinHash)return;
  _appLocked=true;clearTimeout(_idleTimer);
  const el=q('#lock');if(!el)return;
  el.classList.add('on');
  el.innerHTML=`<div class="lk-card"><div class="tl"><i class="ms">lock</i></div><h2>App locked</h2><p>${esc(S.set.name||'Attendance & Payroll')}</p><input id="lk-in" class="lk-pin" type="password" inputmode="numeric" maxlength="6" placeholder="••••" autocomplete="off" onkeydown="if(event.key==='Enter')unlockApp()"><div class="lk-err" id="lk-err"></div><button class="btn lgb" onclick="unlockApp()">Unlock</button></div>`;
  setTimeout(()=>q('#lk-in')?.focus(),80);
}
async function unlockApp(){
  const inp=q('#lk-in'),err=q('#lk-err'),pin=(inp?.value||'').trim();
  if(!pin)return;
  try{
    const h=await hashPin(pin,S.set.pinSalt||'');
    if(h===S.set.pinHash){
      _appLocked=false;q('#lock')?.classList.remove('on');resetIdleTimer();
    }else{
      if(err)err.textContent='Incorrect PIN. Try again.';
      if(inp){inp.value='';inp.focus()}
    }
  }catch(_){if(err)err.textContent='Web Crypto unavailable in this browser context.'}
}
function setPinDlg(){
  open(`<h2>${S.set.pinHash?'Change':'Set'} app PIN</h2><p class="muted" style="margin-bottom:12px">Choose a 4 to 6 digit PIN. It is stored as a salted SHA-256 hash—not plaintext. If you forget it, you will need to clear browser storage and restore from a backup.</p><label class="f">New PIN<input id="p1" type="password" inputmode="numeric" maxlength="6" placeholder="4–6 digits"></label><label class="f">Confirm PIN<input id="p2" type="password" inputmode="numeric" maxlength="6" placeholder="Repeat PIN"></label><div class="da"><button class="btn o" onclick="shut()">Cancel</button><button class="btn" onclick="savePin()">Save PIN</button></div>`);
}
async function savePin(){
  const p1=(q('#p1')?.value||'').trim(),p2=(q('#p2')?.value||'').trim();
  if(!/^\d{4,6}$/.test(p1))return toast('PIN must be 4 to 6 digits');
  if(p1!==p2)return toast('PINs do not match');
  if(!window.crypto||!crypto.subtle)return toast('PIN lock requires a modern secure browser context');
  const salt=_b64e(crypto.getRandomValues(new Uint8Array(16)));
  S.set.pinSalt=salt;S.set.pinHash=await hashPin(p1,salt);
  if(S.set.autoLockMins===undefined)S.set.autoLockMins=15;
  audit('PIN lock updated','');save();shut();render();resetIdleTimer();toast('PIN lock enabled');
}
function removePin(){
  ask('Remove the PIN app lock?',()=>{delete S.set.pinHash;delete S.set.pinSalt;audit('PIN lock removed','');save();render();toast('PIN lock removed')});
}
function secPage(){
  const has=!!S.set.pinHash;
  return GC('PIN app lock',`<div class="ps"><span>Status</span><b>${has?'Enabled':'Off'}</b></div><p class="muted" style="margin:8px 0 14px">Adds a lock screen to protect employee records, salaries and document previews on this device.</p><div class="ac">${has?`<button class="btn" onclick="lockApp()"><i class="ms">lock</i>Lock now</button><button class="btn t" onclick="setPinDlg()">Change PIN</button><button class="btn o" onclick="removePin()">Remove PIN</button>`:`<button class="btn" onclick="setPinDlg()"><i class="ms">lock</i>Set PIN</button>`}</div>`)
  +GC('Auto-lock on inactivity',FF('Lock after',OS('autoLockMins',[[0,'Never'],[5,'5 min'],[15,'15 min'],[30,'30 min']],15)))
  +GC('Storage & encryption',`<p class="muted">Employee photos, logos and identity documents are offloaded to IndexedDB to avoid browser 5 MB limits. For backups stored in cloud drives or email, use <b>Settings → Backup &amp; restore → Encrypted backup</b> (AES-256-GCM).</p>`);
}

// --- AES-256-GCM Encrypted Backups (PBKDF2 150,000 iterations) ---
async function decryptJson(env,pass){
  const salt=_b64d(env.salt),iv=_b64d(env.iv),ct=_b64d(env.ciphertext);
  const km=await crypto.subtle.importKey('raw',new TextEncoder().encode(pass),'PBKDF2',false,['deriveKey']);
  const key=await crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:env.iterations||150000,hash:'SHA-256'},km,{name:'AES-GCM',length:256},false,['decrypt']);
  const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv},key,ct);
  return new TextDecoder().decode(plain);
}
function promptDecryptBackup(env){
  window._encEnv=env;
  open(`<h2>Encrypted backup detected</h2><p class="muted" style="margin-bottom:12px">Enter the passphrase used when this backup was created.</p><label class="f">Passphrase<input id="dp1" type="password" placeholder="Passphrase"></label><div class="da"><button class="btn o" onclick="shut()">Cancel</button><button class="btn" onclick="unlockBackup()">Decrypt &amp; restore</button></div>`);
}
async function unlockBackup(){
  const pass=q('#dp1')?.value||'';
  if(!pass)return toast('Enter the passphrase');
  try{
    const json=await decryptJson(window._encEnv,pass);
    shut();restore(json);
  }catch(_){toast('Wrong passphrase or corrupted backup file')}
}

// --- Direct Folder Backup (File System Access API) ---
async function saveBackupToFolder(){
  if(!window.showDirectoryPicker)return toast('Direct folder save is not supported in this browser');
  try{
    if(!_dirHandle)_dirHandle=await window.showDirectoryPicker({mode:'readwrite'});
    const b=await buildBackup();
    const fh=await _dirHandle.getFileHandle('Wisely-backup-'+today()+'.json',{create:true});
    const wr=await fh.createWritable();
    await wr.write(JSON.stringify(b));
    await wr.close();
    S.set.bk=Date.now();audit('Backup saved to folder',`${b.documents.length} document image(s)`);save();
    toast('Saved directly to folder');
  }catch(e){if(e&&e.name!=='AbortError')toast('Could not write to folder')}
}

// --- Hydrate & migrate photos/logo from IndexedDB ---
async function hydrateMedia(){
  loadMediaLS();
  let loaded=false;
  try{
    if(window.indexedDB){
      if(S.set.logo){await dbSet('meta:logo',S.set.logo)}
      else{const lg=await dbGet('meta:logo');if(lg){S.set.logo=lg;loaded=true}}
      for(const e of (S.emps||[])){
        if(e.photo){await dbSet('photo:'+e.id,e.photo)}
        else{const ph=await dbGet('photo:'+e.id);if(ph){e.photo=ph;loaded=true}}
      }
    }
  }catch(_){}
  saveMediaLS();
  return loaded;
}

// --- Inline PWA Manifest (safe for local file:// & https://) ---
(function initPWA(){
  try{
    const iconSvg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128"><defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#0b8070"/><stop offset="55%" stop-color="#054e45"/><stop offset="100%" stop-color="#022e29"/></linearGradient><radialGradient id="glow" cx="24%" cy="18%" r="70%"><stop offset="0%" stop-color="#7ef0d8" stop-opacity="0.28"/><stop offset="100%" stop-color="#7ef0d8" stop-opacity="0"/></radialGradient><linearGradient id="leg1" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#a8f5e3"/><stop offset="100%" stop-color="#58c4b0"/></linearGradient><linearGradient id="leg2" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#eefcf8"/><stop offset="100%" stop-color="#9cf0dd"/></linearGradient></defs><rect width="128" height="128" rx="30" fill="url(#bg)"/><rect width="128" height="128" rx="30" fill="url(#glow)"/><rect x="2" y="2" width="124" height="124" rx="28" fill="none" stroke="#b9f8ea" stroke-opacity="0.16" stroke-width="2"/><path d="M27 42 L45 86 L64 50" fill="none" stroke="url(#leg1)" stroke-width="13.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M64 50 L82 86 L101 41" fill="none" stroke="url(#leg2)" stroke-width="13.5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="101" cy="27" r="7.5" fill="#ffcf70"/></svg>`;
    const iconUrl='data:image/svg+xml,'+encodeURIComponent(iconSvg);
    const fav=document.createElement('link');fav.rel='icon';fav.href=iconUrl;document.head.appendChild(fav);
    if(location.protocol==='https:'||location.protocol==='http:'){
      const mf={name:S.set.name||'Wise.ly',short_name:'Wise.ly',display:'standalone',background_color:'#e6f0ec',theme_color:'#00695c',icons:[{src:'./icon-192.png',sizes:'192x192',type:'image/png'},{src:'./icon-512.png',sizes:'512x512',type:'image/png'},{src:iconUrl,sizes:'any',type:'image/svg+xml'}]};
      const link=document.createElement('link');link.rel='manifest';link.href=URL.createObjectURL(new Blob([JSON.stringify(mf)],{type:'application/json'}));document.head.appendChild(link);
    }
  }catch(_){}
})();

// --- Built-in Calculation Self-Tests ---
function runCalcSelfTests(){
  const snap=JSON.stringify(S),results=[];
  const eq=(name,got,exp)=>{const ok=got===exp;results.push({name,ok,got,exp})};
  try{
    const baseEmp={id:'t1',code:'T-1',name:'Test',salary:28000,hours:9,wo:0,shift:'09:00',ot:true,status:'active',join:'2026-01-01'};
    // 1. Actual calendar days divisor: Feb 2026 has 28 calendar days -> ₹1,000/day
    S={emps:[baseEmp],att:{},adj:{},hol:{},payroll:{},audit:[],exp:[],set:{...DEF,grace:15,ot:1,weeklyOt:1,holidayPaid:true,holidayMult:2}};
    for(let d=1;d<=28;d++){const ds=dstr(2026,1,d);if(new Date(2026,1,d).getDay()!==0)S.att[ds]={t1:{s:'P',i:'09:00',o:'18:00'}}}
    let c=calcRaw(baseEmp,'2026-02');
    eq('Full month Feb 2026 (28 cal. days)',c.gross,28000);
    // 2. Leap year Feb 2028 = 29 calendar days
    S.att={};c=calcRaw(baseEmp,'2028-02');
    eq('Leap year Feb 2028 (29 cal. days)',c.calendarDays,29);
    // 3. Grace boundary: 15m late (0 cut) vs 16m late (all 16m cut)
    S.att={'2026-02-02':{t1:{s:'P',i:'09:15',o:'18:00'}}};
    c=calcRaw(baseEmp,'2026-02');eq('Grace 15m late = 0m cut',c.lateDed,0);
    S.att={'2026-02-02':{t1:{s:'P',i:'09:16',o:'18:00'}}};
    c=calcRaw(baseEmp,'2026-02');eq('Grace 16m late = 16m cliff cut',c.lateDed,16);
    // 4. Early leaving = NO grace, deducted per minute
    S.att={'2026-02-02':{t1:{s:'P',i:'09:00',o:'17:50'}}};
    c=calcRaw(baseEmp,'2026-02');eq('Early leave 10m = 10m deducted',c.earlyLeave,10);
    // 5. Early arrival & late logout both paid per minute
    S.att={'2026-02-02':{t1:{s:'P',i:'08:40',o:'18:30'}}};
    c=calcRaw(baseEmp,'2026-02');eq('Early arr 20m + late out 30m = 50m',c.earlyArr+c.ot,50);
    // 5b. Early arrival & OT both at OT multiplier (1.5x)
    S.set.ot=1.5;c=calcRaw(baseEmp,'2026-02');
    const expectedExtra=Math.round((28000/(28*540))*(540+50*1.5)+4000);
    eq('Early arr + OT both at 1.5x',c.gross,expectedExtra);
    S.set.ot=1;
    // 5c. Full shift worked on weekly off (Sunday Feb 1) => 2x for that day (4 Sundays -> 5000)
    S.att={'2026-02-01':{t1:{s:'P',i:'09:00',o:'18:00'}}};
    c=calcRaw(baseEmp,'2026-02');
    eq('Full shift on weekly off = 2x day',c.gross,5000);
    // 6. Half day fixed 50% (1000/2 = 500 + 4 Sundays paid = 4500)
    S.att={'2026-02-02':{t1:{s:'H'}}};
    c=calcRaw(baseEmp,'2026-02');eq('Half day fixed 50% + 4 paid offs',c.gross,4500);
    // 7. Absent deducts full day (only 4 paid Sundays = 4000)
    S.att={'2026-02-02':{t1:{s:'A'}}};
    c=calcRaw(baseEmp,'2026-02');eq('Absent deducts full day',c.gross,4000);
    // 8. Itemized loans & deductions with reason
    S.adj={'2026-02':{t1:{bonus:1000,items:[{id:'a1',type:'adv',amount:500,reason:'Cash loan'},{id:'a2',type:'ded',amount:200,reason:'Uniform'}]}}};
    c=calcRaw(baseEmp,'2026-02');eq('Itemized loan+ded+bonus net',c.net,4000+1000-500-200);
    // 9. CSV formula neutralization
    eq('CSV formula neutralization',qv('=SUM(A1:A2)'),'"' + "'" + '=SUM(A1:A2)"');
  }finally{
    S=JSON.parse(snap);
  }
  return results;
}
function runSelfTestsUI(){
  const res=runCalcSelfTests(),pass=res.filter(x=>x.ok).length;
  const el=q('#self-tests');if(!el)return;
  el.innerHTML=`<p class="muted" style="margin-top:10px"><b>${pass}/${res.length} checks passed</b></p><div class="test-res">${res.map(r=>`<div class="test-row ${r.ok?'ok':'fail'}"><span>${esc(r.name)}</span><b>${r.ok?'PASS':`FAIL (${r.got} ≠ ${r.exp})`}</b></div>`).join('')}</div>`;
}


(function initFabAutoHide(){
  let lastY=0;
  window.addEventListener('scroll',()=>{
    const f=q('.fab');if(!f)return;
    const y=window.scrollY;
    if(window.innerWidth<720&&y>140&&y>lastY+10)f.classList.add('hide');
    else if(y<lastY-8||y<80)f.classList.remove('hide');
    lastY=y;
  },{passive:true});
})();

function bindSheetDrag(d){
  if(d._drag)return;d._drag=1;
  let y0=0,x0=0,dy=0,t0=0,state=0;
  d.addEventListener('touchstart',e=>{const t=e.touches[0],r=d.getBoundingClientRect();
    state=(e.touches.length===1&&d.scrollTop<=0&&t.clientY-r.top<r.height/2&&!e.target.closest('input,select,textarea'))?1:0;
    y0=t.clientY;x0=t.clientX;dy=0;t0=e.timeStamp},{passive:true});
  d.addEventListener('touchmove',e=>{if(!state)return;const t=e.touches[0];dy=t.clientY-y0;
    if(state===1){if(Math.abs(dy)<8&&Math.abs(t.clientX-x0)<8)return;if(dy<=Math.abs(t.clientX-x0)){state=0;return}state=2;d.classList.add('dragging')}
    e.preventDefault();d.style.transform=`translate3d(0,${Math.max(0,dy)}px,0)`},{passive:false});
  const end=e=>{if(state!==2){state=0;return}state=0;d.classList.remove('dragging');
    if(dy>d.offsetHeight*.25||(dy>40&&dy/(e.timeStamp-t0)>.6))shut(dy);
    else{d.style.transform='';d.classList.add('snap-back');setTimeout(()=>d.classList.remove('snap-back'),260)}};
  d.addEventListener('touchend',end);d.addEventListener('touchcancel',end);
}

/* ===== v1.6.4: mobile back-button navigation stack & double-back to exit ===== */
const _navStack=[];

function curSnap(){
  return{page:st.page,htab:st.htab||'ov',atab:st.atab||'pay',view:st.view||'day',sp:st.sp||null};
}
function snapKey(s){return[s.page,s.htab,s.atab,s.view,s.sp||''].join('|')}
function applySnap(s){
  st.page=s.page||'dash';
  st.htab=s.htab||'ov';
  st.atab=s.atab||'pay';
  st.view=s.view||'day';
  st.sp=s.sp||null;
  if(st.page!=='set'){st.ce=false;st.cd=null}
}
function pushNavState(){
  if(_popping||!S.set.done||!window.history||!history.pushState)return;
  const s=curSnap(),k=snapKey(s);
  if(k===_lastSnapKey)return;
  if(_lastSnapKey&&_prevSnap){
    _navStack.push({..._prevSnap});
    if(_navStack.length>20)_navStack.shift();
    try{history.pushState({upayNav:1,k},'')}catch(_){}
  }
  _prevSnap=s;
  _lastSnapKey=k;
}
let _prevSnap=null;

function initHistoryGuard(){
  if(!window.history||!history.replaceState)return;
  _prevSnap=curSnap();
  _lastSnapKey=snapKey(_prevSnap);
  try{
    // Seed a sentinel root entry so first Back at root triggers double-back-to-exit
    history.replaceState({upaySentinel:1},'');
    history.pushState({upayNav:1,k:_lastSnapKey},'');
  }catch(_){}
  window.addEventListener('popstate',()=>{
    if(_ignoreNextPop){_ignoreNextPop=false;return}
    const d=q('#dlg');
    // 1. If a bottom sheet / dialog is open, close it first
    if(d&&d.open){
      _modalPushed=false;
      shut();
      return;
    }
    _modalPushed=false;
    // 2. Pop previous app page / tab / settings category if available
    if(_navStack.length>0){
      const prev=_navStack.pop();
      if(prev){
        _popping=true;
        applySnap(prev);
        _prevSnap=curSnap();
        _lastSnapKey=snapKey(_prevSnap);
        window.scrollTo(0,0);
        render(1);
        _popping=false;
        return;
      }
    }
    // 3. At root: require a second Back tap within 2.2s to close the app
    const now=Date.now();
    if(now<_exitArmUntil){
      _exitArmUntil=0;
      try{history.back()}catch(_){}
      return;
    }
    _exitArmUntil=now+2200;
    try{history.pushState({upayNav:1,k:_lastSnapKey},'')}catch(_){}
    toast('Tap back again to exit');
  });
}

initHistoryGuard();

// === v2.1.6 Sliding Pill Indicators Controller ===
let _lastNavPill=null;
const _lastSegPills={};
function _pillMeasure(el,parent){
  const er=el.getBoundingClientRect(),pr=parent.getBoundingClientRect();
  return {x:er.left-pr.left,y:er.top-pr.top,w:er.width,h:er.height};
}
function _applyPillRect(pill,r){
  pill.style.transform=`translate3d(${r.x}px,${r.y}px,0)`;
  pill.style.width=`${r.w}px`;
  pill.style.height=`${r.h}px`;
  pill.style.opacity='1';
}
function syncSlidingPills(instant){
  try{
    // 1. Floating Navigation Dock (#nav)
    const nav=q('#nav');
    if(nav&&nav.children.length){
      const active=nav.querySelector('.ni.on .ind')||nav.querySelector('.ni.on');
      if(active){
        let pill=nav.querySelector('.nav-pill');
        if(!pill){pill=document.createElement('span');pill.className='nav-pill';nav.insertBefore(pill,nav.firstChild)}
        nav.classList.add('has-pill');
        const next=_pillMeasure(active,nav);
        if(next.w>0&&next.h>0){
          const prev=_lastNavPill;
          const moved=prev&&(Math.abs(prev.x-next.x)>1||Math.abs(prev.y-next.y)>1||Math.abs(prev.w-next.w)>1);
          if(!instant&&moved){
            pill.classList.remove('ready');
            _applyPillRect(pill,prev);
            void pill.offsetWidth;
            pill.classList.add('ready');
            requestAnimationFrame(()=>_applyPillRect(pill,next));
          }else{
            pill.classList.remove('ready');
            _applyPillRect(pill,next);
            void pill.offsetWidth;
            pill.classList.add('ready');
          }
          _lastNavPill=next;
        }
      }
    }
    // 2. Segmented Toggles (.seg — skip status-colored attendance buttons)
    const segs=document.querySelectorAll('.seg');
    segs.forEach((seg,idx)=>{
      if(seg.querySelector('button.P,button.A,button.L,button.H,button.U'))return;
      const active=seg.querySelector('button.on');
      if(!active)return;
      const key=Array.from(seg.querySelectorAll('button')).map(b=>b.textContent.trim()).join('|')||('seg'+idx);
      let pill=seg.querySelector('.seg-pill');
      if(!pill){pill=document.createElement('span');pill.className='seg-pill';seg.insertBefore(pill,seg.firstChild)}
      seg.classList.add('has-pill');
      const next=_pillMeasure(active,seg);
      if(next.w>0&&next.h>0){
        const prev=_lastSegPills[key];
        const moved=prev&&(Math.abs(prev.x-next.x)>1||Math.abs(prev.y-next.y)>1||Math.abs(prev.w-next.w)>1);
        if(!instant&&moved){
          pill.classList.remove('ready');
          _applyPillRect(pill,prev);
          void pill.offsetWidth;
          pill.classList.add('ready');
          requestAnimationFrame(()=>_applyPillRect(pill,next));
        }else{
          pill.classList.remove('ready');
          _applyPillRect(pill,next);
          void pill.offsetWidth;
          pill.classList.add('ready');
        }
        _lastSegPills[key]=next;
      }
    });
  }catch(_){}
}
const _origRenderForPills=render;

function hoistFab(){
  try{
    const root=q('#fab-root');if(!root)return;
    root.innerHTML='';
    const f=q('#main .fab');
    if(f)root.appendChild(f);
  }catch(_){}
}
render=function(a){_origRenderForPills(a);hoistFab();requestAnimationFrame(()=>syncSlidingPills(false))};
let _rz;window.addEventListener('resize',()=>{clearTimeout(_rz);_rz=setTimeout(()=>syncSlidingPills(true),120)});
setTimeout(()=>syncSlidingPills(true),60);

// === v3.0.0 Native Capacitor Integration (Back Button, StatusBar, Smart Notifications) ===
(function initNativeV3(){
  try{
    const Cap=window.Capacitor;
    const Plugins=Cap&&Cap.Plugins?Cap.Plugins:{};

    // 1. Native Android Back Button & Edge-Swipe Gesture
    if(Plugins.App&&typeof Plugins.App.addListener==='function'){
      Plugins.App.addListener('backButton',()=>{
        const d=q('#dlg');
        if(d&&d.open){_modalPushed=false;shut();return}
        if(_navStack.length>0){
          const prev=_navStack.pop();
          if(prev){
            _popping=true;applySnap(prev);
            _prevSnap=curSnap();_lastSnapKey=snapKey(_prevSnap);
            window.scrollTo(0,0);render(1);_popping=false;
            return;
          }
        }
        const now=Date.now();
        if(now<_exitArmUntil){
          _exitArmUntil=0;
          try{Plugins.App.exitApp()}catch(_){}
          return;
        }
        _exitArmUntil=now+2200;
        toast('Tap back again to exit');
      });
    }

    // 2. Native StatusBar styling matching light/dark theme
    if(Plugins.StatusBar){
      const syncBar=()=>{
        try{
          const dk=isDark();
          Plugins.StatusBar.setStyle({style:dk?'DARK':'LIGHT'});
          Plugins.StatusBar.setBackgroundColor({color:dk?'#070d0b':'#e6f0ec'});
        }catch(_){}
      };
      syncBar();
      window.__syncStatusBar=syncBar;
    }

    // 3. Intelligent Local Notifications (Daily unmarked attendance + 1st–5th payroll reminder)
    if(Plugins.LocalNotifications&&typeof Plugins.LocalNotifications.requestPermissions==='function'){
      window.scheduleSmartReminders=async function(){
        try{const L=Plugins.LocalNotifications,r=remCfg();
          const old=(await L.getPending()).notifications;if(old.length)await L.cancel({notifications:old.map(n=>({id:n.id}))});
          if(!r.on)return;if((await L.requestPermissions()).display!=='granted')return;
          await L.createChannel?.({id:'wisely',name:'Reminders',importance:4,vibration:true});
          const list=[],now=new Date(),add=(id,title,body,at,go)=>{if(at>now)list.push({id,title,body,channelId:'wisely',extra:{go},schedule:{at,allowWhileIdle:true}})};
          const when=(d,t)=>{const[h,m]=t.split(':').map(Number),x=new Date(d);x.setHours(h,m,0,0);return x};
          for(let i=0;i<14;i++){const d=new Date(now.getFullYear(),now.getMonth(),now.getDate()+i),k=dstr(d.getFullYear(),d.getMonth(),d.getDate()),rec=S.att[k]||{};
            if(!S.hol[k]&&AE().some(e=>!rec[e.id]&&d.getDay()!==termsAt(e,k).wo))add(100+i,'Mark attendance','Attendance is pending for today.',when(d,r.att),'att');
            const nx=new Date(d);nx.setDate(d.getDate()+1);const nk=dstr(nx.getFullYear(),nx.getMonth(),nx.getDate());
            if(S.hol[nk])add(200+i,'Holiday tomorrow',typeof S.hol[nk]==='string'?S.hol[nk]:'Tomorrow is a holiday.',when(d,r.att),'att')}
          for(let i=0;i<3;i++){const d=new Date(now.getFullYear(),now.getMonth()+i,r.payDay);add(300+i,'Payroll due','Review and pay last month’s salaries.',when(d,r.pay),'pay')}
          (S.set.events||[]).forEach((ev,j)=>{for(let i=0;i<(ev.monthly?3:1);i++){const d=pd(ev.date);if(ev.monthly){const day=d.getDate(),m=Math.max(0,(now.getFullYear()-d.getFullYear())*12+now.getMonth()-d.getMonth())+i;d.setDate(1);d.setMonth(d.getMonth()+m);d.setDate(Math.min(day,new Date(d.getFullYear(),d.getMonth()+1,0).getDate()))}add(1000+j*3+i,ev.title,'Wise.ly event',when(d,ev.time),'att')}});
          if(list.length)await L.schedule({notifications:list});
        }catch(_){}
      };
      setTimeout(()=>{try{window.scheduleSmartReminders&&window.scheduleSmartReminders()}catch(_){}},4000);
    }
  }catch(_){}
})();

// Re-sync sliding pills cleanly after APK cold start, font load, or resume from background
(function stabilizePillsAndSheetV3(){
  const resync=()=>{try{syncSlidingPills(true)}catch(_){}};
  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>setTimeout(resync,60));
  window.addEventListener('pageshow',()=>setTimeout(resync,120));
  window.addEventListener('load',()=>setTimeout(resync,200));
  let hiddenAt=0;
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){hiddenAt=Date.now();window.scheduleSmartReminders?.()}
    else if(hiddenAt&&Date.now()-hiddenAt>60000)window.lockApp?.();
    if(!document.hidden){
      loadMediaLS();
      setTimeout(()=>{try{render(0);syncSlidingPills(true)}catch(_){}},80);
    }
  });

})();


// === v3.1.0 Full Native Capacitor Suite ===
(function initNativeV31(){
  const Cap=window.Capacitor;
  const P=Cap&&Cap.Plugins?Cap.Plugins:{};

  // 1. Haptic Feedback helper (respects S.set.haptic !== false)
  window.hapticTap=async(kind='light')=>{
    try{
      if(S.set.haptic===false)return;
      if(P.Haptics){
        if(kind==='selection'&&P.Haptics.selectionChanged){await P.Haptics.selectionChanged();return}
        if(kind==='medium'&&P.Haptics.impact){await P.Haptics.impact({style:'MEDIUM'});return}
        if(kind==='heavy'&&P.Haptics.impact){await P.Haptics.impact({style:'HEAVY'});return}
        if(P.Haptics.impact){await P.Haptics.impact({style:'LIGHT'});return}
      }
      if(navigator.vibrate)navigator.vibrate(kind==='medium'?16:8);
    }catch(_){}
  };
  document.addEventListener('click',e=>{
    const el=e.target&&e.target.closest?e.target.closest('.ni,.fab,.seg button,.sw,input[type=checkbox]'):null;
    if(el)window.hapticTap();
  },{passive:true});

  // 2. Native Splash Screen — hide smoothly after initial render settles
  if(P.SplashScreen&&typeof P.SplashScreen.hide==='function'){
    const hide=()=>{try{P.SplashScreen.hide({fadeOutDuration:260})}catch(_){}};
    if(document.readyState==='complete')setTimeout(hide,160);
    else window.addEventListener('load',()=>setTimeout(hide,180));
  }

  // 4. Home Screen App Shortcuts & Deep Link handling (wisely://att|exp|credit)
  const handleShortcutUrl=(rawUrl)=>{
    const u=String(rawUrl||'').toLowerCase();
    if(u.includes('://att')||u.includes('action=att')){st.day=today();st.view='day';go('att')}
    else if(u.includes('://exp')||u.includes('action=exp')){st.atab='exp';go('acc');setTimeout(()=>{if(typeof expDlg==='function')expDlg()},180)}
    else if(u.includes('://credit')||u.includes('action=credit')){st.atab='pay';go('acc');setTimeout(()=>{if(typeof storeCreditDlg==='function')storeCreditDlg()},180)}
  };
  if(P.App&&typeof P.App.addListener==='function'){
    try{P.App.addListener('appUrlOpen',ev=>handleShortcutUrl(ev&&ev.url));P.App.getLaunchUrl().then(r=>r&&r.url&&setTimeout(()=>handleShortcutUrl(r.url),300))}catch(_){}
  }
  if(location.search&&/action=(att|exp|credit)/.test(location.search)){
    setTimeout(()=>handleShortcutUrl(location.search),260);
  }

  // 5. Local Notification Action Buttons & tap routing
  if(P.LocalNotifications&&typeof P.LocalNotifications.registerActionTypes==='function'){
    try{
      P.LocalNotifications.registerActionTypes({
        types:[
          {id:'ATT_ACTION',actions:[{id:'mark_now',title:'Mark now'}]},
          {id:'PAY_ACTION',actions:[{id:'pay_now',title:'Pay now'}]}
        ]
      });
      P.LocalNotifications.addListener('localNotificationActionPerformed',ev=>{
        const id=ev?.notification?.extra?.go==='pay'?102:101;
        if(id===101){st.day=today();st.view='day';go('att')}
        else if(id===102){st.atab='pay';go('acc')}
      });
    }catch(_){}
  }

})();
migrate();save();theme();render(1);
hydrateMedia().then(changed=>{if(changed)render()});
if(S.set.pinHash)lockApp();
