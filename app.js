const STORAGE_KEY="experimentRecords_v3";
const PERSONS=["","渡邊　周一","髙橋　里津","臼井　淳真","島田　港","濱野　稜太","高山　佳大"];
const DEFAULT_COLORS=["赤","青","緑","橙","白"];
let savedRecords=loadJSON(STORAGE_KEY,[]);
let selectedRecordIds=new Set();
let session=createEmptySession();
let selectedCommon={water:"",food:"",bedding:""};
let currentMeasurementCage=0,currentDosingCage=0;
const $=id=>document.getElementById(id);

function animal(index=0){return{color:DEFAULT_COLORS[index]||"",measurer:"",recorder:"",isoMeasure:"",rightThickness:"",rightWidth:"",leftThickness:"",leftWidth:"",weight:"",measurementMemo:"",dosingPresence:"",dosingTime:"",dosingVolume:"",isoDose:"",syringesUsed:"",syringesDiscarded:"",dosingPeriod:"",dosingSite:"",dosingDrug:"",drugConcentration:"",dosingMemo:""}}
function cage(){return{cageNumber:"",dosingDefaults:{dilutionTime:"",dosingPresence:"",dosingPeriod:"",dosingSite:"",dosingDrug:"",drugConcentration:""},animals:[animal(0)]}}
function createEmptySession(){return{common:{date:"",expNo:"",infectionWeeks:"",water:"",food:"",bedding:"",memo:""},cages:[cage()]}}
function loadJSON(k,f){try{const v=localStorage.getItem(k);return v?JSON.parse(v):f}catch{return f}}
function saveJSON(k,v){localStorage.setItem(k,JSON.stringify(v))}
function intBlank(v){if(v==="")return"";const n=Number(v);return Number.isFinite(n)?String(Math.trunc(n)):""}
function dec2Blank(v){if(v==="")return"";const n=Number(v);return Number.isFinite(n)?n.toFixed(2):""}
function normalizeAnimal(a){["rightThickness","rightWidth","leftThickness","leftWidth","weight"].forEach(k=>a[k]=dec2Blank(a[k]));["isoMeasure","isoDose","syringesUsed","syringesDiscarded"].forEach(k=>a[k]=intBlank(a[k]))}
function showScreen(step){["stepCommon","stepMeasurement","stepDosing"].forEach(id=>$(id).classList.remove("active"));$(step===1?"stepCommon":step===2?"stepMeasurement":"stepDosing").classList.add("active");$("stepIndicator").textContent=`Step ${step} / 3`;window.scrollTo({top:0,behavior:"smooth"})}
function setupSegmented(container,onChange){container.querySelectorAll("button").forEach(btn=>btn.onclick=()=>{container.querySelectorAll("button").forEach(b=>b.classList.remove("selected"));btn.classList.add("selected");onChange(btn.dataset.value)})}
function syncSegmented(container,value){container.querySelectorAll("button").forEach(b=>b.classList.toggle("selected",b.dataset.value===value))}
document.querySelectorAll(".segmented[data-group]").forEach(g=>setupSegmented(g,v=>selectedCommon[g.dataset.group]=v));
function captureCommon(){session.common={date:$("commonDate").value,expNo:$("commonExpNo").value.trim(),infectionWeeks:$("commonInfectionWeeks").value,water:selectedCommon.water,food:selectedCommon.food,bedding:selectedCommon.bedding,memo:$("commonMemo").value.trim()}}

function personOptions(selected){
 return PERSONS.map((p,i)=>`<option value="${p}"${p===selected?" selected":""}>${i===0?"未選択":p}</option>`).join("");
}
function fillBlankSiblings(cageIndex,key,value,fromIndex){
 if(fromIndex!==0||!value)return;
 session.cages[cageIndex].animals.forEach((a,i)=>{if(i!==0&&!a[key])a[key]=value});
}

function renderMeasurement(){
 const c=session.cages[currentMeasurementCage];
 $("measurementCageProgress").textContent=`ケージ ${currentMeasurementCage+1} / ${session.cages.length}`;
 $("measurementCageNumber").value=c.cageNumber??"";
 const host=$("measurementAnimals");host.innerHTML="";
 c.animals.forEach((a,index)=>{
   const node=$("measurementAnimalTemplate").content.cloneNode(true);
   const root=node.querySelector(".animal-card");
   root.querySelector(".animal-title").textContent=`個体 ${index+1}`;
   const summaryText=root.querySelector(".animal-summary-text");
   const updateMeasurementSummary=()=>{
     const parts=[];
     if(a.color) parts.push(a.color);
     if(a.weight) parts.push(`体重 ${a.weight} g`);
     if(a.measurer) parts.push(a.measurer);
     summaryText.textContent=parts.join("｜") || "未入力";
   };
   updateMeasurementSummary();
   const toggleButton=root.querySelector(".animal-toggle");
   toggleButton.addEventListener("click",()=>root.classList.toggle("collapsed"));
   root.querySelector(".m-color").value=a.color;
   root.querySelector(".m-measurer").innerHTML=personOptions(a.measurer);
   root.querySelector(".m-recorder").innerHTML=personOptions(a.recorder);
   root.querySelector(".m-iso-measure").value=a.isoMeasure;
   root.querySelector(".m-r-thick").value=a.rightThickness;
   root.querySelector(".m-r-width").value=a.rightWidth;
   root.querySelector(".m-l-thick").value=a.leftThickness;
   root.querySelector(".m-l-width").value=a.leftWidth;
   root.querySelector(".m-weight").value=a.weight;
   root.querySelector(".m-memo").value=a.measurementMemo;

   const bind=(sel,key,transform=v=>v)=>{
     const e=root.querySelector(sel);
     ["input","change"].forEach(evt=>e.addEventListener(evt,()=>{
       const old=a[key]; a[key]=transform(e.value);
       updateMeasurementSummary();
       if((key==="measurer"||key==="recorder")&&index===0){
         fillBlankSiblings(currentMeasurementCage,key,a[key],index);
         renderMeasurement();
       }
     }));
   };
   bind(".m-color","color");
   bind(".m-measurer","measurer");bind(".m-recorder","recorder");
   bind(".m-iso-measure","isoMeasure",intBlank);
   bind(".m-r-thick","rightThickness");bind(".m-r-width","rightWidth");
   bind(".m-l-thick","leftThickness");bind(".m-l-width","leftWidth");
   bind(".m-weight","weight");bind(".m-memo","measurementMemo");

   root.querySelector(".remove-animal").addEventListener("click",()=>{
     if(c.animals.length===1){alert("このケージには最低1匹必要です。");return}
     if(confirm(`個体 ${index+1} を削除しますか？`)){c.animals.splice(index,1);renderMeasurement()}
   });
   host.appendChild(node);
 });
}
$("measurementCageNumber").addEventListener("input",()=>session.cages[currentMeasurementCage].cageNumber=$("measurementCageNumber").value);

function dosingFieldsHtml(a,index){
 return `<label>投与時刻（24時間表記）<input type="text" inputmode="text" placeholder="10:30" pattern="(?:[01][0-9]|2[0-3]):[0-5][0-9]" maxlength="5" class="d-time"></label>
 <label>投与時イソフルラン量<div class="unit-input"><input type="number" inputmode="numeric" step="1" class="d-iso-dose"><span>µL</span></div></label>
 <div class="grid2">
 <label>使用シリンジ数<div class="unit-input"><input type="number" inputmode="numeric" step="1" class="d-syr-used"><span>本</span></div></label>
 <label>廃棄シリンジ数<div class="unit-input"><input type="number" inputmode="numeric" step="1" class="d-syr-discarded"><span>本</span></div></label>
 </div>
 <label>投与期間<select class="d-period"><option value="">未選択</option><option>投与中</option><option>感染のみ</option><option>投与開始</option><option>終了</option></select></label>
 <label>投与部位<select class="d-site"><option value="">未選択</option><option>皮下</option><option>感染部位</option><option>経口</option><option>腹腔内</option><option>静脈内</option></select></label>
 <label>投与薬剤<select class="d-drug"><option value="">未選択</option><option>OnA</option><option>AmB</option></select></label>
 <label>薬剤濃度<div class="unit-input"><input type="number" inputmode="decimal" step="any" class="d-conc"><span>µg/kg</span></div></label>
 <label>投与した液量（µL）<div class="unit-input"><input type="number" inputmode="decimal" step="any" min="0" class="d-volume"><span>µL</span></div></label>`;
}

const COMMON_DOSING_FIELDS=["dosingPeriod","dosingSite","dosingDrug","drugConcentration"];
const DOSING_DATA_FIELDS=["dosingTime","dosingVolume","isoDose","syringesUsed","syringesDiscarded",...COMMON_DOSING_FIELDS];
function applyCageDosing(c,key,value){
  if(!c.dosingDefaults)c.dosingDefaults={};
  c.dosingDefaults[key]=value;
  c.animals.forEach(a=>{
    if(key==="dosingPresence"){
      a.dosingPresence=value;
      if(value==="なし")DOSING_DATA_FIELDS.forEach(k=>a[k]="");
      if(value==="あり")COMMON_DOSING_FIELDS.forEach(k=>a[k]=c.dosingDefaults[k]||"");
    }else if(a.dosingPresence==="あり") a[key]=value;
  });
}
function renderCageDosingDefaults(c){
  const defaults=c.dosingDefaults||(c.dosingDefaults={dilutionTime:"",dosingPresence:"",dosingPeriod:"",dosingSite:"",dosingDrug:"",drugConcentration:""});
  const root=$("dosingCageDefaults");
  const dilutionTime=root.querySelector(".c-dilution-time");
  dilutionTime.value=defaults.dilutionTime??"";
  dilutionTime.oninput=()=>{defaults.dilutionTime=dilutionTime.value};
  const presence=root.querySelector(".c-dosing-presence");
  setupSegmented(presence,v=>{applyCageDosing(c,"dosingPresence",v);renderDosing()});
  syncSegmented(presence,defaults.dosingPresence||"");
  const binding=[[".c-period","dosingPeriod"],[".c-site","dosingSite"],[".c-drug","dosingDrug"],[".c-conc","drugConcentration"]];
  binding.forEach(([selector,key])=>{
    const el=root.querySelector(selector);
    el.value=defaults[key]??"";
    // Using change avoids destroying the active input while typing.
    el.onchange=()=>{applyCageDosing(c,key,el.value);renderDosing()};
  });
}
function renderDosing(){
 const c=session.cages[currentDosingCage];
 $("dosingCageProgress").textContent=`ケージ ${currentDosingCage+1} / ${session.cages.length}`;
 $("dosingCageSummary").textContent=`ケージ番号：${c.cageNumber||"未入力"}｜${c.animals.length}匹`;
  renderCageDosingDefaults(c);
 const host=$("dosingAnimals");host.innerHTML="";
 c.animals.forEach((a,index)=>{
   const node=$("dosingAnimalTemplate").content.cloneNode(true);
   const root=node.querySelector(".animal-card");
   root.querySelector(".animal-title").textContent=`個体 ${index+1}`;
   const dosingSummaryText=root.querySelector(".animal-summary-text");
   const refreshDosingSummary=()=>{
     const parts=[];
     if(a.color) parts.push(a.color);
     if(a.dosingPresence) parts.push(`投与${a.dosingPresence}`);
     if(a.dosingDrug) parts.push(a.dosingDrug);
     dosingSummaryText.textContent=parts.join("｜") || "未入力";
   };
   refreshDosingSummary();
   const toggleButton=root.querySelector(".animal-toggle");
   toggleButton.addEventListener("click",()=>root.classList.toggle("collapsed"));
   root.querySelector(".mini-summary").textContent=`${a.color||"色未選択"}｜感染週数 ${session.common.infectionWeeks||"未入力"}｜測定者 ${a.measurer||"未選択"}｜記録者 ${a.recorder||"未選択"}`;
   const presence=root.querySelector(".dosing-presence");
   setupSegmented(presence,v=>{
     a.dosingPresence=v;
     refreshDosingSummary();
     if(v==="なし")DOSING_DATA_FIELDS.forEach(k=>a[k]="");
    if(v==="あり")COMMON_DOSING_FIELDS.forEach(k=>{if(!a[k])a[k]=c.dosingDefaults?.[k]||""});
     renderDosing();
   });
   syncSegmented(presence,a.dosingPresence);
   const fields=root.querySelector(".dosing-fields");
   if(a.dosingPresence==="あり"){
     fields.innerHTML=dosingFieldsHtml(a,index);
     const bindings=[[".d-time","dosingTime",v=>v],[".d-volume","dosingVolume",v=>v],[".d-iso-dose","isoDose",intBlank],[".d-syr-used","syringesUsed",intBlank],[".d-syr-discarded","syringesDiscarded",intBlank],[".d-period","dosingPeriod",v=>v],[".d-site","dosingSite",v=>v],[".d-drug","dosingDrug",v=>v],[".d-conc","drugConcentration",v=>v]];
     bindings.forEach(([sel,key,transform])=>{
       const e=fields.querySelector(sel);e.value=a[key]??"";
       ["input","change"].forEach(evt=>e.addEventListener(evt,()=>{
         a[key]=transform(e.value);
         refreshDosingSummary();
         if(key==="dosingSite"&&index===0){
           fillBlankSiblings(currentDosingCage,key,a[key],index);
           renderDosing();
         }
       }));
     });
   }
   const memo=root.querySelector(".d-memo");memo.value=a.dosingMemo;memo.addEventListener("input",()=>a.dosingMemo=memo.value);
   host.appendChild(node);
 });
}

$("toMeasurement").addEventListener("click",()=>{captureCommon();currentMeasurementCage=0;renderMeasurement();showScreen(2)});
$("backToCommon").addEventListener("click",()=>showScreen(1));
$("addCageMeasurement").addEventListener("click",()=>{session.cages.push(cage());currentMeasurementCage=session.cages.length-1;renderMeasurement()});
$("addAnimalMeasurement").addEventListener("click",()=>{
 const c=session.cages[currentMeasurementCage];
 if(c.animals.length>=5){alert("1ケージは最大5匹です。");return}
 const a=animal(c.animals.length);
 if(c.animals[0]){a.measurer=c.animals[0].measurer;a.recorder=c.animals[0].recorder}
 c.animals.push(a);renderMeasurement()
});
$("measurementPrevCage").addEventListener("click",()=>{if(currentMeasurementCage>0){session.cages[currentMeasurementCage].animals.forEach(normalizeAnimal);currentMeasurementCage--;renderMeasurement()}});
$("measurementNextCage").addEventListener("click",()=>{session.cages[currentMeasurementCage].animals.forEach(normalizeAnimal);if(currentMeasurementCage<session.cages.length-1){currentMeasurementCage++;renderMeasurement()}else{session.cages.push(cage());currentMeasurementCage++;renderMeasurement()}});
$("toDosing").addEventListener("click",()=>{
 session.cages.forEach(c=>c.animals.forEach(normalizeAnimal));
 $("dosingDecisionModal").classList.remove("hidden");
});
$("dosingYes").addEventListener("click",()=>{
 $("dosingDecisionModal").classList.add("hidden");
 currentDosingCage=0;renderDosing();showScreen(3);
});
$("dosingNo").addEventListener("click",()=>{
 $("dosingDecisionModal").classList.add("hidden");
 session.cages.forEach(c=>c.animals.forEach(a=>{
   a.dosingPresence="なし";
   [...DOSING_DATA_FIELDS,"dosingMemo"].forEach(k=>a[k]="");
 }));
 saveCurrentDay();
});
$("dosingCancel").addEventListener("click",()=>$("dosingDecisionModal").classList.add("hidden"));
$("backToMeasurement").addEventListener("click",()=>{currentMeasurementCage=Math.min(currentDosingCage,session.cages.length-1);renderMeasurement();showScreen(2)});
$("dosingPrevCage").addEventListener("click",()=>{if(currentDosingCage>0){currentDosingCage--;renderDosing()}});
$("dosingNextCage").addEventListener("click",()=>{if(currentDosingCage<session.cages.length-1){currentDosingCage++;renderDosing()}});

function buildMemo(c,m,d){const p=[];if(c?.trim())p.push(c.trim());if(m?.trim())p.push(`計測：${m.trim()}`);if(d?.trim())p.push(`投与：${d.trim()}`);return p.join(" / ")}
function saveCurrentDay(){
 const invalid=document.querySelector('#stepDosing.active .c-dilution-time:invalid, #stepDosing.active .d-time:invalid, #stepDosing.active .d-volume:invalid');
 if(invalid){invalid.reportValidity();return}
 captureCommon();session.cages.forEach(c=>c.animals.forEach(normalizeAnimal));
 const rows=[];
 session.cages.forEach(c=>c.animals.forEach(a=>rows.push({
   id:crypto.randomUUID?crypto.randomUUID():`${Date.now()}-${Math.random()}`,
   date:session.common.date,expNo:session.common.expNo,cage:c.cageNumber,color:a.color,
   water:session.common.water,food:session.common.food,bedding:session.common.bedding,
   infectionWeeks:session.common.infectionWeeks,rightThickness:a.rightThickness,rightWidth:a.rightWidth,leftThickness:a.leftThickness,leftWidth:a.leftWidth,weight:a.weight,
   dilutionTime:c.dosingDefaults?.dilutionTime??"",dosingTime:a.dosingTime??"",dosingVolume:a.dosingVolume??"",
   isoMeasure:a.isoMeasure,isoDose:a.isoDose,syringesUsed:a.syringesUsed,syringesDiscarded:a.syringesDiscarded,
   dosingPeriod:a.dosingPeriod,dosingSite:a.dosingSite,dosingDrug:a.dosingDrug,drugConcentration:a.drugConcentration,
   measurer:a.measurer,recorder:a.recorder,memo:buildMemo(session.common.memo,a.measurementMemo,a.dosingMemo),dosingPresence:a.dosingPresence
 })));
 savedRecords.push(...rows);saveJSON(STORAGE_KEY,savedRecords);renderSavedTable();alert(`${rows.length}匹分を保存しました。`);
 session=createEmptySession();selectedCommon={water:"",food:"",bedding:""};$("commonExpNo").value="";$("commonInfectionWeeks").value="";$("commonMemo").value="";document.querySelectorAll(".segmented[data-group] button").forEach(b=>b.classList.remove("selected"));$("commonDate").valueAsDate=new Date();showScreen(1)
}
$("saveDay").addEventListener("click",saveCurrentDay);

function renderSavedTable(){
 const host=$("savedGroups");
 host.innerHTML="";

 if(savedRecords.length===0){
   host.innerHTML='<p class="hint">保存済みデータはありません。</p>';
   updateSelectionStatus();
   return;
 }

 const groups={};
 savedRecords.forEach(r=>{
   const key=r.date||"日付未入力";
   if(!groups[key])groups[key]=[];
   groups[key].push(r);
 });

 const dates=Object.keys(groups).sort((a,b)=>{
   if(a==="日付未入力")return 1;
   if(b==="日付未入力")return -1;
   return b.localeCompare(a);
 });

 dates.forEach(date=>{
   const records=groups[date];
   const group=document.createElement("div");
   group.className="saved-date-group";

   const header=document.createElement("div");
   header.className="saved-date-header";

   const dayCheck=document.createElement("input");
   dayCheck.type="checkbox";
   dayCheck.setAttribute("aria-label",`${date} のデータをすべて選択`);
   const selectedCount=records.filter(r=>selectedRecordIds.has(r.id)).length;
   dayCheck.checked=selectedCount===records.length && records.length>0;
   dayCheck.indeterminate=selectedCount>0 && selectedCount<records.length;
   dayCheck.addEventListener("change",()=>{
     records.forEach(r=>dayCheck.checked?selectedRecordIds.add(r.id):selectedRecordIds.delete(r.id));
     renderSavedTable();
   });

   const toggle=document.createElement("button");
   toggle.type="button"; toggle.className="saved-date-toggle"; toggle.textContent="▼";
   toggle.setAttribute("aria-label",`${date} の表示を開閉`);
   toggle.addEventListener("click",()=>group.classList.toggle("collapsed"));

   const title=document.createElement("div"); title.className="saved-date-title"; title.textContent=date;
   const meta=document.createElement("div"); meta.className="saved-date-meta";
   const expNos=[...new Set(records.map(r=>r.expNo).filter(Boolean))];
   meta.textContent=`${records.length}匹${expNos.length?`｜EXP No. ${expNos.join(", ")}`:""}`;
   header.append(dayCheck,toggle,title,meta);

   const body=document.createElement("div"); body.className="saved-date-body";
   const wrap=document.createElement("div"); wrap.className="saved-table-wrap";
   const table=document.createElement("table"); table.className="saved-record-table";
   table.innerHTML=`<thead><tr><th>選択</th><th>EXP No.</th><th>ケージ</th><th>色</th><th>右厚</th><th>右幅</th><th>左厚</th><th>左幅</th><th>体重</th><th>投与</th><th></th></tr></thead>`;
   const tbody=document.createElement("tbody");

   records.forEach(r=>{
     const tr=document.createElement("tr");
     const selectTd=document.createElement("td");
     const check=document.createElement("input"); check.type="checkbox"; check.checked=selectedRecordIds.has(r.id);
     check.setAttribute("aria-label",`${date} ${r.color||""} を選択`);
     check.addEventListener("change",()=>{check.checked?selectedRecordIds.add(r.id):selectedRecordIds.delete(r.id);renderSavedTable()});
     selectTd.appendChild(check); tr.appendChild(selectTd);
     [r.expNo,r.cage,r.color,r.rightThickness,r.rightWidth,r.leftThickness,r.leftWidth,r.weight,r.dosingPresence].forEach(v=>{const td=document.createElement("td");td.textContent=v??"";tr.appendChild(td)});
     const actionTd=document.createElement("td"); const del=document.createElement("button"); del.type="button"; del.textContent="削除"; del.className="small secondary";
     del.addEventListener("click",()=>{if(confirm("この1行を削除しますか？")){savedRecords=savedRecords.filter(x=>x.id!==r.id);selectedRecordIds.delete(r.id);saveJSON(STORAGE_KEY,savedRecords);renderSavedTable()}});
     actionTd.appendChild(del); tr.appendChild(actionTd); tbody.appendChild(tr);
   });

   table.appendChild(tbody); wrap.appendChild(table); body.appendChild(wrap); group.append(header,body); host.appendChild(group);
 });
 updateSelectionStatus();
}
function updateSelectionStatus(){$("selectionStatus").textContent=`${selectedRecordIds.size}件選択中`}
function csvEscape(v){if(v===null||v===undefined||v==="")return"";return `"${String(v).replaceAll('"','""')}"`}
function exportCSVRows(rows, filename="experiment_data.csv"){
 const header=["年月日","EXP No.","ケージ番号","色","水","餌","床敷き","感染週数","右足厚さ (mm)","右足幅 (mm)","左足厚さ (mm)","左足幅 (mm)","体重 (g)","計測時イソフルラン量 (µL)","投与時イソフルラン量 (µL)","使用シリンジ数 (本)","廃棄シリンジ数 (本)","投与期間","投与部位","投与薬剤","薬剤濃度 (µg/kg)","測定者","計測記録者","","備考","希釈時間","投与時刻","投与した液量 (µL)"];
 const lines=[header.map(csvEscape).join(",")];
 rows.forEach(r=>lines.push([r.date,r.expNo,r.cage,r.color,r.water,r.food,r.bedding,r.infectionWeeks,r.rightThickness,r.rightWidth,r.leftThickness,r.leftWidth,r.weight,r.isoMeasure,r.isoDose,r.syringesUsed,r.syringesDiscarded,r.dosingPeriod,r.dosingSite,r.dosingDrug,r.drugConcentration,r.measurer,r.recorder,"",r.memo,r.dilutionTime,r.dosingTime,r.dosingVolume].map(csvEscape).join(",")));
 downloadBlob("\uFEFF"+lines.join("\r\n"),filename,"text/csv;charset=utf-8")
}
function exportCSV(){exportCSVRows(savedRecords,"experiment_data.csv")}
function exportSelectedCSV(){
 const rows=savedRecords.filter(r=>selectedRecordIds.has(r.id));
 if(rows.length===0){alert("出力するデータを選択してください。");return}
 exportCSVRows(rows,"experiment_data_selected.csv")
}
function exportBackup(){downloadBlob(JSON.stringify({app:"experiment-data-v3",version:3,exportedAt:new Date().toISOString(),records:savedRecords},null,2),"experiment_backup.json","application/json")}
async function importBackup(e){const f=e.target.files?.[0];if(!f)return;try{const d=JSON.parse(await f.text());if(!Array.isArray(d.records))throw 0;if(confirm(`バックアップから${d.records.length}件を読み込みます。現在の保存データは置き換わります。`)){savedRecords=d.records;selectedRecordIds.clear();saveJSON(STORAGE_KEY,savedRecords);renderSavedTable();alert("バックアップを読み込みました。")}}catch{alert("バックアップを読み込めませんでした。")}e.target.value=""}
function downloadBlob(c,n,t){const b=new Blob([c],{type:t}),u=URL.createObjectURL(b),a=document.createElement("a");a.href=u;a.download=n;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),1000)}
$("csvButton").addEventListener("click",exportCSV);
$("selectedCsvButton").addEventListener("click",exportSelectedCSV);
$("selectAllSaved").addEventListener("click",()=>{selectedRecordIds=new Set(savedRecords.map(r=>r.id));renderSavedTable()});
$("clearSavedSelection").addEventListener("click",()=>{selectedRecordIds.clear();renderSavedTable()});
$("backupButton").addEventListener("click",exportBackup);
$("restoreInput").addEventListener("change",importBackup);
$("commonDate").valueAsDate=new Date();renderSavedTable();

function setAllPanels(containerId, open){
  document.querySelectorAll(`#${containerId} .animal-panel`).forEach(panel=>{
    panel.classList.toggle("collapsed", !open);
  });
}
$("collapseAllMeasurement").addEventListener("click",()=>setAllPanels("measurementAnimals",false));
$("expandAllMeasurement").addEventListener("click",()=>setAllPanels("measurementAnimals",true));
$("collapseAllDosing").addEventListener("click",()=>setAllPanels("dosingAnimals",false));
$("expandAllDosing").addEventListener("click",()=>setAllPanels("dosingAnimals",true));

