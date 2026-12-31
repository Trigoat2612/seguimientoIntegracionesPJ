import {buildSpecialtyRows,scopeRows,applicability,summary,isProduction} from '../../shared/tactical/especialidades.js';
import {escape} from '../core/formatting.js';
const labels={general:'General',laboral:'Laboral',civil:'Civil',familia:'Familia'};
const preferences={scope:'general',query:'',status:'todos',include:false};
let requestId=0;
const fmt=value=>escape(String(value??'Sin identificación'));
const badge=(text,color)=>'<span class="badge badge-'+color+'">'+fmt(text)+'</span>';
const options=(values,current)=>values.map(([value,label])=>'<option value="'+fmt(value)+'"'+(value===current?' selected':'')+'>'+fmt(label)+'</option>').join('');
async function read(path){
 const r=await fetch(path,{cache:'no-store'});const data=await r.json();
 if(!r.ok)throw new Error(data.error||'HTTP '+r.status);
 return data;
}
function detail(m){
 return '<div class="catalog-detail-main" style="margin:10px 0 18px"><strong>'+fmt(m.source_id)+' · '+fmt(m.integration_name)+'</strong><dl><dt>Civil</dt><dd>'+fmt(m.civil)+' · '+fmt(m.source_civil||'Sin fuente registrada')+'</dd><dt>Familia</dt><dd>'+fmt(m.familia)+' · '+fmt(m.source_familia||'Sin fuente registrada')+'</dd><dt>CJG</dt><dd>'+fmt(m.cjg)+' · '+fmt(m.source_cjg||'Sin fuente registrada')+'</dd><dt>Opinión de Estadística</dt><dd style="white-space:pre-line">'+fmt(m.statistics_opinion||'Sin pronunciamiento')+'</dd><dt>Observaciones</dt><dd style="white-space:pre-line">'+fmt(m.observations||'Sin observaciones')+'</dd></dl></div>';
}
function draw(root,rows,publication){
 const scope=preferences.scope;
 root.innerHTML='<section class="panel tactical-intro"><div><h2>Integraciones por especialidad</h2><p>Consulta el estado publicado en Laboral y la aplicabilidad de Civil y Familia.</p></div><button class="btn btn-light btn-sm" id="specialty-refresh">Actualizar</button></section>'+
 '<section class="panel data-panel"><div class="panel-header"><div class="catalog-filters"><label>Especialidad <select class="select" id="sp-scope">'+options(Object.entries(labels),scope)+'</select></label><label>Estado <select class="select" id="sp-status">'+options([['todos','Todos'],['produccion','En producción'],['seguimiento','Otros estados de seguimiento'],['sin','Sin seguimiento táctico']],preferences.status)+'</select></label><input class="input search" id="sp-search" aria-label="Buscar integración" placeholder="Buscar integración o código..." value="'+fmt(preferences.query)+'"><label id="sp-include-label"'+(['civil','familia'].includes(scope)?'':' hidden')+'><input type="checkbox" id="sp-include"'+(preferences.include?' checked':'')+'> Incluir sin confirmación expresa</label></div></div>'+
 '<div id="sp-summary" class="catalog-summary" style="padding:12px"></div><div class="table-wrap"><table class="table catalog-table"><thead id="sp-head"></thead><tbody id="sp-body"></tbody></table></div></section>'+
 '<p class="helper">Regla operativa: Validado en el Resumen táctico = En producción. No equivale a conformidad específica en Civil o Familia. Se agrupan Inventario/SIE y Casillero/Conoce a tu Juez según el tablero; las posibles duplicidades no confirmadas permanecen separadas. Fuente: matriz Civil/Familia del 31/12/2026 y seguimiento publicado en Neon. '+(publication?'Última publicación táctica: '+fmt(new Date(publication).toLocaleString('es-PE',{timeZone:'America/Lima'})):'')+'</p>';
 const $=id=>root.querySelector('#'+id);
 function refresh(){
  const scope=preferences.scope;
  $('sp-include-label').hidden=!['civil','familia'].includes(scope);
  const selected=scopeRows(rows,scope,preferences.include);
  const counts=summary(selected);
  $('sp-summary').innerHTML=[['Integraciones identificadas',counts.total],['En producción',counts.production],['Otros estados de seguimiento',counts.tracked],['Sin seguimiento táctico',counts.untracked]].map(([name,value])=>'<div><strong>'+value+'</strong><span>'+name+'</span></div>').join('');
  const columns=scope==='general'?['laboral','civil','familia']:[scope];
  $('sp-head').innerHTML='<tr><th>INTEGRACIÓN</th><th>ESTADO</th>'+columns.map(k=>'<th>'+labels[k].toUpperCase()+'</th>').join('')+'<th>OBSERVACIONES / SUSTENTO</th></tr>';
  const query=preferences.query.toLocaleLowerCase('es');
  const shown=selected.filter(r=> (!query||[r.name,...r.sources.flatMap(m=>[m.source_id,m.integration_name])].join(' ').toLocaleLowerCase('es').includes(query))&&
  (preferences.status==='todos'||(preferences.status==='produccion'&&isProduction(r.raw))||(preferences.status==='seguimiento'&&r.laboral&&!isProduction(r.raw))||(preferences.status==='sin'&&!r.laboral)));
  $('sp-body').innerHTML=shown.map(r=>{
   const status=badge(r.status,isProduction(r.raw)?'green':r.laboral?'blue':'gray');
   const cells=columns.map(k=>'<td>'+fmt(applicability(r,k))+'</td>').join('');
   return '<tr><td><strong>'+fmt(r.name)+'</strong><span class="col-secondary">'+fmt(r.sources.map(m=>m.source_id).join(' · ')||'Seguimiento Laboral')+'</span></td><td>'+status+'</td>'+cells+'<td>'+(r.sources.length?'<details><summary>Ver pronunciamientos ('+r.sources.length+')</summary>'+r.sources.map(detail).join('')+'</details>':'<span class="muted">Sin correspondencia en la matriz Civil/Familia</span>')+'</td></tr>';
  }).join('')||'<tr><td colspan="'+(columns.length+3)+'">No hay integraciones para estos filtros.</td></tr>';
 }
 $('sp-scope').onchange=e=>{preferences.scope=e.target.value;refresh();};
 $('sp-status').onchange=e=>{preferences.status=e.target.value;refresh();};
 $('sp-search').oninput=e=>{preferences.query=e.target.value;refresh();};
 $('sp-include').onchange=e=>{preferences.include=e.target.checked;refresh();};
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
