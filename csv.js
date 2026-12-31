/* CSV-Verarbeitung für Browser und lokalen Worker. */
const SalesCSV = (() => {
  function parseCSV(text,D) {
    text=text.replace(/^\uFEFF/,''); const first=text.split(/\r?\n/)[0];
    const sep=(first.match(/;/g)||[]).length>=(first.match(/,/g)||[]).length?';':',';
    let rows=[],row=[],field='',quoted=false;
    for(let i=0;i<text.length;i++){
      const ch=text[i];
      if(ch==='"'){if(quoted&&text[i+1]==='"'){field+='"';i++;}else quoted=!quoted;}
      else if(!quoted&&ch===sep){row.push(field);field='';}
      else if(!quoted&&(ch==='\n'||ch==='\r')){if(ch==='\r'&&text[i+1]==='\n')i++;row.push(field);if(row.some(x=>x.trim()))rows.push(row);row=[];field='';}
      else field+=ch;
    }
    if(quoted) throw Error('Die CSV enthält ein nicht geschlossenes Anführungszeichen.');
    row.push(field); if(row.some(x=>x.trim()))rows.push(row);
    if(rows.length<2) throw Error('Die Datei enthält keine Verkaufszeilen.');
    const normalize=s=>s.toLowerCase().trim().replace(/[^a-z0-9äöüß]/g,'');
    const headers=rows.shift().map(normalize);
    const col=(...names)=>headers.findIndex(x=>names.includes(x));
    const cols=[col('datum','date'),col('artikelnummer','artikelid','sku','id'),col('artikelname','name','artikel'),col('menge','stückzahl','stueckzahl','absatz','quantity')];
    const supplierCol=col('lieferant','supplier'), packCol=col('verpackungseinheit','gebinde','pack');
    if(cols.some(x=>x<0)) throw Error('Erwartet werden die Spalten Datum, Artikelnummer, Artikelname und Menge.');
    const items=new Map(); let min='',max='';
    rows.forEach((row,i)=>{
      let [day,id,name,qty]=cols.map(c=>(row[c]||'').trim());
      let supplier=(row[supplierCol]||'').trim(), packText=(row[packCol]||'').trim();
      supplier=D.suppliers.find(s=>s.toLocaleLowerCase('de')===supplier.toLocaleLowerCase('de'))||supplier;
      const pack=packText?Number(packText):1;
      const m=day.match(/^(\d{2})\.(\d{2})\.(\d{4})$/); if(m)day=`${m[3]}-${m[2]}-${m[1]}`;
      if(!/^\d{4}-\d{2}-\d{2}$/.test(day)||Number.isNaN(D.date(day).getTime())||D.iso(D.date(day))!==day||
        !id||!name||!/^\d+$/.test(qty)||!Number.isSafeInteger(Number(qty))||supplier.length>100||
        (packText&&(!/^\d+$/.test(packText)||!Number.isSafeInteger(pack)||pack<1))) throw Error(`Ungültige Angaben in Zeile ${i+2}.`);
      if(!items.has(id))items.set(id,{id,name,category:'Importiert',supplier,pack,packSet:!!packText,fresh:false,needsReview:true,historyMap:new Map()});
      const p=items.get(id);
      if(p.name!==name||(supplier&&p.supplier&&p.supplier!==supplier)||(packText&&p.packSet&&p.pack!==pack)) throw Error(`Widersprüchliche Artikeldaten in Zeile ${i+2}.`);
      if(supplier) p.supplier=supplier;
      if(packText) {p.pack=pack;p.packSet=true;}
      p.historyMap.set(day,(p.historyMap.get(day)||0)+Number(qty));
      if(!min||day<min)min=day; if(!max||day>max)max=day;
    });
    if(items.size>2000)throw Error('Für diese Demo sind maximal 2.000 Artikel vorgesehen.');
    return {min,max,items:[...items.values()].map(({historyMap,packSet,...p})=>({...p,history:[...historyMap].sort(([a],[b])=>a.localeCompare(b)).map(([date,qty])=>({date,qty}))}))};
  }
  return {parseCSV};
})();
if(typeof module!=='undefined'&&module.exports) module.exports=SalesCSV;
