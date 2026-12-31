/* Gemeinsame, deterministische Prüf- und Planungslogik. Es erfolgt kein Versand. */
const OrderAutomation = (() => {
  const defaults=()=>({time:'10:00',maxLine:120,maxTotal:1200,stockHours:24,salesDays:3});
  const validPolicy=p=>!!p&&/^([01]\d|2[0-3]):[0-5]\d$/.test(p.time)&&
    [p.maxLine,p.maxTotal,p.stockHours,p.salesDays].every(v=>Number.isSafeInteger(v)&&v>0)&&
    p.maxLine<=100000&&p.maxTotal<=1000000&&p.stockHours<=168&&p.salesDays<=14;
  function zurich(now=new Date()) {
    const parts=Object.fromEntries(new Intl.DateTimeFormat('sv-SE',{
      timeZone:'Europe/Zurich',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'
    }).formatToParts(now).map(p=>[p.type,p.value]));
    return {date:`${parts.year}-${parts.month}-${parts.day}`,time:`${parts.hour}:${parts.minute}`};
  }
  const distance=(D,a,b)=>Math.round((D.date(a)-D.date(b))/86400000);
  function evaluate(D,state,day,policy=defaults(),now=new Date()) {
    const problems=[], lines=[];
    if(!validPolicy(policy)) return {ok:false,problems:['Ungültige Automatikregeln.'],lines,total:0};
    if(!state.plans[day]||![2,5].includes(D.weekday(day))) return {ok:false,problems:['Kein gültiger Lieferplan vorhanden.'],lines,total:0};
    const today=zurich(now).date, days=D.weekday(day)===2?3:4;
    if(day<today) problems.push('Das Lieferdatum liegt in der Vergangenheit.');
    for(const p of state.items) {
      const r=state.plans[day].records[p.id], label=p.name;
      if(!r) {problems.push(`${label}: Planzeile fehlt.`);continue;}
      const last=p.history.filter(h=>h.date<today).at(-1)?.date;
      if(!last||distance(D,today,last)>policy.salesDays) {problems.push(`${label}: Verkaufsdaten fehlen oder sind zu alt.`);continue;}
      if(p.history.some(h=>h.date>today)) {problems.push(`${label}: Verkaufsdatei enthält Daten aus der Zukunft.`);continue;}
      if(!D.suppliers.includes(r.supplier)) {problems.push(`${label}: Lieferant ist nicht in der freigegebenen Beispielliste.`);continue;}
      const checked=Date.parse(r.checkedAt||''), age=(now.getTime()-checked)/3600000;
      if(!r.reviewed||!Number.isFinite(age)||age<0||age>policy.stockHours) {problems.push(`${label}: Aktuelle Bestands- und Mengenprüfung fehlt.`);continue;}
      if(![r.stock,r.open,r.pack].every(Number.isSafeInteger)||r.stock<0||r.open<0||r.pack<1) {problems.push(`${label}: Bestand, offene Ware oder Gebinde ungültig.`);continue;}
      const history={...p,history:p.history.filter(h=>h.date<today)};
      const row=D.row(history,r,day,days);
      if(row.low) {problems.push(`${label}: Prognosegrundlage ist zu schwach.`);continue;}
      if(r.override!==null&&r.override!==undefined&&r.override!==row.suggested) {problems.push(`${label}: Manuelle Menge weicht vom Automatikvorschlag ab.`);continue;}
      if(row.suggested>policy.maxLine) {problems.push(`${label}: Einzelmenge überschreitet das Limit.`);continue;}
      if(row.suggested>0) lines.push({id:p.id,name:p.name,supplier:r.supplier,quantity:row.suggested,pack:r.pack,demand:row.demand});
    }
    const total=lines.reduce((s,l)=>s+l.quantity,0);
    if(total>policy.maxTotal) problems.push('Die Gesamtmenge überschreitet das Limit.');
    if(!total&&!problems.length) problems.push('Kein Bestellbedarf vorhanden.');
    return {ok:problems.length===0,problems,lines,total};
  }
  function due(D,days,policy,now=new Date()) {
    if(!validPolicy(policy)) return null;
    const z=zurich(now);
    return days.find(day=>D.add(day,-1)===z.date&&z.time>=policy.time)||null;
  }
  function run(D,state,day,automation,now=new Date(),trigger='manual') {
    const prior=automation.logs.find(x=>x.day===day&&x.status==='simuliert');
    if(prior) return {duplicate:true,entry:prior};
    const result=evaluate(D,state,day,automation.policy,now);
    const entry={day,at:now.toISOString(),trigger,status:result.ok?'simuliert':'gestoppt',
      total:result.total,lines:result.ok?result.lines:[],problems:result.problems};
    automation.logs.unshift(entry); automation.logs=automation.logs.slice(0,100);
    return {duplicate:false,entry};
  }
  return {defaults,validPolicy,zurich,evaluate,due,run};
})();
if(typeof module!=='undefined'&&module.exports) module.exports=OrderAutomation;
