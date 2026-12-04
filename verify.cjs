// Dependency-free regression checks: node verify.cjs
const fs=require('node:fs');
const vm=require('node:vm');
const assert=require('node:assert/strict');
const path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'app.js'),'utf8');
const html=fs.readFileSync(path.join(__dirname,'index.html'),'utf8');
const elements=new Map(),data=new Map();
const element=id=>{if(!elements.has(id))elements.set(id,{value:'',textContent:'',innerHTML:'',classList:{add(){},remove(){},toggle(){}},addEventListener(){},querySelectorAll:()=>[]});return elements.get(id)};
const context=vm.createContext({document:{getElementById:element,querySelectorAll:()=>[],querySelector:()=>null},localStorage:{getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)},crypto:{randomUUID:()=>String(Math.random())},window:{scrollTo(){}},alert(){},confirm:()=>true,console,Date,Set,Number,JSON});
vm.runInContext(source,context);
const run=s=>vm.runInContext(s,context);
run('renderSavedTable=()=>{};showScreen=()=>{};window.downloads=[];downloadBlob=(content,name,type)=>window.downloads.push({content,name,type})');
assert.match(html,/<select class="c-site">[^<]*(?:<option[^>]*>[^<]*<\/option>)*<option>静脈内<\/option>/);
assert.match(html,/希釈時間[\s\S]*?class="c-dilution-time"/);
assert.match(run('dosingFieldsHtml(animal(),0)'),/d-time[\s\S]*?投与時イソフルラン/);
assert.match(run('dosingFieldsHtml(animal(),0)'),/d-conc[\s\S]*?投与した液量[\s\S]*?d-volume/);
assert.equal(run('dosingFieldsHtml(animal(),0).includes("required")'),false);
run(`session.cages[0].animals.push(animal(1));applyCageDosing(session.cages[0],'dosingPresence','あり');applyCageDosing(session.cages[0],'dosingSite','静脈内');session.cages[0].dosingDefaults.dilutionTime='10:30';session.cages[0].animals[0].dosingTime='10:35';session.cages[0].animals[0].dosingVolume='125.5';saveCurrentDay()`);
let rows=JSON.parse(data.get('experimentRecords_v3'));
assert.equal(rows.length,2);assert.equal(rows[0].dosingSite,'静脈内');assert.equal(rows[1].dosingSite,'静脈内');assert.equal(rows[0].dosingTime,'10:35');assert.equal(rows[0].dosingVolume,'125.5');assert.equal(rows[1].dosingTime,'');assert.equal(rows[1].dosingVolume,'');assert.equal(rows[1].dilutionTime,'10:30');
run(`savedRecords=loadJSON(STORAGE_KEY,[]);const legacy={...savedRecords[0],id:'legacy'};delete legacy.dosingTime;delete legacy.dosingVolume;delete legacy.dilutionTime;savedRecords.push(legacy);saveJSON(STORAGE_KEY,savedRecords);savedRecords=loadJSON(STORAGE_KEY,[]);exportCSV();selectedRecordIds.add(savedRecords[0].id);exportSelectedCSV();exportBackup()`);
const downloads=run('window.downloads');
const lines=downloads[0].content.slice(1).split('\r\n');
assert.equal(downloads[0].content.charCodeAt(0),0xfeff);assert.equal(lines[0].split(',').length,28);assert.ok(lines[1].endsWith('"10:30","10:35","125.5"'));assert.ok(lines[3].endsWith(',,,'));assert.equal(downloads[1].content.split('\r\n').length,2);assert.equal(JSON.parse(downloads[2].content).records[0].dosingVolume,'125.5');
run(`session=createEmptySession();session.cages[0].animals[0].dosingTime='11:00';session.cages[0].animals[0].dosingVolume='100';applyCageDosing(session.cages[0],'dosingPresence','なし')`);
assert.equal(run('session.cages[0].animals[0].dosingTime'),'');assert.equal(run('session.cages[0].animals[0].dosingVolume'),'');
// Service worker retains all local assets and uses a fresh cache version.
const sw=fs.readFileSync(path.join(__dirname,'service-worker.js'),'utf8');
assert.match(sw,/experiment-app-v8-2/);for(const file of ['index.html','style.css','app.js','manifest.json'])assert.ok(sw.includes(file));
(async()=>{
 await run(`importBackup({target:{files:[{text:async()=>JSON.stringify({records:savedRecords})}],value:'backup'}})`);
 assert.equal(run('savedRecords.length'),3);assert.equal(run('savedRecords[0].dosingTime'),'10:35');
 console.log('PASS: field placement, optional inputs, cage propagation, decimal volume, local persistence/reload, legacy records, all/selected CSV, backup/import, dosing clearing, offline asset configuration');
})().catch(e=>{console.error(e);process.exitCode=1});
