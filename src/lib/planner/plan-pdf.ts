import {groceryGroups,type DayPlan} from './meal-plan.ts';
const clean=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[–—]/g,'-').replace(/[’‘]/g,"'").replace(/[“”]/g,'"').replace(/[^\x20-\x7e]/g,'');
const escape=(s:string)=>clean(s).replace(/([\\()])/g,'\\$1');
function wrap(s:string,limit=86){const lines:string[]=[];let line='';for(const w of clean(s).split(/\s+/)){if(line&&line.length+w.length+1>limit){lines.push(line);line=w;}else line+=(line?' ':'')+w;}if(line)lines.push(line);return lines;}
export function buildPlanPdf(plan:DayPlan[],checked:string[]=[]){
 const pages:string[][]=[];
 for(let i=0;i<plan.length;i+=2){
 const lines=['Recipe Forge | Your 7-day meal ideas','', 'Flexible ideas, not a nutrition prescription. Adjust portions and', 'meal frequency with your care team to meet energy, protein and hydration needs.',''];
 for(const d of plan.slice(i,i+2)){lines.push(d.weekday+(d.gentle?' - gentle options':''),'');for(const m of d.meals){lines.push(...wrap(m.slot+': '+m.name+' ('+m.minutes+' min)'));lines.push(...wrap('Ingredients: '+m.ingredients.join(', ')));lines.push(...wrap(m.method));lines.push('');}lines.push('');}
 for(let start=0;start<lines.length;start+=52)pages.push(lines.slice(start,start+52));
 }
 const grocery=groceryGroups(plan);
 const groceryLines=grocery.flatMap(group=>[group.name,...group.items.map(n=>(checked.includes(n)?'[x] ':'[ ] ')+n),'']);
 for(let i=0;i<groceryLines.length;i+=46)pages.push(['Recipe Forge | Grocery checklist','Adjust quantities to your household and portions.','',...groceryLines.slice(i,i+46),'','If you cannot eat or drink enough or have persistent vomiting, contact your care team.']);
 const objects:string[]=['<< /Type /Catalog /Pages 2 0 R >>','', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'];
 const kids:string[]=[];
 for(const lines of pages){const page=objects.length+1,stream=page+1;kids.push(page+' 0 R');const body='BT /F1 10 Tf 13 TL 42 750 Td '+lines.map((line,i)=>(i?'T* ':'')+'('+escape(line)+') Tj').join('\n')+' ET';objects.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R >> >> /Contents '+stream+' 0 R >>','<< /Length '+body.length+' >>\nstream\n'+body+'\nendstream');}
 objects[1]='<< /Type /Pages /Count '+pages.length+' /Kids ['+kids.join(' ')+'] >>';
 let out='%PDF-1.4\n';const offsets=[0];objects.forEach((o,i)=>{offsets.push(out.length);out+=(i+1)+' 0 obj\n'+o+'\nendobj\n';});const xref=out.length;out+='xref\n0 '+offsets.length+'\n0000000000 65535 f \n'+offsets.slice(1).map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n';return out;
}
export function downloadPdf(plan:DayPlan[],checked:string[]=[]){const url=URL.createObjectURL(new Blob([buildPlanPdf(plan,checked)],{type:'application/pdf'}));const a=document.createElement('a');a.href=url;a.download='weekly-meal-plan.pdf';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
