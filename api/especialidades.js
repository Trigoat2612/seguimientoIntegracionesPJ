/** Read-only matrix; production state is read from the existing tactical endpoint. */
import {db} from './incidencias.js';
export default async function handler(req,res){
 res.setHeader('Cache-Control','no-store');
 res.setHeader('X-Content-Type-Options','nosniff');
 if(req.method!=='GET')return res.status(405).json({error:'Método no permitido.'});
 try{
  const sql=db();
  const rows=await sql`SELECT source_id,integration_name,civil,familia,cjg,source_civil,source_familia,source_cjg,statistics_opinion,observations,source_revision FROM public.integration_specialty_matrix ORDER BY source_id`;
  if(!rows.length)return res.status(503).json({error:'No se ha cargado la matriz de especialidades.'});
  return res.status(200).json({rows});
 }catch(error){
  console.error('Error consultando matriz de especialidades',error.code||'UNKNOWN');
  return res.status(503).json({error:'No se pudo consultar la matriz de especialidades en Neon.'});
 }
}
