const $=id=>document.getElementById(id);
const demo=new URLSearchParams(location.search).get('demo')==='1';
const apiUrl=location.hostname==='oceanografer.com'?'https://delhi-atmospheric-watch.gaurav-genius88.workers.dev/api/dashboard':'./api/dashboard';
const H=3600000, IST='Asia/Kolkata';
const fmt=(t,opts={})=>t&&Number.isFinite(Date.parse(t))?new Intl.DateTimeFormat('en-IN',{timeZone:IST,...opts}).format(new Date(t)):'—';
const stamp=t=>fmt(t,{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
const dayKey=t=>new Intl.DateTimeFormat('en-CA',{timeZone:IST,year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(t));
const num=(v,n=0)=>Number.isFinite(v)?v.toFixed(n):'—';
const value=(v,u,n=0)=>Number.isFinite(v)?num(v,n)+' '+u:'—';
const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;};
const recent=(t,hours,now=Date.now())=>Number.isFinite(Date.parse(t))&&now-Date.parse(t)<=hours*H&&Date.parse(t)<=now+10*60000;
const defs={
temperature:['Air temperature','°C','#ef927b','temp'],dewpoint:['Dew point','°C','#78c7c0','temp'],humidity:['Humidity','%','#e2cc87','rh'],wind:['Wind','m/s','#b6a2e8','wind'],qnh:['QNH','hPa','#b1ccd8','pressure'],visibility:['Visibility','km','#82b8e9','visibility',v=>v/1000],
boundary_layer_height:['Layer height','m','#8dd2a1','height'],relative_humidity_2m:['Relative humidity','%','#e2cc87','rh'],rain:['Rainfall','mm','#79b7c9','rain'],min:['Mean daily minimum','°C','#78c7c0','temp'],max:['Mean daily maximum','°C','#ef927b','temp']};
const MONTHS=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const normal={rain:[17.2,18.8,11,10.7,32.9,75.2,188.7,197.9,117.4,12.6,3.8,5.8],min:[7.3,10.6,15.4,21.7,26.4,27.9,27.4,26.4,24.9,19.9,13.7,9],max:[19.9,24.1,30,37.1,40.7,39.6,36,34.5,34.4,33.3,28.3,22.7]};
let data=null,now=Date.now();
const flags=(source)=>source?.error?' · '+source.error:'';
function clock(){const d=new Date();$('clock').textContent=new Intl.DateTimeFormat('en-GB',{timeZone:IST,hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).format(d);}
clock();setInterval(clock,1000);
const SVG='http://www.w3.org/2000/svg';
function svgNode(tag,attrs={},text){const n=document.createElementNS(SVG,tag);Object.entries(attrs).forEach(([k,v])=>n.setAttribute(k,v));if(text!==undefined)n.textContent=text;return n;}
function renderChart(id,rows,keys,{monthly=false,bars=false,height=250}={}){
const host=$(id);host.replaceChildren();const selected=keys.filter(k=>defs[k]&&rows.some(r=>Number.isFinite(r[k])));if(!rows.length||!selected.length){host.append(el('div','No data for the selected variables.','empty'));return}
const groups=[];for(const k of selected){const group=defs[k][3];if(!groups.find(g=>g.group===group))groups.push({group,keys:[]});groups.find(g=>g.group===group).keys.push(k);}
const width=900,left=65,right=22+Math.max(0,groups.length-1)*70,top=18,bottom=height-37;
const plotWidth=width-left-right;
const xs=rows.map((r,i)=>monthly?i:Date.parse(r.time));const start=Math.min(...xs),end=Math.max(...xs),span=end-start||1;
const x=i=>left+(xs[i]-start)/span*plotWidth;
const sv=svgNode('svg',{viewBox:`0 0 ${width} ${height}`,role:'img','aria-label':selected.map(k=>defs[k][0]).join(', ')});host.append(sv);
const add=(tag,attrs,text)=>sv.append(svgNode(tag,attrs,text));
const axisRanges=new Map();const conv=(k,v)=>defs[k][4]?defs[k][4](v):v;
groups.forEach((g,gi)=>{const vals=g.keys.flatMap(k=>rows.map(r=>Number.isFinite(r[k])?conv(k,r[k]):null).filter(Number.isFinite));let lo=Math.min(...vals),hi=Math.max(...vals);if(bars)lo=0;else {let padding=(hi-lo||Math.max(Math.abs(hi)*.1,1))*.13;lo-=padding;hi+=padding;if(['rh','visibility','height','wind'].includes(g.group))lo=Math.max(0,lo);if(g.group==='rh')hi=Math.min(100,hi);}if(hi<=lo)hi=lo+1;axisRanges.set(g.group,{lo,hi});
const pos=gi===0?left:left+plotWidth+(gi-1)*70;
for(let i=0;i<=4;i++){const y=top+(bottom-top)*i/4;const val=hi-(hi-lo)*i/4;if(gi===0)add('line',{x1:left,x2:left+plotWidth,y1:y,y2:y,stroke:'#394649','stroke-width':.7});add('text',{x:pos+(gi===0?-8:8),y:y+4,'text-anchor':gi===0?'end':'start',fill:g.keys.length===1?defs[g.keys[0]][2]:'#afbbbe','font-size':11},num(val,Math.abs(hi-lo)<10?1:0));}
add('text',{x:pos+(gi===0?-8:8),y:10,'text-anchor':gi===0?'end':'start',fill:'#a6b9bd','font-size':10},defs[g.keys[0]][1]);});
const ticks=monthly?rows.map((_,i)=>i):Array.from({length:6},(_,i)=>Math.round((rows.length-1)*i/5));
for(const j of [...new Set(ticks)]){add('text',{x:x(j),y:bottom+20,fill:'#a9b9bb','font-size':11,'text-anchor':'middle'},monthly?MONTHS[j]:fmt(rows[j].time,{day:'2-digit',month:'short',hour:'2-digit',hourCycle:'h23'}));}
for(const k of selected){const d=defs[k],{lo,hi}=axisRanges.get(d[3]);const y=v=>bottom-(conv(k,v)-lo)/(hi-lo)*(bottom-top);if(bars){const w=plotWidth/rows.length*.65;rows.forEach((r,i)=>{if(!Number.isFinite(r[k]))return;add('rect',{x:x(i)-w/2,y:y(r[k]),width:w,height:Math.max(0,bottom-y(r[k])),fill:d[2],rx:2});});continue;}
let path='',prev=-1;rows.forEach((r,i)=>{if(!Number.isFinite(r[k])){prev=-1;return;}const continuous=prev>=0&&(monthly||xs[i]-xs[prev]<=2*H);path+=(continuous?'L':'M')+x(i).toFixed(2)+' '+y(r[k]).toFixed(2)+' ';prev=i;});add('path',{d:path,fill:'none',stroke:d[2],'stroke-width':2.2,'stroke-linejoin':'round','stroke-linecap':'round'});if(rows.length<30)rows.forEach((r,i)=>{if(Number.isFinite(r[k]))add('circle',{cx:x(i),cy:y(r[k]),r:2.7,fill:d[2]});});}
const legend=el('div',undefined,'toolbar');for(const k of selected){const item=el('span','● '+defs[k][0]);item.style.color=defs[k][2];legend.append(item);}host.append(legend);
}
function current(){const src=data?.sources?.metar,last=src?.data?.at(-1);
$('temperature').textContent=num(last?.temperature,1);$('dew').textContent=value(last?.dewpoint,'°C',1);$('humidity').textContent=value(last?.humidity,'%');$('visibility').textContent=Number.isFinite(last?.visibility)?(last.visibilityLowerBound?'≥ ':'')+num(last.visibility/1000,1)+' km':'—';$('pressure').textContent=value(last?.qnh,'hPa');$('wind-now').textContent=value(last?.wind,'m/s',1);$('condition').textContent=last?.weather?last.weather:'No present-weather code reported';if(!last)$('condition').textContent='Observation unavailable';const arrow=$('arrow');arrow.setAttribute('visibility',Number.isFinite(last?.direction)?'visible':'hidden');arrow.setAttribute('transform','rotate('+ (last?.direction??0)+' 45 45)');
$('obs-meta').textContent='IGI Airport (VIDP) · '+(last?'Observation '+stamp(last.time)+(recent(last.time,2,now)?'':' · STALE'):'Awaiting observations')+flags(src);}
const pollut=['PM10','NO2','O3','SO2'];
function iqairView(){
 const src=data?.sources?.iqair,q=src?.data;
 $('iqair-aqi').textContent=num(q?.aqius);
 $('iqair-main').textContent=q?.dominantPollutant?'Dominant pollutant '+q.dominantPollutant:'Dominant pollutant —';
 $('iqair-meta').textContent=q?('City AQI · '+stamp(q.time)+' IST'+(recent(q.time,4,now)?'':' · STALE')+flags(src)):('IQAir unavailable'+flags(src));
 $('iqair-aqi').classList.toggle('stale',!!q&&!recent(q.time,4,now));
}
function stationView(){const src=data?.sources?.cpcb,stations=src?.data??[],st=stations.find(s=>s.name===$('station').value)??stations[0],pm=st?.pollutants?.['PM2.5'];$('pm25').textContent=num(pm?.value,1);const root=$('pollutants');root.replaceChildren();for(const p of pollut){const d=st?.pollutants?.[p],box=el('div');box.append(el('span',p),el('b',num(d?.value,1),d&&!recent(d.time,4,now)?'stale':''));if(d)box.title=stamp(d.time)+' IST';root.append(box)}
$('aq-meta').textContent=pm?'PM₂.₅ reported '+stamp(pm.time)+' IST'+(recent(pm.time,4,now)?'':' · STALE')+'. National AQI not inferred.':('CPCB readings unavailable.'+flags(src));}
function network(){const stations=data?.sources?.cpcb?.data??[],select=$('station'),old=select.value;select.replaceChildren();select.disabled=!stations.length;if(!stations.length)select.append(el('option','No station data'));for(const st of stations){const opt=el('option',st.name);opt.value=st.name;select.append(opt);}if(stations.some(s=>s.name===old))select.value=old;const body=$('network');body.replaceChildren();for(const st of stations){const row=el('tr'),td=el('td'),btn=el('button',st.name);btn.type='button';btn.addEventListener('click',()=>{select.value=st.name;stationView();select.focus();});td.append(btn);row.append(td);for(const p of ['PM2.5','PM10','NO2','O3']){const d=st.pollutants[p],cell=el('td',num(d?.value,1),d&&!recent(d.time,4,now)?'stale':'');if(d)cell.title=stamp(d.time)+' IST';row.append(cell);}row.append(el('td',stamp(st.pollutants['PM2.5']?.time)));body.append(row);}if(!stations.length){const tr=el('tr'),td=el('td','Awaiting CPCB monitoring data.','empty');td.colSpan=6;tr.append(td);body.append(tr);}stationView();}
function obsChart(){renderChart('obs-chart',(data?.sources?.metar?.data??[]).filter(r=>Date.parse(r.time)>=now-48*H),[...document.querySelectorAll('#obs-controls input:checked')].map(n=>n.value),{height:256});}
function modelChart(){const rows=(data?.sources?.forecast?.data?.rows??[]).filter(r=>Date.parse(r.time)>=now-H&&Date.parse(r.time)<=now+48*H);renderChart('mix-chart',rows,[...document.querySelectorAll('.model-toggle:checked')].map(n=>n.value),{height:270});}
function forecasts(){const src=data?.sources?.forecast,rows=src?.data?.rows??[],days=new Map();for(const r of rows){if(dayKey(r.time)<dayKey(new Date(now)))continue;const k=dayKey(r.time);if(!days.has(k))days.set(k,[]);days.get(k).push(r);}const root=$('forecast-days');root.replaceChildren();let ix=0;for(const [day,items] of days){if(ix++>=7)break;const t=items.filter(r=>Number.isFinite(r.temperature_2m)).map(r=>r.temperature_2m),p=items.filter(r=>Number.isFinite(r.precipitation)).map(r=>r.precipitation);const d=el('div',undefined,'day');d.append(el('span',fmt(items[0].time,{weekday:'short',day:'numeric'})),el('b',t.length?num(Math.max(...t))+'°':'—'),el('i',t.length?num(Math.min(...t))+'°':'—'),el('small',p.length===24?num(p.reduce((a,b)=>a+b,0),1)+' mm':'Partial day'));root.append(d);}if(!days.size){root.style.display='block';root.append(el('div','Forecast unavailable','empty'));}else root.style.display='';
$('forecast-meta').textContent='Model grid near IGI Airport · '+(src?.fetchedAt?'retrieved '+stamp(src.fetchedAt)+(recent(src.fetchedAt,12,now)?'':' · STALE'):'Awaiting forecast')+' · precipitation total only for 24 available hours'+flags(src);}
$('station').addEventListener('change',stationView);document.querySelectorAll('#obs-controls input').forEach(n=>n.addEventListener('change',obsChart));document.querySelectorAll('.model-toggle').forEach(n=>n.addEventListener('change',modelChart));
function render(){now=Date.now();current();iqairView();network();obsChart();forecasts();modelChart();const ok=Object.values(data?.sources??{}).filter(s=>s.data).length;$('banner').textContent=demo?'DEMONSTRATION · synthetic values for layout testing only; not current weather.':ok?ok+' of 4 data sources available · observation times shown below.':'No live data yet. Deploy and initialise the independent collector.';$('banner').classList.toggle('demo',demo);}
const climate=MONTHS.map((_,i)=>({rain:normal.rain[i],min:normal.min[i],max:normal.max[i]}));renderChart('rain-chart',climate,['rain'],{monthly:true,bars:true,height:240});renderChart('climate-chart',climate,['max','min'],{monthly:true,height:240});
async function load(){if(demo){const {fixture}=await import('./demo.mjs');data=fixture(now);render();return;}try{const res=await fetch(apiUrl,{cache:'no-store'});if(!res.ok)throw Error('Snapshot unavailable');const d=await res.json();if(d.schema!==1||!d.sources)throw Error('Unexpected response');data=d;render();}catch{render();$('banner').textContent='Live feed unavailable · '+(data?'retaining last retrieved snapshot.':'No synthetic data substituted.');}}
await load();if(!demo)setInterval(load,5*60000);
