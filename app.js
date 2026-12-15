const foods = [
 {id:"rice",name:"おにぎり",emoji:"🍙",desc:"バランスよく成長する",type:"normal",price:20},
 {id:"meat",name:"こんがりおにく",emoji:"🍖",desc:"ほのお系に進化しやすい",type:"fire",price:35},
 {id:"fish",name:"ぴちぴちおさかな",emoji:"🐟",desc:"みず系に進化しやすい",type:"water",price:30},
 {id:"leaf",name:"しゃきしゃきサラダ",emoji:"🥬",desc:"くさ系に進化しやすい",type:"leaf",price:25},
 {id:"sweet",name:"あま〜いプリン",emoji:"🍮",desc:"スイートが上がりやすい",type:"sweet",price:40},
 {id:"spice",name:"からからチリ",emoji:"🌶️",desc:"スパイシーが上がりやすい",type:"spicy",price:35},
 {id:"rich",name:"ごうかなパフェ",emoji:"🍨",desc:"リッチが上がりやすい",type:"rich",price:55},
 {id:"honey",name:"おはなのハチミツ",emoji:"🍯",desc:"おふくろを育てる特別なおやつ",type:"mother",price:45},
 {id:"seaweed",name:"しおかぜわかめ",emoji:"🪸",desc:"ほそながを育てる特別なおやつ",type:"slender",price:45},
 {id:"protein",name:"ごりごりプロテイン",emoji:"🥛",desc:"スタミナを育てる特別ドリンク",type:"stamina",price:50},
 {id:"berry",name:"きらきらベリー",emoji:"🍓",desc:"スイートを育てる特別なおやつ",type:"sweet",price:45},
 {id:"curry",name:"あつあつカレー",emoji:"🍛",desc:"スパイシーを育てる特別ごはん",type:"spicy",price:50},
 {id:"truffle",name:"まぼろしトリュフ",emoji:"🍄",desc:"リッチを育てる特別ごちそう",type:"rich",price:70}
];
const forms = {
 egg:{name:"たまご",stage:"たまご",emoji:"🥚",form:"egg",caption:"ごはんを食べると、たまごから孵化するよ！"},
 normal:{name:"もぐっち",stage:"幼体",emoji:"🌱",form:"leaf",caption:"ここから6つの個性が育っていくよ。"},
 mother:{name:"おふくろもん",stage:"最終進化",emoji:"🍀",form:"mother",caption:"やさしくて面倒見のいいタイプ。"},
 slender:{name:"ほそながっち",stage:"最終進化",emoji:"〰️",form:"slender",caption:"すらりとした身軽なタイプ。"},
 stamina:{name:"スタミナもん",stage:"最終進化",emoji:"💪",form:"stamina",caption:"元気いっぱいのパワータイプ。"},
 sweet:{name:"スイートもん",stage:"最終進化",emoji:"🍮",form:"sweet",caption:"あまくてふんわりしたタイプ。"},
 spicy:{name:"スパイシーもん",stage:"最終進化",emoji:"🌶️",form:"spicy",caption:"刺激的で熱い性格のタイプ。"},
 rich:{name:"リッチもん",stage:"最終進化",emoji:"👑",form:"rich",caption:"きらびやかでぜいたくなタイプ。"},
motherBloom:{name:"はなもぐっち",stage:"最終進化",emoji:"🌼",form:"motherBloom",caption:"花かんむりが自慢のやさしい子。"},
slenderWave:{name:"しずくながっち",stage:"最終進化",emoji:"💧",form:"slenderWave",caption:"水のベールをまとった身軽な子。"},
staminaBolt:{name:"かみなりもん",stage:"最終進化",emoji:"⚡",form:"staminaBolt",caption:"雷の力をためこんだパワフルな子。"},
sweetBerry:{name:"ベリーモン",stage:"最終進化",emoji:"🍓",form:"sweetBerry",caption:"ベリーの香りがするあまい子。"},
spicyDragon:{name:"ドラゴもん",stage:"最終進化",emoji:"🐉",form:"spicyDragon",caption:"小さなツノを持つ熱血ドラゴン。"},
richCrystal:{name:"クリスタもん",stage:"最終進化",emoji:"💎",form:"richCrystal",caption:"宝石のかがやきをまとった子。"}
};
const defaultStats = {mother:0,slender:0,stamina:0,sweet:0,spicy:0,rich:0};
const defaults = {generation:1,form:"egg",coins:100,shopStock:[],shopNextRefresh:0,inventory:{rice:0,meat:0,fish:0,leaf:0,sweet:0,spice:0,rich:0,honey:0,seaweed:0,protein:0,berry:0,curry:0,truffle:0},hunger:60,growth:0,meals:0,stageMeals:0,idleMinutes:0,lastSeen:Date.now(),discovered:["egg"],stats:{...defaultStats},specialFoodTally:{mother:0,slender:0,stamina:0,sweet:0,spicy:0,rich:0},parentTrait:"",screenTimeMinutes:0,screenTimeGranted:false};
let state = {...defaults,inventory:{...defaults.inventory}};
let toastTimer;
let storageWriteQueue=Promise.resolve();
let storageErrorReported=false;
function normalizeSaved(saved){
 if(!saved)return {...defaults,inventory:{...defaults.inventory}};
 const migrated={...defaults,...saved,shopStock:Array.isArray(saved.shopStock)?saved.shopStock:[],shopNextRefresh:Number(saved.shopNextRefresh)||0,inventory:{...defaults.inventory,...(saved.inventory||{})},stats:{...defaultStats,...(saved.stats||{})},specialFoodTally:{...defaults.specialFoodTally,...(saved.specialFoodTally||{})}};
 // 以前の試作版の「ごはんストック」は、おにぎり在庫に引き継ぐ
 if(!saved.inventory && saved.food){migrated.inventory.rice=saved.food;}
 if(typeof saved.coins!=="number") migrated.coins=100;
 return migrated;
}
function readLocalSave(){
 try{
  const saved=localStorage.getItem("sumahocchi-save");
  return saved?JSON.parse(saved):null;
 }catch(error){
  console.error("Could not read the local save data",error);
  return null;
 }
}
function gameStoragePlugin(){
 return window.Capacitor && window.Capacitor.Plugins ? window.Capacitor.Plugins.GameStorage : null;
}
function save(){
 const serialized=JSON.stringify(state);
 localStorage.setItem("sumahocchi-save",serialized);
 const plugin=gameStoragePlugin();
 if(!plugin)return;
 storageWriteQueue=storageWriteQueue.then(()=>plugin.saveSave({data:serialized})).catch(error=>{
  console.error("Could not save game data to SQLite",error);
  if(!storageErrorReported){
   showToast("SQLiteへの保存に失敗しました。端末内バックアップを確認してください");
   storageErrorReported=true;
  }
 });
}
async function initializeStorage(){
 const plugin=gameStoragePlugin();
 if(plugin){
  try{
   const result=await plugin.loadSave();
   let saved=result.data?JSON.parse(result.data):null;
   if(!saved){
    saved=readLocalSave();
    if(saved)await plugin.saveSave({data:JSON.stringify(saved)});
   }
   state=normalizeSaved(saved);
  }catch(error){
   console.error("Could not load game data from SQLite",error);
   state=normalizeSaved(readLocalSave());
   showToast("SQLiteに接続できません。端末内バックアップで起動します");
  }
 }else{
  state=normalizeSaved(readLocalSave());
 }
 elapsed();
 refreshShopIfNeeded();
 render();
 setInterval(updateShopCountdown,1000);
 setInterval(()=>{
  const before=state.coins;
  elapsed();
  if(state.coins>before)showToast(`おやすみボーナス！${state.coins-before}コイン獲得`);
  render();
 },30000);
 refreshScreenTime(false);
}
function elapsed(){
 const now=Date.now();
 const mins=Math.max(0,Math.floor((now-(state.lastSeen||now))/60000));
 if(mins){
  const oldRewardUnits=Math.floor(state.idleMinutes/5);
  state.idleMinutes+=mins;
  const newRewardUnits=Math.floor(state.idleMinutes/5);
  const reward=(newRewardUnits-oldRewardUnits)*10;
  if(reward>0) state.coins+=reward;
  state.lastSeen+=mins*60000;
  save();
 }
 return mins;
}
function showToast(msg){const t=document.getElementById("toast");t.textContent=msg;t.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove("show"),2200);}
function screenTimePlugin(){
 return window.Capacitor && window.Capacitor.Plugins ? window.Capacitor.Plugins.ScreenTime : null;
}
async function refreshScreenTime(showMessage=false){
 const minutes=document.getElementById("screen-time-minutes");
 const status=document.getElementById("screen-time-status");
 const plugin=screenTimePlugin();
 if(!plugin){
  if(minutes)minutes.textContent="ブラウザでは不可";
  if(status)status.textContent="Android版で確認できます";
  state.screenTimeGranted=false;
  state.screenTimeMinutes=0;
  save();
  return;
 }
 try{
  const result=await plugin.getTodayUsage();
  state.screenTimeGranted=Boolean(result.granted);
  state.screenTimeMinutes=Number(result.totalMinutes)||0;
  save();
  if(minutes)minutes.textContent=`${state.screenTimeMinutes}分`;
  if(status)status.textContent=result.granted?"今日の端末合計":"権限が必要です";
  if(showMessage)showToast(result.granted?"スクリーンタイムを更新したよ":"権限設定が必要です");
 }catch(error){
  if(minutes)minutes.textContent="取得できません";
  if(status)status.textContent="もう一度お試しください";
 }
}
async function openScreenTimeSettings(){
 const plugin=screenTimePlugin();
 if(!plugin){showToast("Android版で設定できます");return;}
 try{
  await plugin.openUsageAccessSettings();
  showToast("使用状況へのアクセスを許可して戻ってね");
 }catch(error){
  showToast("設定画面を開けませんでした");
 }
}
function switchScreen(id){document.querySelectorAll(".screen").forEach(s=>s.classList.toggle("active",s.id===id));document.querySelectorAll(".nav-item").forEach(b=>b.classList.toggle("selected",b.dataset.screen===id));render();}
document.querySelectorAll("[data-screen]").forEach(b=>b.addEventListener("click",()=>switchScreen(b.dataset.screen)));
document.querySelectorAll("[data-go]").forEach(b=>b.addEventListener("click",()=>switchScreen(b.dataset.go)));
const fridgeOverlay=document.getElementById("fridge-overlay");
document.getElementById("hatch-button").addEventListener("click",()=>{
 if(state.form!=="egg"&&state.form!=="normal"){
  if(confirm("次の世代のたまごを孵化させる？今のキャラクターは親として図鑑に残るよ。"))hatchNext();
 }
});
document.getElementById("open-fridge").addEventListener("click",()=>{
 renderFoods();
 fridgeOverlay.classList.add("open");
 fridgeOverlay.setAttribute("aria-hidden","false");
});
document.getElementById("close-fridge").addEventListener("click",()=>{
 fridgeOverlay.classList.remove("open");
 fridgeOverlay.setAttribute("aria-hidden","true");
});
fridgeOverlay.addEventListener("click",event=>{
 if(event.target===fridgeOverlay){
  fridgeOverlay.classList.remove("open");
  fridgeOverlay.setAttribute("aria-hidden","true");
 }
});
const marketFridgeLink=document.getElementById("market-fridge-link");
if(marketFridgeLink)marketFridgeLink.addEventListener("click",()=>{
 renderFoods();
 fridgeOverlay.classList.add("open");
 fridgeOverlay.setAttribute("aria-hidden","false");
});
document.getElementById("fridge-to-shop").addEventListener("click",()=>{
 fridgeOverlay.classList.remove("open");
 fridgeOverlay.setAttribute("aria-hidden","true");
 switchScreen("food-screen");
});
document.addEventListener("click",event=>{
 const buyButton=event.target.closest("[data-buy-food]");
 if(buyButton){buyFood(buyButton.dataset.buyFood);return;}
 const feedButton=event.target.closest("[data-feed-food]");
 if(feedButton){feed(feedButton.dataset.feedFood);}
});
function buyFood(id){
 const f=foods.find(x=>x.id===id);
 if(!f)return;
 refreshShopIfNeeded();
 if(!state.shopStock.includes(id)){showToast("この商品は売り切れ！次の入れ替えを待ってね。");render();return;}
 if(state.coins<f.price){showToast("コインが足りないよ！");return;}
 state.coins-=f.price;
 state.inventory[id]=(state.inventory[id]||0)+1;
 save();render();showToast(`${f.name}を購入したよ！`);
}
function favoriteFoodId(form){
 const map={
  egg:"rice",normal:"rice",leaf:"leaf",mother:"honey",motherBloom:"honey",
  slender:"seaweed",slenderWave:"seaweed",stamina:"protein",staminaBolt:"protein",
  sweet:"berry",sweetBerry:"berry",spicy:"curry",spicyDragon:"curry",
  rich:"truffle",richCrystal:"truffle"
 };
 return map[form]||"rice";
}
function feed(id){
 const f=foods.find(x=>x.id===id);
 if(!f || (state.inventory[id]||0)<=0){showToast("このごはんは持っていないよ。お店で買ってね！");return;}
 state.inventory[id]--;
 const statAdds={
  rice:{mother:2,slender:0,stamina:1,sweet:0,spicy:0,rich:0},
  meat:{mother:0,slender:0,stamina:3,sweet:0,spicy:2,rich:0},
  fish:{mother:0,slender:3,stamina:1,sweet:0,spicy:0,rich:0},
  leaf:{mother:3,slender:1,stamina:0,sweet:0,spicy:0,rich:0},
  sweet:{mother:0,slender:0,stamina:0,sweet:3,spicy:0,rich:1},
  spice:{mother:0,slender:0,stamina:1,sweet:0,spicy:3,rich:0},
  rich:{mother:0,slender:0,stamina:0,sweet:1,spicy:0,rich:3},
  honey:{mother:4,slender:0,stamina:0,sweet:1,spicy:0,rich:0},
  seaweed:{mother:0,slender:4,stamina:0,sweet:0,spicy:0,rich:1},
  protein:{mother:0,slender:0,stamina:4,sweet:0,spicy:1,rich:0},
  berry:{mother:0,slender:0,stamina:0,sweet:4,spicy:0,rich:1},
  curry:{mother:0,slender:0,stamina:1,sweet:0,spicy:4,rich:0},
  truffle:{mother:0,slender:0,stamina:0,sweet:0,spicy:0,rich:4}
 };
 Object.entries(statAdds[id]).forEach(([key,value])=>state.stats[key]=(state.stats[key]||0)+value);
 const specialFoodStat={honey:"mother",seaweed:"slender",protein:"stamina",berry:"sweet",curry:"spicy",truffle:"rich"}[id];
 if(specialFoodStat)state.specialFoodTally[specialFoodStat]=(state.specialFoodTally[specialFoodStat]||0)+1;

 const baseFullness={rice:15,meat:20,fish:18,leaf:16,sweet:14,spice:18,rich:16,honey:16,seaweed:16,protein:18,berry:16,curry:20,truffle:18}[id];
 const isFavorite=id===favoriteFoodId(state.form);
 state.hunger=Math.min(100,state.hunger+baseFullness+(isFavorite?8:0));
 state.growth+=12;state.meals++;state.stageMeals++;
 if(state.form==="egg"&&state.stageMeals>=3){
  state.form="normal";state.stageMeals=0;state.growth=0;state.discovered.push("normal");
  showToast("たまごがかえった！もぐっちが誕生！");
 }else if(state.form==="normal"&&state.stageMeals>=8){
  const winner=Object.entries(state.stats).sort((a,b)=>b[1]-a[1])[0][0];
  const variants={mother:"motherBloom",slender:"slenderWave",stamina:"staminaBolt",sweet:"sweetBerry",spicy:"spicyDragon",rich:"richCrystal"};
  const chosen=(state.specialFoodTally[winner]||0)>=2?variants[winner]:winner;
  state.form=chosen;state.discovered.push(chosen);state.growth=0;
  showToast(`${forms[chosen].name}に進化！`);
 }else{
  showToast(isFavorite?`${f.name}はだいこうぶつ！ごきげんボーナス！`:`${f.name}を食べたよ！ ${f.type==="normal"?"":f.type+"の個性が成長！"}`);
 }
 save();render();
}
function hatchNext(){const old=state.form;state.parentTrait=old;state.generation++;state.form="egg";state.coins+=50;state.hunger=60;state.growth=0;state.meals=0;state.stageMeals=0;state.stats={...defaultStats};state.specialFoodTally={...defaults.specialFoodTally};state.discovered.push("egg");save();showToast("新しい世代が誕生！親の特徴を受け継いだよ");render();}
function randomShopStock(){
 const pool=[...foods];
 const picked=[];
 for(let i=0;i<5;i++){
  const index=Math.floor(Math.random()*pool.length);
  picked.push(pool.splice(index,1)[0].id);
 }
 return picked;
}
function refreshShopIfNeeded(){
 const now=Date.now();
 if(!Array.isArray(state.shopStock)||state.shopStock.length!==5||!state.shopNextRefresh||now>=state.shopNextRefresh){
  state.shopStock=randomShopStock();
  state.shopNextRefresh=now+60*60*1000;
  save();
  return true;
 }
 return false;
}
function updateShopCountdown(){
 const timer=document.getElementById("shop-refresh-countdown");
 if(!timer)return;
 if(refreshShopIfNeeded())renderFoods();
 const remaining=Math.max(0,state.shopNextRefresh-Date.now());
 const totalSeconds=Math.ceil(remaining/1000);
 const minutes=Math.floor(totalSeconds/60);
 const seconds=totalSeconds%60;
 timer.textContent=`${String(minutes).padStart(2,"0")}:${String(seconds).padStart(2,"0")}`;
}
function foodBadge(food){
 const labels={normal:"まんぷく",fire:"ほのお",water:"みず",leaf:"やさい",sweet:"スイーツ",spicy:"スパイス",rich:"ごちそう",mother:"とくべつ",slender:"とくべつ",stamina:"とくべつ"};
 return labels[food.type]||"おすすめ";
}
function foodRank(food){
 if(food.price>=65)return "ごちそう";
 if(food.price>=45)return "レア";
 if(food.price>=30)return "人気";
 return "定番";
}
function renderFoods(){
 refreshShopIfNeeded();
 const wallet=document.getElementById("shop-coins");
 if(wallet)wallet.textContent=`${state.coins} コイン`;
 // 13種類から抽選された5種類だけを、マーケットの棚に表示
 document.getElementById("food-list").innerHTML=state.shopStock.map(id=>foods.find(f=>f.id===id)).filter(Boolean).map((f,index)=>{
  const count=state.inventory[f.id]||0;
  const canBuy=state.coins>=f.price;
  return `<article class="food-item market-food-card" style="--food-order:${index}">
    <div class="market-food-top"><span class="food-badge">${foodBadge(f)}</span><span class="food-rank ${foodRank(f)==="ごちそう"?"rank-feast":foodRank(f)==="レア"?"rank-rare":""}">${foodRank(f)}</span></div>
    <div class="food-emoji market-food-emoji" aria-hidden="true">${f.emoji}</div>
    <div class="food-info market-food-info"><b>${f.name}</b><small>${f.desc}</small></div>
    <div class="market-food-bottom"><span class="food-stock">冷蔵庫に ${count} 個</span><button class="buy-btn" ${canBuy?"":"disabled"} data-buy-food="${f.id}">${canBuy?`🪙 ${f.price} で買う`:"コイン不足"}</button></div>
  </article>`;
 }).join("");
 updateShopCountdown();
 // 冷蔵庫に所持しているごはんを表示
 const fridge=document.getElementById("fridge-food-list");
 if(fridge)fridge.innerHTML=foods.map(f=>{
  const count=state.inventory[f.id]||0;
  return `<div class="fridge-food-item"><span class="fridge-food-emoji">${f.emoji}</span><div class="fridge-food-info"><b>${f.name}</b><small>所持 ${count}個</small></div><button class="fridge-feed-btn" ${count<=0?"disabled":""} data-feed-food="${f.id}">食べさせる</button></div>`;
 }).join("");
}
function renderBook(){const all=["egg","normal","mother","slender","stamina","sweet","spicy","rich","motherBloom","slenderWave","staminaBolt","sweetBerry","spicyDragon","richCrystal"];document.getElementById("book-count").textContent=`${new Set(state.discovered).size} / ${all.length}`;document.getElementById("evolution-map").innerHTML=all.map(k=>{const f=forms[k],seen=state.discovered.includes(k);return `<div class="evo-card ${seen?"":"locked"}"><span class="mini">${seen?f.emoji:"❔"}</span><b>${seen?f.name:"？？？"}</b><small>${seen?f.stage:"まだ出会っていない"}</small></div>`}).join("");}
function render(){
 const f=forms[state.form]||forms.egg;
 const gen=document.getElementById("generation");
 if(gen)gen.textContent=`GEN ${String(state.generation).padStart(2,"0")}`;
 document.getElementById("stage-tag").textContent=f.stage;
 document.getElementById("creature-name").textContent=f.name;
 document.getElementById("creature").dataset.form=f.form;
 document.getElementById("creature").setAttribute("aria-label", `${f.name}。${f.caption}`);
 const creatureCaption=document.getElementById("creature-caption");
 if(creatureCaption)creatureCaption.textContent=f.caption;
 document.getElementById("creature").classList.toggle("is-egg",state.form==="egg");
 document.getElementById("mood").textContent=state.hunger>65?"良好":state.hunger>30?"ふつう":"空腹";
 document.getElementById("health-label").textContent="100/100";
 document.getElementById("health-bar").style.width="100%";
 document.getElementById("fullness-label").textContent=`${state.hunger}/100`;
 document.getElementById("fullness-bar").style.width=state.hunger+"%";
 document.getElementById("satisfaction-label").textContent=state.hunger;
 document.getElementById("satisfaction-bar").style.width=state.hunger+"%";
 document.getElementById("field-coins").textContent=String(state.coins).padStart(8,"0");
 const favorite=foods.find(item=>item.id===favoriteFoodId(state.form))||foods[0];
 document.getElementById("favorite-food").textContent=favorite.emoji;
 document.getElementById("favorite-food").title=`だいこうぶつ：${favorite.name}`;
 const totalFood=Object.values(state.inventory).reduce((a,b)=>a+(Number(b)||0),0);
 const oldFoodCount=document.getElementById("food-count");
 if(oldFoodCount)oldFoodCount.innerHTML=`${totalFood} <small>個</small>`;
 document.getElementById("idle-text").textContent=`累計 ${state.idleMinutes} 分 / 5分ごとに10コイン`;
 document.getElementById("status-name").textContent=f.name;
 document.getElementById("status-gen").textContent=`第${state.generation}世代`;
 document.getElementById("status-stage").textContent=f.stage;
 document.getElementById("status-meals").textContent=state.meals+" 回";
 document.getElementById("status-idle").textContent=state.idleMinutes+" 分";
 document.getElementById("status-next").textContent=state.form==="egg"?`あと${Math.max(0,3-state.stageMeals)}回で孵化`:state.form==="normal"?`あと${Math.max(0,8-state.stageMeals)}回で進化`:"最終進化！";
 const screenTimeMinutes=document.getElementById("screen-time-minutes");
 const screenTimeStatus=document.getElementById("screen-time-status");
 if(screenTimeMinutes)screenTimeMinutes.textContent=state.screenTimeMinutes?`${state.screenTimeMinutes}分`:"--分";
 if(screenTimeStatus)screenTimeStatus.textContent=state.screenTimeGranted?"今日の端末合計":"権限を確認してね";
 document.getElementById("six-stats").innerHTML=[
  ["mother","おふくろ"],["slender","ほそなが"],["stamina","スタミナ"],
  ["sweet","スイート"],["spicy","スパイシー"],["rich","リッチ"]
 ].map(([key,label])=>`<div class="six-stat"><b>${label}</b><div class="stat-track"><i style="width:${Math.min(100,(state.stats[key]||0)*5)}%"></i></div><strong>${state.stats[key]||0}</strong></div>`).join("");
 renderFoods();renderBook();
 const hatchButton=document.getElementById("hatch-button");
 if(hatchButton)hatchButton.hidden=!(state.form!=="egg"&&state.form!=="normal");
}
document.getElementById("reset-btn").addEventListener("click",async()=>{
 if(!confirm("育成データをすべてリセットする？"))return;
 try{
  const plugin=gameStoragePlugin();
  if(plugin){
   await storageWriteQueue;
   await plugin.clearSave();
  }
  localStorage.removeItem("sumahocchi-save");
  state={...defaults,inventory:{...defaults.inventory},stats:{...defaultStats},specialFoodTally:{...defaults.specialFoodTally},lastSeen:Date.now()};
  render();
  showToast("データをリセットしたよ");
 }catch(error){
  console.error("Could not clear saved game data",error);
  showToast("データをリセットできませんでした");
 }
});
document.getElementById("screen-time-refresh").addEventListener("click",()=>refreshScreenTime(true));
document.getElementById("screen-time-settings").addEventListener("click",openScreenTimeSettings);
document.addEventListener("visibilitychange",()=>{
 if(!document.hidden)refreshScreenTime(false);
});
initializeStorage();
