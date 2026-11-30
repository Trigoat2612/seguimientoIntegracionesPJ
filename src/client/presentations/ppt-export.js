/** PowerPoint editable con medidas y paleta de Diapo_Resumen(1).pptx. */
import {buildTacticalSlidePlan,PRESENTATION_STATES} from './ppt-layout.js';
import {entityPresentation,integrationWithEntity} from './ppt-entities.js';
const LIBRARY='./src/client/assets/vendor/pptxgen.bundle.js';
const TEMPLATE_BG='./src/client/assets/ppt-template-bg.png';
export const PPT_COLORS=Object.freeze({green:'2E7D32',blue:'00244F',red:'C00000',yellow:'FFC000',titleRed:'7E1E1E',text:'1A1F2B',muted:'4A4E57',gray:'A5A5A5',purple:'7030A0',border:'D9DCE1',white:'FFFFFF'});
const C=PPT_COLORS;

const norm=v=>String(v??'').normalize('NFD').replace(/[̀-ͯ]/g,'').trim().toLowerCase().replace(/\s+/g,' ');
let pptxPromise=null,bgPromise=null;
function loadPptx(){
 if(window.PptxGenJS)return Promise.resolve(window.PptxGenJS);
 if(pptxPromise)return pptxPromise;
 pptxPromise=new Promise((resolve,reject)=>{
  const script=document.createElement('script');script.src=LIBRARY;script.async=true;
  script.onload=()=>window.PptxGenJS?resolve(window.PptxGenJS):reject(new Error('No se pudo iniciar el generador de PowerPoint.'));
  script.onerror=()=>reject(new Error('No se pudo cargar la biblioteca local de PowerPoint.'));
  document.head.appendChild(script);
 }).catch(e=>{pptxPromise=null;throw e;});
 return pptxPromise;
}
async function getBg(){
 if(!bgPromise)bgPromise=fetch(TEMPLATE_BG).then(async r=>{
  if(!r.ok)throw new Error('Falta el fondo de la presentación.');
  const blob=await r.blob();
  return new Promise((resolve,reject)=>{
   const file=new FileReader();file.onload=()=>resolve(file.result);file.onerror=reject;file.readAsDataURL(blob);
  });
 }).catch(e=>{bgPromise=null;throw e;});
 return bgPromise;
}
function addText(slide,value,x,y,w,h,extra={}){
 slide.addText(String(value??''),{
  x,y,w,h,fontFace:'Calibri',fontSize:9.2,color:C.text,
  breakLine:false,margin:0,vertAlign:'mid',
  ...extra
 });
}
function rect(slide,pptx,x,y,w,h,fill,line=C.border,pt=0.7){
 slide.addShape(pptx.ShapeType.rect,{x,y,w,h,fill:{color:fill},line:{color:line,pt}});
}
function card(slide,pptx,pos,num,label,color,subtitle=''){
 rect(slide,pptx,pos.x,pos.y,pos.w,pos.h,C.white,C.border,0.7);
 rect(slide,pptx,pos.x,pos.y,pos.w,0.079,color,color,0);
 addText(slide,num,pos.x+0.18,pos.y+0.21,0.80,0.50,{color,fontSize:31,bold:true,align:'left'});
 addText(slide,label,pos.x+1.17,pos.y+0.20,pos.w-1.30,0.26,{fontSize:14,bold:true});
 if(subtitle)addText(slide,subtitle,pos.x+1.17,pos.y+0.54,pos.w-1.35,0.18,{fontSize:8.1,italic:true,color:C.muted});
}
function title(slide,pptx,pageNum,totalPages){
 slide.addText([
  {text:'+ EJE –',options:{color:C.blue,bold:true}},
  {text:' Status Integraciones',options:{color:C.titleRed,bold:true}}
 ],{x:0.383,y:0.164,w:7.64,h:0.57,fontFace:'Calibri',fontSize:28,margin:0,fit:'shrink'});
 if(totalPages>1)addText(slide,`Continuación ${pageNum}/${totalPages}`,10.00,0.55,2.74,0.17,{align:'right',fontSize:8.5,color:C.muted});
}
function addFooter(slide,plan,model,pageIndex){
 const category=model.presentationLabel||model.category?.label||'Todas las integraciones';
 const extra=plan.pages.length>1?` · Lámina ${pageIndex}/${plan.pages.length}`:'';
 const note=`Fuente: Seguimiento (filas 1–36) · ${category}${extra}`;
 addText(slide,note,0.424,6.49,12.39,0.12,{fontSize:7.1,color:C.muted,fit:'shrink'});
}
// Exportación compacta: los estados vacíos no ocupan espacio y las no priorizadas
// se resumen en la misma lámina, sin mezclarlas con las priorizadas.
function distinctEntries(items){
 const seen=new Set();
 return (items||[]).filter(e=>{const k=String(e.id??(e.row+':'+e.name));if(seen.has(k))return false;seen.add(k);return true;});
}
function compactStatePanel(slide,pptx,pos,state,entries,purple){
 const {x,y,w,h,color}=pos;
 const ent=entityPresentation([entries.map(entry=>({entry}))]);
 rect(slide,pptx,x,y,w,h,C.white,C.border,0.7);
 rect(slide,pptx,x,y,0.055,h,color,color,0);
 addText(slide,state==='Validada'?'Integraciones validadas':state==='Manual'?'Gestión manual':'Integraciones '+state.toLowerCase(),x+0.18,y+0.11,w-(state==='Manual'?0.65:0.36),0.25,{fontSize:14,bold:true,fit:'shrink'});
 if(ent.header)addText(slide,'Entidad: '+ent.header,x+0.18,y+0.44,w-0.36,0.20,{fontSize:9,italic:true,color:C.muted,fit:'shrink'});
 const top=y+(ent.header?0.76:0.55),avail=h-(top-y)-0.16;
 const cols=entries.length>24?3:entries.length>8?2:1;
 const rows=Math.ceil(entries.length/cols),rowH=Math.min(0.36,avail/Math.max(1,rows));
 const gap=0.12,colW=(w-0.36-(cols-1)*gap)/cols;
 const font=rows>9?7.4:cols>1?8.5:10;
 entries.forEach((entry,i)=>{
  const col=Math.floor(i/rows),row=i%rows,px=x+0.18+col*(colW+gap),py=top+row*rowH;
  slide.addShape(pptx.ShapeType.ellipse,{x:px,y:py+0.055,w:0.06,h:0.06,fill:{color},line:{color,pt:0}});
  addText(slide,integrationWithEntity(entry,ent.perIntegration),px+0.12,py,colW-0.12,rowH-0.015,{fontSize:font,color:purple?C.purple:C.text,bold:purple||(entry.dateAlerts||[]).length>0,fit:'shrink',valign:'mid'});
 });
}
function compactAdditional(slide,pptx,pos,heading,entries){
 const {x,y,w,h}=pos;
 rect(slide,pptx,x,y,w,h,C.white,C.border,0.7);
 rect(slide,pptx,x,y,0.055,h,C.gray,C.gray,0);
 addText(slide,heading+' · '+entries.length,x+0.18,y+0.09,w-0.36,0.23,{fontSize:13,bold:true,fit:'shrink'});
 const grouped=new Map();
 for(const e of entries){
  const key=norm(e.statusRaw);
  const label=key==='funcionalidad para ciclo 1'?'Funcionalidad para Ciclo 1':key==='no aplica integracion'?'No aplica integración':key==='ciclo 2'?'Ciclo 2':/^ciclo 2\s*\/\s*3$/.test(key)?'Ciclo 2/3':e.status&&e.status!=='Sin clasificar'?e.status:(e.statusRaw||'Sin clasificar');
  if(!grouped.has(label))grouped.set(label,[]);
  grouped.get(label).push(e);
 }
 const preferred=['Validada','Por validar','En pruebas','En desarrollo','Ciclo 2','Ciclo 2/3','Funcionalidad para Ciclo 1','No aplica integración'];
 const groups=[...grouped].sort((a,b)=>(preferred.indexOf(a[0])<0?99:preferred.indexOf(a[0]))-(preferred.indexOf(b[0])<0?99:preferred.indexOf(b[0])));
 const columns=groups.length>6?2:1,rows=Math.ceil(groups.length/columns),rowH=Math.min(0.26,(h-0.44)/Math.max(1,rows));
 const gap=0.15,colW=(w-0.36-(columns-1)*gap)/columns,labelW=Math.min(2.35,colW*0.37);
 groups.forEach(([label,list],i)=>{
  const col=Math.floor(i/rows),row=i%rows,px=x+0.18+col*(colW+gap),py=y+0.38+row*rowH;
  addText(slide,label+' ('+list.length+')',px,py,labelW,rowH,{fontSize:8.7,bold:true,fit:'shrink'});
  addText(slide,list.map(e=>e.name).join(' · '),px+labelW+0.08,py,colW-labelW-0.08,rowH,{fontSize:8.4,color:C.muted,fit:'shrink'});
 });
}
function renderSlide(pptx,bg,page,plan,meta={}){
 const slide=pptx.addSlide();
 slide.background={color:C.white};
 slide.addImage({data:bg,x:0,y:0,w:13.333333,h:7.5});
 title(slide,pptx,1,1);
 const model=plan.model,all=model.category?.id==='todas',purple=model.category?.id==='critica';
 const selected=distinctEntries(all?model.primary:model.visibleFiltered);
 const isManual=e=>norm(e.statusRaw)==='manual';
 const manual=distinctEntries(Array.isArray(model.manualEntries)?model.manualEntries:selected.filter(isManual));
 const states=PRESENTATION_STATES.map(state=>({state,entries:selected.filter(e=>e.status===state&&!isManual(e))})).filter(g=>g.entries.length);
 const classified=new Set([...selected,...manual].map(e=>String(e.id??(e.row+':'+e.name))));
 const additional=distinctEntries([...(all?(model.nonPrioritized||[]).filter(e=>!classified.has(String(e.id??(e.row+':'+e.name)))):[]),...selected.filter(e=>!PRESENTATION_STATES.includes(e.status)&&!isManual(e))]).filter(e=>!isManual(e));
 const x=0.424,w=12.39,gap=0.14,bottom=6.42;
 const hasLower=manual.length||additional.length;
 const lowerY=4.77,lowerH=bottom-lowerY;
 const colors={'Validada':C.green,'Por validar':C.blue,'En pruebas':'C55A11','En desarrollo':C.yellow};
 if(states.length){
  const cw=(w-(states.length-1)*gap)/states.length;
  states.forEach(({state,entries},i)=>{
   const px=x+i*(cw+gap),color=colors[state];
   card(slide,pptx,{x:px,y:1.01,w:cw,h:0.85},entries.length,state==='Validada'?'Validadas':state,color);
   compactStatePanel(slide,pptx,{x:px,y:1.99,w:cw,h:(hasLower?lowerY-0.14:bottom)-1.99,color},state,entries,purple);
  });
 }
 if(hasLower){
  const y=states.length?lowerY:1.01,h=states.length?lowerH:bottom-y;
  const mw=manual.length&&additional.length?3.15:w;
  if(manual.length){
   compactStatePanel(slide,pptx,{x,y,w:mw,h,color:C.gray},'Manual',manual,false);
   // Mostrar el total sin duplicar registros.
   addText(slide,String(manual.length),x+mw-0.44,y+0.11,0.23,0.23,{fontSize:12,bold:true,align:'right',color:C.gray});
  }
  if(additional.length){
   const ax=manual.length?x+mw+gap:x;
   compactAdditional(slide,pptx,{x:ax,y,w:x+w-ax,h},all?'Integraciones no priorizadas / otras clasificaciones':'Clasificaciones adicionales',additional);
  }
 }
 if(!states.length&&!hasLower)addText(slide,'Sin integraciones para los filtros seleccionados',x,1.25,w,0.35,{fontSize:15,color:C.muted});
 addFooter(slide,plan,model,1);
 return slide;
}
export async function exportTacticalSummaryPpt(model){
 const PptxGenJS=await loadPptx();
 const bg=await getBg();
 const pptx=new PptxGenJS();
 pptx.layout='LAYOUT_WIDE';pptx.author='Proyecto EJE No Penal';pptx.subject='Resumen táctico de integraciones';pptx.title='Status Integraciones';pptx.lang='es-PE';
 const plan=buildTacticalSlidePlan(model);
 renderSlide(pptx,bg,plan.pages[0],plan,{index:1,totalPages:1});
 const suffix=model.category?.id&&model.category.id!=='todas'?'_'+model.category.id:'';
 await pptx.writeFile({fileName:`Status_Integraciones${suffix}_${new Date().toISOString().slice(0,10)}.pptx`});
}
