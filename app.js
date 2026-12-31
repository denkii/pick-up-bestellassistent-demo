(() => {
  'use strict';
  const D=DemoData, KEY='pickup-order-demo-v1';
  const $=s=>document.querySelector(s);
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const n=v=>new Intl.NumberFormat('de-DE').format(v);
  const paths={
    grid:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    chart:'<path d="M3 19h18M5 15l5-5 4 3 6-8"/><path d="M16 5h4v4"/>',
    list:'<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h4"/>',
    upload:'<path d="M12 16V4m-5 5 5-5 5 5M4 16v4h16v-4"/>',
    database:'<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v7c0 4 16 4 16 0V5M4 12v6c0 4 16 4 16 0v-6"/>',
    check:'<path d="m5 12 4 4L19 6"/>',
    alert:'<path d="M12 3 2.7 20h18.6L12 3Z"/><path d="M12 9v4m0 3v.1"/>',
    clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18"/>',
    box:'<path d="m12 3 9 4.5v9L12 21l-9-4.5v-9L12 3Zm-9 4.5 9 4.5 9-4.5M12 12v9M7.5 5.3l9 4.5"/>',
    play:'<path d="m8 5 11 7-11 7V5Z"/>',
    right:'<path d="m9 18 6-6-6-6"/>',
    arrow:'<path d="M4 12h16m-6-6 6 6-6 6"/>',
    download:'<path d="M12 4v12m-5-5 5 5 5-5M4 17v3h16v-3"/>',
    search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
    coffee:'<path d="M4 8h13v6a6 6 0 0 1-6 6h-1a6 6 0 0 1-6-6V8Zm13 1h2a3 3 0 0 1 0 6h-2M7 3v2m5-2v2"/>',
    bottle:'<path d="M9 3h6v4l2 3v10a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V10l2-3V3Zm0 3h6M7 13h10"/>',
    bread:'<path d="M3 13c0-5 4-9 9-9s9 4 9 9v4c0 2-2 3-4 3H7c-2 0-4-1-4-3v-4Zm5-5 2 3m3-5 2 3"/>',
    leaf:'<path d="M20 4C10 4 4 8 4 15a5 5 0 0 0 5 5c7 0 11-7 11-16ZM4 21c3-5 7-9 13-13"/>',
    help:'<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.7 2.7 0 1 1 4.5 2c-1.2 1-2 1.4-2 3m0 3v.1"/>',
    menu:'<path d="M3 6h18M3 12h18M3 18h18"/>',
    close:'<path d="m6 6 12 12M18 6 6 18"/>',
    edit:'<path d="m4 16 12-12 4 4L8 20H4v-4Zm10-10 4 4"/>',
    refresh:'<path d="M20 8a8 8 0 0 0-14-2L3 9m0-5v5h5m-4 7a8 8 0 0 0 14 2l3-3m0 5v-5h-5"/>',
    spark:'<path d="m12 2 2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5L12 2Z"/>',
    file:'<path d="M6 3h8l5 5v13H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm8 0v6h5M8 13h7m-7 4h7"/>',
    lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>'
  };
  const icon=(name,size='')=>`<svg class="icon ${size}" viewBox="0 0 24 24" aria-hidden="true">${paths[name]||paths.file}</svg>`;
  const routes={overview:['Übersicht','grid'],forecast:['Prognosen','chart'],orders:['Bestelllisten','list'],import:['Datenimport','upload'],help:['Demo & Hilfe','help']};
  let state;
  try { state=JSON.parse(localStorage.getItem(KEY)); if(!state||state.version!==1||!state.items?.length||!state.plans) state=null; } catch { state=null; }
  if(!state) state=D.seeded();
  D.ensurePlans(state);
  let route=routes[location.hash.slice(1)]?location.hash.slice(1):'overview';
  let cycle=0, chartMode='week', orderFilter='all', supplierFilter='all', query='', forecastId=state.items[0].id;
  let tour=-1, modalKind='', pendingImport=null, editingId=null, lastFocus=null;
  const main=$('#main'), backdrop=$('#modalBackdrop'), modalContent=$('#modalContent');
  const dates=()=>[state.start,D.add(state.start,3)];
  const activeDate=()=>dates()[cycle];
  const plan=()=>state.plans[activeDate()];
  const rows=()=>D.rows(state,activeDate());
  const pending=()=>rows().filter(r=>r.status!=='ready');
  const persist=()=>{try{localStorage.setItem(KEY,JSON.stringify(state));}catch{toast('Änderungen bleiben nur in diesem Fenster gespeichert.');}};
  const catIcon=c=>c==='Getränke'?['bottle','drink']:c==='Backwaren'?['bread','bakery']:c==='Snacks'?['coffee','snack']:['leaf',''];
  const statusBadge=r=>r.status==='missing'?`<span class="badge missing">${icon('alert','sm')} Angaben fehlen</span>`:r.status==='review'?`<span class="badge review">${icon('clock','sm')} Prüfung offen</span>`:`<span class="badge ready">${icon('check','sm')} Bereit</span>`;
  const button=(label,action,ico='',cls='button-ghost',extra='')=>`<button class="button ${cls}" data-action="${action}" ${extra}>${ico?icon(ico,'sm'):''}${label}</button>`;
  const routeButton=(label,to,ico='arrow',cls='button-ghost')=>button(label,'navigate',ico,cls,`data-route="${to}"`);
  const heading=(title,sub,actions='')=>`<div class="page-heading"><div><h1>${title}</h1><p>${sub}</p></div>${actions}</div>`;
  function toast(message) {
    const el=document.createElement('div'); el.className='toast'; el.innerHTML=icon('check','sm')+`<span>${esc(message)}</span>`;
    $('#toasts').append(el); setTimeout(()=>el.remove(),3600);
  }
  function nav() {
    $('#mainNav').innerHTML=Object.entries(routes).filter(([k])=>k!=='help').map(([k,[label,ic]])=>
      `<button class="nav-item ${route===k?'active':''}" data-action="navigate" data-route="${k}" ${route===k?'aria-current="page"':''}>${icon(ic)}<span>${label}</span>${k==='orders'?'<span class="nav-count">2</span>':''}</button>`).join('');
    $('#helpNav').className='side-help '+(route==='help'?'active':'');
    $('#helpNav').innerHTML=icon('help','sm')+'Demo & Hilfe';
    $('#crumb').textContent=routes[route][0];
  }
  function navigate(to) {
    if(!routes[to]) return;
    route=to; closeMenu();
    if(location.hash.slice(1)!==to) location.hash=to;
    render(); window.scrollTo({top:0,behavior:'auto'});
  }
  function selectCycle(i) { cycle=Number(i)===1?1:0; query=''; orderFilter='all'; supplierFilter='all'; render(); }
  function summary() {
    const list=rows(); return {list,units:list.reduce((s,r)=>s+(r.qty??0),0),issues:list.filter(r=>r.status!=='ready').length};
  }
  function heroPattern() {
    return `<svg class="hero-pattern" viewBox="0 0 520 180" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">
      <g fill="none" stroke="#b7d67d" stroke-width="1.2">${Array.from({length:13},(_,i)=>`<path d="M${70+i*12} 200 C${100+i*11} ${100-i*5}, ${260+i*9} ${230-i*7}, 550 ${22+i*9}"/>`).join('')}</g></svg>`;
  }
  function hero() {
    const day=activeDate(), approved=plan().approved;
    return `<section class="hero" aria-label="Ausgewählte Lieferung">${heroPattern()}
      <div class="hero-copy"><div class="hero-kicker"><span class="live-dot"></span>Konzeptdemo · ${approved?'Liste freigegeben':'Bestelllauf zur Prüfung'}</div>
      <h2>${D.dayName(day)} · ${D.shortDate(day)}</h2><p>Lieferfenster bis ${cycle===0?'Freitag':'Dienstag'} · ${cycle===0?'3':'4'} Tage</p>
      ${button(approved?'Bestellliste ansehen':'Bestellliste öffnen','navigate','arrow','button-primary','data-route="orders"')}</div>
      <div class="hero-visual" aria-hidden="true"><div class="hero-visual-label">Planungsablauf</div><div class="hero-flow">
        <div class="hero-node"><span>${icon('database')}</span>TCPOS</div><i class="hero-connector"></i>
        <div class="hero-node"><span>${icon('chart')}</span>KI-Prognose</div><i class="hero-connector"></i>
        <div class="hero-node"><span>${icon('check')}</span>Freigabe</div>
      </div></div></section>`;
  }
  function metric(label,value,unit,note,ic,warning=false) {
    return `<div class="metric"><div><div class="metric-label">${label}</div><div class="metric-value">${value} <small>${unit}</small></div><div class="metric-note">${note}</div></div><span class="metric-icon ${warning?'warning':''}">${icon(ic,'lg')}</span></div>`;
  }
  function chartData() {
    return Array.from({length:7},(_,i)=>{
      const day=D.add(activeDate(),i);
      return {day,qty:state.items.reduce((s,p)=>s+D.forecast(p,day).qty,0),inside:i<(cycle===0?3:4)};
    });
  }
  function chart() {
    const data=chartData().slice(0,chartMode==='window'?(cycle===0?3:4):7);
    const max=Math.max(4,Math.ceil(Math.max(...data.map(x=>x.qty))/20)*20);
    return `<div class="chart" role="img" aria-label="Prognostizierter Bedarf: ${esc(data.map(x=>D.dayName(x.day)+' '+x.qty).join(', '))}">
      <div class="chart-y" aria-hidden="true">${[1,.75,.5,.25,0].map(v=>`<span>${n(max*v)}</span>`).join('')}</div>
      <div class="chart-body"><div class="chart-plot"><div class="chart-bars">
      ${data.map(x=>`<div class="chart-column"><button class="chart-bar ${x.inside?'in-window':''}" data-action="chart-day" data-date="${x.day}" style="height:${x.qty/max*100}%" aria-label="${D.dayName(x.day)}: ${x.qty} Stück"><span>${n(x.qty)} Stück</span></button></div>`).join('')}
      </div></div><div class="chart-labels" aria-hidden="true">${data.map(x=>`<span>${D.dayShort(x.day)}</span>`).join('')}</div></div></div>
      <div class="chart-legend"><span class="legend-item"><i class="legend-dot"></i> Lieferfenster</span>
      ${chartMode==='week'?'<span class="legend-item"><i class="legend-dot future"></i> Folgetage</span>':''}</div>`;
  }
  function deliveryOptions() {
    return `<div class="delivery-list">${dates().map((day,i)=>{
      const p=state.plans[day]; return `<button class="delivery-option ${cycle===i?'active':''}" data-action="cycle" data-cycle="${i}" aria-pressed="${cycle===i}">
        <span class="date-tile"><strong>${D.date(day).getUTCDate()}</strong><small>${D.format(day,{month:'short'}).replace('.','')}</small></span>
        <span class="delivery-copy"><strong>${D.dayName(day)}</strong><small>${p.approved?'Freigegeben':'Zur Prüfung'}</small></span>${icon('right','sm')}</button>`;
    }).join('')}</div>`;
  }
  function productCell(p) {
    const [ic,cls]=catIcon(p.category);
    return `<div class="product-cell"><span class="category-icon ${cls}">${icon(ic,'sm')}</span><span><strong>${esc(p.name)}</strong><small>${esc(p.id)} · ${esc(p.category)}</small></span></div>`;
  }
  function tableHtml(list,preview=false) {
    if(!list.length) return '<div class="empty">Keine passenden Artikel gefunden.</div>';
    return `<div class="table-wrap"><table><thead><tr><th>Artikel</th><th>Lieferant</th><th>Bedarf</th><th>Bestand</th><th>Vorschlag</th><th>Status</th><th><span class="sr-only">Aktion</span></th></tr></thead>
      <tbody>${list.map(r=>`<tr><td>${productCell(r.p)}</td><td class="supplier-cell">${esc(r.r.supplier||'Offen')}</td><td class="num">${n(r.demand)}</td>
        <td class="num ${r.r.stock===null?'muted':''}">${r.r.stock===null?'Offen':n(r.r.stock)}</td>
        <td class="num strong">${r.qty===null?'–':n(r.qty)}${r.qty===null?'':' <small>Stk.</small>'}</td>
        <td>${statusBadge(r)}</td><td><button class="icon-button" data-action="edit" data-id="${esc(r.p.id)}" aria-label="${esc(r.p.name)} ansehen">${icon(plan().approved?'right':'edit','sm')}</button></td></tr>`).join('')}</tbody></table></div>`;
  }
  function overview() {
    const s=summary();
    return heading('Bestellübersicht','Einkaufsplanung für den pick up MINIMARKET · Kantonsspital St.Gallen',`<span class="badge">${icon('calendar','sm')} ${state.mode==='demo'?'Demo-Woche':'Importierte Daten'}</span>`)+hero()+
      `<div class="metrics">${metric('Artikel im Plan',n(s.list.length),'Artikel','Für diese Lieferung','box')}
      ${metric('Bestellvorschlag',n(s.units),'Stück','Summe bekannter Mengen','list')}
      ${metric('Offene Prüfungen',n(s.issues),'Artikel',s.issues?'Vor Freigabe prüfen':'Alle Angaben geprüft','alert',s.issues>0)}</div>
      <div class="dashboard-grid"><section class="card"><div class="card-head"><div><h2>Bedarfsverlauf</h2><p class="section-sub">Prognostizierte Stückzahl pro Tag</p></div>
        <div class="segmented"><button data-action="chart-mode" data-mode="window" class="${chartMode==='window'?'active':''}">Fenster</button><button data-action="chart-mode" data-mode="week" class="${chartMode==='week'?'active':''}">7 Tage</button></div></div>${chart()}</section>
      <section class="card"><div class="card-head"><div><h2>Lieferplan</h2><p class="section-sub">Lieferung auswählen</p></div>${icon('calendar')}</div>${deliveryOptions()}</section></div>
      <section class="card spaced"><div class="section-head"><div><h2>Lieferanten</h2><p class="section-sub">Artikel im ausgewählten Bestelllauf${state.mode==='demo'?' · Zuordnung beispielhaft':''}</p></div></div>
      <div class="supplier-chips">${[...new Set(s.list.map(r=>r.r.supplier||''))].sort((a,b)=>a.localeCompare(b,'de')).map(v=>
        `<button class="supplier-chip" data-action="supplier-orders" data-supplier="${esc(v)}"><strong>${esc(v||'Ohne Lieferant')}</strong><span>${s.list.filter(r=>(r.r.supplier||'')===v).length} Artikel</span>${icon('right','sm')}</button>`).join('')}</div></section>
      <section class="card table-card"><div class="section-head"><div><h2>Bestellvorschau</h2><p class="section-sub">Ausgewählte Artikel · ${D.dayName(activeDate())}</p></div>
        ${routeButton('Alle Artikel','orders','arrow')}</div>${tableHtml(s.list.slice(0,5),true)}
        <div class="table-footer"><span>5 von ${n(s.list.length)} Artikeln</span><span>Prognose in Stück</span></div></section>`;
  }
  function orders() {
    const s=summary();
    return heading('Bestelllisten','Vorschläge prüfen, nach Lieferant filtern und als CSV exportieren.',
      `<div class="export-actions">${button(plan().approved?'CSV exportieren':'Entwurf exportieren','export','download','button-ghost')}
      ${supplierFilter!=='all'&&supplierFilter?button('Lieferant exportieren','export-supplier','download','button-ghost'):''}</div>`)+
      `<div class="toolbar"><div class="segmented">${dates().map((d,i)=>`<button class="${cycle===i?'active':''}" data-action="cycle" data-cycle="${i}">${D.dayName(d)} · ${D.shortDate(d)}</button>`).join('')}</div>
       ${plan().approved?button('Bearbeitung öffnen','reopen','edit','button-ghost'):button('Liste freigeben','approve','check','button-primary')}</div>
      <div class="notice ${s.issues&&!plan().approved?'warn':''}">${icon(plan().approved?'check':s.issues?'alert':'check')}
      <div><strong>${plan().approved?'Liste freigegeben':s.issues?n(s.issues)+' Artikel benötigen eine Prüfung':'Liste ist bereit zur Freigabe'}</strong>
      <p>${plan().approved?'Die freigegebene Liste kann als CSV exportiert werden. Es wurde nichts an einen Lieferanten gesendet.':s.issues?'Lieferanten, Bestände und Haltbarkeit prüfen. Fehlende Angaben lassen sich beim Artikel ergänzen.':'Alle erforderlichen Angaben sind vorhanden. Die Liste kann jetzt lokal freigegeben werden.'}</p></div></div>
      <section class="card table-card spaced"><div class="section-head"><div><h2>Artikel für ${D.dayName(activeDate())}</h2><p class="section-sub">${n(s.list.length)} Artikel · ${n(s.units)} vorgeschlagene Stück</p></div></div>
      <div class="toolbar table-tools"><label class="search">${icon('search','sm')}<span class="sr-only">Artikel suchen</span><input id="orderSearch" placeholder="Artikel suchen" value="${esc(query)}"></label>
      <label class="inline-select"><span class="sr-only">Lieferant filtern</span><select id="supplierFilter"><option value="all">Alle Lieferanten</option>
      ${[...new Set(s.list.map(r=>r.r.supplier||''))].sort((a,b)=>a.localeCompare(b,'de')).map(v=>`<option value="${esc(v)}" ${supplierFilter===v?'selected':''}>${esc(v||'Ohne Lieferant')}</option>`).join('')}</select></label>
      <label class="inline-select"><span class="sr-only">Status filtern</span><select id="statusFilter">${[['all','Alle Status'],['missing','Angaben fehlen'],['review','Prüfung offen'],['ready','Bereit']].map(([v,l])=>`<option value="${v}" ${orderFilter===v?'selected':''}>${l}</option>`).join('')}</select></label></div>
      <div id="orderTable">${filteredTable()}</div></section>`;
  }
  function filteredTable() {
    const list=rows().filter(r=>(orderFilter==='all'||r.status===orderFilter)&&(supplierFilter==='all'||(r.r.supplier||'')===supplierFilter)&&
      (r.p.name+' '+r.p.id+' '+r.p.category).toLocaleLowerCase('de').includes(query.toLocaleLowerCase('de')));
    return tableHtml(list);
  }
  function forecastView() {
    const p=state.items.find(x=>x.id===forecastId)||state.items[0]; forecastId=p.id;
    const f=D.forecast(p,activeDate()), hist=[...f.values].reverse();
    const max=Math.max(1,...hist.map(x=>x.qty))*1.2;
    return heading('Prognosen','Nachfrage pro Artikel und Wochentag nachvollziehen.')+
      `<div class="two-col"><section class="card stack"><div><div class="eyebrow">Artikelanalyse</div><h2 class="spaced-sm">Historischer Absatz</h2></div>
      <label class="field">Artikel<select id="forecastProduct">${state.items.map(x=>`<option value="${esc(x.id)}" ${p.id===x.id?'selected':''}>${esc(x.name)}</option>`).join('')}</select></label>
      <p class="muted">Vergleich für ${D.dayName(activeDate())}, ${D.shortDate(activeDate())}</p>
      <div><div class="history-chart">${hist.length?hist.map(v=>`<div class="history-column" style="height:${v.qty/max*100}%"><b>${v.qty}</b></div>`).join(''):'<span class="muted">Keine passenden Vergleichstage</span>'}</div>
      <div class="history-labels">${hist.map(v=>`<span>${D.shortDate(v.date)}</span>`).join('')}</div></div>
      <div class="formula"><strong>Prognose · ${n(f.qty)} Stück</strong><br>${f.confidence==='normal'?'Das lokal trainierte Regressionsmodell berücksichtigt Wochentag und Zeittrend. Neuere Verkäufe zählen stärker. Die Balken zeigen die letzten vier gleichen Wochentage.':'Bei wenigen oder älteren Vergleichsdaten wird der gewichtete Wochentagsmittelwert verwendet.'}</div>
      <p class="muted">Das Modell verwendet bis zu 84 Tage Verkaufshistorie. Aktionen, Feiertage und ausverkaufte Artikel werden noch nicht gesondert berücksichtigt.</p></section>
      <section class="card stack"><div><div class="eyebrow">Lieferfenster</div><h2 class="spaced-sm">${D.dayName(activeDate())}</h2></div>
      <div class="segmented">${dates().map((d,i)=>`<button data-action="cycle" data-cycle="${i}" class="${cycle===i?'active':''}">${D.dayName(d)}</button>`).join('')}</div>
      ${Array.from({length:cycle===0?3:4},(_,i)=>{const day=D.add(activeDate(),i),v=D.forecast(p,day);return `<div class="line-item"><span>${D.dayName(day)} · ${D.shortDate(day)}</span><strong>${v.qty} Stück</strong></div>`;}).join('')}
      <div class="notice ${f.confidence==='low'?'warn':''}">${icon('spark','sm')}<span>${f.confidence==='low'?'Wenig oder ältere Vergleichsdaten. Bitte manuell prüfen.':'Lokales Modell aktiv. Aktionen und Ausverkäufe können die Nachfrage verändern.'}</span></div>
      ${routeButton('Zur Bestellliste','orders','arrow','button-primary')}</section></div>`;
  }
  function importView() {
    return heading('Datenimport','TCPOS-Verkaufsdaten für die lokale Prognose bereitstellen.',
      `<a class="button button-ghost" href="testdaten-tcpos.csv" download>${icon('download','sm')} Test-CSV herunterladen</a>`)+
      `<div class="two-col"><section class="card stack"><div><div class="eyebrow">CSV-Datei</div><h2 class="spaced-sm">Verkäufe importieren</h2></div>
      <div class="dropzone" id="dropzone"><span class="metric-icon">${icon('upload','lg')}</span><strong>CSV-Datei ablegen</strong>
      <p class="muted">Oder eine Datei auf dem Gerät auswählen.</p>${button('Datei auswählen','choose-file','file','button-primary')}</div>
      <p class="muted">Der Import ersetzt die lokalen Demo-Daten erst nach einer Vorschau und Bestätigung.</p></section>
      <section class="card stack"><div><div class="eyebrow">Format</div><h2 class="spaced-sm">Erwartete Spalten</h2></div>
      <div class="code-sample">Datum;Artikelnummer;Artikelname;Menge;Lieferant;Verpackungseinheit<br>2027-01-05;P01;Hähnchen-Sandwich;14;Rösslibeck;6</div>
      <ul class="steps-list"><li><span class="step-number">1</span><div><strong>Datum</strong><p>Jahr-Monat-Tag oder Tag.Monat.Jahr.</p></div></li>
      <li><span class="step-number">2</span><div><strong>Artikelnummer und Name</strong><p>Eine eindeutige Nummer je Artikel.</p></div></li>
      <li><span class="step-number">3</span><div><strong>Menge</strong><p>Verkaufte Stück als ganze Zahl ab null.</p></div></li>
      <li><span class="step-number">4</span><div><strong>Optionale Angaben</strong><p>Lieferant und Verpackungseinheit können ergänzt werden. Fehlende Werte werden bei der Artikelprüfung erfasst.</p></div></li></ul></section></div>
      <section class="card spaced"><h2>Aktueller Datenstand</h2><p class="section-sub">${state.mode==='demo'?'Deterministische Beispieldaten':'Lokal importierte CSV'} · ${n(state.items.length)} Artikel · ${n(state.items.reduce((s,p)=>s+p.history.length,0))} Tageswerte</p></section>`;
  }
  function helpView() {
    return heading('Demo & Hilfe','Informationen zur Vorführung und zum lokalen Betrieb.')+
      `<div class="two-col"><section class="card stack"><h2>Geführte Vorführung</h2><p class="muted">Die Tour führt durch Übersicht, Prognose, Bestellliste und Import. Alle Änderungen bleiben in diesem Browser.</p>
      ${button('Vorführung starten','start-tour','play','button-primary')}
      <hr><h2>Demo zurücksetzen</h2><p class="muted">Stellt die ursprünglichen Beispieldaten wieder her und entfernt lokale Änderungen und Importe.</p>
      ${button('Beispieldaten zurücksetzen','reset','refresh','button-ghost')}</section>
      <section class="card stack"><h2>Technischer Aufbau</h2>
      <ul class="steps-list"><li><span class="step-number">1</span><div><strong>Import</strong><p>CSV aus TCPOS wird im Browser eingelesen.</p></div></li>
      <li><span class="step-number">2</span><div><strong>Prognose</strong><p>Ein lokales Regressionsmodell lernt Wochentage und Zeittrend aus den Verkäufen.</p></div></li>
      <li><span class="step-number">3</span><div><strong>Bestellplanung</strong><p>Bestand, offene Ware und Verpackungseinheiten bestimmen den Vorschlag.</p></div></li>
      <li><span class="step-number">4</span><div><strong>Freigabe und Export</strong><p>Das Team prüft die Liste und exportiert sie als CSV.</p></div></li></ul></section></div>
      <div class="notice spaced">${icon('help')}<div><strong>Konzeptdemo</strong><p>Keine Live-Verbindung zu TCPOS oder migrolino. Es werden keine Bestellungen versendet. Die Beispielansicht verwendet HOCH-Elemente zur Präsentation und ist keine freigegebene Spitalanwendung. Das Logo stammt von der <a href="https://www.h-och.ch/ueber-uns/standorte/stgallen/" target="_blank" rel="noopener">Website von HOCH Health Ostschweiz</a>.</p></div></div>`;
  }
  function render() {
    nav(); main.innerHTML=({overview,forecast:forecastView,orders,import:importView,help:helpView}[route])();
    const dz=$('#dropzone');
    if(dz) {
      ['dragenter','dragover'].forEach(e=>dz.addEventListener(e,ev=>{ev.preventDefault();dz.classList.add('dragging');}));
      ['dragleave','drop'].forEach(e=>dz.addEventListener(e,ev=>{ev.preventDefault();dz.classList.remove('dragging');}));
      dz.addEventListener('drop',ev=>{if(ev.dataTransfer.files[0]) readFile(ev.dataTransfer.files[0]);});
    }
    renderTour();
  }
  function openModal(kind,title,body,footer='') {
    if(backdrop.hidden) lastFocus=document.activeElement;
    modalKind=kind;
    modalContent.innerHTML=`<div class="modal-header"><div><div class="eyebrow">Bestellassistent</div><h2 id="modalTitle">${title}</h2></div>
      <button class="icon-button" data-action="close-modal" aria-label="Dialog schließen">${icon('close','sm')}</button></div>
      <div class="modal-body">${body}</div>${footer?`<div class="modal-footer">${footer}</div>`:''}`;
    backdrop.hidden=false; document.body.style.overflow='hidden';
    requestAnimationFrame(()=>modalContent.querySelector('input:not([disabled]),button')?.focus());
  }
  function closeModal() {
    backdrop.hidden=true; document.body.style.overflow=''; modalKind=''; editingId=null;
    if(lastFocus?.isConnected) lastFocus.focus(); else main.focus();
    lastFocus=null;
  }
  function editItem(id) {
    const r=rows().find(x=>x.p.id===id); if(!r) return;
    editingId=id; const locked=plan().approved, a=r.r;
    const value=v=>v===null?'':String(v);
    const disabled=locked?'disabled':'';
    const body=`<div class="product-summary">${productCell(r.p)}<span class="badge">${D.dayName(activeDate())}</span></div>
      <div class="preview-box"><div class="metric-label">Prognostizierter Bedarf</div><strong>${n(r.demand)} Stück</strong>
      <div class="muted">${r.daily.map((v,i)=>D.dayShort(D.add(activeDate(),i))+' '+v.qty).join(' · ')}</div></div>
      <form id="itemForm"><div class="form-grid">
        <label class="field">Lieferant<input name="supplier" list="supplierNames" maxlength="100" value="${esc(a.supplier||'')}" placeholder="Lieferant wählen" ${disabled} required></label>
        <datalist id="supplierNames">${D.suppliers.map(s=>`<option value="${esc(s)}"></option>`).join('')}</datalist>
        <label class="field">Bestand bei Lieferung<input name="stock" type="number" min="0" step="1" value="${value(a.stock)}" placeholder="Unbekannt" ${disabled} required></label>
        <label class="field">Offene Ware<input name="open" type="number" min="0" step="1" value="${value(a.open)}" placeholder="Unbekannt" ${disabled} required></label>
        <label class="field">Verpackungseinheit<input name="pack" type="number" min="1" step="1" value="${a.pack}" ${disabled} required></label>
        <label class="field">Eigene Bestellmenge<input name="override" type="number" min="0" step="1" value="${value(a.override)}" placeholder="Automatisch" ${disabled}></label>
      </div><div class="preview-box spaced" id="livePreview"></div>
      <label class="check-label spaced"><input name="reviewed" type="checkbox" ${a.reviewed?'checked':''} ${disabled}> Bestand, Haltbarkeit und Bestellmenge geprüft</label></form>`;
    const footer=locked?button('Schließen','close-modal','','button-dark'):
      button('Abbrechen','close-modal')+`<button class="button button-primary" type="submit" form="itemForm">${icon('check','sm')} Übernehmen</button>`;
    openModal('edit',esc(r.p.name),body,footer); updatePreview();
  }
  function updatePreview() {
    const form=$('#itemForm'); if(!form||!editingId) return;
    const r=rows().find(x=>x.p.id===editingId); if(!r) return;
    const parse=k=>form.elements[k].value===''?null:Number(form.elements[k].value);
    const stock=parse('stock'),open=parse('open'),pack=parse('pack'),override=parse('override');
    const el=$('#livePreview'); if(!el) return;
    if(stock===null||open===null||!pack||[stock,open,pack,override].some(v=>v!==null&&(!Number.isInteger(v)||v<0))) {
      el.innerHTML='<strong>Angaben ergänzen</strong><div>Bestand und offene Ware werden für den Vorschlag benötigt.</div>'; return;
    }
    const raw=Math.max(0,r.demand-stock-open),suggested=Math.ceil(raw/pack)*pack;
    el.innerHTML=`<div class="metric-label">Berechneter Vorschlag</div><strong>${n(suggested)} Stück</strong>
      <div>${n(r.demand)} Bedarf − ${n(stock)} Bestand − ${n(open)} offen = ${n(raw)} vor Rundung</div>
      ${override!==null?`<div>Eigene Menge · <b>${n(override)} Stück</b></div>`:''}
      ${override!==null&&override%pack!==0?'<div class="muted">Eigene Menge ist kein volles Gebinde. Bitte prüfen.</div>':''}`;
  }
  function saveItem(form) {
    if(plan().approved||!editingId||!form.reportValidity()) return;
    const f=new FormData(form), get=k=>f.get(k)===''?null:Number(f.get(k));
    const rec={supplier:String(f.get('supplier')||'').trim(),stock:get('stock'),open:get('open'),pack:get('pack'),override:get('override'),reviewed:f.has('reviewed')};
    if(!rec.supplier||[rec.stock,rec.open,rec.pack,rec.override].some(v=>v!==null&&(!Number.isSafeInteger(v)||v<0))||rec.pack<1) return;
    plan().records[editingId]=rec; supplierFilter='all'; persist(); closeModal(); render(); toast('Artikel wurde aktualisiert.');
  }
  function approveModal() {
    const list=pending();
    if(list.length) {
      openModal('approve','Prüfung vor Freigabe',`<div class="notice warn">${icon('alert')}<div><strong>${n(list.length)} Artikel offen</strong>
        <p>Fehlende Angaben und Frischware müssen vor der Freigabe geprüft werden.</p></div></div>
        <div class="pending-list">${list.slice(0,5).map(r=>`<div class="line-item"><span>${esc(r.p.name)}</span>${statusBadge(r)}</div>`).join('')}
        ${list.length>5?`<p class="muted">Und ${list.length-5} weitere Artikel.</p>`:''}</div>
        ${state.mode==='demo'?'<p class="muted">Für die Vorführung kann die Prüfung mit Beispielwerten simuliert werden.</p>':''}`,
        (state.mode==='demo'?button('Beispielprüfung simulieren','simulate-review','spark','button-ghost'):'')+
        button('Nächsten Artikel prüfen','edit','edit','button-primary',`data-id="${esc(list[0].p.id)}"`));
    } else {
      const s=summary();
      openModal('confirm-approve','Bestellliste freigeben',`<div class="preview-box"><strong>${D.dayName(activeDate())} · ${D.shortDate(activeDate())}</strong>
        <div>${n(s.list.length)} Artikel · ${n(s.units)} Stück</div></div>
        <p>Die Liste wird lokal als freigegeben markiert. Ihr könnt sie danach als CSV exportieren und im bestehenden Bestellprozess erfassen.</p>`,
        button('Abbrechen','close-modal')+button('Freigabe bestätigen','confirm-approve','check','button-primary'));
    }
  }
  function simpleConfirm(kind,title,text,action,label) {
    openModal(kind,title,`<p>${text}</p>`,button('Abbrechen','close-modal')+button(label,action,'check','button-primary'));
  }
  function dayModal(day) {
    const entries=state.items.map(p=>({p,qty:D.forecast(p,day).qty})).sort((a,b)=>b.qty-a.qty);
    openModal('day',D.dayName(day)+' · '+D.shortDate(day),`<div class="preview-box"><div class="metric-label">Prognostizierter Tagesbedarf</div>
      <strong>${n(entries.reduce((s,x)=>s+x.qty,0))} Stück</strong></div>
      <div class="pending-list">${entries.slice(0,6).map(x=>`<div class="line-item"><span>${esc(x.p.name)}</span><strong>${n(x.qty)} Stk.</strong></div>`).join('')}</div>
      <p class="muted">Die sechs Artikel mit dem höchsten prognostizierten Bedarf.</p>`,button('Schließen','close-modal','','button-dark'));
  }
  function download(name,text) {
    const url=URL.createObjectURL(new Blob(['\ufeff',text],{type:'text/csv;charset=utf-8'}));
    const a=document.createElement('a'); a.href=url; a.download=name; document.body.append(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  const csvCell=v=>'"'+String(v??'').replace(/"/g,'""')+'"';
  function exportPlan(onlySupplier=false) {
    const list=rows().filter(r=>!onlySupplier||r.r.supplier===supplierFilter), header=['Lieferdatum','Lieferant','Artikelnummer','Artikelname','Bedarf','Bestand','Offene Ware','Verpackungseinheit','Bestellmenge','Status'];
    const out=[header,...list.map(r=>[activeDate(),r.r.supplier,r.p.id,r.p.name,r.demand,r.r.stock,r.r.open,r.r.pack,r.qty,
      plan().approved?'Freigegeben':({missing:'Angaben fehlen',review:'Prüfung offen',ready:'Bereit'})[r.status]])];
    const suffix=onlySupplier?'_'+supplierFilter.replace(/[^\p{L}\p{N}-]/gu,'_'):'';
    download(`Bestellliste_${activeDate()}${suffix}_${plan().approved?'freigegeben':'Entwurf'}.csv`,out.map(r=>r.map(csvCell).join(';')).join('\r\n'));
    toast(plan().approved?'Freigegebene Liste exportiert.':'Entwurf als CSV exportiert.');
  }
  function sampleCSV() {
    const out=[['Datum','Artikelnummer','Artikelname','Menge','Lieferant','Verpackungseinheit']];
    D.seeded().items.forEach(p=>p.history.forEach(h=>out.push([h.date,p.id,p.name,h.qty,p.supplier,p.pack])));
    download('TCPOS_Beispiel.csv',out.map(r=>r.map(csvCell).join(';')).join('\r\n')); toast('CSV-Beispiel heruntergeladen.');
  }
  function parseCSV(text) {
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
  async function readFile(file) {
    try {
      if(!file.name.toLowerCase().endsWith('.csv'))throw Error('Bitte eine CSV-Datei auswählen.');
      if(file.size>5*1024*1024)throw Error('Die Demo unterstützt CSV-Dateien bis 5 MB.');
      pendingImport=parseCSV(await file.text());
      const p=pendingImport;
      openModal('import','Importvorschau',`<div class="preview-box"><strong>${n(p.items.length)} Artikel erkannt</strong>
        <div>${D.longDate(p.min)} bis ${D.longDate(p.max)}</div></div>
        <div class="pending-list">${p.items.slice(0,5).map(x=>`<div class="line-item"><span>${esc(x.name)}</span><span class="muted">${esc(x.id)}</span></div>`).join('')}</div>
        <div class="notice warn">${icon('alert','sm')}<span>Der Import ersetzt den aktuellen lokalen Datenstand und alle Freigaben. Bestände und Verpackungseinheiten müssen anschließend ergänzt werden.</span></div>`,
        button('Abbrechen','close-modal')+button('Import übernehmen','confirm-import','upload','button-primary'));
    } catch(err) {
      pendingImport=null; openModal('import-error','Import nicht möglich',`<div class="notice warn">${icon('alert')}<span>${esc(err.message)}</span></div>`,button('Schließen','close-modal','','button-dark'));
    } finally { $('#fileInput').value=''; }
  }
  const tourSteps=[
    ['overview','Bestellübersicht','Hier sehen Sie den nächsten Bestelllauf, den prognostizierten Bedarf und offene Prüfungen. Wechseln Sie zwischen Dienstag und Freitag.'],
    ['forecast','Nachfrage erklären','Das lokale Modell lernt aus Wochentagen und Zeittrend. Die Balken zeigen die letzten vier gleichen Wochentage.'],
    ['orders','Bestellliste prüfen','Öffnen Sie einen Artikel, ergänzen Sie Bestand und offene Ware und prüfen Sie die Menge. Die Freigabe bleibt beim Team.'],
    ['import','Daten bereitstellen','Eine CSV aus TCPOS kann lokal importiert werden. Die Beispiel-CSV zeigt das benötigte Format.'],
    ['help','Betrieb und Grenzen','Die Demo läuft lokal. Es gibt keine Live-Verbindung zu TCPOS oder migrolino und keinen Versand von Bestellungen.']
  ];
  function renderTour() {
    const panel=$('#tourPanel'); panel.hidden=tour<0; if(tour<0)return;
    const step=tourSteps[tour];
    panel.innerHTML=`<div class="tour-title"><span class="eyebrow">Vorführung · ${tour+1} / ${tourSteps.length}</span>
      <button class="icon-button" data-action="end-tour" aria-label="Vorführung schließen">${icon('close','sm')}</button></div>
      <div class="tour-progress">${tourSteps.map((_,i)=>`<span class="${i<=tour?'done':''}"></span>`).join('')}</div>
      <h3>${step[1]}</h3><p>${step[2]}</p><div class="tour-actions">
      ${button('Zurück','tour-prev','', 'button-ghost',tour===0?'disabled':'')}
      ${button(tour===tourSteps.length-1?'Beenden':'Weiter','tour-next','arrow','button-primary')}</div>`;
  }
  function closeMenu() { $('#sidebar').classList.remove('open'); $('#sidebarScrim').hidden=true; $('#menuToggle').setAttribute('aria-expanded','false'); }
  document.addEventListener('click',e=>{
    const el=e.target.closest('[data-action]'); if(!el)return;
    const act=el.dataset.action;
    switch(act) {
      case 'navigate': navigate(el.dataset.route); break;
      case 'cycle': selectCycle(el.dataset.cycle); break;
      case 'supplier-orders': supplierFilter=el.dataset.supplier; orderFilter='all'; query=''; navigate('orders'); break;
      case 'chart-mode': chartMode=el.dataset.mode; render(); break;
      case 'chart-day': dayModal(el.dataset.date); break;
      case 'edit': editItem(el.dataset.id); break;
      case 'close-modal': closeModal(); break;
      case 'approve': approveModal(); break;
      case 'confirm-approve':
        if(pending().length) { approveModal(); break; }
        plan().approved=true; plan().approvedAt=new Date().toISOString(); persist(); closeModal(); render(); toast('Bestellliste lokal freigegeben.'); break;
      case 'simulate-review':
        Object.values(plan().records).forEach((r,i)=>{if(r.stock===null)r.stock=[10,6,8,18,5,12,4,12,9,8,3,6][i]??0;if(r.open===null)r.open=0;r.reviewed=true;});
        persist(); closeModal(); render(); toast('Beispielprüfung simuliert. Bitte Freigabe bestätigen.'); break;
      case 'reopen': simpleConfirm('reopen','Bearbeitung öffnen','Die lokale Freigabe wird zurückgenommen. Die Mengen können wieder bearbeitet werden.','confirm-reopen','Bearbeitung öffnen'); break;
      case 'confirm-reopen': plan().approved=false; plan().approvedAt=null; persist(); closeModal(); render(); toast('Bearbeitung geöffnet.'); break;
      case 'export': exportPlan(); break;
      case 'export-supplier': exportPlan(true); break;
      case 'sample': sampleCSV(); break;
      case 'choose-file': $('#fileInput').click(); break;
      case 'confirm-import':
        if(!pendingImport)break;
        state=D.fromImport(pendingImport.items); pendingImport=null; cycle=0; query=''; orderFilter='all'; supplierFilter='all'; forecastId=state.items[0].id;
        persist(); closeModal(); navigate('overview'); toast('CSV-Daten wurden übernommen.'); break;
      case 'reset': simpleConfirm('reset','Demo zurücksetzen','Alle lokalen Änderungen und importierten Daten werden durch die ursprünglichen Beispieldaten ersetzt.','confirm-reset','Zurücksetzen'); break;
      case 'confirm-reset':
        state=D.seeded(); cycle=0; query=''; orderFilter='all'; supplierFilter='all'; forecastId=state.items[0].id; persist(); closeModal(); navigate('overview'); toast('Demo zurückgesetzt.'); break;
      case 'start-tour': tour=0; navigate(tourSteps[0][0]); break;
      case 'tour-prev': if(tour>0){tour--;navigate(tourSteps[tour][0]);} break;
      case 'tour-next': if(tour===tourSteps.length-1){tour=-1;renderTour();toast('Vorführung beendet.');}else if(tour>=0){tour++;navigate(tourSteps[tour][0]);} break;
      case 'end-tour': tour=-1; renderTour(); break;
    }
  });
  document.addEventListener('input',e=>{
    if(e.target.id==='orderSearch'){query=e.target.value;$('#orderTable').innerHTML=filteredTable();}
    if(e.target.closest('#itemForm')) {
      if(e.target.name!=='reviewed') { const ck=$('#itemForm [name="reviewed"]'); if(ck)ck.checked=false; }
      updatePreview();
    }
  });
  document.addEventListener('change',e=>{
    if(e.target.id==='statusFilter'){orderFilter=e.target.value;$('#orderTable').innerHTML=filteredTable();}
    if(e.target.id==='supplierFilter'){supplierFilter=e.target.value;render();}
    if(e.target.id==='forecastProduct'){forecastId=e.target.value;render();}
    if(e.target.id==='fileInput'&&e.target.files[0])readFile(e.target.files[0]);
  });
  document.addEventListener('submit',e=>{if(e.target.id==='itemForm'){e.preventDefault();saveItem(e.target);}});
  backdrop.addEventListener('click',e=>{if(e.target===backdrop)closeModal();});
  $('#menuToggle').addEventListener('click',()=>{
    const open=$('#sidebar').classList.toggle('open'); $('#sidebarScrim').hidden=!open; $('#menuToggle').setAttribute('aria-expanded',String(open));
  });
  $('#sidebarScrim').addEventListener('click',closeMenu);
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'){if(!backdrop.hidden)closeModal();else closeMenu();}
    if(e.key==='Tab'&&!backdrop.hidden){
      const els=[...modalContent.querySelectorAll('button:not([disabled]),input:not([disabled]),select:not([disabled]),a[href]')];
      if(!els.length)return;
      if(e.shiftKey&&document.activeElement===els[0]){e.preventDefault();els.at(-1).focus();}
      else if(!e.shiftKey&&document.activeElement===els.at(-1)){e.preventDefault();els[0].focus();}
    }
  });
  window.addEventListener('hashchange',()=>{
    const r=location.hash.slice(1); if(routes[r]&&r!==route){route=r;closeMenu();render();window.scrollTo(0,0);}
  });
  $('#tourTrigger').innerHTML=icon('play','sm')+'<span>Vorführung</span>';
  $('#menuToggle').innerHTML=icon('menu');
  render();
})();
