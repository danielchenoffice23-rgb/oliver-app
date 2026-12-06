/* lw-checker-v2.js: loaded by index.html right after the main script (Nov 30). */
/* ======================= LINE-BY-LINE WORK CHECKER v2 (Nov 30) =======================
   These replace the same-named functions earlier in this script (the last declaration wins).
   v2 reads remainders (10 R 1), mixed numbers, √, |x|, ≈, words (is, times, divided by), labels (tickets = 10),
   two steps on one line (3x = 18 → x = 6), rounding to the answer, and equations in his own letter (8t = 81). */
function lwQVars(q){const t=spokenText((q.passage||'')+' '+q.q).replace(/°\s*[FC]\b/g,' ').replace(/\b[ap]\.m\./gi,' ').toLowerCase().replace(/['’][a-z]+/g,' ');const s=new Set();let m;const re=/(?:^|[^a-z])([b-hj-z])(?![a-z])/g;while((m=re.exec(t)))s.add(m[1]);return [...s];}
function lwPrep(s,qv){s=String(s).replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/<[^>]+>/g,' ').replace(/°\s*[fcFC]\b/g,' ').replace(/([a-zA-Z]{2,})\s*[²³]/g,'$1').toLowerCase().replace(/(\d),(\d{3})/g,'$1$2').replace(/[−–—]/g,'-').replace(/[×·✕✖•]/g,'*').replace(/÷\s*(\d+)\s*\/\s*(\d+)(?![\d.])/g,'/($1/$2)').replace(/[÷∕⁄]/g,'/').replace(/²/g,'^2').replace(/³/g,'^3').replace(/π/g,'pi').replace(/[$°]/g,'').replace(/≤|=</g,'<=').replace(/≥|=>/g,'>=')
   .replace(/＝/g,'=').replace(/={2,}/g,'=').replace(/[≈≅≃~]/g,'~').replace(/[?!"“”]/g,' ').replace(/[‘’]/g,"'")
   .replace(/½/g,' 1/2').replace(/⅓/g,' 1/3').replace(/⅔/g,' 2/3').replace(/¼/g,' 1/4').replace(/¾/g,' 3/4')
   .replace(/^\s*(?:step|line|#)\s*\d+\s*[:.)\-]*\s*/,'').replace(/(\d)\s*:\s*(?=\d)/g,'$1/').replace(/:/g,' ')
   .replace(/\bis equal to\b|\bequals?\b|\bis\b/g,'=').replace(/\bdivided by\b/g,'/').replace(/\btimes\b|\bmultiplied by\b/g,'*').replace(/\bplus\b/g,'+').replace(/\bminus\b/g,'-').replace(/\bsquared\b/g,'^2').replace(/\bpercent\b/g,'%')
   .replace(/(^|[^\d.\/])(\d+)\s+(\d+)\s*\/\s*(\d+)(?![\d.])/g,(m,p,a,b,c)=>+b<+c?`${p}(${a}+${b}/${c})`:m).replace(/-\s*>/g,'→');
  if(!qv.includes('x'))s=s.replace(/(\d)\s*x\s*(?=\d)/g,'$1*').replace(/([a-z]{2,})\s+x\s+(?=[a-z]{2,})/g,'$1 * ');return s;}
function lwIsLabel(side){const t=side.trim();if(!t||/\d/.test(t)||!/[a-z]/.test(t))return false;return !/[a-z]/.test(t.replace(/pi/g,'#').replace(/[a-z]{2,}/g,''))&&!/#/.test(t.replace(/pi/g,'#'));}
function lwEval(side,vars){let s=' '+side+' ';
  if(s.indexOf('|')>=0){let bad=null;s=s.replace(/\|([^|]*)\|/g,(m,inner)=>{const r=lwEval(inner,vars);if(r.v===undefined){bad=bad||r;return m;}return '('+Math.abs(r.v)+')';});if(bad)return bad;if(s.indexOf('|')>=0)return {err:true};}
  for(let i=0;i<4;i++)s=s.replace(/(?:√|\bsqrt)\s*(\d+(?:\.\d+)?|\([^()]*\))/g,'(($1)^0.5)');
  s=s.replace(/(\d+(?:\.\d+)?)\s*%/g,'($1/100)').replace(/\)\s*%/g,')/100').replace(/\bof\b/g,'*').replace(/pi/g,'#').replace(/[a-z]{2,}\.?/g,' ').replace(/'/g,'');
  s=s.replace(/(\d|\)|#|[a-z])\s*(?=[a-z(#])/g,'$1*').replace(/(\)|[a-z]|#)\s*(?=\d)/g,'$1*');
  for(let i=0;i<4;i++)s=s.replace(/(\d+(?:\.\d+)?|[a-z#]|\([^()]*\))\s*\^\s*(-?\d+(?:\.\d+)?|\([^()]*\))/g,'(($1)**($2))');
  s=s.replace(/\^/g,'**').replace(/-\s*-/g,'- -').replace(/\+\s*\+/g,'+ +').replace(/(^|[^\d.])0+(?=\d)/g,'$1');
  const letters=[...new Set(s.match(/[a-z]/g)||[])];for(const L of letters){if(vars[L]===undefined)return {unk:L};}
  s=s.replace(/[a-z]/g,L=>`(${vars[L]})`).replace(/#/g,'(3.141592653589793)');
  if(!/^[0-9.+\-*/() \s]*$/.test(s)||!/\d/.test(s))return {err:true};
  try{const v=Function('"use strict";return ('+s+')')();if(typeof v!=='number'||!isFinite(v))return {err:true};return {v};}catch(e){return {err:true};}}
/* one side of a line: a number, or "10 R 1" (quotient with a remainder) */
const LW_REM=/(-?\d+)\s*(?:with\s+)?(?:an?\s+)?(?:remainders?|reminders?|remander|remainer|remaining|rem|r)(?![a-z])\.?\s*(?:of\s+)?(\d+)|(-?\d+)\s*(?:with|and)\s+(\d+)\s*(?:left\s*over|leftover|left|extra|remaining)/g;
let LW_DIV={};
function lwSide(side,vars){const m=side.match(/^\s*(-?\d+)§(\d+)\s*$/);if(m)return {rem:[+m[1],+m[2]]};if(/§/.test(side))return {err:true};
  const r=lwEval(side,vars);if(r.v!==undefined){const t=side.replace(/[a-z]{2,}\.?/g,' ').trim();const d=t.match(/^-?\d*\.(\d+)$/);if(d)r.dec=d[1].length;
    const dv=t.match(/^\(?\s*(\d+)\s*\/\s*(\d+)\s*\)?$/);if(dv)r.div=[+dv[1],+dv[2]];else if(/^[a-z]$/.test(t)&&LW_DIV[t])r.div=LW_DIV[t];}return r;}
function lwRemOK(v,q,r){if(v===undefined)return false;if(r===0)return LW_TOL(v,q,false);if(Math.floor(v+1e-9)!==q)return false;const f=v-q;if(f<1e-9)return false;const d=r/f,dr=Math.round(d);return dr>r&&Math.abs(d-dr)<1e-6*Math.max(1,dr);}
function lwRoundOK(x,y,d){const k=Math.pow(10,d||0),t=x*k,w=y*k;return [Math.round(t),Math.floor(t+1e-9),Math.ceil(t-1e-9)].some(z=>Math.abs(z-w)<1e-6);}
const lwRel2=(a,op,b)=>op==='='?LW_TOL(a,b,true):op==='~'?true:op==='<'?a<b-1e-9:op==='>'?a>b+1e-9:op==='<='?a<=b+1e-9:a>=b-1e-9;
function lwIsAns(v,A){return A&&A.v!==undefined&&v!==undefined&&(LW_TOL(v,A.v,true)||(A.alt!==undefined&&LW_TOL(v,A.alt,true)));}
function lwCmp(a,op,b,pct,A){
  if(a.rem||b.rem){if(op!=='='&&op!=='~')return false;if(a.rem&&b.rem)return a.rem[0]===b.rem[0]&&a.rem[1]===b.rem[1];const R=a.rem||b.rem,o=a.rem?b:a;if(o.div)return o.div[1]>R[1]&&o.div[0]===R[0]*o.div[1]+R[1];return lwRemOK(o.v,R[0],R[1]);}
  const x=a.v,y=b.v;
  if(op==='~')return LW_TOL(x,y,true)||lwRoundOK(x,y,b.dec||0)||lwRoundOK(y,x,a.dec||0);
  if(op!=='=')return lwRel2(x,op,y);
  if(LW_TOL(x,y,true))return true;
  if(pct&&(LW_TOL(x*100,y,true)||LW_TOL(x,y*100,true)))return true;
  if(b.dec&&(Math.abs(Math.round(x*Math.pow(10,b.dec))-y*Math.pow(10,b.dec))<1e-6||Math.abs(Math.trunc(x*Math.pow(10,b.dec))-y*Math.pow(10,b.dec))<1e-6))return true;   // 2/3 = 0.67
  if(a.dec&&(Math.abs(Math.round(y*Math.pow(10,a.dec))-x*Math.pow(10,a.dec))<1e-6||Math.abs(Math.trunc(y*Math.pow(10,a.dec))-x*Math.pow(10,a.dec))<1e-6))return true;
  if(lwIsAns(y,A)&&Number.isInteger(y)&&Math.abs(x-y)<1)return true;   // rounding to the final answer: 81 ÷ 8 = 10 tickets
  return false;}
function lwAnswer(q,qv){const txt=String(q.c[q.a]);const raw=lwPrep(txt,qv);const m=raw.match(/^\s*([a-z])\s*(<=|>=|<|>)\s*(-?[\d.]+)\s*$/);if(m)return {ineq:true,v:m[1],op:m[2],k:+m[3]};
  const e=lwEval(raw.replace(/[a-z]{2,}\.?/g,w=>w==='pi'?w:' '),{});if(e.v===undefined)return {none:true};const A={v:e.v};if(/%/.test(txt))A.alt=e.v*100;return A;}
function lwNums(st){const out=new Set();const grab=t=>(String(t).match(/\d+(?:\.\d+)?/g)||[]).forEach(n=>out.add(+n));grab(st.qtext);st.lines.forEach(l=>grab(lwPrep(l.t,st.qv)));return [...out];}
function lwCheck(q,line){const st=q.lw;let s=lwPrep(line,st.qv);if(!s.trim())return {st:'empty'};
  if((!st.qv.includes('r')&&st.defs.r===undefined)||/remain|remind|left/.test(s))s=s.replace(LW_REM,(m,a,b,c,d)=>` ${a!==undefined?a:c}§${b!==undefined?b:d} `);
  const parts=s.split(/→|⇒|;|\bso\b|\bthen\b|\btherefore\b|\band\b|,\s+(?=[^,]*[=<>~])/).map(x=>x.trim()).filter(Boolean);
  if(parts.length<=1)return lwCheck1(q,parts[0]||s);
  const save=Object.assign({},st.defs);const rs=[];for(const p of parts){const r=lwCheck1(q,p);if(r.st==='err'||r.st==='bad'){st.defs=save;return r;}rs.push(r);}
  const has=k=>rs.some(r=>r.st===k);const math=rs.some(r=>r.math);
  return has('final')?{st:'final',math}:has('ok')?{st:'ok',math}:rs[rs.length-1];}
function lwCheck1(q,s){const st=q.lw;const qv=st.qv;const A=st.ans;LW_DIV=st.divs=st.divs||{};
  const parts=s.split(/(<=|>=|<|>|=|~)/);const sides=[],ops=[];parts.forEach((p,i)=>i%2?ops.push(p):sides.push(p));
  const keep=[],kops=[];let lab=false;sides.forEach((sd,i)=>{if(!sd.trim())return;if(lwIsLabel(sd)){lab=true;return;}if(keep.length)kops.push(ops[i-1]||'=');keep.push(sd);});
  if(!keep.length)return {st:'err'};
  const pct=/%/.test(s);
  if(/\b(answer|ans)\b/.test(s)&&A&&A.v!==undefined){const ev=lwSide(keep[keep.length-1],{});if(ev.rem)return {st:LW_TOL(ev.rem[0],A.v,true)?'final':'bad'};if(ev.v!==undefined)return {st:lwIsAns(ev.v,A)?'final':'bad'};}
  const sq=x=>x.replace(/\s+/g,'');if(st.qtext&&sq(st.qtext).includes(sq(s))&&/[=<>]/.test(s))return {st:'note'};
  {const J=keep.join(' '),qt=st.qtext||'',has=d=>new RegExp('(^|[^\\d.])'+d+'(?![\\d.])').test(qt);if((/(^|[^\d.])[+\-]\s*0(?![\d.])/.test(J)&&!has('0'))||(/[*/]\s*1(?![\d.])/.test(J)&&!has('1')))return {st:'note'};}
  const hasMath=/[+\-*/^%(√]|\bof\b|sqrt/.test(keep.join(' ').replace(/^\s*-/,''));
  // "tickets = 10": a word label with just a number. It counts only if it is the final answer.
  if(lab&&keep.length===1&&!/[a-z]/.test(keep[0].replace(/pi/g,'').replace(/[a-z]{2,}/g,''))&&!hasMath){const ev=lwSide(keep[0],{});if(ev.err)return {st:'err'};
    if(ev.rem){const ns=lwNums(st);const ok=ns.some(a=>ns.some(b=>b>ev.rem[1]&&Number.isInteger(a)&&Number.isInteger(b)&&a===ev.rem[0]*b+ev.rem[1]));return {st:ok&&A&&LW_TOL(ev.rem[0],A.v||NaN,true)?'final':'note'};}
    return lwIsAns(ev.v,A)?{st:'final'}:{st:'note',lone:true};}
  if(!kops.includes('~')&&!/[+\-*/^%(§√]|\bof\b|[a-z]/.test(keep.join(' ').replace(/[a-z]{2,}/g,w=>w==='pi'?'p':'')))return {st:'trivial'};
  if(!ops.length)return {st:'noeq'};
  const math=hasMath&&keep.length>=2;
  // inequality answers: test points
  if(A.ineq){const lets=[...new Set(keep.join(' ').replace(/pi|[a-z]{2,}/g,' ').match(/[a-z]/g)||[])];
    if(!lets.length){const vals=keep.map(k=>lwSide(k,{}));if(vals.some(v=>v.err||v.unk))return {st:'err'};for(let i=0;i<kops.length;i++)if(!lwCmp(vals[i],kops[i],vals[i+1],pct,A))return {st:'bad'};return {st:'ok',math};}
    if(lets.length>1||lets[0]!==A.v)return {st:'note'};
    const truth=t=>{const vs=keep.map(k=>lwEval(k,{[A.v]:t}));if(vs.some(v=>v.err||v.unk))return null;for(let i=0;i<kops.length;i++)if(!lwRel2(vs[i].v,kops[i],vs[i+1].v))return false;return true;};
    const hasIneq=kops.some(o=>o!=='='&&o!=='~');const pts=hasIneq?[A.k-2,A.k-1,A.k-.5,A.k+.5,A.k+1,A.k+2]:[A.k];
    for(const t of pts){const tv=truth(t);if(tv===null)return {st:'err'};const want=hasIneq?lwRel2(t,A.op,A.k):true;if(tv!==want)return {st:'bad'};}
    const simple=hasIneq&&keep.length===2&&(keep[0].trim()===A.v||keep[1].trim()===A.v);return {st:simple?'final':'ok',math};}
  // numeric answers
  const vars=Object.assign({},st.defs);const single=qv.length<=1&&A.v!==undefined;
  if(single){const qvar=qv[0];if(qvar&&vars[qvar]===undefined)vars[qvar]=A.v;}
  const bare=keep[0].trim();let defL=null;
  if(/^[a-z]$/.test(bare)&&keep.length>=2&&kops[0]==='='&&!(single&&qv[0]===bare)&&st.defs[bare]===undefined){defL=bare;}
  let K=keep.slice(),O=kops.slice();
  let vals=K.map((k,i)=>i===0&&defL?{def:true}:lwSide(k,vars));
  if(vals.some(v=>v.err))return {st:'err'};
  // "C = 2πr = 2 × 3.14 × 5 = 31.4": skip a formula side written in letters when numbers follow it
  if((defL||lab)&&vals.some(v=>v.unk)&&vals.some(v=>v.v!==undefined||v.rem)){const nk=[],no=[],nv=[];K.forEach((k,i)=>{if(vals[i].unk)return;if(nk.length)no.push(O[i-1]||'=');nk.push(k);nv.push(vals[i]);});
    K=nk;O=no;vals=nv;}
  if(vals.some(v=>v.unk)){const L=vals.find(v=>v.unk).unk;
    const ev=t=>{const vs=K.map(k=>lwSide(k,Object.assign({},vars,{[L]:t})));return vs.some(v=>v.err||v.unk||v.rem)?null:vs;};
    const tru=t=>{const vs=ev(t);if(!vs)return null;for(let i=0;i<O.length;i++)if(!lwCmp(vs[i],O[i],vs[i+1],pct,A))return false;return true;};
    if(single&&!defL){
      // his own letter in an equation ("8t = 81", "n + (n + 8) = 40"): solve it and remember what the letter stands for
      if(!qv.includes(L)&&K.length===2&&O[0]==='='){const f=t=>{const vs=ev(t);return vs?vs[0].v-vs[1].v:null;};const f0=f(0),f1=f(1),f2=f(2);
        if(f0!==null&&f1!==null&&f2!==null&&Math.abs((f2-f1)-(f1-f0))<1e-9&&Math.abs(f1-f0)>1e-12){const root=-f0/(f1-f0);st.defs[L]=root;
          const hit=lwIsAns(root,A)||(Number.isInteger(A.v)&&Math.abs(root-A.v)<1);return hit?{st:'ok',math:true}:{st:'note',own:true};}}
      const t=tru(A.v);if(t===null)return {st:'note'};
      if(t){const vs=ev(A.v);return {st:K.length>=2&&lwIsAns(vs[vs.length-1].v,A)?'final':'ok',math};}
      return qv.includes(L)?{st:'bad'}:{st:'note',own:true};}
    return {st:'note'};}
  const nums=vals.filter(v=>!v.def);const nops=defL?O.slice(1):O;
  for(let i=0;i<nops.length;i++)if(!lwCmp(nums[i],nops[i],nums[i+1],pct,A))return {st:'bad'};
  const last=nums[nums.length-1];const lastV=last.rem?last.rem[0]:last.v;
  if(defL){const firstNum=nums.find(v=>v.v!==undefined);
    if(!firstNum){const ns=lwNums(st);const R=last.rem;const ok=ns.some(a=>ns.some(b=>b>R[1]&&Number.isInteger(a)&&Number.isInteger(b)&&a===R[0]*b+R[1]));if(!ok)return {st:'note'};st.defs[defL]=R[0];}
    else{st.defs[defL]=firstNum.v;if(firstNum.div)st.divs[defL]=firstNum.div;}}
  if(lwIsAns(lastV,A)&&(K.length>=2||nums.length===1))return {st:'final',math};
  return {st:K.length>=2||defL?'ok':'note',math};}
function lwInit(q){q.lw={qv:lwQVars(q),defs:{},lines:[],ok:0,bad:0,final:false,unread:0,math:false};q.lw.qtext=lwPrep(spokenText(q.q),q.lw.qv);q.lw.ans=lwAnswer(q,q.lw.qv);q.wHelp=0;
  const box=$('lwBox');box.innerHTML=`<div id="lwLines"></div>
   <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center"><input id="lwIn" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="Type one step, e.g. 3x = 18" style="flex:1;min-width:180px;font-size:17px;padding:8px 10px;border-radius:10px;border:2px solid #2b4a7a"><button class="btn sm" style="margin:0" id="lwAdd">Check line ↵</button></div>
   <div style="display:flex;gap:4px;flex-wrap:wrap;margin-top:6px">${['×','÷','−','(',')','²','√','π','<','>','≤','≥','='].map(k=>`<button class="btn sm alt lwk" style="margin:0;padding:4px 10px;min-width:34px" data-k="${k}">${k}</button>`).join('')}</div>
   <div id="lwMsg" style="font-weight:700;margin-top:6px;min-height:20px"></div>
   <div style="display:flex;gap:6px;flex-wrap:wrap"><button class="btn sm alt" style="margin:0" id="lwHint">💡 Hint (no star credit)</button><button class="btn sm alt hide" style="margin:0" id="lwSkip">I'm done, pick the answer ➜</button></div><div class="solve" id="lwHints"></div>`;
  const inp=$('lwIn');setTimeout(()=>inp.focus(),50);
  document.querySelectorAll('.lwk').forEach(b=>b.onclick=()=>{const k=b.dataset.k;const p=inp.selectionStart||inp.value.length;inp.value=inp.value.slice(0,p)+k+inp.value.slice(p);inp.focus();inp.selectionStart=inp.selectionEnd=p+k.length;});
  const msg=t=>{$('lwMsg').innerHTML=t;};
  const add=()=>{const line=inp.value.trim();if(!line)return;let r;try{r=lwCheck(q,line);}catch(e){r={st:'err'};}S.lwstat=S.lwstat||{ok:0,bad:0,hint:0,done:0};
    if(r.st==='empty')return;
    if(r.st==='err'){q.lw.unread++;
      if(q.lw.unread<2){msg('<span style="color:#2b4a7a">I couldn\'t read that one, so it doesn\'t count against you. Try it with numbers and math signs, like <b>81 ÷ 8 = 10 R 1</b> or <b>3x = 18</b>. A short label is fine too: <b>tickets = 10</b>.</span>');inp.select();return;}
      r={st:'note',unread:true};}
    q.lw.unread=0;
    if(r.st==='noeq'||r.st==='trivial'){q.lw.rej=(q.lw.rej||0)+1;msg(`<span style="color:#2b4a7a">${r.st==='noeq'?'Almost! Add an = sign and what it equals, so the step is complete. Example: 11 − 5 = 6.':'Show the math for this step: use + − × ÷ or x, like 112 ÷ 8 = 14.'}${q.lw.rej>=3?' <br>🤔 Stuck? Tap <b>Coach: teach me how</b> at the top. Guessing won\'t unlock the answers.':''}</span>`);inp.select();return;}
    if(r.st==='bad'){q.lw.bad++;q.wErr=(q.wErr||0)+1;S.lwstat.bad++;save();inp.style.borderColor='#d7263d';tone(240,.15);
      msg(`<span style="color:#b51c30">✗ That line isn't true. Check your math on this step${q.lw.bad>=2?' (or take a hint)':''}.</span>`);inp.select();return;}
    inp.style.borderColor='#2b4a7a';q.lw.lines.push({t:line,st:r.st});if(r.st!=='note'){q.lw.ok++;S.lwstat.ok++;}if(r.math)q.lw.math=true;save();tone(760,.07);
    $('lwLines').insertAdjacentHTML('beforeend',`<div style="font-family:ui-monospace,Menlo,Consolas,monospace;font-size:17px;padding:4px 8px;margin:3px 0;border-radius:8px;background:${r.st==='note'?'#eef2f8':'#e3f6ea'}">${r.st==='note'?'•':'✔'} ${esc(line)}</div>`);
    inp.value='';
    if(r.st==='final')q.lw.final=true;
    const n=q.lw.lines.length;
    if(q.lw.final&&(q.lw.ok>=2||q.lw.math)){lwUnlock(q,true);msg('<span style="color:#1f7a52">✔ Your work checks out! Now pick the matching answer.</span>');}
    else if(q.lw.final){msg('<span style="color:#1f7a52">✔ True! Now show HOW you got there: type the math that led to it.</span>');}
    else msg(r.st!=='note'?'<span style="color:#1f7a52">✔ True. Next step!</span>'
      :r.unread?'<span style="color:#2b4a7a">• Saved as a note. I couldn\'t check that one, so add a line with the math too.</span>'
      :r.lone?'<span style="color:#2b4a7a">• Noted. A number by itself doesn\'t show the work, so type the math that gets it.</span>'
      :r.own?'<span style="color:#2b4a7a">• Got it. I can\'t check an equation with your own letter, so make sure it matches the problem. Keep going.</span>'
      :'<span style="color:#2b4a7a">• Got it. Keep going.</span>');
    if(n>=2&&lwLoose(q))$('lwSkip').classList.remove('hide');};
  $('lwAdd').onclick=add;inp.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();add();}};
  $('lwSkip').onclick=()=>{lwUnlock(q,lwLoose(q));msg('<span style="color:#2b4a7a">OK, pick your answer.</span>');};
  $('lwHint').onclick=()=>{const k=q.wHelp;S.lwstat=S.lwstat||{ok:0,bad:0,hint:0,done:0};S.lwstat.hint++;save();
    if(k<q.steps.length-1){$('lwHints').insertAdjacentHTML('beforeend',`<div class="s"><b>Hint ${k+1}:</b> ${q.steps[k]}</div>`);q.wHelp++;}
    else{msg('<span style="color:#2b4a7a">That\'s all the hints. The last step would give it away, so finish it yourself, or pick your best answer.</span>');q.wHelp=Math.max(q.wHelp,1);lwUnlock(q,false);}};}

/* ===== Friendlier number boxes (Nov 30): clinics and RSM homework read "35 lb", "$6.75/lb", "x = 5", "33 1/3", "50%" ===== */
function numParse(v){v=String(v==null?'':v).trim().toLowerCase().replace(/[−–—]/g,'-').replace(/^[a-z ]*[=:]\s*/,'').replace(/^-?\$/,m=>m.replace('$','')).replace(/(\d),(?=\d{3})/g,'$1')
   .replace('⅓',' 1/3').replace('⅔',' 2/3').replace('½',' 1/2').replace('¼',' 1/4').replace('¾',' 3/4')
   .replace(/\s*%\s*$/,'').replace(/\s*\/?\s*[a-z°$][a-z°$.\/ ]*$/,'').replace(/[.,;]$/,'').trim();
  let m=v.match(/^(-?)\s*(\d+)\s+(\d+)\s*\/\s*(\d+)$/);if(m)return (m[1]?-1:1)*(+m[2]+(+m[4]?+m[3]/+m[4]:NaN));
  m=v.match(/^(-?\d*\.?\d+)\s*\/\s*(\d*\.?\d+)$/);if(m)return +m[2]?+m[1]/+m[2]:NaN;
  v=v.replace(/\s/g,'');if(!/^-?(\d+\.?\d*|\.\d+)$/.test(v))return NaN;return Number(v);}
function parseNum(v){return numParse(v);}
function hwParse(v){return numParse(v);}
{const _hc=hwCheck;hwCheck=function(){const h=HW[hwS().cur],p=hwP(h);
  if(!(p.ok||p.rev)){const bad=[];h.ans.forEach((a,k)=>{const el=$('hwA'+k);if(el&&!a.k&&el.value.trim()!==''&&isNaN(hwParse(el.value)))bad.push(el);});
    if(bad.length){bad.forEach(el=>{el.className='hwin fix';});$('hwMsg').innerHTML='<p class="hwbad" style="color:#9a6700">I couldn\'t read the yellow box. Type just the number, like 6.75 or 33 1/3. This didn\'t count as a try.</p>';return;}}
  return _hc.apply(this,arguments);};}

/* ===== Upright fractions (Nov 30): 3/4 in questions, choices, steps, hints, lessons and checked work lines is drawn stacked =====
   Display only. Scores and counters (2/5, 13/20), dates, and anything he is typing are left alone. */
const UF_SEL='.q,.ch,.solve,.ex,.coach,.lesson,.passage,.whytxt,#clS,#lwLines,#lwHints,.hwq,.hwstem,.hwhint,#hwSteps,#hwSol,#hwCoachBox,#hwHints';
const UF_SKIP='.fr,svg,input,textarea,select,code,script,style,.tag,.big,.spk,.hwtools,.muted,.verdict';
const UF_RE=/(^|[^\d\/.,])(\d{1,4})\/(\d{1,4})(?![\d\/]|\.\d)/g;
function ufNode(t){const p=t.parentElement;if(!p||!p.closest(UF_SEL)||p.closest(UF_SKIP))return;const s=t.nodeValue;if(s.indexOf('/')<0)return;UF_RE.lastIndex=0;if(!UF_RE.test(s))return;
  if(/Best so far/.test((p.closest('p')||p).textContent))return;
  const frag=document.createDocumentFragment();let last=0,m;UF_RE.lastIndex=0;
  while((m=UF_RE.exec(s))){const st=m.index+m[1].length;frag.appendChild(document.createTextNode(s.slice(last,st)));
    const f=document.createElement('span');f.className='fr';f.setAttribute('aria-label',m[2]+' over '+m[3]);f.innerHTML='<sup>'+m[2]+'</sup><sub>'+m[3]+'</sub>';frag.appendChild(f);last=st+m[2].length+1+m[3].length;}
  frag.appendChild(document.createTextNode(s.slice(last)));t.parentNode.replaceChild(frag,t);}
function ufScan(root){if(!root)return;if(root.nodeType===3){ufNode(root);return;}if(root.nodeType!==1)return;const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);const a=[];while(w.nextNode())a.push(w.currentNode);a.forEach(ufNode);}
try{new MutationObserver(ms=>ms.forEach(m=>m.addedNodes.forEach(ufScan))).observe(document.body,{childList:true,subtree:true});ufScan(document.body);}catch(e){}
