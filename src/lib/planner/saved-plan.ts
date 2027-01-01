import {candidates,groceryList,slots,weekdays,type DayPlan,type Preferences} from './meal-plan.ts';
export const SAVE_KEY='recipe-forge.planner.v1';
export type SavedPlan={preferences:Preferences;plan:DayPlan[];checked:string[]};
type StorageLike=Pick<Storage,'getItem'|'setItem'|'removeItem'>;
export function encodePlan(value:SavedPlan):string{
 return JSON.stringify({version:1,preferences:value.preferences,meals:value.plan.map(d=>d.meals.map(m=>m.id)),checked:value.checked.filter(g=>groceryList(value.plan).includes(g))});
}
export function decodePlan(raw:string|null):SavedPlan|null{
 if(!raw||raw.length>50000)return null;
 try{
  const v=JSON.parse(raw);
  const p=v?.preferences;
  if(v?.version!==1||!p||!Number.isInteger(p.shotDay)||p.shotDay<0||p.shotDay>6||!Number.isInteger(p.gentleDays)||p.gentleDays<0||p.gentleDays>7||!['any','vegetarian'].includes(p.diet)||!['mild','quick','variety'].includes(p.style)||!Array.isArray(v.meals)||v.meals.length!==7||!Array.isArray(v.checked))return null;
  const preferences:Preferences={shotDay:p.shotDay,gentleDays:p.gentleDays,diet:p.diet,style:p.style};
  const plan:DayPlan[]=[];
  for(let i=0;i<7;i++){
   const ids=v.meals[i], gentle=i<preferences.gentleDays;
   if(!Array.isArray(ids)||ids.length!==slots.length)return null;
   const meals=slots.map((slot,j)=>candidates(slot,preferences,gentle).find(r=>r.id===ids[j]));
   if(meals.some(m=>!m))return null;
   plan.push({weekday:weekdays[(preferences.shotDay+i)%7],gentle,meals:meals.filter(m=>m!==undefined)});
  }
  const ingredients=new Set(groceryList(plan));
  const checked=[...new Set<string>(v.checked.filter((g:unknown)=>typeof g==='string'&&ingredients.has(g)))];
  return {preferences,plan,checked};
 }catch{return null;}
}
export function readSaved(storage:StorageLike):SavedPlan|null{return decodePlan(storage.getItem(SAVE_KEY));}
export function writeSaved(storage:StorageLike,value:SavedPlan){storage.setItem(SAVE_KEY,encodePlan(value));}
export function deleteSaved(storage:StorageLike){storage.removeItem(SAVE_KEY);}
