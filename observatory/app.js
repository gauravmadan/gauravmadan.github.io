'use strict';
const el=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e};
const content=document.querySelector('#content'), status=document.querySelector('#status');
let data={series:[],maps:[],figures:[]}, active='overview';
const SOURCES=[
 ['NOAA NCEP GFS','https://www.ncei.noaa.gov/products/weather-climate-models/global-forecast','Four initial-time analysis fields per UTC day; no future forecasts. GFS / ERA5 departures include cross-product differences.'],
 ['Copernicus Marine operational ocean physics','https://data.marine.copernicus.eu/product/GLOBAL_ANALYSISFORECAST_PHY_001_024/description','Past valid-time model temperature and salinity; provisional fields are revisited after 22 days. Not direct observations.'],
 ['Met Office OSTIA','https://data.marine.copernicus.eu/product/SST_GLO_SST_L4_NRT_OBSERVATIONS_010_001/description','Daily 0.05° foundation SST analysis from satellite and in-situ observations.'],
 ['ECMWF / Copernicus Climate Pulse','https://climate.copernicus.eu/climate-pulse','Daily global surface air temperature and anomaly; use the published date and reference.'],
 ['NOAA OISST','https://www.ncei.noaa.gov/products/optimum-interpolation-sst','Daily SST; preliminary fields can be revised.'],
 ['NSIDC Sea Ice Index','https://nsidc.org/data/g02135','Sea ice extent; concentration maps are a separate product.'],
 ['NOAA GML Mauna Loa CO₂','https://gml.noaa.gov/ccgg/trends/data.html','Daily background dry-air CO₂ mole fraction. NOAA used Maunakea observations during the eruption interruption from December 2022 to 4 July 2023; recent values are preliminary.'],
 ['NASA GISTEMP','https://data.giss.nasa.gov/gistemp/','Monthly anomaly, 1951–1980 reference.'],
 ['Copernicus Marine','https://data.marine.copernicus.eu/','DUACS near-real-time and reprocessed altimetry; operational ocean analysis/forecast products.'],
 ['GLORYS12V1','https://data.marine.copernicus.eu/product/GLOBAL_MULTIYEAR_PHY_001_030/description','Monthly ocean reanalysis; distinct from operational MLD and Argo observations.'],
 ['Argo GDAC','https://doi.org/10.17882/42182','Data freely provided by the International Argo Program and contributing national programs; part of GOOS.'],
 ['RAPID-MOCHA-WBTS','https://rapid.ac.uk/data/data-download/','Release archive; an observation date is not a download date.'],
 ['RAPID heat & freshwater transport','https://rapid.ac.uk/data/heat-transport-data','Monthly, northward-positive total transports; consult the release monitor for the official archive.'],
 ['OSNAP','https://www.o-snap.org/observations/data/','Official subpolar overturning records.'],
];
const INDIA_LINKS=[
 ['IMD rainfall','https://mausam.imd.gov.in/responsive/rainfallinformation.php','Official rainfall reports by district, state and subdivision.'],
 ['IMD official weather and warnings','https://mausam.imd.gov.in/','Monsoon declarations, fog warnings, satellite and weather bulletins.'],
 ['IITM Monsoon OnLine','https://mol.tropmet.res.in/?page_id=912','All-India summer monsoon rainfall archive (AISMR).'],
 ['IITM air quality: Delhi','https://ews.tropmet.res.in/','Regional air quality forecasts and decision support.'],
 ['IITM air quality: Mumbai','https://ews.tropmet.res.in/mumbai/','Regional air quality model guidance.'],
 ['CPCB / OGD India','https://data.gov.in/resource/real-time-air-quality-index-various-locations','Station pollutant fields; Government Open Data License – India.'],
 
];
const labels={
 operational:['Near-real-time observatory','The latest available analyses, observations and model fields. Product-specific dates, no future forecasts.'],
 archive:['Historical climate archive','Sustained observations, reanalyses and released records for climate variability and change.'],
 'live-climate':['Atmosphere now','GFS initial-time analyses and ERA5-based monitoring. Each product retains its reference and valid date.'],
 'live-ocean':['Ocean now','Satellite, Argo and operational ocean model diagnostics. Separate products, never spliced.'],
 'live-cryosphere':['Sea ice now','Latest available Arctic and Antarctic extent and polar stereographic concentration maps.'],
 climate:['Global climate','Atmospheric temperature, greenhouse gases and coupled climate variability.'],ocean:['Ocean state','Satellite altimetry, sea surface anomalies and the ocean interior.'],circulation:['Atlantic overturning','Records from sustained observing arrays. Published transport observations, not live estimates.'],cryosphere:['Cryosphere','Sea ice extent and concentration across both polar regions.'],research:['CMIP6 & DAMIP','Selected publication-approved annual model ensemble diagnostics.'],methods:['Sources & methods','Every product retains its source, reference period and temporal context.']};
const normdate=v=>v?String(v).slice(0,10):'Not available';
function dataAge(date){
 const t=Date.parse(normdate(date)+'T00:00:00Z');
 if(!Number.isFinite(t))return '';
 const now=new Date();const day=Date.UTC(now.getUTCFullYear(),now.getUTCMonth(),now.getUTCDate());
 const age=Math.floor((day-t)/86400000);
 return age<0?'':age===0?' · today':' · '+age+' d since timestamp';
}
function yearNumber(date){return new Date(date).getUTCFullYear();}

function section(title,desc=''){const x=el('div','section-head');x.append(el('h2','',title));if(desc)x.append(el('p','',desc));content.append(x)}
function link(text,url){const a=el('a','',text);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a}
function empty(text){const e=el('div','empty');e.append(el('b','','Awaiting first published data'),el('span','',text));return e}
function title(tab){const d=el('div','page-title');d.append(el('div','kicker','EARTH SYSTEM OBSERVATORY'),el('h1','',labels[tab][0]),el('p','',labels[tab][1]));content.append(d)}
function hero(){const box=el('div','hero'),body=el('div');body.append(el('div','kicker','OCEAN · ATMOSPHERE · CRYOSPHERE'),el('h1','','The changing Earth, observed.'),el('p','','A scientific view of the climate system, from the atmosphere to the deep ocean. Explore observations, operational products and the records that constrain our understanding of a changing planet.'));const orb=el('div','orb');orb.setAttribute('aria-hidden','true');for(let i=0;i<3;i++)orb.append(el('div','orb-line'));orb.append(el('div','orb-dot'));box.append(body,orb);content.append(box)}
const metaCatalog={
 gfs_global_t2m_c:['GFS global 2 m temperature','°C','NOAA GFS'],
 gfs_global_departure_c:['GFS / ERA5 temperature departure','°C','NOAA GFS / ERA5'],
 ostia_spna_sst_c:['SPNA foundation SST','°C','OSTIA'],
 op_spna_so_0m:['SPNA model near-surface salinity','1','Copernicus Marine'],
 op_spna_thetao_500m:['SPNA model temperature at 500 m','°C','Copernicus Marine'],
 op_spna_ohc_0_2000m_zj:['SPNA model heat content, 0–2000 m','ZJ','Copernicus Marine'],
 era5_pulse_global_anomaly_c:['Global air temperature anomaly','°C','ECMWF Climate Pulse'],
 global60_sst_anomaly_c:['Global SST anomaly','°C','NOAA OISST'],
 rapid_amoc_sv:['RAPID AMOC','Sv','RAPID 26.5°N'],
 rapid_mht_pw:['RAPID heat transport','PW','RAPID 26.5°N'],
 rapid_fwt_sv:['RAPID freshwater transport','Sv','RAPID 26.5°N'],
 arctic_ice_extent_mkm2:['Arctic sea ice extent','million km²','NSIDC'],
 antarctic_ice_extent_mkm2:['Antarctic sea ice extent','million km²','NSIDC'],
 co2_mlo_daily_ppm:['Mauna Loa atmospheric CO₂','ppm','NOAA GML'],
 spna_sst_anomaly_c:['SPNA SST anomaly','°C','NOAA OISST'],
 argo_spna_profile_count:['Argo profiles','profiles','Argo']
};
function memberships(s){
 if(Array.isArray(s.segments))return s.segments;
 const k=s.id||'';
 if(/^(gfs_|op_spna_|ostia_|model_spna_)/.test(k)||(/^duacs_/.test(k)&&!k.startsWith('duacs_my_'))||(k.startsWith('argo_')&&!k.endsWith('monthend')))return ['operational'];
 if(/^(era5_pulse_|co2_mlo_|arctic_ice_|antarctic_ice_)/.test(k)||(/^(global60_sst_|spna_sst_)/.test(k)&&!k.includes('monthly')))return ['operational','archive'];
 return ['archive'];
}
function period(s){const k=s?.id||'';return s?.period_kind||(/^rapid_/.test(k)?'release':k.includes('annual')?'annual':k.startsWith('ohc_')?'archive':/monthly|monthend|^nino34_/.test(k)?'monthly':k.startsWith('argo_')?'window':'daily')}
function periodLabel(s,d){const k=period(s);return k==='annual'?normdate(d).slice(0,4):k==='monthly'?normdate(d).slice(0,7):normdate(d)}
function forSegment(which,tab){return data.series.filter(s=>memberships(s).includes(which)&&(!tab||s.section===tab))}
function mapsFor(which,tab){return data.maps.filter(m=>(m.segments||(m.section==='circulation'?['archive']:['operational'])).includes(which)&&(!tab||m.section===tab))}
function provenance(s){if(!s)return '';const bits=[];if(s.quality)bits.push(s.quality);if(s.last_success)bits.push('Validated '+normdate(s.last_success));if(s.update_state==='check_failed')bits.push('Latest check failed; retained archive');if(s.cadence_note)bits.push(s.cadence_note);return bits.join(' · ')}
function card(s,defaultMeta){const d=el('article','card'),pts=s?.points||[],last=pts.at(-1),m=defaultMeta||[];d.append(el('div','label',s?.title||m[0]||'Unpublished series'));const v=el('div','value'+(!last?' pending':''),last?Number(last[1]).toLocaleString('en-GB',{maximumFractionDigits:2}):'No data yet');if(last)v.append(el('small','',s.unit?' '+s.unit:''));d.append(v,el('div','meta',last?'Period: '+periodLabel(s,last[0])+(period(s)==='daily'&&memberships(s).includes('operational')?dataAge(last[0]):'')+' · '+pts.length.toLocaleString('en-GB')+' samples':'Awaiting snapshot'));const f=el('div','meta');if(s?.source_url)f.append(link(s.source,s.source_url));else f.textContent=m[2]||'';d.append(f);const p=provenance(s);if(p)d.append(el('div','meta',p));return d}
function cards(ids){let g=el('div','cards');for(const id of ids)g.append(card(data.series.find(s=>s.id===id)||(id==='rapid_amoc_sv'?data.series.filter(s=>s.id.startsWith('rapid_amoc_')&&!/sigma[02]/.test(s.id)&&s.points.length).sort((a,b)=>Date.parse(b.points.at(-1)[0])-Date.parse(a.points.at(-1)[0]))[0]:null),metaCatalog[id]));content.append(g)}
function sizing(canvas){let w=Math.max(200,canvas.clientWidth),h=Math.max(100,canvas.clientHeight),r=Math.min(2,window.devicePixelRatio||1);canvas.width=w*r;canvas.height=h*r;const ctx=canvas.getContext('2d');ctx.scale(r,r);return [ctx,w,h]}
function plot(canvas,points,unit,info,signed=false,gapFactor=2.1,mean=[]){
 const [c,w,h]=sizing(canvas),pad={l:45,r:9,t:12,b:28};const ordered=points.filter(p=>Number.isFinite(+p[1])&&Number.isFinite(Date.parse(p[0]))).sort((a,b)=>Date.parse(a[0])-Date.parse(b[0]));
 c.clearRect(0,0,w,h);if(!ordered.length){c.fillStyle='#8FABB4';c.font='13px "IBM Plex Mono",monospace';c.fillText('No published samples',15,38);return}
 let xs=ordered.map(p=>Date.parse(p[0])),ys=ordered.map(p=>+p[1]);let minx=xs[0],maxx=xs.at(-1),miny=Math.min(...ys),maxy=Math.max(...ys);const overlay=mean.filter(p=>Number.isFinite(+p[1])&&Date.parse(p[0])>=minx&&Date.parse(p[0])<=maxx).sort((a,b)=>Date.parse(a[0])-Date.parse(b[0]));
 for(const p of overlay){miny=Math.min(miny,+p[1]);maxy=Math.max(maxy,+p[1]);}
 if(signed){miny=Math.min(miny,0);maxy=Math.max(maxy,0)}if(minx===maxx){minx-=43200000;maxx+=43200000}if(miny===maxy){miny-=.5;maxy+=.5}let range=maxy-miny;miny-=range*.09;maxy+=range*.09;
 const X=x=>pad.l+(x-minx)/(maxx-minx)*(w-pad.l-pad.r),Y=y=>pad.t+(maxy-y)/(maxy-miny)*(h-pad.t-pad.b);
 c.font='10px "IBM Plex Mono",monospace';c.fillStyle='#8FABB4';c.strokeStyle='#1F3E4A';for(let i=0;i<4;i++){let v=miny+(maxy-miny)*i/3,y=Y(v);c.beginPath();c.moveTo(pad.l,y);c.lineTo(w-pad.r,y);c.stroke();c.fillText(v.toLocaleString('en',{maximumFractionDigits:2}),3,y+3)}
 for(let i=0;i<3;i++){let t=minx+(maxx-minx)*i/2;let text=new Date(t).toISOString().slice(0,10);let x=X(t);c.fillText(text,Math.max(0,Math.min(w-60,x-27)),h-8)}
 // Infer typical cadence and break across long gaps. Never invent points.
 let gaps=xs.slice(1).map((v,i)=>v-xs[i]).filter(v=>v>0).sort((a,b)=>a-b),step=gaps[Math.floor(gaps.length/2)]||0;
 c.lineWidth=1.6;const col=v=>signed?(v>=0?'#ff7569':'#64b8dc'):'#6FC6BC';
 if(signed){c.strokeStyle='#a5afb4';c.lineWidth=.7;c.beginPath();c.moveTo(pad.l,Y(0));c.lineTo(w-pad.r,Y(0));c.stroke();c.lineWidth=1.5}
 for(let i=1;i<xs.length;i++){if(step&&xs[i]-xs[i-1]>step*gapFactor)continue;
 const x0=X(xs[i-1]),x1=X(xs[i]),y0=Y(ys[i-1]),y1=Y(ys[i]);let seg=[[x0,y0,x1,y1,col(ys[i])]];
 if(signed&&ys[i-1]*ys[i]<0){const xz=x0+(x1-x0)*(-ys[i-1])/(ys[i]-ys[i-1]);seg=[[x0,y0,xz,Y(0),col(ys[i-1])],[xz,Y(0),x1,y1,col(ys[i])]]}
 for(const [a,b,d,e,k] of seg){c.strokeStyle=k;c.beginPath();c.moveTo(a,b);c.lineTo(d,e);c.stroke()}}
 if(xs.length<90)xs.forEach((x,i)=>{c.fillStyle=col(ys[i]);c.beginPath();c.arc(X(x),Y(ys[i]),2,0,Math.PI*2);c.fill()});
 // Annual means use the available samples of the full archive before filtering the view.
 c.strokeStyle='#ffd166';c.fillStyle='#ffd166';c.lineWidth=2.7;
 for(let i=0;i<overlay.length;i++){
  const p=overlay[i],x=X(Date.parse(p[0])),y=Y(+p[1]);
  if(i&&yearNumber(p[0])-yearNumber(overlay[i-1][0])===1){
   c.beginPath();c.moveTo(X(Date.parse(overlay[i-1][0])),Y(+overlay[i-1][1]));c.lineTo(x,y);c.stroke();
  }
  c.beginPath();c.arc(x,y,3,0,Math.PI*2);c.fill();
 }
 canvas.onpointermove=e=>{let rect=canvas.getBoundingClientRect(),t=minx+(e.clientX-rect.left-pad.l)/(w-pad.l-pad.r)*(maxx-minx);let best=xs.reduce((a,v,i)=>Math.abs(v-t)<Math.abs(xs[a]-t)?i:a,0);const annual=overlay.find(p=>yearNumber(p[0])===yearNumber(ordered[best][0]));info.textContent=normdate(ordered[best][0])+'  ·  '+ys[best].toLocaleString('en-GB',{maximumFractionDigits:4})+' '+unit+(annual?'  ·  '+yearNumber(annual[0])+' mean: '+Number(annual[1]).toLocaleString('en-GB',{maximumFractionDigits:4})+' '+unit:'')};
}
function chart(s,initialRange='all'){
 const div=el('article','chart-panel'),head=el('div','panel-head'),left=el('div'),
  controls=el('div','chart-controls'),sel=el('select','range');
 sel.setAttribute('aria-label','Date range for '+s.title);
 for(const [v,t] of [['all','All data'],['365','1 year'],['90','90 days'],['30','30 days']]){
  const o=el('option','',t);o.value=v;sel.append(o);
 }
 sel.value=initialRange;
 left.append(el('h3','',s.title),el('p','',s.definition+' · '+(s.points||[]).length.toLocaleString('en-GB')+' samples'));
 controls.append(sel);
 const mean=s.annual_mean||[];
 let toggle=null;
 if(mean.length){
  const label=el('label','annual-toggle');
  toggle=el('input','');toggle.type='checkbox';toggle.checked=false;
  toggle.autocomplete='off';toggle.setAttribute('aria-label','Show annual mean for '+s.title);
  label.append(toggle,el('span','','Annual mean'));controls.append(label);
 }
 head.append(left,controls);
 const canvas=el('canvas','chart');
 canvas.setAttribute('aria-label',s.title+' time series');canvas.setAttribute('role','img');
 const initialInfo=s.source+' · '+(s.quality||'Published archive');
 const info=el('div','chart-info',initialInfo);
 div.append(head,canvas,info);
 const meta=provenance(s);if(meta)div.append(el('div','meta',meta));
 if(s.first_observation&&s.latest_observation)div.append(el('div','meta','Record: '+normdate(s.first_observation)+' to '+normdate(s.latest_observation)));
 const png=(data.figures||[]).find(f=>f.kind==='history'&&f.series_id===s.id);
 if(png&&/^maps\/[a-zA-Z0-9_-]+\.png$/.test(png.file)){
  const a=link('Publication figure ↗',png.file);a.className='publication-link';div.append(a);
 }
 const draw=()=>{
  const pts=s.points||[],tail=Date.parse(pts.at(-1)?.[0]),cut=sel.value==='all'?-Infinity:tail-Number(sel.value)*86400000;
  info.textContent=initialInfo;
  plot(canvas,pts.filter(p=>Date.parse(p[0])>=cut),s.unit,info,
   Boolean(s.id&&(/anomaly|departure|gistemp|nino34/.test(s.id))),
   s.id==='co2_mlo_daily_ppm'?1.1:2.1,toggle?.checked?mean:[]);
 };
 sel.onchange=draw;if(toggle)toggle.onchange=draw;
 requestAnimationFrame(draw);return div;
}
function charts(items,range='all'){const g=el('div','chart-grid');for(const s of items)g.append(chart(s,range));if(items.length)content.append(g);else content.append(empty('The next successful public export will populate these records.'))}
function imagegallery(ms,cls='map-grid'){
 const grid=el('div',cls);for(const m of ms){
 if(!/^maps\/[a-zA-Z0-9_-]+\.png$/.test(m.file))continue;
 let d=el('article','map-card'+(m.kind==='polar'?' polar-map':'')),a=link('',m.file);a.className='image';
 let im=el('img');im.src=m.file;im.alt=m.title;im.loading='lazy';a.append(im);
 let details=el('div','details');details.append(el('h3','',m.title),el('p','',m.source+' · '+(m.observation_date?'Data: '+m.observation_date+(m.section==='circulation'||m.kind==='seasonal'||m.kind==='comparison'?'':dataAge(m.observation_date)):'Source date printed on plot')));
 if(m.retained)details.append(el('p','meta','Retained last valid map'));if(m.caption)details.append(el('p','figure-caption',m.caption));d.append(a,details);grid.append(d);
 }content.append(grid);
}
function atlas(tab){let ms=data.maps.filter(m=>m.section===tab);if(!ms.length){content.append(empty('Map files appear after their source updates and public export succeed.'));return}imagegallery(ms)}
function seasonal(tab){const items=(data.figures||[]).filter(m=>m.section===tab&&m.kind==='seasonal');if(items.length){section('Seasonal evolution','Latest year, historical decades and reference climatology');imagegallery(items,'publication-grid')}}
function feature(t,cls='feature'){let b=el('button',cls),x=el('div');x.append(el('strong','',labels[t][0]),el('span','',labels[t][1]));b.append(x,el('i','','↗'));b.onclick=()=>go(t);return b}
function features(tabs){const g=el('div','feature-grid');for(const t of tabs)g.append(feature(t));content.append(g)}
function overview(){
 hero();
 const g=el('div','segment-grid');g.append(feature('operational','feature segment-feature live-feature'),feature('archive','feature segment-feature archive-feature'));content.append(g);
 section('Current planetary indicators','Latest available values, not a common valid time');
 cards(['gfs_global_t2m_c','era5_pulse_global_anomaly_c','global60_sst_anomaly_c','ostia_spna_sst_c','arctic_ice_extent_mkm2','antarctic_ice_extent_mkm2','co2_mlo_daily_ppm']);
 section('Released Atlantic records','RAPID is an observing array, not a near-real-time model');cards(['rapid_amoc_sv','rapid_mht_pw','rapid_fwt_sv']);
}
function segmentHome(tab){
 title(tab);
 if(tab==='operational'){
  features(['live-climate','live-ocean','live-cryosphere']);
  section('Atmosphere and ocean','Distinct analyses, valid dates and sources');cards(['gfs_global_t2m_c','gfs_global_departure_c','era5_pulse_global_anomaly_c','ostia_spna_sst_c','op_spna_so_0m','op_spna_thetao_500m','op_spna_ohc_0_2000m_zj','arctic_ice_extent_mkm2','antarctic_ice_extent_mkm2']);
  const m=mapsFor('operational').filter(m=>/GFS 2 m temperature · Robinson|North Atlantic foundation SST|OSTIA foundation SST|Sea ice concentration · North polar/.test(m.title));if(m.length){section('Latest analysis maps');imagegallery(m.slice(0,4))}
 }else{
  features(['climate','ocean','circulation','cryosphere','research']);
  section('Released transport records','The observing array record may lag publication by years');cards(['rapid_amoc_sv','rapid_mht_pw','rapid_fwt_sv']);
  const items=forSegment('archive').filter(s=>/gistemp_monthly|glorys_spna_sss_monthly|ohc_global|duacs_my_/.test(s.id));if(items.length){section('Historical record coverage');const grid=el('div','cards');items.forEach(s=>grid.append(card(s)));content.append(grid)}
 }
}
function seriesGroup(name,desc,items,range='all',minimum=2){
 if(!items.length)return;
 section(name,desc);
 const enough=items.filter(s=>s.points.length>=minimum),sparse=items.filter(s=>s.points.length<minimum);
 if(enough.length)charts(enough,range);
 if(sparse.length){const g=el('div','cards');sparse.forEach(s=>g.append(card(s)));content.append(g)}
}
function livePage(tab){
 title(tab);
 const field=tab.replace('live-',''),items=forSegment('operational',field).filter(s=>s.id!=='era5_pulse_global_climatology_c');
 if(field==='climate'){
  cards(['gfs_global_t2m_c','gfs_global_departure_c','era5_pulse_global_anomaly_c','co2_mlo_daily_ppm']);
  seriesGroup('GFS atmospheric analyses','Four daily initial-time fields; cross-product departures are not ERA5 anomalies',items.filter(s=>s.id.startsWith('gfs_')),'90');
  seriesGroup('Climate Pulse and CO₂','Independent near-real-time monitoring',items.filter(s=>!s.id.startsWith('gfs_')),'90',2);
 }else if(field==='ocean'){
  cards(['spna_sst_anomaly_c','ostia_spna_sst_c','op_spna_so_0m','op_spna_thetao_500m','op_spna_ohc_0_2000m_zj']);
  const op=items.filter(s=>s.id.startsWith('op_spna_'));
  seriesGroup('Surface observations and altimetry','OISST, OSTIA and DUACS; separate native products',items.filter(s=>/^(global60_sst_|spna_sst_|ostia_|duacs_)/.test(s.id)),'90',2);
  seriesGroup('Operational ocean temperature','Regional wet-cell area means at native surface and specified depths',op.filter(s=>s.id.includes('_thetao_')),'90');
  seriesGroup('Operational ocean salinity','Practical salinity, at the same depths',op.filter(s=>s.id.includes('_so_')),'90');
  seriesGroup('Operational ocean density','TEOS-10 potential density anomaly referenced to 0 and 2000 dbar',op.filter(s=>s.id.includes('_sigma')),'90');
  seriesGroup('Integrated heat and freshwater content','Approximate native wet volumes; fixed references and layer-thickness approximation',op.filter(s=>/_ohc_|_fwc_/.test(s.id)),'90');
  seriesGroup('Mixed layer and Argo sampling','Argo statistics are profile-weighted; model MLD is distinct',items.filter(s=>/^(model_|argo_)/.test(s.id)),'90',2);
  if(!op.length)content.append(empty('Operational ocean temperature, salinity, density and content await the first successful collector run.'));
 }else{
  cards(['arctic_ice_extent_mkm2','antarctic_ice_extent_mkm2']);
  seriesGroup('Daily sea ice extent and anomaly','Source daily resolution; historical comparison in the archive',items,'90',2);
 }
 const maps=mapsFor('operational',field);
 section('Spatial atlas','Latest valid fields per product · click a figure to expand');
 if(maps.length){
  const groups=field==='ocean'?[
    ['Temperature and salinity at depth',m=>/^SPNA (potential temperature|practical salinity)/.test(m.title),'publication-grid'],
    ['Atlantic sections',m=>m.title.startsWith('Atlantic'),'publication-grid'],
    ['Surface, altimetry and profiles',m=>!/^SPNA (potential temperature|practical salinity)|^Atlantic/.test(m.title),'map-grid']
   ]:field==='climate'?[
    ['GFS analyses and ERA5-reference departures',m=>m.source==='NOAA NCEP GFS','map-grid'],
    ['ERA5 spatial anomalies',m=>m.source!=='NOAA NCEP GFS','map-grid']
   ]:[['',()=>true,'map-grid']];
  for(const [heading,test,cls] of groups){const ms=maps.filter(test);if(ms.length){if(heading)section(heading);imagegallery(ms,cls)}}
 }else content.append(empty('Spatial fields await the first validated public export.'));
}
function oceanPage(){
 title('ocean');
 const items=forSegment('archive','ocean');
 const long=s=>s.id.includes('monthly')||s.id.startsWith('ohc_');
 seriesGroup('Long-term ocean records','Monthly or annual observations and reanalysis',items.filter(long),'all',6);
 seriesGroup('Daily SST archive','Independent OISST native record, gaps preserved',items.filter(s=>!long(s)&&!s.id.startsWith('argo_')),'all',14);
 seasonal('ocean');
 seriesGroup('Argo month-end history','Profile-weighted sample statistics, not area means',items.filter(s=>s.id.startsWith('argo_')),'all',6);
 if(!items.length)content.append(empty('Historical ocean backfill is pending.'));
}
function regular(tab){
 if(tab==='ocean'){oceanPage();return}
 title(tab);const items=forSegment('archive',tab);
 section('Published records');if(items.length){let g=el('div','cards');for(const s of (tab==='circulation'?items:items.slice(0,8)))g.append(card(s));if(tab==='circulation'){for(const id of ['rapid_mht_pw','rapid_fwt_sv'])if(!items.some(s=>s.id===id))g.append(card(null,metaCatalog[id]));}content.append(g)}else content.append(empty('No records available in the published snapshot.'));
 seasonal(tab);seriesGroup('Time series','Native source samples; optional calendar-year means',items.filter(x=>x.id!=='era5_pulse_global_climatology_c'),'all');
 if(tab==='circulation'){
 const r=data.rapid_release;section('RAPID release monitor');content.append(el('div','note',r?'Latest advertised transport release: '+r.advertised+' · checked '+normdate(r.checked)+' · '+(r.confirmed_in_local_sources?'Complete release imported':'New or incomplete release; awaiting official archive')+(r.last_check_ok===false?' · latest check failed':''):'No successful official release check has been recorded. Existing transport records retain their released data dates.'));
 const cmp=(data.figures||[]).filter(m=>m.kind==='comparison'&&m.section==='circulation');if(cmp.length){section('AMOC coordinate comparison');imagegallery(cmp,'publication-grid')}
 const streams=mapsFor('archive','circulation');if(streams.length){section('Overturning streamfunction','Monthly depth and density sections, with record-mean profiles');imagegallery(streams,'publication-grid')}
 section('Independent observation arrays');sourcecards(SOURCES.filter(x=>['RAPID-MOCHA-WBTS','RAPID heat & freshwater transport','OSNAP'].includes(x[0])));
 }
}

function table(headers,rows){let wrap=el('div','table-wrap'),t=el('table'),head=el('thead'),r=el('tr');headers.forEach(x=>r.append(el('th','',x)));head.append(r);let b=el('tbody');for(const row of rows){let tr=el('tr');row.forEach(x=>tr.append(el('td','',x===null||x===undefined?'—':String(x))));b.append(tr)}t.append(head,b);wrap.append(t);return wrap}
function sourcecards(rows){let g=el('div','sources-grid');for(const [name,url,desc] of rows){let d=el('div','source-card');d.append(link(name+' ↗',url),el('p','',desc));g.append(d)}content.append(g)}
function research(){title('research');const studies=data.research||[];if(!studies.length){content.append(empty('Only explicitly approved published studies appear here. Unpublished model results are not exposed.'));return}const figs=(data.figures||[]).filter(m=>m.kind==='research');if(figs.length){section('Ensemble figures','Multi-model mean and 5th–95th percentile across model means');imagegallery(figs,'publication-grid')}for(const st of studies){section(st.diagnostic,st.unit);content.append(el('div','note',st.reference+' · '+st.definition+' · '+st.calendar));const g=el('div','chart-grid');for(const [exp,rows] of Object.entries(st.experiments)){g.append(chart({title:exp+' · multi-model mean',unit:st.unit,definition:'Equal model weighting; annual display dates',source:'Publication-approved study',points:rows.map(r=>[r[0],r[1]])}));g.append(chart({title:exp+' · contributing models',unit:'models',definition:'Number of model means by year; changing ensembles may affect statistics',source:'Publication-approved study',points:rows.map(r=>[r[0],r[4]])}));}content.append(g);section('Inter-model spread','p05 and p95 are quantiles, not confidence limits');let items=[];for(const [exp,rows] of Object.entries(st.experiments))for(const [idx,label] of [[2,'p05'],[3,'p95']])items.push({title:exp+' · '+label,unit:st.unit,definition:'Quantile across model means',source:'Publication-approved study',points:rows.map(r=>[r[0],r[idx]])});charts(items)}}
function methods(){title('methods');if((data.feed_health||[]).length){section('Collector health','A successful check need not deliver new data. No failed request replaces valid existing measurements.');content.append(table(['Feed','Last successful check','Last attempt','Result'],data.feed_health.map(r=>[r.title,normdate(r.last_success),normdate(r.last_attempt),({ok:'Successful check',check_failed:'Check failed',not_recorded:'Not yet checked'}[r.state])]))) }section('Archive coverage and update health','Observation date, last successful validation and last attempt are different quantities. Release archives can legitimately end years ago.');if(data.series.some(s=>s.first_observation))content.append(table(['Series','First observation','Latest observation','Samples','Latest quality','Last validation','Last attempt','Status'],data.series.map(s=>[s.title,normdate(s.first_observation||s.points[0]?.[0]),normdate(s.latest_observation||s.points.at(-1)?.[0]),s.points.length,s.quality,normdate(s.last_success),normdate(s.last_attempt),s.cadence_note||({ok:'Validated',check_failed:'Check failed; archive retained',not_recorded:'No source check recorded'}[s.update_state]||'Not recorded')])));section('Provenance and interpretation');let n=el('div','note');n.textContent='The operational and historical segments may show the same observed daily record, but never splice different datasets. GFS four-times-daily analyses and ERA5 1991–2020 six-hourly references are distinct products. Operational ocean model fields are past valid-time estimates; provisional dates may have originated from forecasts. A single older date is revisited per update after 22 days where available. GLORYS 1993–2020 calendar-month departure maps include model/product differences. Heat content and freshwater content use approximate midpoint-inferred layers, constant density and heat capacity for heat content, and reference practical salinity 35 for freshwater. Ocean sections cover 60–10°W, not full-basin transport. The public site serves only curated static snapshots, never a live connection to the database. Source dates are not download dates. Climate anomalies use 1991–2020. DUACS native 1993–2012 sea level departures, operational GLORYS 1993–2020 cross-product departures, density anomalies and changes from 2005 are separate physical diagnostics. Forecast fields are model estimates; no unobserved measurements are fabricated. Sea ice maps are polar stereographic with coastlines and grey land; in the updated maps blue includes open water and unobserved ocean, not imputed zero concentration. On interactive charts, the optional gold curves show calendar-year arithmetic means of available finite native observations. Missing values are skipped; partial years, including the current year, are included. No minimum coverage threshold or infilling is applied. Annual points are plotted at 1 July, or the nearest observed boundary when the record does not span that date. The original samples remain visible. Annual records already have annual resolution and are not upsampled. Seasonal-cycle panels retain their native calendar-day comparison. Ocean-only map products use grey land; air-temperature maps retain land values. Publication seasonal cycles omit leap day and show individual historical daily curves in decade colours, with the latest available year highlighted; annual means are only optional on interactive time series. Monthly SST anomalies use a 1991–2020 regional calendar-month reference. Daily OISST uses the NOAA PSL 1991–2020 calendar-day climatology (Feb 29 interpolated from adjacent climatology days). Sea ice extent anomalies are computed from observed daily reference values. GISTEMP and Niño 3.4 are rebased using their own complete 1991–2020 monthly records. Sparse ocean records appear only as latest-value cards. Reprocessed and near-real-time products are never spliced.';content.append(n);section('Data providers');sourcecards(SOURCES);section('External India resources','Official services open in a new tab');sourcecards(INDIA_LINKS);section('Acknowledgements');content.append(el('div','note','Contains modified data from the Copernicus programmes where enabled. Attribution: ECMWF/C3S, Copernicus Marine Service, NOAA, NASA, NSIDC, RAPID and Argo. RAPID AMOC observing project is supported by NERC, NSF and NOAA; v2024-2 data DOI: 10.5285/5c39bf4e-5140-5546-e063-7086abc027bc. See provider release-specific terms and citations.'))}
function render(){content.replaceChildren();document.querySelectorAll('#nav button').forEach(b=>{if(b.dataset.tab===active)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});if(active==='overview')overview();else if(active==='methods')methods();else if(active==='research')research();else if(active==='operational'||active==='archive')segmentHome(active);else if(active.startsWith('live-'))livePage(active);else regular(active)}
function go(t){if(t!=='overview'&&!Object.hasOwn(labels,t))t='overview';active=t;history.replaceState(null,'','#'+t);render();window.scrollTo({top:0,behavior:'instant'})}
document.querySelectorAll('#nav button').forEach(b=>b.addEventListener('click',()=>go(b.dataset.tab)));window.addEventListener('hashchange',()=>go(location.hash.slice(1)));let timer;window.addEventListener('resize',()=>{clearTimeout(timer);timer=setTimeout(render,160)});fetch('data/snapshot.json',{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error('Snapshot unavailable');return r.json()}).then(d=>{if(d.schema!==1||!Array.isArray(d.series)||!Array.isArray(d.maps))throw Error('Unknown snapshot schema');data=d;status.textContent=d.generated?'Public snapshot: '+new Date(d.generated).toLocaleString('en-GB',{timeZone:'UTC'})+' UTC · consult source dates':'No data published yet · awaiting first snapshot';status.classList.toggle('wait',!d.generated);go(location.hash.slice(1)||'overview')}).catch(()=>{status.classList.add('wait');status.textContent='Snapshot unavailable · try again later';go(location.hash.slice(1)||'overview')});
