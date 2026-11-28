import {SEED} from './seed.js';
export const JD=(y,m,d)=>{const e=y-474,b=474+((e%2820)+2820)%2820;return d+(m<=7?(m-1)*31:(m-1)*30+6)+Math.floor((b*682-110)/2816)+(b-1)*365+Math.floor(e/2820)*1029983+1948319.5};
export const nowJD=()=>{const t=new Date();return Date.UTC(t.getFullYear(),t.getMonth(),t.getDate())/864e5+2440587.5};
const xirr=(fl,v,nj)=>{if(!fl.length||v<=0)return null;const t0=Math.min(...fl.map(f=>f[0])),all=[...fl,[nj,v]];if(nj-t0<30)return null;const f=r=>all.reduce((s,[d,a])=>s+a/Math.pow(1+r,(d-t0)/365),0);let lo=-.9,hi=20;if(f(lo)*f(hi)>0)return null;for(let i=0;i<80;i++){const m=(lo+hi)/2;f(lo)*f(m)<=0?hi=m:lo=m}return(lo+hi)/2};
export function calcState(S,njo){const isT=id=>S.assets.find(a=>a.id===id)?.tithe, MA=()=>S.assets.filter(a=>!a.tithe);

  const A=Object.fromEntries(S.assets.map(a=>[a.id,a])),H={},rows={},fl=[],nj=njo??nowJD();S.assets.forEach(a=>H[a.id]={qty:0,cost:0,real:0,acc:0});let dep=0,wd=0;
  const take=(id,q)=>{const h=H[id];if(!h)return 0;const f=h.qty>0?Math.min(q,h.qty)/h.qty:0,c=h.cost*f;h.acc-=h.acc*f;h.qty-=q;h.cost-=c;return c};
  const accr=(a,q,t)=>{const d=Math.max(0,nj-JD(t.y,t.m,t.d)),T=a.tiers;if(!T?.length&&a.rates?.length){const x=q*a.price,o=[...a.rates].map(k=>[JD(k[0],k[1],k[2]),k[3]]).sort((u,w)=>u[0]-w[0]);let s=JD(t.y,t.m,t.d),cur=a.rate||0,v=x,ac=0;for(const p of o)if(p[0]<=s)cur=p[1];const seg=(e,r)=>{const dy=Math.max(0,e-s);if(a.comp)v*=Math.pow(1+r/100,dy/365);else ac+=x*r/100*dy/365;s=e};for(const p of o)if(p[0]>s&&p[0]<nj){seg(p[0],cur);cur=p[1]}seg(Math.max(s,nj),cur);return a.comp?v-x:ac}let r=a.rate||0,dd=d;if(T?.length){const o=[...T].sort((x,y)=>x[0]-y[0]);r=o.filter(k=>k[0]<=d).pop()?.[1]??0;dd=Math.min(d,o.at(-1)[0])}return r>0?(a.comp?q*a.price*(Math.pow(1+r/100,dd/365)-1):q*a.price*r/100*dd/365):0};
  const add=(h,a,t,q)=>{h.qty+=q;const x=accr(a,q,t);h.acc+=x;return x};
  S.tx.map((t,i)=>[t,i]).sort((a,b)=>(a[0].y-b[0].y)||(a[0].m-b[0].m)||(a[0].d-b[0].d)||a[1]-b[1]).forEach(([t])=>{
    const a=A[t.asset],h=H[t.asset];if(!h)return;const r={vq:0,basis:0,acc:0},m=!a.tithe;
    if(t.type==='واریز'){r.acc=add(h,a,t,t.qty);h.cost+=t.amount;if(m){dep+=t.amount;fl.push([JD(t.y,t.m,t.d),-t.amount])}r.vq=t.qty;r.basis=t.amount}
    else if(t.type==='سود تجمیعی'){r.acc=add(h,a,t,t.qty);r.vq=t.qty}
    else if(t.type==='برداشت'){h.real+=t.amount-take(t.asset,t.qty);if(m){wd+=t.amount;fl.push([JD(t.y,t.m,t.d),t.amount])}r.vq=-t.qty;r.basis=null}
    else if(t.type==='تبدیل'){const c=take(t.from,t.fromQty||0);if(H[t.from])H[t.from].real+=t.amount-c;r.acc=add(h,a,t,t.qty);h.cost+=t.amount;r.vq=t.qty;r.basis=t.amount;r.fq=-(t.fromQty||0)}
    rows[t.id]=r});
  const price=id=>A[id]?.price||0,row=a=>{const h=H[a.id],value=h.qty*a.price+h.acc;return {a,qty:h.qty,cost:h.cost,avg:h.qty?h.cost/h.qty:0,value,pl:value-h.cost,pp:h.cost>0?(value-h.cost)/h.cost:null,real:h.real,prem:a.bub&&a.nav>0?a.price/a.nav-1:null}};
  let V=0;const list=MA().map(a=>{const x=row(a);V+=x.value;return x}),tl=S.assets.filter(a=>a.tithe).map(row);
  const per=S.periods.find(p=>p.name===S.cur)||S.periods.at(-1),B=per?per.budget:0,D=dep-wd,cfg=S.sug||{},R=cfg.round||0,gm=cfg.minAmt||0,byId={};
  list.forEach(x=>byId[x.a.id]=x);
  list.forEach(x=>{const W=byId[x.a.basket];if(W&&W!==x){x.W=W;W.dest=x}});
  list.forEach(x=>{x.gv=x.value+(x.W?x.W.value:0);x.w=x.dest?0:(V?x.gv/V:0);x.t=x.dest?0:x.a.target;
    const cap=x.a.cap?Math.max(0,x.a.cap*(V+B)-x.gv):Infinity;x.raw=x.dest||x.prem>.1?0:Math.min(cap,Math.max(0,(V+B)*x.t-x.gv))});
  const need=x=>x.a.minMode==='unit'?x.a.price:x.a.minMode==='amt'?(x.a.minAmt||0):0,al=new Map(),live=new Set();
  list.filter(x=>!x.dest&&x.raw>0).forEach(x=>{al.set(x,0);live.add(x)});
  let rem=B;
  for(let it=0;it<5&&rem>1e-6;it++){const tot=[...live].reduce((s,x)=>s+x.raw-al.get(x),0);if(tot<=0)break;const k=Math.min(1,rem/tot);let sp=0;
    live.forEach(x=>{const a=(x.raw-al.get(x))*k;al.set(x,al.get(x)+a);sp+=a});rem-=sp;
    live.forEach(x=>{const v=al.get(x),mn=x.W?0:Math.max(need(x),gm);if(v>0&&v<mn){rem+=v;al.set(x,0);live.delete(x)}})}
  if(R>0){const en=[...al.entries()].map(([x,v])=>[x,v,Math.floor(v/R)*R]);let st=Math.floor((en.reduce((s,[,v])=>s+v,0)-en.reduce((s,[,,f])=>s+f,0))/R+1e-9);
    en.sort((a,b)=>(b[1]-b[2])-(a[1]-a[2])).forEach(([x,v,f])=>{let a=f;if(st>0&&v>0){a+=R;st--}al.set(x,a)})}
  list.forEach(x=>{x.buy=al.get(x)||0;x.stage=null;x.act=null;
    if(x.W){const W=x.W,add=x.buy,nb=W.value+add,m=x.a.minMode,nd=need(x);let cv=0,u=0;
      if(m==='unit'&&x.a.price>0){u=Math.floor(nb/x.a.price+1e-9);cv=u*x.a.price}else if(m==='amt')cv=nb>=nd?nb:0;else cv=nb;
      x.stage={basket:W.value,deposit:add,after:nb,need:nd,convert:cv,units:u};x.act=cv>0?'buy':add>0?'save':null}
    else if(x.buy>0)x.act='buy'});
  const left=Math.max(0,B-list.reduce((s,x)=>s+x.buy,0));
  const rep=S.periods.map(p=>{let inv=0,val=0;S.tx.filter(t=>t.period===p.name&&!isT(t.asset)).forEach(t=>{if(t.type==='واریز')inv+=t.amount;if(t.type==='برداشت')inv-=t.amount;const r=rows[t.id];if(r)val+=r.vq*price(t.asset)+(r.acc||0)+(r.fq||0)*price(t.from)});
    const pl=val-inv;return {p,inv,val,pl,ret:inv>0?pl/inv:null,usd:price(SEED.usdNote)?val/price(SEED.usdNote)*100:null}});
  rep.forEach((r,i)=>r.growth=i&&r.ret!=null&&rep[i-1].ret!=null?r.ret-rep[i-1].ret:null);
  return {list,tl,V,D,profit:V-D,B,per,left,rows,rep,price,xirr:xirr(fl,V,nj)};
}
