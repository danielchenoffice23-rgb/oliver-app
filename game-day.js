/* game-day.js · "Today's Game" for Oliver's SAT: Road to the Majors (added Dec 27, 2026)

   Loads last (after the main script, lw-checker-v2.js and content-refresh.js). index.html itself only gains the script tag.

   WHY: his data showed the app had turned into a wall of chores (64 mistakes to fix, clinics, homework, reading, a weekly
   plan) with no clear "done for today", so he stopped opening it; steps were "passed" at 4 of 5 once and never checked
   again; and the Mistake Notebook had not been touched since Nov 24.

   WHAT THIS FILE ADDS
   1) TODAY'S GAME: one button, 3 innings, about 10 minutes, built fresh each day from his own data:
        Inning 1 Warm-up          4 mixed questions from the skills that are due for a check (spaced review)
        Inning 2 Fix-it           3 questions like ones he missed before, with NEW numbers (math) so it tests the skill
        Inning 3 Batting practice his weakest skill: Coach walks through one WITH him, then 3 on his own
   2) THE SKILL LADDER: every passed skill sits on a rung (Rookie Ball, Single-A, Double-A, Triple-A, The Majors,
      All-Star). A skill only moves up when he gets it right again after a wait (1, 2, 4, 7, 14, 30 days), which is
      what makes it stick. A miss moves it down a rung and it comes back tomorrow.
   3) "WHAT HAPPENED" FEEDBACK: after a miss it names the slip when it can tell (stopped one step early, sign flipped,
      fraction upside down, used a number straight from the problem), then a bounce-back question with new numbers.
   4) TYPED ANSWERS for number questions inside the game: no choices to click, so guessing is not possible.
   5) COACH FIRST: after a failed (or abandoned-after-a-miss) round on a step, Coach walks through one before the retry.
   6) Home screen: Today's Game on top; the weekly plan, clinics and Fix My Mistakes fold into "More training".
   7) Dad's view: Coach's report section + two extra tabs in the Google Sheet (Oliver Daily Game, Oliver Skill Ladder).

   RULES KEPT: one try per question, a miss is a miss. Nothing here ever gives a second chance on the same question.
   SAFETY: showing a screen never changes S. S is only written when he answers something, so opening the app on a
   second device can never look like "this device has newer changes" to the cloud sync.                                  */
(function(){
'use strict';
const IV=[1,2,4,7,14,30];
const LV=[{n:'Rookie Ball',c:'#d7263d',fg:'#fff',tx:'#b51c30'},{n:'Single-A',c:'#e8833a',fg:'#fff',tx:'#b85a12'},{n:'Double-A',c:'#ffc83d',fg:'#13233c',tx:'#8a6a00'},
          {n:'Triple-A',c:'#2b8a9e',fg:'#fff',tx:'#1d6d7e'},{n:'The Majors',c:'#2fbf6b',fg:'#fff',tx:'#1f7a52'},{n:'All-Star',c:'#7b2cbf',fg:'#fff',tx:'#7b2cbf'}];
const EMPTY=Object.freeze({});
const gR=()=>S.gd||EMPTY;                                   /* read only: never creates anything */
/* first write ever: pin every skill's estimated rung so the ladder no longer shifts as his history grows */
const gW=()=>{if(!S.gd){const est={};try{pool().forEach(u=>{const s=srOf(u);est[u.id]={b:s.b,due:s.due,est:true};});}catch(e){}S.gd={v:1,sr:est};}
  const g=S.gd;g.sr=g.sr||{};g.days=g.days||{};g.errs=g.errs||{};g.errLog=g.errLog||[];return g;};
const addDays=(d,n)=>{const x=new Date(d+'T12:00');x.setDate(x.getDate()+n);return dkey(x);};
const daysBetween=(a,b)=>Math.round((new Date(b+'T12:00')-new Date(a+'T12:00'))/864e5);
const unitOf=id=>UNITS.find(u=>u.id===id);
const strip=t=>String(t).replace(/<sup>(.*?)<\/sup>/g,'^$1').replace(/<[^>]+>/g,' ').replace(/&nbsp;/g,' ').replace(/\s+/g,' ').trim();
const nice=d=>{const x=new Date(d+'T12:00');return ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][x.getMonth()]+' '+x.getDate();};
const avg3=(h,ab)=>ab?(h===ab?'1.000':(h/ab).toFixed(3).replace(/^0/,'')):'.000';
/* his record on a skill. S.hist only holds finished rounds; S.stats also counts rounds he walked away from, so when all of a
   skill's answers are recent (30 or fewer) the stats are the truer number. */
function recOf(id){const h=(S.hist||{})[id]||[],st=(S.stats||{})[id];
  if(st&&st.n&&st.n<=30&&st.n>h.length)return {acc:st.r/st.n,n:st.n};
  return h.length?{acc:h.reduce((a,b)=>a+b,0)/h.length,n:h.length}:{acc:null,n:0};}
const accOf=id=>recOf(id).acc;
const pool=()=>keepPool();

/* ---------------- skill ladder (spaced review) ---------------- */
function srOf(u){const s=(gR().sr||{})[u.id];if(s)return s;
  const rc=recOf(u.id),n=rc.n,acc=rc.acc==null?.5:rc.acc;   /* not checked in the game yet: estimate the rung from his record */
  const b=n>=8&&acc>=.9?3:n>=8&&acc>=.8?2:acc>=.65?1:0;const last=(S.lastP||{})[u.id]||dkey();
  return {b,due:addDays(last,IV[b]),est:true};}
function noteMove(u,from,to){if(from===to)return;const d=dayW();d.moves=d.moves||[];const m=d.moves.find(x=>x.u===u.id);if(m)m.to=to;else d.moves.push({u:u.id,from,to});}
function srSet(u,b,dueIn){const from=srOf(u).b;b=Math.max(0,Math.min(5,b));gW().sr[u.id]={b,due:addDays(dkey(),dueIn!=null?dueIn:IV[b]),last:dkey()};noteMove(u,from,b);return {from,to:b};}
/* one question: wrong = down a rung, back tomorrow. right = up a rung, but only if it was due (no grinding) and unassisted. */
function srAnswer(u,ok,assisted){const s=srOf(u),t=dkey();
  if(!ok)return srSet(u,s.b-1,1);
  if(assisted)return srSet(u,s.b,1);
  if(s.due>t)return {from:s.b,to:s.b,early:true};
  return srSet(u,s.b+1);}
/* batting practice (3 solo): 3 of 3 = up, 2 of 3 = stay and come back tomorrow, fewer = down. */
function srFocus(u,r,n){const s=srOf(u),t=dkey();if(r===n)return s.due>t?{from:s.b,to:s.b,early:true}:srSet(u,s.b+1);if(r===n-1)return srSet(u,s.b,1);return srSet(u,s.b-1,1);}
function ladderCounts(){const c=[0,0,0,0,0,0];pool().forEach(u=>c[srOf(u).b]++);return c;}

/* ---------------- each day's record ---------------- */
const dayR=()=>(gR().days||{})[dkey()]||null;
function dayW(){const g=gW(),t=dkey();let d=g.days[t];
  if(!d){d=g.days[t]={inn:[],mins:0,done:false,moves:[],fixed:0,bb:[0,0],errs:{},asked:[]};const ks=Object.keys(g.days).sort();while(ks.length>150)delete g.days[ks.shift()];}
  return d;}
const dayTot=d=>{let h=0,ab=0;(d&&d.inn||[]).forEach(x=>{if(x){h+=x.r;ab+=x.n;}});return {h,ab};};
function seasonTot(){let h=0,ab=0,games=0;Object.values(gR().days||{}).forEach(d=>{const t=dayTot(d);h+=t.h;ab+=t.ab;if(d.done)games++;});return {h,ab,games};}
function streak(){const days=gR().days||{};let n=0;const d=new Date();if(!(days[dkey(d)]&&days[dkey(d)].done))d.setDate(d.getDate()-1);
  while(days[dkey(d)]&&days[dkey(d)].done){n++;d.setDate(d.getDate()-1);}return n;}

/* ---------------- numbers: reading answers, judging typed answers ---------------- */
function numOf(s){s=String(s).replace(/<sup>.*?<\/sup>/g,'^').replace(/<[^>]+>/g,'').replace(/&nbsp;/g,' ').replace(/[−–—]/g,'-').trim();
  const m=s.match(/^(-?)\s*(\$?)\s*(\d[\d,]*\.?\d*|\.\d+)(?:\s*\/\s*(\d+))?\s*(%|°\s*[FC]?|[A-Za-z][A-Za-z .²³°\/]*)?$/);
  if(!m)return {v:NaN};let v=parseFloat(m[3].replace(/,/g,''));if(m[4]){if(!+m[4])return {v:NaN};v/=parseFloat(m[4]);}if(m[1])v=-v;
  return {v,pre:m[2]||'',post:(m[5]||'').trim(),frac:!!m[4],pct:m[5]==='%'};}
function typedNum(raw){let s=String(raw).replace(/[−–—]/g,'-').replace(/[$,]/g,'').trim().replace(/^[a-z]\s*=\s*/i,'');const pct=/%/.test(s);
  let m=s.match(/^(-?)\s*(\d+)\s+(\d+)\s*\/\s*(\d+)/);if(m&&+m[4]){const v=(+m[2])+(+m[3])/(+m[4]);return {v:m[1]?-v:v,pct};}
  s=s.replace(/\s+/g,'');m=s.match(/^(-?(?:\d+\.?\d*|\.\d+))(?:\/(-?\d+\.?\d*))?/);if(!m)return {v:NaN};
  let v=parseFloat(m[1]);if(m[2]!==undefined){const d=parseFloat(m[2]);if(!d)return {v:NaN};v/=d;}return {v,pct};}
function numEq(v,a){if(!isFinite(v)||!isFinite(a))return false;const tol=Number.isInteger(a)?1e-9:Math.max(0.0051,Math.abs(a)*0.002);return Math.abs(v-a)<=tol;}
/* a question gets a typed answer only when all four choices are plain, different numbers */
function canType(q){if(q.kind!=='math'||!q.c||q.c.length<2)return false;const vs=q.c.map(c=>numOf(c).v);if(vs.some(v=>!isFinite(v)))return false;
  for(let i=0;i<vs.length;i++)for(let j=i+1;j<vs.length;j++)if(Math.abs(vs[i]-vs[j])<1e-9)return false;return true;}
/* right only if it matches the answer AND is far closer to it than to any wrong choice (5/13 and 7/18 are only 0.004 apart) */
function judgeTyped(q,raw){const A=numOf(q.c[q.a]),T=typedNum(raw);if(!isFinite(T.v))return {bad:true};
  let v=T.v;if(T.pct&&!A.pct)v=v/100;
  const others=q.c.map((c,i)=>i===q.a?null:numOf(c).v);
  const gap=Math.min.apply(null,others.filter(x=>x!==null).map(x=>Math.abs(x-A.v)));
  const tolOf=x=>Math.min(Number.isInteger(x)?1e-9:Math.max(0.0051,Math.abs(x)*0.002),gap/3);
  const ok=Math.abs(v-A.v)<=tolOf(A.v);let pickIdx=null;
  if(!ok){let best=Infinity;others.forEach((x,i)=>{if(x===null)return;const d=Math.abs(v-x);if(d<=tolOf(x)&&d<best){best=d;pickIdx=i;}});}
  return {ok,v,pickIdx,text:String(raw).trim(),typed:true};}
const fmtV=v=>{if(!isFinite(v))return '';const r=Math.abs(v-Math.round(v))<1e-9?String(Math.round(v)):String(+v.toFixed(3));return r.replace('-','−');};

/* ---------------- "what happened": name the slip when the numbers show it ---------------- */
const TIPS={
 ratio:"In a ratio, find the size of ONE part first, then multiply. With percents, \"of\" means multiply by the decimal.",
 linear:"Undo things in reverse order: move the plain number first, then divide by the number glued to x. Do the same thing to both sides.",
 percent:"Percent change is always compared to the ORIGINAL amount. Find the change first, then divide by where it started.",
 slope:"Slope is change in y over change in x. Keep y on top, and subtract in the same order for both.",
 systems:"Read the last line again: does it want x, y, or something like x + y? Solve for one letter, then answer exactly what is asked.",
 stats:"Mean = total ÷ how many. Median = the middle one after you put them in order. Probability = what you want ÷ the total.",
 geo:"Write the formula first, then plug in. Triangle angles add to 180°. In a right triangle a² + b² = c², and c is the longest side.",
 expo:"Multiplying the same base: ADD the exponents. A power raised to a power: MULTIPLY them. For x² = a number, remember both the + and the − answer.",
 negs:"Subtracting a negative is adding. Two negatives multiplied make a positive. Absolute value is a distance from 0, so it is never negative.",
 frac:"To add or subtract fractions you need the same bottom number first. To divide by a fraction, flip it and multiply.",
 multi:"Distribute first, combine like terms next, then get x alone. Check by plugging your x back in.",
 ineq:"Solve it like an equation, but when you multiply or divide by a NEGATIVE, flip the inequality sign.",
 circ:"Circumference (around) = π × diameter. Area (inside) = π × radius². Check which one is asked, and whether you were given the radius or the diameter.",
 prob2:"AND means multiply the two probabilities. For outfits or combos, multiply the number of choices for each slot (don't add them).",
 fn:"f(3) means the INPUT x is 3, so plug it in. \"f(x) = 46\" means the OUTPUT is 46: set the rule equal to 46 and solve backward.",
 lines:"In y = mx + b, m (glued to x) is the slope and b (standing alone) is the y-intercept. Parallel lines have the SAME m.",
 sys2:"After you add or substitute you get something like 7x = 21. That is not x yet: divide. Then check which letter the question asked for.",
 expo2:"A negative exponent means flip it (1 over). It does NOT make the number negative. In scientific notation the exponent tells how many places the decimal point moves.",
 pyth:"a² + b² = c² only works with c as the hypotenuse (the longest side, across from the right angle). Square first, then add, then take the square root.",
 scatter:"The slope of a best-fit line means \"for each 1 more on the x-axis, y changes by about this much.\" Read the axis labels before you read the points.",
 words:"Cover the choices, read the sentence, and think of your own word first. Then pick the choice that matches your word AND the tone of the sentence.",
 central:"The main idea covers the WHOLE passage, not one detail. A choice that is true but only about one sentence is a trap.",
 evidence:"Find the exact claim first. The right evidence proves THAT claim directly, not just something on the same topic.",
 trans:"Decide the relationship first: does the next sentence add on, contrast, give a result, or give an example? Then pick the word that means that.",
 punct:"Test each side: can it stand alone as a sentence? Two full sentences need a period, a semicolon, or a comma + FANBOYS. A comma alone is a comma splice.",
 punct2:"A colon or a single dash needs a COMPLETE sentence before it. Its = belonging, it's = it is. Two dashes (or two commas) wrap extra info that could be lifted out.",
 grammar:"Find the real subject (cross out phrases like \"of the players\"), then make the verb match it. Keep the tense the same as the sentences around it.",
 gram2:"A pronoun must clearly point to ONE noun and match it (singular or plural). A describing phrase at the start must be followed right away by the thing it describes.",
 gram3:"Items in a list must match in form (running, jumping, throwing). The subject is never inside a phrase that starts with of, in, with or for.",
 infer:"The right inference is the one the text almost says out loud. If a choice needs an extra assumption to work, it is too big a leap.",
 struct:"Ask what the author is DOING (introducing a problem, giving an example, answering an objection), not just what the words say.",
 synth:"Read the goal in the question first (\"emphasize a difference\", \"introduce the study\"). The right choice does exactly that goal using facts from the notes.",
 intro:"Read the whole question to its last word before looking at the choices. Cross out the choices you can prove wrong."};
TIPS.words2=TIPS.words;TIPS.long1=TIPS.central;TIPS.evid2=TIPS.evidence+' With a table, check the row and the column labels.';TIPS.trans2=TIPS.trans;TIPS.infer2=TIPS.infer;
const ERRN={early:'Stopped one step early',sign:'Sign flipped (+ / −)',flip:'Fraction upside down',dbl:'Radius / diameter mix-up',pct:'Percent / decimal slip',given:'Answered with a number from the problem',close:'Arithmetic slip (off by 1 or 2)',guess:'Answered too fast (guess)',idk:'Did not know how to start'};
function qNums(q){const t=String(q.q).replace(/<[^>]+>/g,' ').replace(/,(?=\d{3})/g,'');return (t.match(/\d+(?:\.\d+)?/g)||[]).map(Number);}
/* q, the number he gave (NaN if not a number), how it arrived {typed,idk,guess} */
function diagnose(q,pv,info){info=info||{};const tip=TIPS[q.unit]||'';
  if(info.idk)return {t:'idk',msg:'No problem. That is what practice is for. Read each step below, then you get one just like it.'+(tip?' <span class="gd-tip">Remember: '+tip+'</span>':'')};
  const A=numOf(q.c[q.a]),a=A.v;let d=null;
  if(q.kind==='math'&&isFinite(a)&&isFinite(pv)){
    const W=(q.work||[]).filter(w=>typeof w.a==='number');
    const mid=W.slice(0,-1).find(w=>numEq(pv,w.a)&&!numEq(w.a,a));
    if(mid)d={t:'early',msg:`You stopped one step early. <b>${fmtV(pv)}</b> is a middle step (${stepPrompt(mid.t)} ${fmtV(mid.a)}), not the final answer. Before you lock in, re-read the last line of the question: what exactly does it ask for?`};
    else if(a!==0&&numEq(pv,-a))d={t:'sign',msg:'Right number, wrong sign. Slow down on the + and − signs: a negative times a negative is positive, and subtracting a negative means adding.'};
    else if(a!==0&&Math.abs(Math.abs(a)-1)>1e-9&&numEq(pv,1/a))d={t:'flip',msg:'Upside down: the fraction got flipped. Slope is change in y OVER change in x. Probability is what you want OVER the total.'};
    else if((q.unit==='circ'||q.unit==='geo')&&(numEq(pv,2*a)||numEq(pv,a/2)||numEq(pv,4*a)||numEq(pv,a/4)))d={t:'dbl',msg:`Your answer is exactly ${numEq(pv,2*a)?'double':numEq(pv,a/2)?'half':numEq(pv,4*a)?'four times':'a quarter of'} the right one. That is almost always a radius / diameter mix-up: the radius is HALF the diameter.`};
    else if(a!==0&&(numEq(pv,a*100)||numEq(pv,a/100)))d={t:'pct',msg:'Decimal-point slip between a percent and a decimal. To go from a decimal to a percent, move the point two places right (0.25 → 25%).'};
    else if(qNums(q).some(n=>numEq(Math.abs(pv),n))&&!numEq(Math.abs(pv),Math.abs(a)))d={t:'given',msg:`<b>${fmtV(pv)}</b> is a number straight from the problem, not something you worked out. Which steps turn the given numbers into the answer?`};
    else if(info.typed&&Number.isInteger(a)&&Math.abs(pv-a)<=2)d={t:'close',msg:`So close: off by ${fmtV(Math.abs(pv-a))}. Your method is probably right and this is an arithmetic slip. Check each calculation once more before you lock in.`};
  }
  if(info.guess&&!d)d={t:'guess',msg:'That answer came very fast. Read all four choices and prove three of them wrong before you swing.'};
  if(!d)return tip?{t:'',msg:'<span class="gd-tip">'+tip+'</span>'}:null;
  if(tip&&d.t!=='early')d.msg+=' <span class="gd-tip">For this skill: '+tip+'</span>';
  return d;}
function errNote(d,q){if(!d||!d.t)return;const g=gW();g.errs[d.t]=(g.errs[d.t]||0)+1;g.errLog.push({d:dkey(),u:q.unit,t:d.t});if(g.errLog.length>80)g.errLog.splice(0,g.errLog.length-80);
  try{const day=dayW();day.errs=day.errs||{};day.errs[d.t]=(day.errs[d.t]||0)+1;}catch(e){}}
const diagHTML=d=>d?`<div class="gd-diag"><b>🔎 What happened:</b> ${d.msg}</div>`:'';

/* ---------------- building questions ---------------- */
function mathQ(u,gi,avoid){const gens=G[u.gen];if(!gens||!gens.length)return null;
  if(gi==null){const last=(gR().lastGi||{})[u.id];const opts=gens.map((_,i)=>i).filter(i=>gens.length<2||i!==last);gi=opts[Math.floor(Math.random()*opts.length)];}
  if(!gens[gi])return null;let q;for(let t=0;t<10;t++){q=gens[gi]();if(!avoid||avoid.indexOf(spokenText(q.q))<0)break;}
  return Object.assign(shuf(q),{unit:u.id,kind:'math',gi});}
function rwQ(u,excl){const bank=RW[u.bank];if(!bank||!bank.length)return null;const seen=((gR().seen||{})[u.bank])||[];
  const order=bank.map((b,bi)=>({bi,s:seen.lastIndexOf(bi),r:Math.random()})).filter(x=>!(excl||[]).includes(x.bi)).sort((x,y)=>x.s-y.s||x.r-y.r);
  if(!order.length)return null;const bi=order[0].bi,b=bank[bi];
  return Object.assign(shuf({q:b.q,c:b.c,a:0,steps:b.steps,html:b.html}),{passage:b.p,unit:u.id,kind:'rw',bi});}
const anyQ=(u,o)=>u.gen?mathQ(u,o&&o.gi,o&&o.avoid):rwQ(u,o&&o.excl);

/* the Mistake Notebook, grouped: every math miss made by the same generator is the same "pitch" */
function atoms(){const map={};openMiss().forEach(m=>{const k=m.type==='math'&&m.snap&&m.snap.gi!==undefined?m.unit+'|'+m.snap.gi:'k:'+m.k;
    (map[k]=map[k]||{k,ms:[],unit:m.unit,type:m.type}).ms.push(m);});
  return Object.values(map).map(a=>{a.n=a.ms.reduce((s,m)=>s+(m.n||1),0);a.d=a.ms.map(m=>m.d).sort()[0];return a;});}
function atomPick(n){const t=dkey();const list=atoms().filter(a=>!a.ms.every(m=>m.fd===t)).sort((x,y)=>y.n-x.n||(x.d<y.d?-1:x.d>y.d?1:0));
  const out=[],used={};list.forEach(a=>{if(out.length<n&&!used[a.unit]){out.push(a);used[a.unit]=1;}});list.forEach(a=>{if(out.length<n&&out.indexOf(a)<0)out.push(a);});return out;}
function atomQ(a){let q=null;const u=unitOf(a.unit);
  if(a.type==='math'&&u&&u.gen)q=mathQ(u,a.ms[0].snap.gi,a.ms.map(m=>m.qtext));
  if(!q){const m=a.ms[0];q=JSON.parse(JSON.stringify(m.snap));const idx=q.c.map((_,i)=>i).sort(()=>Math.random()-.5);const ca=q.c[q.a];q.c=idx.map(i=>q.c[i]);q.a=q.c.indexOf(ca);}
  q.atomK=a.k;q.missD=a.ms.map(m=>m.d).sort().pop();return q;}
/* a right answer on a different day counts toward the fix; fixed after 2 right days, or 1 right at least 14 days after the miss */
function atomCredit(k,ok,pickText){const a=atoms().find(x=>x.k===k);if(!a)return {fixed:0,left:0};const t=dkey();let fixed=0;
  a.ms.forEach(m=>{if(ok){if(m.fd!==t){m.fix=(m.fix||0)+1;m.fd=t;}if(m.fix>=2||daysBetween(m.d,t)>=14){m.done=true;m.doneD=t;fixed++;}}else{m.fix=0;delete m.fd;m.d=t;}});
  if(!ok){const m=a.ms[a.ms.length-1];m.n=(m.n||1)+1;if(pickText)m.pick=pickText;}
  return {fixed,left:a.ms.length-fixed};}

function focusUnit(){const p=pool();if(!p.length)return null;const td=dayR();if(td&&td.foc&&unitOf(td.foc)&&p.includes(unitOf(td.foc)))return unitOf(td.foc);
  const y=(gR().days||{})[addDays(dkey(),-1)];const avoid=y&&y.foc;
  const sc=u=>{const s=srOf(u),a=accOf(u.id);return s.b*10+(a==null?.5:a)*5+(u.id===avoid?1.5:0);};
  return p.slice().sort((a,b)=>sc(a)-sc(b))[0];}
function duePick(n,excl){const t=dkey();const list=pool().filter(u=>!(excl||[]).includes(u.id)).map(u=>({u,s:srOf(u),r:Math.random()}))
    .sort((x,y)=>((x.s.due<=t?0:1)-(y.s.due<=t?0:1))||(x.s.b-y.s.b)||(x.s.due<y.s.due?-1:x.s.due>y.s.due?1:0)||(x.r-y.r));
  const out=[],cnt={};list.forEach(x=>{if(out.length<n&&(cnt[x.u.type]||0)<n-1){out.push(x.u);cnt[x.u.type]=(cnt[x.u.type]||0)+1;}});
  list.forEach(x=>{if(out.length<n&&out.indexOf(x.u)<0)out.push(x.u);});return out;}
function preview(){const p=pool(),t=dkey();return {n:p.length,due:p.filter(u=>srOf(u).due<=t).length,at:atoms().length,f:focusUnit()};}

const INN=[{tag:'INNING 1 · WARM-UP',nm:'Warm-up',mode:'review'},{tag:'INNING 2 · FIX-IT',nm:'Fix-it',mode:'fix'},{tag:'INNING 3 · BATTING PRACTICE',nm:'Batting practice',mode:'focus'}];
function buildInning(k){const day=dayR()||{};const f=focusUnit();
  if(k===0||k>=3){const us=duePick(4,[f&&k===0?f.id:''].concat(k>=3?(day.asked||[]):[]));const qs=us.map(u=>anyQ(u)).filter(Boolean);return {qs,mode:'review',tag:k>=3?'EXTRA INNING':INN[0].tag,nm:k>=3?'Extra inning':'Warm-up'};}
  if(k===1){const as=atomPick(3);const qs=as.map(atomQ).filter(Boolean);
    if(qs.length<3){const have=qs.map(q=>q.unit).concat(f?[f.id]:[],day.asked||[]);duePick(3-qs.length,have).forEach(u=>{const q=anyQ(u);if(q)qs.push(q);});}
    return {qs,mode:'fix',tag:INN[1].tag,nm:as.length?'Fix-it':'Curveballs'};}
  const u=f;const qs=[];
  if(u.gen){const gens=G[u.gen];const mis={};openMiss().forEach(m=>{if(m.unit===u.id&&m.snap&&m.snap.gi!==undefined)mis[m.snap.gi]=(mis[m.snap.gi]||0)+m.n;});
    const order=gens.map((_,i)=>i).sort((a,b)=>(mis[b]||0)-(mis[a]||0)||a-b);
    const hasW=i=>{try{const s=gens[i]();return !!(s.work&&s.work.length>=2);}catch(e){return false;}};
    const g0=order.find(hasW);const lead=g0!==undefined?g0:order[0];
    const gq=mathQ(u,lead);gq.guided=true;qs.push(gq);
    const solo=[lead].concat(order.filter(i=>i!==lead)).slice(0,3);while(solo.length<3)solo.push(order[solo.length%order.length]);
    solo.forEach(gi=>qs.push(mathQ(u,gi,qs.map(q=>spokenText(q.q)))));}
  else{const used=[];for(let i=0;i<4;i++){const q=rwQ(u,used);if(!q)break;used.push(q.bi);qs.push(q);}
    if(qs.length>1){const ex=qs.pop();ex.guided=true;qs.unshift(ex);}}
  return {qs:qs.filter(Boolean),mode:'focus',tag:INN[2].tag,nm:'Batting practice',unit:u.id};}

/* ---------------- answer widget: typed (numbers) or choices (with the read-first lock) ---------------- */
let _wid=0;
function widget(box,q,opt,done){opt=opt||{};const id='gdw'+(++_wid);let fin=false;
  const finish=(ok,info)=>{if(fin)return;fin=true;done(ok,info||{});};
  const idk=opt.idk===false?'':`<button type="button" class="gd-idk" id="${id}idk">I don't know this one yet. Show me how.</button>`;
  if(canType(q)){const A=numOf(q.c[q.a]);
    box.innerHTML=`<div class="gd-type"><div class="gd-typerow">${A.pre?`<span class="gd-u">${A.pre}</span>`:''}<input id="${id}i" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" inputmode="text" enterkeyhint="done" placeholder="Type your answer">${A.post?`<span class="gd-u">${esc(A.post)}</span>`:''}</div>
      <div class="gd-keys">${['−','/','.'].map(k=>`<button type="button" class="gd-k" data-k="${k}">${k}</button>`).join('')}<button type="button" class="btn" id="${id}go" style="margin:0">Lock it in ➜</button></div>
      <div class="gd-note" id="${id}m">Work it out on paper first. One swing, and there are no choices to guess from.${A.frac?' A fraction like 3/4 is fine.':''}</div>${idk}</div>`;
    const inp=$(id+'i'),m=$(id+'m');if(opt.focus!==false)setTimeout(()=>{try{inp.focus({preventScroll:true});}catch(e){}},60);
    const freeze=()=>{inp.disabled=true;box.querySelectorAll('.gd-keys button,.gd-idk').forEach(b=>{b.disabled=true;b.style.opacity=.45;});m.textContent='';};
    box.querySelectorAll('.gd-k').forEach(b=>b.onclick=()=>{if(fin)return;const p=inp.selectionStart==null?inp.value.length:inp.selectionStart;const k=b.dataset.k;inp.value=inp.value.slice(0,p)+k+inp.value.slice(p);inp.focus();try{inp.selectionStart=inp.selectionEnd=p+k.length;}catch(e){}});
    const go=()=>{if(fin)return;if(!inp.value.trim()){m.innerHTML='<span style="color:#b51c30">Type your answer first.</span>';return;}
      const r=judgeTyped(q,inp.value);if(r.bad){m.innerHTML='<span style="color:#b51c30">Type just a number. You can use − for negatives and / for fractions (like −3/4).</span>';inp.select();return;}
      freeze();inp.classList.add(r.ok?'ok':'bad');finish(r.ok,r);};
    $(id+'go').onclick=go;inp.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();go();}};
    if($(id+'idk'))$(id+'idk').onclick=()=>{if(fin)return;freeze();finish(false,{idk:true,text:"(didn't know)",v:NaN,pickIdx:null,typed:true});};
    return;}
  box.innerHTML=`<div class="gd-lock" id="${id}l"></div><div class="ch">${q.c.map((c,k)=>`<button type="button" data-k="${k}"><i>${'ABCD'[k]}</i><span>${c}</span></button>`).join('')}</div>${idk}`;
  const btns=[...box.querySelectorAll('.ch button')];let unlockAt=0;
  if(opt.lock!==false){const sec=readSecs(q);unlockAt=Date.now()+sec*1000;btns.forEach(b=>{b.disabled=true;b.style.opacity=.45;});const note=$(id+'l');
    const tick=()=>{if(!note.isConnected||fin)return;const left=Math.ceil((unlockAt-Date.now())/1000);if(left>0){note.textContent=`⏳ Read it carefully first… choices unlock in ${left}s`;setTimeout(tick,250);}else{note.textContent='';btns.forEach(b=>{b.disabled=false;b.style.opacity='';});}};tick();}
  const lockAll=()=>{btns.forEach(x=>{x.disabled=false;x.style.opacity='';x.style.pointerEvents='none';});const l=$(id+'l');if(l)l.textContent='';const ib=$(id+'idk');if(ib){ib.disabled=true;ib.style.opacity=.45;}};
  btns.forEach(b=>b.onclick=()=>{if(fin||Date.now()<unlockAt)return;const k=+b.dataset.k,ok=k===q.a;const fast=!!unlockAt&&Date.now()-unlockAt<3000;
    lockAll();btns[q.a].classList.add('ok');if(!ok)b.classList.add('bad');finish(ok,{pickIdx:k,text:strip(q.c[k]),v:numOf(q.c[k]).v,guess:!ok&&fast});});
  if($(id+'idk'))$(id+'idk').onclick=()=>{if(fin)return;lockAll();btns[q.a].classList.add('ok');finish(false,{idk:true,text:"(didn't know)",v:NaN,pickIdx:null});};}

function stepsReveal(box,q,then,all){const w=document.createElement('div');w.innerHTML='<div class="solve"></div><div></div>';box.appendChild(w);const sv=w.firstChild,sb=w.lastChild;let k=0;
  const step=()=>{if(k<q.steps.length){sv.insertAdjacentHTML('beforeend',`<div class="s"><b>Step ${k+1}:</b> ${q.steps[k]}</div>`);k++;}
    if(k<q.steps.length){if(all)return step();sb.innerHTML='<button type="button" class="btn sm alt" style="margin-top:6px">Next step ▸</button>';sb.firstChild.onclick=step;}
    else{sb.innerHTML='';if(then)then();}};step();}
const maskNums=s=>String(s).replace(/<b>([^<]*)<\/b>/g,(m,x)=>/\d/.test(x)?'<b>?</b>':m);

/* ---------------- the game ---------------- */
let _foc=null;
function pips(){$('pProg').innerHTML=P.qs.map((x,k)=>`<i class="${k<P.qi?(x.guided?'c':P.res[k]?'r':'w'):k===P.qi?'c':''}"></i>`).join('');}
function qHead(q,label){const u=unitOf(q.unit),s=u&&S.done[u.id]&&(u.type==='math'||u.type==='rw')?srOf(u):null;
  return `<div class="gd-head"><span class="tag ${q.kind}">${label}</span>${u?`<span class="gd-skill">${u.name}${s?` · <b style="color:${LV[s.b].tx}">${LV[s.b].n}</b>`:''}</span>`:''}</div>`;}
function qBody(q,readChoices){const say=spokenText((q.passage?q.passage+'. ':'')+q.q+(readChoices?'. '+q.c.map((c,k)=>'ABCD'[k]+'. '+c).join('. '):'')).replace(/"/g,'&quot;');
  return (q.passage?`<div class="passage">${q.passage}</div>`:'')+(q.html||'')+`<div class="q">${q.q}</div><div class="gd-tools"><button type="button" class="btn sm alt" style="margin:0" onclick="sayIt(this.dataset.t)" data-t="${say}">🔊 Read it to me</button>`;}
function start(k){const p=pool();if(p.length<3)return;const day=dayR();
  if(k==null){k=0;if(day){while(k<3&&day.inn[k])k++;if(k>=3)k=Math.max(3,day.inn.length);}}
  if(!_foc||_foc.d!==dkey()){const f=focusUnit();_foc={d:dkey(),id:f?f.id:null};}
  let B=buildInning(k);if(!B.qs.length)B={qs:duePick(4,[]).map(u=>anyQ(u)).filter(Boolean),mode:'review',tag:B.tag,nm:B.nm};
  if(!B.qs.length)return;
  P={i:-1,u:{id:'daily',name:"Today's Game",type:'review'},qs:B.qs,qi:0,res:[],mock:false,daily:true,inn:k,mode:B.mode,tag:B.tag,nm:B.nm,funit:B.unit,t0:Date.now()};
  show('prac');$('pTitle').textContent="⚾ Today's Game";$('pTimer').textContent='';renderQ2();}
function renderQ2(){if($('askPane'))closeAsk();stopTalk();const q=P.qs[P.qi];$('pNext').classList.add('hide');pips();window.scrollTo(0,0);
  if(q.guided)return guided(q,P.tag+" · COACH'S WALK-THROUGH",()=>{P.res[P.qi]=null;next();});
  const solo=P.qs.filter(x=>!x.guided),num=solo.indexOf(q)+1;
  let h=qHead(q,`${P.tag} · ${num} of ${solo.length}`);
  if(q.atomK)h+=`<div class="gd-twin">🔧 You missed one like this on ${nice(q.missD)}. ${q.kind==='math'?'Same pitch, new numbers.':'Here it is again.'} Hit it and it starts coming out of your Mistake Notebook.</div>`;
  h+=qBody(q,!canType(q))+`<button type="button" class="btn sm gold" style="margin:0" onclick="coachHelp()">🧑‍🏫 Coach: teach me how</button></div><div id="coachBox"></div><div id="gdAns"></div><div id="gdAfter"></div>`;
  $('pCard').innerHTML=h;widget($('gdAns'),q,{},(ok,info)=>answered(q,ok,info));}
function recAns(q,ok){S.stats=S.stats||{};const st=S.stats[q.unit]=S.stats[q.unit]||{r:0,n:0};st.n++;if(ok)st.r++;
  S.hist=S.hist||{};const h=S.hist[q.unit]=S.hist[q.unit]||[];h.push(ok?1:0);if(h.length>30)h.shift();S.lastP=S.lastP||{};S.lastP[q.unit]=dkey();
  const g=gW(),u=unitOf(q.unit);
  if(q.kind==='rw'&&q.bi!==undefined&&u&&u.bank){g.seen=g.seen||{};const a=g.seen[u.bank]=g.seen[u.bank]||[];a.push(q.bi);if(a.length>80)a.splice(0,a.length-80);}
  if(q.kind==='math'&&q.gi!==undefined){g.lastGi=g.lastGi||{};g.lastGi[q.unit]=q.gi;}
  const d=dayW();d.asked=d.asked||[];if(d.asked.indexOf(q.unit)<0)d.asked.push(q.unit);if(!d.foc&&_foc&&_foc.d===dkey()&&_foc.id)d.foc=_foc.id;}
const nxLabel=()=>P.qi<P.qs.length-1?'Next pitch ➜':'End of the inning ➜';
function answered(q,ok,info){const u=unitOf(q.unit),assisted=!!q.usedHelp;P.res[P.qi]=ok;let mv=null,fx=null,d=null;
  const onLadder=!!(u&&(u.type==='math'||u.type==='rw')&&S.done[u.id]);
  if(onLadder&&!q.atomK&&P.mode!=='focus')mv=srAnswer(u,ok,assisted);        /* ladder first: it reads the history as it was before this answer */
  recAns(q,ok);
  if(q.atomK){if(ok&&!assisted)fx=atomCredit(q.atomK,true);else if(!ok)fx=atomCredit(q.atomK,false,info.text);if(fx&&fx.fixed)dayW().fixed=(dayW().fixed||0)+fx.fixed;}
  else if(ok)logFixed(q);
  else{logMiss(q,info.pickIdx);if(info.pickIdx==null&&info.text){const m=(S.miss||[]).find(x=>x.k===mkey(q));if(m)m.pick=info.text;}}
  if(!ok){d=diagnose(q,info.v,info);errNote(d,q);}
  if(info.guess)bumpDay('guessStat');
  save();
  const A=$('gdAfter');let h='';
  if(ok){h+=`<p class="gd-v ok">${pick(['⚾ Base hit!','🔥 Line drive!','💪 Got it!','🎯 Right on the money!'])}${assisted?' <span style="font-weight:600;color:#4b5d78">(with Coach\'s help)</span>':''}</p>`;
    if(mv&&mv.to>mv.from)h+=`<div class="gd-move">⬆ ${u.name}: ${LV[mv.from].n} → <b style="color:${LV[mv.to].tx}">${LV[mv.to].n}</b></div>`;
    if(assisted&&(P.mode!=='focus'))h+=`<div class="gd-note">To move this ${q.atomK?'miss out of your notebook':'skill up the ladder'}, hit one without Coach next time.</div>`;
    if(fx)h+=`<div class="gd-move">${fx.fixed?`🔧 Fixed for good. ${fx.fixed>1?fx.fixed+' misses just':'That miss just'} left your Mistake Notebook.`:'🔧 Halfway fixed. Hit this kind once more on another day and it leaves your notebook.'}</div>`;
    h+=`<div><button type="button" class="btn" id="gdNx">${nxLabel()}</button> <button type="button" class="gd-idk" id="gdSee" style="margin-left:8px">See the steps</button></div><div id="gdSt"></div>`;
    A.innerHTML=h;tone(660,.1);tone(880,.15,.08);$('gdNx').onclick=next;$('gdSee').onclick=()=>{$('gdSee').remove();stepsReveal($('gdSt'),q,null,true);};}
  else{h+=`<p class="gd-v no">${info.idk?'OK. Let\'s learn it.':'Out. Here\'s what happened:'}</p>`+diagHTML(d)+`<div class="gd-ans">${info.idk?'':`Your answer: <b style="color:#b51c30">${info.pickIdx!=null?q.c[info.pickIdx]:esc(info.text||'')}</b> · `}Right answer: <b style="color:#1f7a52">${q.c[q.a]}</b></div>`;
    if(mv&&mv.to<mv.from)h+=`<div class="gd-move">⬇ ${u.name}: ${LV[mv.from].n} → ${LV[mv.to].n}. It comes back tomorrow.</div>`;
    h+=`<div id="gdSt"></div><div id="gdBb"></div><div id="gdNxW"></div>`;A.innerHTML=h;tone(240,.2);
    const fin=()=>{$('gdNxW').innerHTML=`<button type="button" class="btn" id="gdNx">${nxLabel()}</button>`;$('gdNx').onclick=next;};
    stepsReveal($('gdSt'),q,()=>{if(q.kind==='math'&&q.gi!==undefined)bounce($('gdBb'),q,fin);else fin();});}
  try{A.scrollIntoView({behavior:'smooth',block:'nearest'});}catch(e){}}
function bounce(box,q,then){const u=unitOf(q.unit);const t=u&&u.gen?mathQ(u,q.gi,[spokenText(q.q)]):null;if(!t)return then();if(window.GD)window.GD._twin=t;
  box.innerHTML=`<div class="gd-bounce"><div class="gd-btag">⚾ BOUNCE BACK · same pitch, new numbers</div><div class="gd-note" style="margin-top:2px">The miss still counts. This one is how you turn it into a skill.</div>${t.html||''}<div class="q">${t.q}</div><div id="gdTw"></div><div id="gdTwA"></div></div>`;
  widget($('gdTw'),t,{lock:false,focus:false},(ok,info)=>{const day=dayW();day.bb=day.bb||[0,0];day.bb[1]++;if(ok)day.bb[0]++;save();
    if(ok){$('gdTwA').innerHTML='<p class="gd-v ok">✔ That\'s the play. Now you can hit this pitch.</p>';tone(660,.1);then();}
    else{$('gdTwA').innerHTML=`<p class="gd-v no">Not yet.</p>${diagHTML(diagnose(t,info.v,info))}<div class="gd-ans">Right answer: <b style="color:#1f7a52">${t.c[t.a]}</b></div><div id="gdTwS"></div><div class="gd-note">You will see this pitch again in a Fix-it inning, with new numbers.</div>`;tone(240,.2);stepsReveal($('gdTwS'),t,then,true);}
    setTimeout(()=>{const n=$('gdNx');if(n)try{n.scrollIntoView({behavior:'smooth',block:'nearest'});}catch(e){}},80);});
  try{box.scrollIntoView({behavior:'smooth',block:'nearest'});}catch(e){}}

/* Coach walks through one WITH him: fill in each step (math), or a free swing then the steps (reading & writing) */
function guided(q,label,done,note,btnTxt){
  $('pCard').innerHTML=qHead(q,label)+`<div class="gd-twin">🧑‍🏫 ${note||"Coach does this one WITH you. It doesn't go on the scoreboard, so use it to learn the play."}</div>`+qBody(q,false)+`</div><div id="gdG"></div><div id="gdAfter"></div>`;
  const box=$('gdG'),A=$('gdAfter');
  const end=msg=>{A.innerHTML=`<p class="gd-v ok">${msg}</p><div class="gd-ans">Answer: <b style="color:#1f7a52">${q.c[q.a]}</b></div><button type="button" class="btn" id="gdNx">${btnTxt||'Now you, on your own ➜'}</button>`;$('gdNx').onclick=done;try{A.scrollIntoView({behavior:'smooth',block:'nearest'});}catch(e){}};
  const W=(q.work||[]).filter(w=>typeof w.a==='number');
  if(q.kind==='math'&&W.length>=2){if(q.steps.length>W.length)box.insertAdjacentHTML('beforeend',`<div class="gd-why" style="font-size:15.5px;color:#13233c;margin-top:6px">${maskNums(q.steps[0])}</div>`);let clean=true;
    const stepUI=i=>{const st=W[i],why=whyFor(q,q.work.indexOf(st)),id='gs'+i;
      box.insertAdjacentHTML('beforeend',`<div class="gd-gs" id="${id}">${why?`<div class="gd-why">💡 ${why}</div>`:''}<div class="gd-gsrow"><span>Step ${i+1}: ${stepPrompt(st.t)}</span>${st.u==='$'?'<span>$</span>':''}<input id="${id}i" autocomplete="off" autocapitalize="off" spellcheck="false" inputmode="text" enterkeyhint="done">${st.u&&st.u!=='$'?`<span>${st.u}</span>`:''}<button type="button" class="btn sm" id="${id}b" style="margin:0">Check</button></div><div class="gd-gsm" id="${id}m"></div></div>`);
      const inp=$(id+'i'),btn=$(id+'b'),m=$(id+'m');let tries=0;setTimeout(()=>{try{inp.focus({preventScroll:i===0});}catch(e){}},60);
      const nextS=()=>{$(id).classList.add('ok');inp.disabled=true;btn.remove();if(i+1<W.length)stepUI(i+1);else end(clean?'🔥 Clean work, every step right. That is the whole play.':'✔ That is the whole play.');};
      const check=()=>{let v=parseNum(inp.value);if(isNaN(v)){m.innerHTML='<span style="color:#b51c30">Type a number (you can use − and fractions like 1/2).</span>';return;}
        if(st.abs)v=Math.abs(v);if(Math.abs(v-st.a)<1e-6){m.innerHTML='<span style="color:#1f7a52">✔</span>';tone(760,.08);nextS();return;}
        tries++;clean=false;tone(240,.15);
        if(tries<2){m.innerHTML='<span style="color:#b51c30">Not quite. Check your arithmetic and try this step again.</span>';inp.select();}
        else{inp.value=fmtV(st.a).replace('−','-');m.innerHTML=`<span style="color:#b51c30">This step comes out to <b>${fmtV(st.a)}</b>. See how, then keep going.</span>`;nextS();}};
      btn.onclick=check;inp.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();check();}};};
    stepUI(0);return;}
  box.innerHTML=`<div class="gd-note" style="margin:6px 0">Take a free swing first (it doesn't count), then watch how Coach gets it.</div><div id="gdGw"></div><div id="gdGs"></div>`;
  widget($('gdGw'),q,{lock:false,idk:false,focus:false},ok=>{$('gdGs').innerHTML=`<p class="gd-v ${ok?'ok':'no'}">${ok?'✔ You had it. Here is why it is right:':'Not this time. Watch each step:'}</p>`;stepsReveal($('gdGs'),q,()=>end('That is the play.'));});}
function next(){P.qi++;if(P.qi<P.qs.length)renderQ2();else innEnd();}

function innEnd(){stopTalk();const solo=P.qs.map((q,k)=>({q,k})).filter(x=>!x.q.guided);const n=solo.length,r=solo.filter(x=>P.res[x.k]).length;
  const day=dayW(),mins=Math.max(1,Math.round((Date.now()-P.t0)/60000));
  if(P.mode==='focus'&&P.funit){const u=unitOf(P.funit);if(u&&S.done[u.id])srFocus(u,r,n);day.foc=P.funit;}
  day.inn[P.inn]={r,n};day.mins=(day.mins||0)+mins;
  S.log=(S.log||[]).concat({d:dkey(),u:'daily',inn:P.inn+1,r,n,mins,kind:'app'}).slice(-1500);
  const first=!day.done&&[0,1,2].every(i=>day.inn[i]);
  if(first){day.done=true;const t=dayTot(day);if(t.ab&&t.h/t.ab>=.7)S.gwPass=dkey();}
  save();show('result');
  if(P.inn<2&&!day.done)midScreen(r,n);else finalScreen(first);
  if(first){const st=streak();try{if([3,7,14,21,30,50,75,100].indexOf(st)>=0)earnCards(`🔥 ${st}-day game streak!`,2,'L');else earnCards("Today's Game is in the books! ⚾",1);}catch(e){}}}
function midScreen(r,n){const k=P.inn,f=focusUnit();
  $('rBody').innerHTML=`<span class="tag">⚾ END OF INNING ${k+1}</span><div class="big">${r} for ${n}</div><p class="verdict">${r===n?'🔥 Perfect inning!':r>=n-1?'💪 Solid inning.':'Tough inning. Every miss is saved and comes back with new numbers until you can hit it.'}</p>
   <div class="gd-sum">Up next: <b>Inning ${k+2} · ${k===0&&!atoms().length?'Curveballs':INN[k+1].nm}</b><br><span style="font-weight:600;color:#4b5d78">${k===0?(atoms().length?'3 pitches like ones you missed before':'3 more mixed pitches'):`Coach walks through one with you, then 3 on your own${f?': '+f.name:''}`}</span></div>
   <button class="btn" onclick="gdStart()">Inning ${k+2} ➜</button><br><button class="btn alt" onclick="renderMap()">Finish later</button>`;
  if(r===n){tone(523,.15);tone(784,.25,.2);}}
function finalScreen(first){const day=dayR(),t=dayTot(day),se=seasonTot(),st=streak();
  const cells=[0,1,2].map(i=>day.inn[i]?`${day.inn[i].r}/${day.inn[i].n}`:'–'),ex=day.inn.slice(3).filter(Boolean);
  const mv=(day.moves||[]).filter(m=>m.from!==m.to&&unitOf(m.u));
  const errs=Object.entries(day.errs||{}).filter(e=>ERRN[e[0]]&&e[0]!=='idk').sort((a,b)=>b[1]-a[1]);
  const p=t.ab?t.h/t.ab:0;
  let h=`<span class="tag">${first?'⚾ FINAL':'⚾ EXTRA INNING DONE'}</span><div class="big">${t.h} for ${t.ab}</div><div class="gd-avg">${avg3(t.h,t.ab)} today · ${avg3(se.h,se.ab)} this season</div>
   <table class="gd-box"><tr><th></th><th>1</th><th>2</th><th>3</th>${ex.length?'<th>Extra</th>':''}<th>H</th><th>AB</th></tr><tr><td style="text-align:left;font-weight:700">Oliver</td>${cells.map(c=>`<td>${c}</td>`).join('')}${ex.length?`<td>${ex.reduce((a,x)=>a+x.r,0)}/${ex.reduce((a,x)=>a+x.n,0)}</td>`:''}<td><b>${t.h}</b></td><td><b>${t.ab}</b></td></tr></table>
   <p class="verdict">${p>=.9?'🏆 All-Star game!':p>=.7?'💪 Good game. This is how skills stick.':'Tough game, and that is OK. Every miss is now a pitch you will see again until you can hit it.'}</p>
   <div class="gd-sum">🔥 <b>${st}-day streak</b>${st>=2?'':' · play tomorrow to keep it going'}</div>`;
  if(mv.length)h+=`<div class="gd-sum" style="text-align:left"><b>🪜 Skill ladder today</b>${mv.map(m=>`<div>${m.to>m.from?'⬆':'⬇'} ${unitOf(m.u).name}: ${LV[m.from].n} → <b style="color:${LV[m.to].tx}">${LV[m.to].n}</b></div>`).join('')}</div>`;
  if(day.fixed)h+=`<div class="gd-sum">🔧 Mistakes fixed for good today: <b>${day.fixed}</b> (${openMiss().length} left in the notebook)</div>`;
  if(errs.length)h+=`<div class="gd-sum" style="text-align:left">👀 <b>Watch for next time:</b> ${errs.slice(0,2).map(e=>ERRN[e[0]].toLowerCase()+(e[1]>1?` (${e[1]}×)`:'')).join(', ')}</div>`;
  const ci=curIdx(),nu=UNITS[ci];
  h+=`<button class="btn" onclick="renderMap()">Done for today ➜</button><br><button class="btn alt" onclick="gdStart()">Extra inning (4 more pitches)</button>${nu&&!S.done[nu.id]?`<br><button class="btn alt" onclick="openLesson(${ci})">New step: ${nu.name}</button>`:''}`;
  $('rBody').innerHTML=h;tone(523,.15);tone(659,.15,.12);tone(784,.25,.24);}

/* ---------------- home screen: Today's Game on top, chores folded away ---------------- */
function heroHTML(){const p=pool();if(p.length<3)return '';const day=dayR(),pv=preview(),st=streak(),se=seasonTot(),t=dkey();
  const done=i=>!!(day&&day.inn[i]);const nextI=[0,1,2].find(i=>!done(i)),all=nextI===undefined;
  const sub=['4 mixed review pitches',pv.at?`${Math.min(3,pv.at)} like ones you missed`:'3 more mixed pitches',pv.f?pv.f.name:''];
  const inns=INN.map((x,i)=>`<div class="gdh-inn ${done(i)?'done':i===nextI?'next':''}"><b>${done(i)?'✓':i+1}</b><span>${i===1&&!pv.at&&!done(1)?'Curveballs':x.nm}</span><small>${done(i)?day.inn[i].r+' for '+day.inn[i].n:sub[i]}</small></div>`).join('');
  const ws=weekStart(new Date()),days=gR().days||{};
  const dots=['M','T','W','T','F','S','S'].map((L,i)=>{const d=new Date(ws);d.setDate(d.getDate()+i);const k=dkey(d),on=!!(days[k]&&days[k].done);return `<i class="${on?'on':''}${k===t?' today':''}">${on?'⚾':L}</i>`;}).join('');
  const c=ladderCounts(),tot=c.reduce((a,b)=>a+b,0)||1;
  const rows=p.map(u=>({u,s:srOf(u)})).sort((a,b)=>a.s.b-b.s.b||(a.s.due<b.s.due?-1:a.s.due>b.s.due?1:0)).map(x=>`<div class="gd-lrow"><span>${x.u.type==='math'?'🔢':'📖'} ${x.u.name}</span><span style="white-space:nowrap"><span class="gd-chip" style="background:${LV[x.s.b].c};color:${LV[x.s.b].fg}">${LV[x.s.b].n}</span> <small>${x.s.due<=t?'check due':'next '+nice(x.s.due)}</small></span></div>`).join('');
  let top,btn;
  if(all){const tt=dayTot(day);top=`<div class="gdh-sub">✅ Today's game is in the books: <b style="color:#ffc83d">${tt.h} for ${tt.ab}</b>. New lineup tomorrow.</div>`;btn=`<button class="btn alt gdh-go" onclick="gdStart()">Extra inning (4 more pitches) ➜</button>`;}
  else if(day&&day.inn.some(Boolean)){top=`<div class="gdh-sub">Game in progress. Inning ${nextI+1} is up.</div>`;btn=`<button class="btn gdh-go" onclick="gdStart()">Keep playing: Inning ${nextI+1} ➜</button>`;}
  else{top=`<div class="gdh-sub">3 innings · about 10 minutes · play it and you're done for the day</div>`;btn=`<button class="btn gdh-go" onclick="gdStart()">⚾ Play ball ➜</button>`;}
  return `<div class="gdh-top"><span class="gdh-tag">⚾ TODAY'S GAME</span><span class="gdh-streak">${st?`🔥 ${st}-day streak`:'Start a streak today'}</span></div>${top}<div class="gdh-inns">${inns}</div>${btn}
   <div class="gdh-foot"><div class="gdh-dots">${dots}</div><div>${se.ab?`Season average <b style="color:#ffc83d">${avg3(se.h,se.ab)}</b> · ${se.games} game${se.games===1?'':'s'}`:'Your season average starts with game 1'}</div></div>
   <details class="gdh-lad"><summary><span>🪜 Skill ladder: ${c[4]+c[5]} of ${tot} skills in the Majors</span><span class="gdh-see">see all ▾</span></summary>
     <div class="gdh-ladnote">A skill moves up only when you get it right again after a wait (1, 2, 4, 7, 14, then 30 days). That is what makes it stick for the real test. A miss moves it down one rung.</div>${rows}</details>
   <div class="gdh-bar">${c.map((n,i)=>n?`<i style="width:${100*n/tot}%;background:${LV[i].c}"></i>`:'').join('')}</div>
   <div class="gdh-leg">${c.map((n,i)=>n?`<span><i style="background:${LV[i].c}"></i>${LV[i].n} ${n}</span>`:'').join('')}</div>`;}
function layoutMap(){const map=$('map');if(!map)return;let hero=$('gdHero');const html=heroHTML();
  if(!html){if(hero)hero.remove();return;}
  if(!hero){hero=document.createElement('div');hero.id='gdHero';hero.className='gdhero';}
  const wasOpen=!!(hero.querySelector('.gdh-lad')&&hero.querySelector('.gdh-lad').open);hero.innerHTML=html;if(wasOpen)hero.querySelector('.gdh-lad').open=true;
  const tb=map.querySelector('.topbar');if(!tb)return;tb.insertAdjacentElement('afterend',hero);
  let last=hero;['hwCard','nextCard','lsCard','readCard'].forEach(id=>{const el=$(id);if(el){last.insertAdjacentElement('afterend',el);last=el;}});
  let more=$('gdMore');
  if(!more){more=document.createElement('details');more.id='gdMore';more.className='gd-more';more.innerHTML='<summary></summary><div id="gdMoreB"></div>';
    try{more.open=localStorage.getItem(KEY+'_gdMore')==='1';}catch(e){}
    more.addEventListener('toggle',()=>{try{localStorage.setItem(KEY+'_gdMore',more.open?'1':'0');}catch(e){}});}
  last.insertAdjacentElement('afterend',more);
  const body=more.querySelector('#gdMoreB');['planCard','clinicCard','missCard'].forEach(id=>{const el=$(id);if(el)body.appendChild(el);});
  const left=CLINICS.filter(c=>!((S.clinic||{})[c.id]||{}).passed).length,om=openMiss().length;
  more.querySelector('summary').innerHTML=`<span>🧰 More training<small>Weekly plan · Skill Clinics${left?` (${left} to do)`:''} · Fix My Mistakes${om?` (${om})`:''}</small></span><span class="gd-arrow">▾</span>`;}
{const _rm=renderMap;renderMap=function(){_rm.apply(this,arguments);try{layoutMap();}catch(e){try{console.error('game-day layout',e);}catch(x){}}};}

/* ---------------- Progress tab + Coach's report (Dad) ---------------- */
function errRows(src){return Object.entries(src||{}).filter(e=>ERRN[e[0]]).sort((a,b)=>b[1]-a[1]);}
function gameDays(n){const days=gR().days||{};return Object.keys(days).sort().slice(-n).map(d=>({d,x:days[d],t:dayTot(days[d])}));}
function progHTML(){const se=seasonTot(),st=streak(),c=ladderCounts(),er=errRows(gR().errs),t=dkey();
  const rows=pool().map(u=>({u,s:srOf(u)})).sort((a,b)=>a.s.b-b.s.b||(a.s.due<b.s.due?-1:1)).map(x=>`<div class="mast">${x.u.type==='math'?'🔢':'📖'} ${x.u.name} <span style="color:#6b7b93;font-weight:600">${x.s.due<=t?'check due':'next check '+nice(x.s.due)}</span><span class="lv" style="background:${LV[x.s.b].c};color:${LV[x.s.b].fg}">${LV[x.s.b].n}</span></div>`).join('');
  return `<b>⚾ Today's Game</b><div class="kpis" style="margin-top:8px"><div class="kpi"><b>${st}</b><span>game streak 🔥</span></div><div class="kpi"><b>${se.games}</b><span>games played</span></div><div class="kpi"><b>${avg3(se.h,se.ab)}</b><span>season average<br>(${se.h} for ${se.ab})</span></div></div>
   ${er.length?`<p style="font-weight:700;margin:10px 0 2px">👀 Slips to watch</p>${er.slice(0,4).map(e=>`<div style="font-size:14.5px;font-weight:600">• ${ERRN[e[0]]}: ${e[1]}×</div>`).join('')}`:''}
   <p style="font-weight:700;margin:12px 0 0">🪜 Skill ladder</p><div style="font-size:12.5px;color:#4b5d78;font-weight:600;margin-bottom:4px">${LV.map((l,i)=>`${l.n} ${c[i]}`).join(' · ')}. A skill climbs only when he gets it right again after a wait.</div>${rows}`;}
{const _rp=renderProg;renderProg=function(){_rp.apply(this,arguments);try{if(pool().length<3)return;const el=$('prog'),h1=el.querySelector('h1');const card=document.createElement('div');card.className='card';card.id='gdProg';card.innerHTML=progHTML();if(h1)h1.insertAdjacentElement('afterend',card);else el.insertAdjacentElement('afterbegin',card);}catch(e){}};}
function coachHTML(){const se=seasonTot(),st=streak(),c=ladderCounts(),er=errRows(gR().errs),gd=gameDays(10).reverse();
  const low=pool().map(u=>({u,s:srOf(u)})).filter(x=>x.s.b===0).map(x=>x.u.name);
  return `<b>⚾ Today's Game (new Dec 27)</b><div style="font-size:13.5px;color:#4b5d78;font-weight:600;margin:2px 0 6px">One daily lineup built from his own data: 4 review questions from skills that are due, 3 like ones he missed before (new numbers), then his weakest skill with Coach. Number answers are typed, so there is nothing to guess from. Every question is one try.</div>
   <div style="font-size:14.5px"><b>${se.games}</b> game${se.games===1?'':'s'} finished · streak <b>${st}</b> day${st===1?'':'s'} · season <b>${se.h} for ${se.ab}</b> (${avg3(se.h,se.ab)})</div>
   ${gd.length?`<table style="margin-top:6px;font-size:13.5px"><tr><th>Date</th><th>1</th><th>2</th><th>3</th><th>Hits</th><th>Min</th><th>Finished</th></tr>${gd.map(g=>`<tr><td>${nice(g.d)}</td>${[0,1,2].map(i=>`<td>${g.x.inn[i]?g.x.inn[i].r+'/'+g.x.inn[i].n:'–'}</td>`).join('')}<td>${g.t.h}/${g.t.ab}</td><td>${g.x.mins||0}</td><td>${g.x.done?'✅':'no'}</td></tr>`).join('')}</table>`:'<div style="font-size:14px;color:#6b7b93">No games played yet.</div>'}
   <div style="font-size:14px;margin-top:8px"><b>Skill ladder:</b> ${LV.map((l,i)=>`${l.n} ${c[i]}`).join(' · ')}</div>
   ${low.length?`<div style="font-size:14px;margin-top:4px"><b>On the bottom rung now:</b> ${low.join(', ')}</div>`:''}
   ${er.length?`<div style="font-size:14px;margin-top:4px"><b>His most common slips:</b> ${er.slice(0,4).map(e=>`${ERRN[e[0]]} (${e[1]}×)`).join(' · ')}</div>`:''}`;}
{const cb=$('coachBtn');if(cb){const _c=cb.onclick;cb.onclick=function(){if(_c)_c.apply(this,arguments);try{const b=$('cBody');const r=$('gdRep');if(r)r.remove();b.insertAdjacentHTML('afterbegin','<div id="gdRep" style="border-bottom:1px solid #d8e0ec;margin-bottom:8px;padding-bottom:8px">'+coachHTML()+'</div>');}catch(e){}};}}
/* Google Sheet: relabel the game's rows in Sessions and add two tabs (Daily Game, Skill Ladder + slips) */
const GD_TABS=['Oliver Daily Game','Oliver Skill Ladder','Oliver Error Patterns'];
const tabsOff=()=>{try{return localStorage.getItem(KEY+'_gdTabsOff')==='1';}catch(e){return false;}};
/* safety net: if a save that carries the new tabs is ever refused, send it again without them and stop sending them from this device,
   so the new tabs can never get in the way of saving his progress */
{const _sc=sheetCall;sheetCall=async function(body){try{return await _sc.apply(this,arguments);}catch(e){
  const mine=!!(body&&body.op==='save'&&body.report&&body.report.tabs&&body.report.tabs.some(x=>GD_TABS.indexOf(x.name)>=0));
  if(!mine||e instanceof Error||(e&&(e.code==='code'||e.code==='nocode')))throw e;   /* offline or a wrong family code: not about the tabs */
  const r=await _sc.call(this,Object.assign({},body,{report:{tabs:body.report.tabs.filter(x=>GD_TABS.indexOf(x.name)<0)}}));
  try{localStorage.setItem(KEY+'_gdTabsOff','1');}catch(x){}return r;}};}
{const _sr=sheetReport;sheetReport=function(){const rep=_sr.apply(this,arguments);try{const g=gR(),t=dkey();
  const ses=rep.tabs.find(x=>x.name==='Oliver Sessions');if(ses)(S.log||[]).slice(-200).forEach((l,i)=>{if(l.u==='daily'&&ses.rows[i+1])ses.rows[i+1][1]="Today's Game · inning "+(l.inn||'');});
  if(tabsOff())return rep;
  const dg=[['Date','Inning 1 (warm-up)','Inning 2 (fix-it)','Inning 3 (batting practice)','Extra innings','Hits','At-bats','Average','Minutes','Finished all 3?','Batting-practice skill','Mistakes fixed for good','Bounce-backs right','Slips that day']];
  Object.keys(g.days||{}).sort().slice(-150).forEach(d=>{const x=g.days[d],tt=dayTot(x),ex=(x.inn||[]).slice(3).filter(Boolean),f=x.foc&&unitOf(x.foc);
    const cell=i=>x.inn&&x.inn[i]?x.inn[i].r+' of '+x.inn[i].n:'';
    dg.push([d,cell(0),cell(1),cell(2),ex.length?ex.reduce((a,y)=>a+y.r,0)+' of '+ex.reduce((a,y)=>a+y.n,0):'',tt.h,tt.ab,tt.ab?Math.round(100*tt.h/tt.ab)+'%':'',x.mins||0,x.done?'yes':'no',f?f.name:'',x.fixed||0,x.bb&&x.bb[1]?x.bb[0]+' of '+x.bb[1]:'',errRows(x.errs).map(e=>ERRN[e[0]]+' ×'+e[1]).join('; ')]);});
  rep.tabs.push({name:'Oliver Daily Game',rows:dg});
  const ld=[['Skill','Rung (0-5)','Rung name','Next check','His record so far','Earned in the game?']];
  pool().map(u=>({u,s:srOf(u)})).sort((a,b)=>a.s.b-b.s.b).forEach(x=>{const rc=recOf(x.u.id);ld.push([x.u.name,x.s.b,LV[x.s.b].n,x.s.due<=t?'due now':x.s.due,rc.n?Math.round(rc.acc*rc.n)+' of '+rc.n:'',x.s.est?'no (estimated from old results)':'yes']);});
  /* the sheet takes at most 6 tabs per save, so his slips share this tab */
  const er=errRows(g.errs);ld.push(['','','','','','']);ld.push(['HIS MOST COMMON SLIPS','Times','Last seen','Last seen in','','']);
  if(!er.length)ld.push(['(none recorded yet)','','','','','']);
  er.forEach(e=>{const l=(g.errLog||[]).filter(x=>x.t===e[0]).pop();const u=l&&unitOf(l.u);ld.push([ERRN[e[0]],e[1],l?l.d:'',u?u.name:(l?l.u:''),'','']);});
  rep.tabs.push({name:'Oliver Skill Ladder',rows:ld});}catch(e){}return rep;};}

/* ---------------- "what happened" in the regular step practice too ---------------- */
{const _rv=reveal;reveal=function(q,partial){_rv.apply(this,arguments);try{if(!P||P.mock||P.daily||!q||q._gdD||q.firstPick===undefined)return;q._gdD=1;
  const d=diagnose(q,numOf(q.c[q.firstPick]).v,{});if(d){errNote(d,q);save();const s=$('solve');if(s)s.insertAdjacentHTML('afterbegin',diagHTML(d));}}catch(e){}};}

/* ---------------- Coach first: after a failed or abandoned round on a step, walk through one before the retry ---------------- */
function leadGen(u){const gens=G[u.gen];const mis={};openMiss().forEach(m=>{if(m.unit===u.id&&m.snap&&m.snap.gi!==undefined)mis[m.snap.gi]=(mis[m.snap.gi]||0)+(m.n||1);});
  const order=gens.map((_,i)=>i).sort((a,b)=>(mis[b]||0)-(mis[a]||0)||a-b);const hasW=i=>{try{const s=gens[i]();return !!(s.work&&s.work.filter(w=>typeof w.a==='number').length>=2);}catch(e){return false;}};
  const g0=order.find(hasW);return {lead:g0!==undefined?g0:order[0],order};}
function coachFirst(i,go){const u=UNITS[i];let q=null;try{q=u.gen?mathQ(u,leadGen(u).lead):rwQ(u,[]);}catch(e){}
  if(!q)return go();q.guided=true;
  P={i:-1,u:{id:'coach1',name:u.name,type:'review'},qs:[q],qi:0,res:[],mock:false,daily:true,coach1:true,inn:0,mode:'coach',tag:'COACH FIRST',t0:Date.now()};
  show('prac');$('pTitle').textContent='🧑‍🏫 Coach first';$('pTimer').textContent='';$('pNext').classList.add('hide');pips();
  guided(q,'COACH FIRST',go,'The last round on this step got away from you, so Coach walks through one WITH you first. Then you get a fresh set of 5.','Start my round ➜');}
const isStepRound=()=>!!(P&&P.i>=0&&!P.mock&&!P.daily&&!P.clinic&&!P.keep&&!P.review&&!P.drill&&P.u&&(P.u.type==='math'||P.u.type==='rw'));
{const _fp=finishPractice;finishPractice=function(){try{if(isStepRound()){const id=P.u.id,r=P.res.filter(Boolean).length;if(r<4){const g=gW();g.cf=g.cf||{};g.cf[id]=dkey();}else if((gR().cf||{})[id])delete gW().cf[id];}}catch(e){}return _fp.apply(this,arguments);};}
{const pq=$('pQuit');if(pq){const _q=pq.onclick;pq.onclick=async function(){
  if(P&&P.daily){if(P.coach1){renderMap();return;}
    if(await ask('Leave the game for now? Every answer so far is saved. This inning starts over with new pitches when you come back.',{yes:'Leave',no:'Keep playing'}))renderMap();return;}
  let id=null;try{if(isStepRound()&&P.res.some(x=>x===false))id=P.u.id;}catch(e){}
  if(_q)await _q.apply(this,arguments);
  try{if(id&&!$('map').classList.contains('hide')){const g=gW();g.cf=g.cf||{};g.cf[id]=dkey();save();}}catch(e){}};}}
{const _sp=startPractice;startPractice=function(i){const u=UNITS[i];
  if(u&&(u.type==='math'||u.type==='rw')&&(gR().cf||{})[u.id]){coachFirst(i,()=>{try{const g=gW();if(g.cf)delete g.cf[u.id];save();}catch(e){}_sp.call(window,i);});return;}
  return _sp.apply(this,arguments);};}

/* reasons for each fill-in step on the Season 3 skills he is working on (used by Coach's walk-through) */
try{if(!WHY.fn)WHY.fn=[
  ["f(k) means the INPUT is k, so put k in place of x. Multiply first (order of operations).","Now add or subtract the number that stands alone. The job isn't done after the multiplying."],
  ["This time you know the OUTPUT, so work backward. First undo the number that is added or subtracted, on both sides.","Now x is multiplied by a number. Undo it by dividing. That gives the input that makes this output."],
  ["Put the input in with parentheses. A negative times a negative is positive, so a negative squared is positive.","Now the middle term: multiply the number by the input, and keep the negative sign.","Subtracting a negative is the same as adding."]];
 if(!WHY.lines)WHY.lines=[null,["Use y = mx + b. You know the slope m and one point (x, y). Start by multiplying the slope by the x of the point.","b is whatever is left over: take y and SUBTRACT what you just got. (Adding here is the most common slip.)"]];
 if(!WHY.sys2)WHY.sys2=[
  ["The y-terms are opposites (+y and −y), so adding the two equations makes y disappear. Add the right-hand sides.","That gave you (a number) × x. Not done yet: divide to get ONE x."],
  ["The first equation says what y equals, so put that in for y in the second equation. Combine the x-terms, then move the plain number to the other side.","Now divide by the number in front of x to get x alone."],
  ["Pretend EVERY ticket was the cheaper student ticket. Multiply to see what that would bring in.","The real total is more than that. The extra money must have come from the adult tickets.","Each adult ticket costs the price difference MORE than a student ticket. Divide the extra money by that difference."]];}catch(e){}

/* ---------------- styles ---------------- */
const css=`
body{font-size:16px}   /* the Claude copy is served inside a wrapper that sets 14px; keep both copies the same size */
.gdhero{background:linear-gradient(180deg,#14305a,#0f2242);border:3px solid #ffc83d;border-radius:18px;padding:14px 14px 12px;margin-top:12px;color:#f6f0e1;box-shadow:0 4px 0 #071121}
.gdh-top{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap}
.gdh-tag{font-family:Graduate,serif;color:#ffc83d;font-size:20px;letter-spacing:.5px}
.gdh-streak{font-weight:800;font-size:13.5px;color:#ffb347;white-space:nowrap}
.gdh-sub{color:#c9d6ea;font-weight:600;font-size:14px;margin:3px 0 10px;line-height:1.35}
.gdh-inns{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.gdh-inn{background:#0b1830;border:2px solid #2b4a7a;border-radius:12px;padding:8px 9px 9px;min-width:0}
.gdh-inn b{display:inline-grid;place-items:center;width:24px;height:24px;border-radius:50%;background:#2b4a7a;color:#fff;font-size:13px;margin-right:6px;flex:none}
.gdh-inn span{font-weight:800;font-size:14.5px}
.gdh-inn small{display:block;color:#9fb0c8;font-weight:600;font-size:12.5px;margin-top:4px;line-height:1.25}
.gdh-inn.done{border-color:#2fbf6b}.gdh-inn.done b{background:#2fbf6b}
.gdh-inn.next{border-color:#ffc83d;box-shadow:0 0 0 3px rgba(255,200,61,.2)}.gdh-inn.next b{background:#ffc83d;color:#13233c}
.btn.gdh-go{display:block;width:100%;font-size:19px;margin-top:12px;padding:13px 20px}
.gdh-foot{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-top:12px;flex-wrap:wrap;font-size:13px;font-weight:700;color:#c9d6ea}
.gdh-dots{display:flex;gap:5px;align-items:center}
.gdh-dots i{width:24px;height:24px;border-radius:50%;background:#0b1830;border:2px solid #2b4a7a;display:grid;place-items:center;font-style:normal;font-size:10.5px;color:#9fb0c8}
.gdh-dots i.on{background:#f6f0e1;border-color:#2fbf6b;font-size:13px}.gdh-dots i.today{border-color:#ffc83d}
.gdh-lad{margin-top:12px;background:#0b1830;border-radius:12px;padding:9px 11px}
.gdh-lad summary{cursor:pointer;font-weight:800;font-size:13.5px;list-style:none;display:flex;justify-content:space-between;gap:8px;align-items:center}
.gdh-lad summary::-webkit-details-marker{display:none}
.gdh-see{color:#9fb0c8;font-weight:700;white-space:nowrap}
.gdh-ladnote{font-size:12.5px;color:#9fb0c8;font-weight:600;margin:7px 0 4px;line-height:1.4}
.gdh-bar{display:flex;height:10px;border-radius:9px;overflow:hidden;margin-top:9px;background:#24406b}
.gdh-bar i{display:block;height:100%}
.gdh-leg{display:flex;flex-wrap:wrap;gap:4px 12px;margin-top:6px;font-size:12px;font-weight:700;color:#c9d6ea}
.gdh-leg i{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:5px}
.gd-lrow{display:flex;justify-content:space-between;gap:8px;align-items:center;font-size:13.5px;font-weight:600;padding:6px 0;border-top:1px solid #1c3157}
.gd-lrow small{color:#9fb0c8;font-weight:600}
.gd-chip{display:inline-block;border-radius:99px;padding:2px 9px;font-size:11.5px;font-weight:800;white-space:nowrap}
@media(max-width:470px){.gdh-inns{grid-template-columns:1fr}.gdh-inn{display:flex;align-items:center;gap:4px}.gdh-inn small{margin:0 0 0 auto;text-align:right;padding-left:8px}}
.gd-more{margin-top:12px}
.gd-more>summary{cursor:pointer;list-style:none;background:#16294a;border:2px solid #24406b;border-radius:14px;padding:11px 14px;font-weight:800;color:#f6f0e1;display:flex;justify-content:space-between;gap:8px;align-items:center}
.gd-more>summary::-webkit-details-marker{display:none}
.gd-more>summary small{color:#9fb0c8;font-weight:600;font-size:12.5px;display:block;margin-top:2px}
.gd-more[open] .gd-arrow{transform:rotate(180deg)}
.gd-head{display:flex;justify-content:space-between;gap:8px;align-items:center;flex-wrap:wrap}
.gd-skill{font-size:12.5px;font-weight:700;color:#4b5d78}
.gd-twin{background:#fff3cf;border-radius:10px;padding:8px 12px;font-size:14px;font-weight:600;margin:8px 0 2px;line-height:1.4}
.gd-tools{display:flex;gap:8px;flex-wrap:wrap;margin:2px 0 6px}
.gd-type{margin-top:8px}
.gd-typerow{display:flex;align-items:center;gap:8px}
.gd-typerow input{flex:1;min-width:0;max-width:260px;font:700 22px Inter,system-ui,sans-serif;padding:10px 12px;border-radius:12px;border:3px solid #2b4a7a;background:#fff;color:#13233c}
.gd-typerow input.ok{border-color:#2fbf6b;background:#d5f6e2;opacity:1;-webkit-text-fill-color:#13233c}
.gd-typerow input.bad{border-color:#d7263d;background:#ffd9de;opacity:1;-webkit-text-fill-color:#13233c}
.gd-u{font-weight:800;font-size:18px;color:#4b5d78}
.gd-keys{display:flex;gap:8px;align-items:center;margin-top:8px;flex-wrap:wrap}
.gd-k{font:800 18px Inter,system-ui,sans-serif;width:42px;height:42px;border-radius:10px;border:2px solid #c9bfa6;background:#fff;color:#13233c;cursor:pointer}
.gd-note{font-size:13px;color:#4b5d78;font-weight:600;margin-top:8px;line-height:1.4}
.gd-idk{background:none;border:0;color:#2b4a7a;text-decoration:underline;font:600 13.5px Inter,system-ui,sans-serif;cursor:pointer;padding:10px 0 0;display:inline-block}
.gd-lock{font-weight:800;color:#2b4a7a;margin:6px 0}
.gd-lock:empty{display:none}
.gd-v{font-weight:800;margin:12px 0 0;font-size:17px}.gd-v.ok{color:#1f7a52}.gd-v.no{color:#b51c30}
.gd-diag{background:#fff;border-left:5px solid #d7263d;border-radius:10px;padding:9px 12px;margin:8px 0;font-size:15.5px;line-height:1.45}
.gd-tip{display:block;margin-top:5px;color:#2b4a7a;font-weight:600}
.gd-ans{font-size:15px;margin:6px 0}
.gd-move{display:inline-block;background:#eef3ff;border-radius:10px;padding:6px 10px;font-weight:700;font-size:14px;margin:6px 6px 0 0;line-height:1.35}
.gd-bounce{border:3px dashed #2b4a7a;border-radius:14px;padding:10px 12px;margin-top:12px;background:#fbf7ec}
.gd-btag{font-weight:900;font-size:12.5px;color:#2b4a7a;letter-spacing:.3px}
.gd-gs{background:#fff;border-radius:12px;padding:9px 11px;margin:8px 0;border:2px solid #d8cdb2}
.gd-gs.ok{border-color:#2fbf6b}
.gd-why{font-size:14px;color:#4b5d78;font-weight:600;margin-bottom:6px;line-height:1.4}
.gd-gsrow{display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-weight:700;font-size:16.5px}
.gd-gsrow input{width:110px;font:700 18px Inter,system-ui,sans-serif;padding:7px 9px;border-radius:10px;border:2px solid #2b4a7a;background:#fff;color:#13233c}
.gd-gsm{font-size:14px;font-weight:700;margin-top:5px}
.gd-gsm:empty{display:none}
.gd-avg{font-weight:800;color:#4b5d78;margin-top:-4px}
.gd-box{margin:10px 0}
.gd-sum{background:#fff;border-radius:12px;padding:9px 12px;margin:8px 0;font-size:15px;line-height:1.5}`;
try{const st=document.createElement('style');st.id='gdCss';st.textContent=css;document.head.appendChild(st);}catch(e){}

window.gdStart=()=>start(null);
if(window.__GD_TEST)window.GD={numOf,typedNum,numEq,canType,judgeTyped,diagnose,srOf,srAnswer,srFocus,atoms,atomPick,atomQ,atomCredit,buildInning,focusUnit,duePick,preview,streak,seasonTot,dayR,mathQ,rwQ,start,heroHTML,TIPS,ERRN,LV,IV,ladderCounts,_r:renderQ2};
try{if(!$('map').classList.contains('hide'))renderMap();}catch(e){}
})();
