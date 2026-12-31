import {buildSpecialtyRows,scopeRowsMulti,applicability,operationalState,statusOptions,statusCounts,filterSpecialtyRows} from '../../shared/tactical/especialidades.js';
import {escape} from '../core/formatting.js';
const labels={laboral:'Laboral',civil:'Civil',familia:'Familia'};
const preferences={scopes:[],states:[],query:'',include:false};
let requestId=0;
const fmt=value=>escape(String(value??'Sin identificación'));
const badge=(text,color)=>'<span class="badge badge-'+color+'">'+fmt(text)+'</span>';
async function read(path){
 const r=await fetch(path,{cache:'no-store'});const data=await r.json();
 if(!r.ok)throw new Error(data.error||'HTTP '+r.status);
 return data;
}
function detail(m){
 return '<div class="catalog-detail-main" style="margin:10px 0 18px"><strong>'+fmt(m.source_id)+' · '+fmt(m.integration_name)+'</strong><dl><dt>Civil</dt><dd>'+fmt(m.civil)+' · '+fmt(m.source_civil||'Sin fuente registrada')+'</dd><dt>Familia</dt><dd>'+fmt(m.familia)+' · '+fmt(m.source_familia||'Sin fuente registrada')+'</dd><dt>CJG</dt><dd>'+fmt(m.cjg)+' · '+fmt(m.source_cjg||'Sin fuente registrada')+'</dd><dt>Opinión de Estadística</dt><dd style="white-space:pre-line">'+fmt(m.statistics_opinion||'Sin pronunciamiento')+'</dd><dt>Observaciones</dt><dd style="white-space:pre-line">'+fmt(m.observations||'Sin observaciones')+'</dd></dl></div>';
}

function multiFilter(id,title,choices,selected){
 return '<details class="docdash-filter" id="'+id+'" style="min-width:180px;flex:1;max-width:320px"><summary><span class="docdash-filter-title">'+fmt(title)+'</span><span class="docdash-filter-value" id="'+id+'-value"></span></summary><div class="docdash-filter-panel">'+choices.map(([key,label])=>'<label class="docdash-check"><input type="checkbox" value="'+fmt(key)+'"'+(selected.includes(key)?' checked':'')+'> '+fmt(label)+'</label>').join('')+'<div class="docdash-filter-links"><button type="button" class="btn-link" data-clear="'+id+'">Todas / sin filtro</button><button type="button" class="btn-link" data-close="'+id+'">Cerrar</button></div></div></details>';
}
function draw(root,rows,publication){
 const states=statusOptions(rows);
 const choices=states.map(s=>[s.key,s.filterLabel]);
 root.innerHTML='<section class="panel tactical-intro"><div><h2>Integraciones por especialidad</h2><p>Estado publicado en Laboral y aplicabilidad de Civil y Familia.</p></div><button class="btn btn-light btn-sm" id="specialty-refresh">Actualizar</button></section>'+
 '<section class="panel data-panel"><div class="panel-header"><div class="catalog-filters" style="align-items:flex-end">'+multiFilter('sp-scope','Especialidad',Object.entries(labels),preferences.scopes)+multiFilter('sp-status','Estado',choices,preferences.states)+'<input class="input search" id="sp-search" aria-label="Buscar integración" placeholder="Buscar integración o código..." value="'+fmt(preferences.query)+'"><button class="btn btn-light btn-sm" type="button" id="sp-reset">Limpiar filtros</button></div></div>'+
 '<label class="docdash-check" id="sp-include-label"><input type="checkbox" id="sp-include"'+(preferences.include?' checked':'')+'> Incluir sin confirmación expresa</label>'+
 '<div id="sp-summary" class="catalog-summary" style="padding:12px"></div><p class="helper" id="sp-results" aria-live="polite" style="padding:0 12px"></p><div class="table-wrap"><table class="table catalog-table"><thead id="sp-head"></thead><tbody id="sp-body"></tbody></table></div></section>'+
 '<p class="helper">Regla operativa: Validado en el Resumen táctico = En producción. No equivale a conformidad específica en Civil o Familia. Se agrupan Inventario/SIE y Casillero/Conoce a tu Juez según el tablero; las posibles duplicidades no confirmadas permanecen separadas. Fuente: matriz Civil/Familia del 31/12/2026 y seguimiento publicado en Neon. '+(publication?'Última publicación táctica: '+fmt(new Date(publication).toLocaleString('es-PE',{timeZone:'America/Lima'})):'')+'</p>';
 const $=id=>root.querySelector('#'+id);
 function selectionLabel(selected,options,defaultLabel){return !selected.length?defaultLabel:selected.length===1?(options.find(([key])=>key===selected[0])?.[1]||selected[0]):selected.length+' seleccionadas';}
 function refresh(){
  const scopes=preferences.scopes;
  $('sp-include-label').style.display=scopes.some(s=>s==='civil'||s==='familia')?'flex':'none';
  $('sp-scope-value').textContent=selectionLabel(scopes,Object.entries(labels),'Todas (vista general)');
  $('sp-status-value').textContent=selectionLabel(preferences.states,choices,'Todos los estados');
  const scoped=scopeRowsMulti(rows,scopes,preferences.include);
  const shown=filterSpecialtyRows(rows,{scopes,states:preferences.states,query:preferences.query,includeUnconfirmed:preferences.include});
  const counts=statusCounts(scoped,states);
  $('sp-summary').innerHTML=[['Integraciones identificadas',scoped.length],...counts.map(s=>[s.label,s.count])].map(([name,value])=>'<div><strong>'+value+'</strong><span>'+fmt(name)+'</span></div>').join('');
  $('sp-results').textContent='Mostrando '+shown.length+' de '+scoped.length+' integraciones del alcance seleccionado.';
  const columns=scopes.length?Object.keys(labels).filter(s=>scopes.includes(s)):Object.keys(labels);
  $('sp-head').innerHTML='<tr><th>INTEGRACIÓN</th><th>ESTADO</th>'+columns.map(k=>'<th>'+labels[k].toUpperCase()+'</th>').join('')+'<th>OBSERVACIONES / SUSTENTO</th></tr>';
  $('sp-body').innerHTML=shown.map(r=>{
   const state=operationalState(r);
   const status=badge(state.label,state.color);
   const cells=columns.map(k=>'<td>'+fmt(applicability(r,k))+'</td>').join('');
   return '<tr><td><strong>'+fmt(r.name)+'</strong><span class="col-secondary">'+fmt(r.sources.map(m=>m.source_id).join(' · ')||'Seguimiento Laboral')+'</span></td><td>'+status+'</td>'+cells+'<td>'+(r.sources.length?'<details><summary>Ver pronunciamientos ('+r.sources.length+')</summary>'+r.sources.map(detail).join('')+'</details>':'<span class="muted">Sin correspondencia en la matriz Civil/Familia</span>')+'</td></tr>';
  }).join('')||'<tr><td colspan="'+(columns.length+3)+'">No hay integraciones para estos filtros.</td></tr>';
 }
 function updateChecks(id,key){Array.from($(id).querySelectorAll('input[type=checkbox]')).forEach(input=>input.checked=preferences[key].includes(input.value));}
 for(const [id,key] of [['sp-scope','scopes'],['sp-status','states']]){
  const el=$(id);
  el.onchange=e=>{if(e.target.type==='checkbox'){preferences[key]=Array.from(el.querySelectorAll('input:checked')).map(i=>i.value);refresh();}};
  el.querySelector('[data-clear]').onclick=()=>{preferences[key]=[];updateChecks(id,key);refresh();};
  el.querySelector('[data-close]').onclick=()=>{el.open=false;};
  el.ontoggle=()=>{if(el.open){for(const other of ['sp-scope','sp-status'])if(other!==id)$(other).open=false;}};
 }
 $('sp-search').oninput=e=>{preferences.query=e.target.value;refresh();};
 $('sp-include').onchange=e=>{preferences.include=e.target.checked;refresh();};
 $('sp-reset').onclick=()=>{preferences.scopes=[];preferences.states=[];preferences.include=false;preferences.query='';$('sp-search').value='';$('sp-include').checked=false;updateChecks('sp-scope','scopes');updateChecks('sp-status','states');refresh();};
 $('specialty-refresh').onclick=()=>mountSpecialtyView(root);
 refresh();
}
export async function mountSpecialtyView(root){
 const request=++requestId;
 root.innerHTML='<section class="panel" style="padding:18px"><p>Consultando los estados publicados y la matriz de especialidades en Neon…</p></section>';
 try{
  const [tactical,matrix]=await Promise.all([read('/api/resumen-tactico?action=records'),read('/api/especialidades')]);
  if(request!==requestId)return;
  if(tactical.activeSource!=='neon'||!Array.isArray(tactical.entries)||!Array.isArray(matrix.rows))throw new Error('Datos publicados incompletos.');
  draw(root,buildSpecialtyRows(tactical.entries,matrix.rows),tactical.lastDataUpdatedAt);
 }catch(e){
  if(request!==requestId)return;
  root.innerHTML='<section class="panel" style="padding:18px"><p class="notice error">No se pudo consultar el seguimiento: '+fmt(e.message)+'</p><button class="btn btn-light">Reintentar</button></section>';
  root.querySelector('button').onclick=()=>mountSpecialtyView(root);
 }
}
