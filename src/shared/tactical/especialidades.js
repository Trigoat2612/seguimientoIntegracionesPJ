// The published tactical state is authoritative. Names are linked explicitly, never fuzzily.
const normalize = value => String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const links = new Map([
 ['RENIEC','044'],['CONADIS','043'],['SUNAT','046'],['SINAREJ - Aranceles','028'],['MIGRACIONES','055'],['EDICTOS','035'],['SINOE / SINOTEL','033'],['ASBANC / Embargos','042'],['JURISPRUDENCIA','056'],['SIGA PJ','040'],['ARCHIVO GENERAL','057'],['SENTIDO DE FALLO','038'],['PERITOS CONTABLES','058'],['Consulta de Jurisprudencia Nacional Sistematizada - Superior y Suprema','068'],['MPE - Redireccionamiento','031'],['SERNOT','039'],['SUNARP','045'],['SINAREJ - Depósitos / Orden de Pago','029'],['REMAJU','032'],['JUEZ TE ESCUCHA','030'],['CEJ - Superior','060'],['Expedientes Judiciales (EXJUQ)','048'],['PRESIDENCIA TE ATIENDE','061'],['SINOJ','041'],['REDJUM','015'],['REPEJ','037'],['Elevación de Expedientes Digitalizados a la Corte Suprema','062'],['Estadísticas de Audiencias en Línea','063'],['Guía de Programación de Audiencias','064'],['AGENDA MOVIL SUPREMO','065'],['CEJ - Supremo','066'],['REPVIC','067'],['INVENTARIO / SIE - ESTADÍSTICO','036,047'],['CASILLERO DIGITAL / Conoce a tu Juez','034,059']
].map(([name,ids]) => [normalize(name),ids.split(',').map(id=>'INT-'+id)]));
export const isProduction = status => ['validado','validada'].includes(normalize(status));
const selected = value => ['confirmada','heredada del ciclo i','mapeada pendiente conformidad'].includes(normalize(value));
export function buildSpecialtyRows(tactical, matrix){
 const byId=new Map(matrix.map(m=>[m.source_id,m]));
 const used=new Set();
 const rows=tactical.map(t=>{
  const ids=links.get(normalize(t.name))||[];
  const sources=ids.map(id=>byId.get(id)).filter(Boolean);
  sources.forEach(m=>used.add(m.source_id));
  return {id:'laboral-'+String(t.row??t.id??t.name),name:t.name,raw:t.statusRaw||'',status:isProduction(t.statusRaw)?'En producción':(t.statusRaw||'Sin estado'),laboral:true,sources};
 });
 for(const m of matrix)if(!used.has(m.source_id))rows.push({id:m.source_id,name:m.integration_name,raw:'',status:'Sin seguimiento táctico',laboral:false,sources:[m]});
 return rows;
}
export function scopeRows(rows,scope,includeUnconfirmed=false){
 if(scope==='general')return rows;
 if(scope==='laboral')return rows.filter(r=>r.laboral);
 if(scope!=='civil'&&scope!=='familia')return [];
 return rows.filter(r=>r.sources.length&& (includeUnconfirmed||r.sources.some(m=>selected(m[scope]))));
}
export function applicability(r,scope){
 if(scope==='laboral')return r.laboral?'Aplica':'Sin identificación';
 const values=[...new Set(r.sources.map(m=>m[scope]).filter(Boolean))];
 return values.length?values.join(' / '):'Sin identificación';
}
export function summary(rows){
 return {total:rows.length,production:rows.filter(r=>isProduction(r.raw)).length,tracked:rows.filter(r=>r.laboral&&!isProduction(r.raw)).length,untracked:rows.filter(r=>!r.laboral).length};
}
