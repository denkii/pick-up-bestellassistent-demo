/* Lokaler Zeitplan für simulierte Bestellungen. Kein Versand an Lieferanten. */
const fs=require('node:fs');
const path=require('node:path');
const D=require('./data.js');
const A=require('./automation.js');
const {parseCSV}=require('./csv.js');
const root=process.env.ORDER_DEMO_DIR?path.resolve(process.env.ORDER_DEMO_DIR):path.join(__dirname,'automation-local');
const input=path.join(root,'input');
const output=path.join(root,'output');
const args=new Set(process.argv.slice(2));
const readJson=name=>JSON.parse(fs.readFileSync(path.join(input,name),'utf8').replace(/^\uFEFF/,''));
const writeNew=(file,text)=>fs.writeFileSync(file,text,{encoding:'utf8',flag:'wx'});
const csvCell=v=>'"'+String(v??'').replace(/"/g,'""')+'"';

function initDemo() {
  if(fs.existsSync(root)&&fs.readdirSync(root).length) throw Error('Der Datenordner ist bereits befüllt. Bestehende Daten bleiben unverändert.');
  fs.mkdirSync(input,{recursive:true}); fs.mkdirSync(output,{recursive:true});
  const state=D.seeded(), now=new Date(), today=A.zurich(now).date;
  const rows=[['Datum','Artikelnummer','Artikelname','Menge','Lieferant','Verpackungseinheit']];
  state.items.forEach(p=>p.history.forEach(h=>rows.push([h.date,p.id,p.name,h.qty,p.supplier,p.pack])));
  const deliveries={};
  for(let i=1;i<=14;i++) {
    const day=D.add(today,i); if(![2,5].includes(D.weekday(day))) continue;
    deliveries[day]=Object.fromEntries(state.items.map((p,j)=>[p.id,{
      supplier:p.supplier,stock:[10,6,8,18,5,12,4,12,9,8,3,6][j],open:0,pack:p.pack,
      reviewed:true,checkedAt:now.toISOString()
    }]));
  }
  writeNew(path.join(input,'sales.csv'),'\uFEFF'+rows.map(r=>r.map(csvCell).join(';')).join('\r\n'));
  writeNew(path.join(input,'inventory.json'),JSON.stringify({deliveries},null,2));
  writeNew(path.join(input,'policy.json'),JSON.stringify(A.defaults(),null,2));
  console.log('Beispieldaten angelegt. Mit node worker.cjs --test einen Probelauf starten.');
}

function processRun(test=false,now=new Date()) {
  const policy=readJson('policy.json');
  if(!A.validPolicy(policy)) throw Error('Ungültige Regeln in policy.json.');
  const today=A.zurich(now).date, tomorrow=D.add(today,1);
  const inventory=readJson('inventory.json');
  let day=test?Object.keys(inventory.deliveries||{}).filter(d=>d>=today&&[2,5].includes(D.weekday(d))).sort()[0]
    :A.due(D,[tomorrow],policy,now);
  if(!day) return 'kein Termin';
  fs.mkdirSync(output,{recursive:true});
  const stamp=test?'test-'+now.getTime():'lauf-'+today;
  const report=path.join(output,stamp+'.json');
  if(fs.existsSync(report)) return 'bereits protokolliert';
  const sales=parseCSV(fs.readFileSync(path.join(input,'sales.csv'),'utf8'),D);
  const records=Object.create(null), supplied=inventory.deliveries?.[day]||{};
  for(const p of sales.items) records[p.id]=supplied[p.id]||{
    supplier:p.supplier,stock:null,open:null,pack:p.pack,reviewed:false,checkedAt:null
  };
  const state={items:sales.items,plans:{[day]:{records}}};
  const automation={policy,logs:[]};
  const result=A.run(D,state,day,automation,now,test?'test':'zeitplan').entry;
  if(result.status==='simuliert') {
    const rows=[['Status','Lieferdatum','Lieferant','Artikelnummer','Artikelname','Bedarf','Gebinde','Menge'],
      ...result.lines.map(x=>['SIMULATION',day,x.supplier,x.id,x.name,x.demand,x.pack,x.quantity])];
    const file=path.join(output,stamp+'.csv');
    if(!fs.existsSync(file)) writeNew(file,'\uFEFF'+rows.map(r=>r.map(csvCell).join(';')).join('\r\n'));
  }
  writeNew(report,JSON.stringify({mode:'simulation',...result},null,2));
  return result.status;
}

try {
  if(args.has('--init-demo')) initDemo();
  else if(args.has('--test')||args.has('--once')) console.log(processRun(args.has('--test')));
  else {
    const tick=()=>{try {const result=processRun();if(result!=='kein Termin'&&result!=='bereits protokolliert') console.log(new Date().toISOString(),result);}
      catch(error){console.error('Lauf nicht möglich:',error.message);}};
    tick(); setInterval(tick,60000);
    console.log('Lokaler Simulations-Zeitplan läuft. Beenden mit Strg+C.');
  }
} catch(error) {console.error(error.message);process.exitCode=1;}
