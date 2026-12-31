/* Deterministische Beispieldaten und reine Berechnungen für die lokale Demo. */
const DemoData = (() => {
  const suppliers=['Lichtensteiger','Schwyter','Rösslibeck','Mohn','Rohner'];
  // Die Zuordnungen dienen ausschliesslich als Beispieldaten.
  const demoSuppliers=['Rösslibeck','Schwyter','Rösslibeck','Rohner','Lichtensteiger','Rohner','Mohn','Mohn','Rohner','Lichtensteiger','Lichtensteiger','Rösslibeck'];
  const demoSupplier=id=>demoSuppliers[Number(String(id).replace(/^P/,''))-1]||'';
  const products = [
    ['P01','Hähnchen-Sandwich','Frischwaren',6,true,15],
    ['P02','Bircher-Müsli','Frischwaren',6,true,11],
    ['P03','Buttercroissant','Backwaren',8,true,19],
    ['P04','Cola 0,5 l','Getränke',6,false,23],
    ['P05','Gemüsesandwich','Frischwaren',6,true,9],
    ['P06','Mineralwasser 0,5 l','Getränke',6,false,20],
    ['P07','Apfelmuffin','Backwaren',4,true,7],
    ['P08','Müsliriegel','Snacks',12,false,13],
    ['P09','Eistee Zitrone','Getränke',6,false,17],
    ['P10','Nussmix','Snacks',8,false,8],
    ['P11','Fruchtsalat','Frischwaren',4,true,8],
    ['P12','Salzbrezel','Backwaren',6,true,12]
  ];
  const iso = d => d.toISOString().slice(0,10);
  const date = s => new Date(s+'T12:00:00Z');
  const add = (s,n) => { const d=date(s); d.setUTCDate(d.getUTCDate()+n); return iso(d); };
  const weekday = s => date(s).getUTCDay();
  const nextTuesday = s => add(s, ((2-weekday(s)+7)%7)||7);
  const format = (s,opts) => new Intl.DateTimeFormat('de-DE',{timeZone:'UTC',...opts}).format(date(s));
  const longDate = s => format(s,{day:'numeric',month:'long',year:'numeric'});
  const shortDate = s => format(s,{day:'2-digit',month:'2-digit'});
  const dayName = s => format(s,{weekday:'long'});
  const dayShort = s => format(s,{weekday:'short'}).replace('.','');
  function seeded() {
    const today=new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Zurich'});
    const last=add(today,-1), factors=[0.72,1.02,1.10,1.07,1.02,1.16,0.94];
    const items=products.map(([id,name,category,pack,fresh,base],p) => {
      const history=[];
      for(let i=0;i<70;i++){
        const day=add(last,-(69-i));
        const variation=0.86+(((i*17+p*13+(i%5)*7)%29)/100);
        const trend=0.92+0.12*i/69;
        history.push({date:day,qty:Math.max(1,Math.round(base*factors[weekday(day)]*variation*trend))});
      }
      return {id,name,category,pack,fresh,supplier:demoSupplier(id),history};
    });
    const state={version:1,mode:'demo',start:nextTuesday(last),items,plans:{}};
    ensurePlans(state);
    return state;
  }
  function ensurePlans(state) {
    if(state.mode==='demo') state.items.forEach(p=>{ if(!p.supplier) p.supplier=demoSupplier(p.id); });
    [state.start,add(state.start,3)].forEach((day,cycle) => {
      if(state.plans[day]) {
        state.items.forEach(p=>{
          const r=state.plans[day].records[p.id];
          if(r && r.supplier===undefined) r.supplier=p.supplier||'';
        });
        return;
      }
      const records=Object.create(null);
      state.items.forEach((p,i) => {
        const demo=state.mode==='demo';
        records[p.id]={
          stock:demo ? ([3,8].includes(i) && cycle===0 ? null : [10,6,8,18,5,12,4,12,9,8,3,6][i]) : null,
          open:demo? ([0,4].includes(i)?4:0) : null,
          pack:p.pack,supplier:p.supplier||'',override:null,reviewed:demo && [2,6,10,11].includes(i)
        };
      });
      state.plans[day]={records,approved:false,approvedAt:null};
    });
  }
  // Ein kleines, lokal trainiertes Regressionsmodell je Artikel.
  // Die Eingaben sind Wochentag und Zeittrend. Bei wenig Daten dient der
  // gewichtete Wochentagsmittelwert als nachvollziehbare Rückfallmethode.
  const models = new WeakMap();
  const dayDistance = (a,b) => Math.round((date(a)-date(b))/86400000);
  function fit(p) {
    if(models.has(p)) return models.get(p);
    const last=p.history.at(-1)?.date;
    if(!last || p.history.filter(h=>dayDistance(h.date,last)>=-84).length<14) { models.set(p,null); return null; }
    const size=9, matrix=Array.from({length:size},()=>Array(size+1).fill(0));
    const features=(day,offset)=>{
      const x=Array(size).fill(0); x[0]=1; x[1+weekday(day)]=1; x[8]=offset/28; return x;
    };
    for(const h of p.history) {
      const offset=dayDistance(h.date,last);
      if(offset < -84) continue;
      const x=features(h.date,offset), weight=Math.pow(0.5,-offset/28);
      for(let i=0;i<size;i++) {
        for(let j=0;j<size;j++) matrix[i][j]+=weight*x[i]*x[j];
        matrix[i][size]+=weight*x[i]*h.qty;
      }
    }
    // Regularisierung stabilisiert die Schätzung bei ungleichen Wochentagen.
    for(let i=1;i<size;i++) matrix[i][i]+=i===8?4:0.5;
    for(let i=0;i<size;i++) {
      let pivot=i;
      for(let j=i+1;j<size;j++) if(Math.abs(matrix[j][i])>Math.abs(matrix[pivot][i])) pivot=j;
      [matrix[i],matrix[pivot]]=[matrix[pivot],matrix[i]];
      const divisor=matrix[i][i];
      if(Math.abs(divisor)<1e-10) { models.set(p,null); return null; }
      for(let k=i;k<=size;k++) matrix[i][k]/=divisor;
      for(let j=0;j<size;j++) if(j!==i) {
        const factor=matrix[j][i];
        for(let k=i;k<=size;k++) matrix[j][k]-=factor*matrix[i][k];
      }
    }
    const coefficients=matrix.map(r=>r[size]);
    const model=day=>{
      const x=features(day,Math.min(14,dayDistance(day,last)));
      return Math.max(0,Math.round(x.reduce((s,v,i)=>s+v*coefficients[i],0)));
    };
    models.set(p,model); return model;
  }
  function forecast(p,day) {
    const values=p.history.filter(v=>v.date<day && weekday(v.date)===weekday(day)).slice(-4).reverse();
    if(!values.length) return {qty:0,values:[],confidence:'low'};
    const weights=[4,3,2,1]; let sum=0,weight=0;
    values.forEach((v,i)=>{sum+=v.qty*weights[i];weight+=weights[i];});
    const recent=p.history.length && dayDistance(day,p.history.at(-1).date)<=28;
    const model=values.length>=4 && recent?fit(p):null;
    return {qty:model?model(day):Math.round(sum/weight),values,confidence:model?'normal':'low'};
  }
  function row(p,r,day,days) {
    const daily=Array.from({length:days},(_,i)=>forecast(p,add(day,i)));
    const demand=daily.reduce((s,v)=>s+v.qty,0);
    const known=r.stock!==null && r.open!==null;
    const raw=known?Math.max(0,demand-r.stock-r.open):null;
    const suggested=raw===null?null:Math.ceil(raw/Math.max(1,r.pack))*Math.max(1,r.pack);
    const qty=r.override===null?suggested:r.override;
    const low=daily.some(v=>v.confidence==='low');
    const status=!known||!r.supplier?.trim()?'missing':((p.fresh||p.needsReview||low)&&!r.reviewed?'review':'ready');
    return {p,r,daily,demand,raw,suggested,qty,low,status};
  }
  function rows(state,day) {
    const days=day===state.start?3:4, plan=state.plans[day];
    return state.items.map(p=>row(p,plan.records[p.id],day,days));
  }
  function fromImport(items) {
    const last=items.flatMap(p=>p.history.map(v=>v.date)).sort().at(-1);
    const state={version:1,mode:'import',start:nextTuesday(last),items,plans:{}};
    ensurePlans(state); return state;
  }
  return {suppliers,iso,date,add,weekday,nextTuesday,format,longDate,shortDate,dayName,dayShort,seeded,ensurePlans,forecast,row,rows,fromImport};
})();
if(typeof module!=='undefined'&&module.exports) module.exports=DemoData;
