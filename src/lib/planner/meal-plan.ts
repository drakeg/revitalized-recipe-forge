export type Slot = 'Breakfast' | 'Lunch' | 'Dinner' | 'Snack ideas';
export type Diet = 'any' | 'vegetarian';
export type Style = 'mild' | 'variety' | 'quick';
export type Recipe = {id:string; slot:Slot; name:string; ingredients:string[]; method:string; minutes:number; vegetarian:boolean; mild:boolean};
const r=(id:string,slot:Slot,name:string,ingredients:string,method:string,minutes:number,vegetarian=true,mild=true):Recipe=>({id,slot,name,ingredients:ingredients.split('|'),method,minutes,vegetarian,mild});
export const recipes:Recipe[]=[
 r('b1','Breakfast','Greek yogurt, berries & oat bowl','Greek yogurt|Berries|Oats|Chia seeds','Stir oats and chia into yogurt, then add berries. Let soften if preferred.',5),
 r('b2','Breakfast','Scrambled eggs with toast & pear','Eggs|Whole-grain bread|Pears|Olive oil','Scramble eggs until set; serve with toast and pear slices.',10),
 r('b3','Breakfast','Banana peanut butter oatmeal','Oats|Milk or fortified soy milk|Bananas|Peanut butter','Cook oats in milk, stir in peanut butter and top with banana.',10),
 r('b4','Breakfast','Cottage cheese & peach toast','Cottage cheese|Whole-grain bread|Peaches','Toast bread, spread cottage cheese and top with sliced peaches.',5),
 r('b5','Breakfast','Spinach and mushroom egg wrap','Eggs|Spinach|Mushrooms|Whole-grain tortillas|Olive oil','Sauté vegetables, add beaten eggs and cook until set; wrap in tortilla.',15,true,false),
 r('b6','Breakfast','Apple cinnamon overnight oats','Oats|Greek yogurt|Milk or fortified soy milk|Apples|Cinnamon','Combine oats, yogurt, milk and apple; refrigerate overnight.',5),
 r('b7','Breakfast','Berry banana smoothie & toast','Berries|Bananas|Greek yogurt|Milk or fortified soy milk|Whole-grain bread','Blend fruit, yogurt and milk. Serve with toast.',5),
 r('b8','Breakfast','Tofu scramble & potatoes','Tofu|Potatoes|Spinach|Olive oil','Pan-cook diced potatoes until tender; add crumbled tofu and spinach.',20,true,false),
 r('b9','Breakfast','Avocado egg toast','Avocados|Eggs|Whole-grain bread|Tomatoes','Toast bread, top with mashed avocado, cooked egg and tomato.',10,true,false),
 r('b10','Breakfast','Ricotta, banana & cinnamon toast','Ricotta|Bananas|Whole-grain bread|Cinnamon','Spread ricotta on toast and top with banana and cinnamon.',5),
 r('l1','Lunch','Chicken and rice soup','Chicken breast|Rice|Carrots|Celery|Low-sodium broth','Simmer vegetables, rice and chicken in broth; cook chicken through, shred and return.',30,false),
 r('l2','Lunch','Hummus, cucumber & egg pita','Hummus|Cucumbers|Eggs|Whole-grain pita','Fill pita with hummus, sliced cucumber and fully cooked egg.',10),
 r('l3','Lunch','Cottage cheese baked potato','Potatoes|Cottage cheese|Broccoli','Bake potato until tender; top with cottage cheese and steamed broccoli.',25),
 r('l4','Lunch','Turkey avocado wrap','Cooked turkey|Avocados|Whole-grain tortillas|Spinach','Layer turkey, avocado and spinach in a tortilla and roll.',10,false,false),
 r('l5','Lunch','White bean and carrot soup','White beans|Carrots|Celery|Low-sodium broth|Whole-grain bread','Simmer carrots and celery in broth until tender, add beans and serve with bread.',25),
 r('l6','Lunch','Tofu rice bowl','Tofu|Rice|Carrots|Zucchini|Olive oil','Cook rice; sauté tofu and vegetables until heated and tender.',20),
 r('l7','Lunch','Tuna and white bean toast','Canned tuna|White beans|Whole-grain bread|Cucumbers|Olive oil','Mix drained tuna and beans with oil; serve on toast with cucumber.',10,false,false),
 r('l8','Lunch','Lentil, spinach and quinoa bowl','Lentils|Spinach|Quinoa|Olive oil','Cook lentils and quinoa; wilt spinach and toss together.',25,true,false),
 r('l9','Lunch','Egg salad and crackers','Eggs|Greek yogurt|Whole-grain crackers|Cucumbers','Mash cooked eggs with yogurt, serve with crackers and cucumber.',15),
 r('l10','Lunch','Chickpea avocado sandwich','Chickpeas|Avocados|Whole-grain bread|Spinach','Mash chickpeas with avocado and layer with spinach on bread.',10,true,false),
 r('d1','Dinner','Salmon, potatoes & green beans','Salmon|Potatoes|Green beans|Olive oil','Roast potatoes, then add salmon and beans; cook fish through.',30,false),
 r('d2','Dinner','Chicken, rice & roasted carrots','Chicken breast|Rice|Carrots|Olive oil','Cook rice; roast carrots and chicken until chicken is fully cooked.',30,false),
 r('d3','Dinner','Tofu, noodles & tender zucchini','Tofu|Whole-grain noodles|Zucchini|Olive oil','Cook noodles, sauté tofu and zucchini until tender; combine.',20),
 r('d4','Dinner','Lentil and sweet potato stew','Lentils|Sweet potatoes|Carrots|Low-sodium broth|Spinach','Simmer lentils, sweet potatoes and carrots until soft; stir in spinach.',35),
 r('d5','Dinner','Baked cod with rice & peas','Cod|Rice|Peas|Olive oil','Cook rice and peas; bake cod until cooked through.',25,false),
 r('d6','Dinner','Chickpea pasta with spinach','Chickpea pasta|Spinach|Tomatoes|Olive oil','Cook pasta; gently sauté tomatoes and spinach, then toss.',20,true,false),
 r('d7','Dinner','Ricotta and spinach baked potato','Potatoes|Ricotta|Spinach|Peas','Bake potatoes; wilt spinach and peas, then add ricotta as topping.',35),
 r('d8','Dinner','Turkey meatballs and mashed potatoes','Ground turkey|Eggs|Oats|Potatoes|Carrots','Mix turkey, egg and oats; bake meatballs until fully cooked, serve with mash and carrots.',35,false),
 r('d9','Dinner','Bean and quinoa skillet','Black beans|Quinoa|Bell peppers|Zucchini|Olive oil','Cook quinoa, sauté vegetables and beans, then combine.',25,true,false),
 r('d10','Dinner','Egg, rice & soft vegetables','Eggs|Rice|Peas|Carrots|Olive oil','Cook rice and vegetables; stir in beaten eggs and cook until set.',20),
 r('d11','Dinner','White bean and vegetable pasta','White beans|Whole-grain noodles|Zucchini|Carrots|Olive oil','Cook noodles; soften vegetables in a pan, stir in beans and noodles.',25),
 r('s1','Snack ideas','Yogurt and banana','Greek yogurt|Bananas','Slice banana over yogurt.',5),
 r('s2','Snack ideas','Apple and peanut butter','Apples|Peanut butter','Slice an apple and serve with peanut butter.',5),
 r('s3','Snack ideas','Cheese and crackers','Cheese|Whole-grain crackers','Serve cheese with crackers.',5),
 r('s4','Snack ideas','Hummus and soft pita','Hummus|Whole-grain pita','Serve hummus with pita triangles.',5),
 r('s5','Snack ideas','Cottage cheese and berries','Cottage cheese|Berries','Mix berries into cottage cheese.',5),
 r('s6','Snack ideas','Milk and oat smoothie','Milk or fortified soy milk|Oats|Bananas','Blend milk, oats and banana until smooth.',5),
 r('s7','Snack ideas','Pear and walnuts','Pears|Walnuts','Slice pear and serve with walnuts.',5,true,false),
 r('s8','Snack ideas','Egg and toast','Eggs|Whole-grain bread','Serve fully cooked egg with toast.',10),
 r('b11','Breakfast','Warm oats with blueberries & yogurt','Oats|Berries|Greek yogurt|Milk or fortified soy milk','Cook oats in milk, stir in yogurt and top with berries.',10),
 r('b12','Breakfast','Egg and spinach English muffin','Eggs|Spinach|Whole-grain English muffins','Cook eggs and wilt spinach; serve on a toasted muffin.',12),
 r('b13','Breakfast','Peanut butter pear toast','Whole-grain bread|Peanut butter|Pears','Toast bread, spread peanut butter and top with pear slices.',5),
 r('b14','Breakfast','Soft polenta with cottage cheese','Polenta|Cottage cheese|Spinach','Cook polenta according to package directions; stir in cottage cheese and wilted spinach.',15),
 r('l11','Lunch','Egg and avocado rice bowl','Eggs|Avocados|Rice|Carrots','Serve cooked rice with fully cooked egg, avocado and steamed carrots.',20),
 r('l12','Lunch','Chicken and sweet potato bowl','Chicken breast|Sweet potatoes|Green beans|Olive oil','Cook chicken through and serve with roasted sweet potatoes and steamed beans.',30,false),
 r('l13','Lunch','Lentil and tomato toast','Lentils|Tomatoes|Whole-grain bread|Olive oil','Warm cooked lentils with chopped tomatoes and serve on toast.',15,true,false),
 r('l14','Lunch','Ricotta and zucchini pita','Ricotta|Zucchini|Whole-grain pita','Cook zucchini until tender, combine with ricotta and fill pita.',15),
 r('d12','Dinner','Chicken and vegetable noodle soup','Chicken breast|Whole-grain noodles|Carrots|Celery|Low-sodium broth','Simmer chicken and vegetables in broth; add noodles and cook chicken through.',35,false),
 r('d13','Dinner','White beans, rice & spinach','White beans|Rice|Spinach|Olive oil','Cook rice, warm beans, wilt spinach and combine.',20),
 r('d14','Dinner','Tofu and sweet potato tray bake','Tofu|Sweet potatoes|Zucchini|Olive oil','Roast diced sweet potatoes, tofu and zucchini until tender.',30),
 r('d15','Dinner','Chickpea and carrot couscous','Chickpeas|Couscous|Carrots|Olive oil','Prepare couscous, steam carrots and fold in warmed chickpeas.',20),
 r('s9','Snack ideas','Ricotta with pear slices','Ricotta|Pears','Serve ricotta with pear slices.',5),
 r('s10','Snack ideas','Toast with hummus','Whole-grain bread|Hummus','Toast bread and spread with hummus.',5),
 r('s11','Snack ideas','Oats with apple & milk','Oats|Apples|Milk or fortified soy milk','Cook oats in milk and stir in chopped apple.',10),
 r('s12','Snack ideas','Yogurt and walnuts','Greek yogurt|Walnuts','Top yogurt with chopped walnuts.',5,true,false),
];
export const weekdays=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
export const slots:Slot[]=['Breakfast','Lunch','Dinner','Snack ideas'];
export type Preferences={shotDay:number; gentleDays:number; diet:Diet; style:Style};
export type DayPlan={weekday:string; gentle:boolean; meals:Recipe[]};
export function candidates(slot:Slot,p:Preferences,gentle:boolean){
 const eligible=recipes.filter(r=>r.slot===slot&&(p.diet==='any'||r.vegetarian));
 if(gentle||p.style==='mild')return eligible.filter(r=>r.mild);
 if(p.style==='quick')return [...eligible].sort((a,b)=>a.minutes-b.minutes);
 return eligible;
}
export function generatePlan(p:Preferences,seed=0):DayPlan[]{
 const used=new Set<string>();
 return Array.from({length:7},(_,i)=>{
 const gentle=i<p.gentleDays;
 const meals=slots.map((slot,j)=>{
 const pool=candidates(slot,p,gentle);const fresh=pool.filter(r=>!used.has(r.id));const choices=fresh.length?fresh:pool;
 const index=p.style==='quick'&&!gentle?((seed+i+j)%Math.min(3,choices.length)):((seed+i+j)%choices.length);
 const chosen=choices[index];used.add(chosen.id);return chosen;
 });
 return {weekday:weekdays[(p.shotDay+i)%7],gentle,meals};
 });
}
export function groceryList(plan:DayPlan[]){return [...new Set(plan.flatMap(d=>d.meals.flatMap(m=>m.ingredients)))].sort((a,b)=>a.localeCompare(b));}
export function alternatives(plan:DayPlan[],day:number,slot:number,p:Preferences){ 
 const current=plan[day].meals[slot];
 const used=new Set(plan.flatMap(d=>d.meals.map(m=>m.id)));
 const eligible=candidates(current.slot,p,plan[day].gentle).filter(r=>r.id!==current.id);
 return [...eligible.filter(r=>!used.has(r.id)),...eligible.filter(r=>used.has(r.id))].slice(0,2);
}

export const groceryCategories=['Produce','Protein & dairy','Grains & bread','Pantry & other'] as const;
export type GroceryCategory=typeof groceryCategories[number];
const produce=new Set('Berries|Pears|Bananas|Peaches|Spinach|Mushrooms|Apples|Potatoes|Avocados|Tomatoes|Carrots|Celery|Cucumbers|Broccoli|Zucchini|Green beans|Sweet potatoes|Peas|Bell peppers'.split('|'));
const protein=new Set('Greek yogurt|Eggs|Milk or fortified soy milk|Cottage cheese|Tofu|Ricotta|Chicken breast|Cooked turkey|Canned tuna|Salmon|Cod|Ground turkey|Cheese'.split('|'));
const grains=new Set('Oats|Whole-grain bread|Whole-grain tortillas|Rice|Whole-grain pita|Quinoa|Whole-grain crackers|Whole-grain noodles|Chickpea pasta|Whole-grain English muffins|Polenta|Couscous'.split('|'));
export function groceryGroups(plan:DayPlan[]){
 const items=groceryList(plan);
 const category=(item:string):GroceryCategory=>produce.has(item)?'Produce':protein.has(item)?'Protein & dairy':grains.has(item)?'Grains & bread':'Pantry & other';
 return groceryCategories.map(name=>({name,items:items.filter(item=>category(item)===name)})).filter(g=>g.items.length);
}
