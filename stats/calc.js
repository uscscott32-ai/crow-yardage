// Caddie stats: all the numbers. A shot = [no, lie, to, club, d, dist, left ft, sg x100 for 7 players, side, long, flags]
// lie/to: t f r b g, x = penalty. d and dist: yards (feet on the green). flags: 1 = water/lost, 2 = punch-out. 
const S={};
(function(){
const AREAS=[['T','Tee shots'],['A','Approach'],['S','Short game'],['P','Putting']];
const LIE={t:'Tee',f:'Fairway',r:'Rough',b:'Sand',g:'Green',x:'Penalty'};
let R=[],ALL=[],B=3;
// Comparison players, in the order of the seven strokes gained values (hundredths) on each shot
const BENCH=[['pro','Tour pro','a tour pro'],['0','Scratch','a scratch golfer'],['5','5-handicap','a 5-handicap'],['10','10-handicap','a 10-handicap'],['15','15-handicap','a 15-handicap'],['20','20-handicap','a 20-handicap'],['25','25-handicap','a 25-handicap']];
const bench=i=>{B=i;ALL.forEach(s=>s.sg=s.x[7][B]/100)},sgOf=x=>x[7][B]/100;
let CL={};
function load(d){const rounds=d.rounds||d;CL={};S.avg=d.averages||{};(d.clubs||[]).forEach(c=>CL[c.n]=c.on);try{const i=BENCH.findIndex(b=>b[0]===localStorage.getItem('st_bm'));if(i>=0)B=i}catch(e){}R=rounds;ALL=[];R.forEach((r,ri)=>{r.i=ri;r.nh=r.h.length;r.score=r.h.reduce((a,h)=>a+h.s,0);r.par=r.h.reduce((a,h)=>a+h.p,0);
 r.h.forEach(h=>h.x.forEach((x,k)=>{const lie=x[1],a=lie==='g'?'P':lie==='t'&&h.p>3?'T':x[4]>50?'A':'S';
  ALL.push({r,ri,h,k,no:x[0],lie,to:x[2],club:x[3],d:x[4],dist:x[5],left:x[6],sg:x[7][B]/100,x,side:x[8],long:x[9],pen:!!(x[10]&1),punch:!!(x[10]&2),last:k===h.x.length-1,a})}))})}
const period=(n,c)=>{const l=c?R.filter(r=>r.c===c):R;return n?l.slice(0,n):l};
// Same as Shot Scope: scale every round to 18 holes, then average the rounds
function sum(shots,rs){const by={};let raw=0;shots.forEach(s=>{by[s.ri]=(by[s.ri]||0)+s.sg;raw+=s.sg});
 const p=rs.map(r=>(by[r.i]||0)*18/r.nh),n=shots.length,per=n?raw/n:0;
 const sd=n>1?Math.sqrt(shots.reduce((a,s)=>a+(s.sg-per)**2,0)/(n-1)):0,e=n>1?1.28*sd/Math.sqrt(n):null;
 return{n,per18:p.reduce((a,b)=>a+b,0)/(rs.length||1),per,e,rounds:p}}
function pick(rs,f){const ok=new Set(rs.map(r=>r.i));return ALL.filter(s=>ok.has(s.ri)&&(!f||match(s,f)))}
function match(s,f){return(!f.a||s.a===f.a)&&(!f.lie||f.lie.includes(s.lie))&&(!f.club||s.club===f.club)&&(!f.par||s.h.p===f.par)&&(!f.hole||s.h.n===f.hole)&&(f.lo==null||s.d>=f.lo)&&(f.hi==null||s.d<f.hi)&&(!f.tees||s.r.t===f.tees)&&(!f.off||s.a!=='P')&&(!f.any||several(s,f.any))}
// Several picks at once (Explore): any of the picks inside a filter, and every filter must fit
function several(s,o){return(!o.lie||o.lie.includes(s.lie))&&(!o.club||o.club.includes(s.club))&&(!o.par||o.par.includes(s.h.p))&&(!o.hole||o.hole.includes(s.h.n))&&(!o.band||o.band.some(b=>s.d>=b[0]&&s.d<b[1]))}
// Where a missed approach finished, from the pin: the bigger of short/long and left/right
function miss(s){if(s.to==='g')return'on';if(s.to==='x')return'pen';return Math.abs(s.long)>=Math.abs(s.side)?(s.long<0?'short':'long'):(s.side<0?'left':'right')}
const med=a=>{if(!a.length)return null;const b=[...a].sort((x,y)=>x-y),m=b.length>>1;return b.length%2?b[m]:(b[m-1]+b[m])/2};
function big5(rs){const t={h:0,db:0,ow:0,sc:0,sv:0,pen:0,tp:0,gir:0};rs.forEach(r=>r.h.forEach(h=>{t.h++;if(h.s>=h.p+2)t.db++;
 const x=h.x,k=x.findIndex(q=>q[1]==='g'||(q[1]!=='t'&&q[1]!=='b'&&q[4]<=8));if((k<0?x.length:k)<=h.p-1)t.ow++;
 const g=x.findIndex(q=>q[1]!=='g'&&q[1]!=='t'&&q[4]<=35);if(g>=0){t.sc++;if(x.length-g<=2)t.sv++}
 t.pen+=h.pen;if(x.filter(q=>q[1]==='g').length>=3)t.tp++}));return t}
const APP=[[50,75],[75,100],[100,125],[125,150],[150,175],[175,200],[200,999]],SG=[[0,10],[10,20],[20,30],[30,40],[40,50.05]],PUTT=[[0,3],[3,6],[6,10],[10,15],[15,20],[20,30],[30,999]],TEE=[[0,350],[350,400],[400,999]];
const lab=(b,u)=>b[1]===999?`${b[0]}+ ${u}`:b[0]===0?`Inside ${b[1]} ${u}`:`${b[0]}–${Math.round(b[1])} ${u}`;
// Every specific situation, for the leaks list
function cells(rs){const o=[],add=(f,name)=>{const m=sum(pick(rs,f),rs);if(m.n)o.push({f,name,m})};
 APP.forEach(b=>[['f','fairway'],['r','rough'],['b','sand'],['t','tee, par 3']].forEach(([l,n])=>add({a:'A',lie:l,lo:b[0],hi:b[1]},`${lab(b,'yds')}, ${n}`)));
 SG.forEach(b=>[['f','short grass'],['r','rough'],['b','sand']].forEach(([l,n])=>add({a:'S',lie:l,lo:b[0],hi:b[1]},`${lab(b,'yds')}, ${n}`)));
 PUTT.forEach(b=>add({a:'P',lo:b[0],hi:b[1]},`Putts ${lab(b,'ft').toLowerCase()}`));
 return o}
Object.assign(S,{AREAS,LIE,APP,SG,PUTT,TEE,lab,load,period,sum,pick,miss,med,big5,cells,BENCH,bench,sgOf});
S.inBag=n=>CL[n]!==false;
Object.defineProperties(S,{R:{get:()=>R},ALL:{get:()=>ALL},B:{get:()=>B}});
})();
if(typeof module!=='undefined')module.exports=S;
