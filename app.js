"use strict";
(()=>{
 const D=DBDesign,$=id=>document.getElementById(id),S="http://www.w3.org/2000/svg",storageKey="db-design-studio:v1";
 const create=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;};
 const svg=(tag,attr={})=>{const e=document.createElementNS(S,tag);for(const [k,v] of Object.entries(attr))e.setAttribute(k,String(v));return e;};
 let model=D.sample(),selected=model.tables[0].id,zoom=1,revision=0,saveTimer,activeCompile,confirmAction,drag=null;
 const id=()=>typeof crypto!=="undefined"&&typeof crypto.randomUUID==="function"?crypto.randomUUID():"id-"+Date.now().toString(36)+"-"+(++revision).toString(36)+"-"+Math.random().toString(36).slice(2,8);
 try{const saved=localStorage.getItem(storageKey);if(saved){model=D.parseDesign(JSON.parse(saved));selected=model.tables[0]?.id||null;}}catch{$("storage").textContent="端末内保存を利用できません。";}
 const table=key=>model.tables.find(t=>t.id===key),column=(t,key)=>t?.columns.find(c=>c.id===key);
 const label=(t,c)=>(t?.name||"（名前未入力）")+"."+(c?.name||"（名前未入力）");
 const status=t=>{$("status").textContent=t;};
 function persist(){clearTimeout(saveTimer);saveTimer=setTimeout(()=>{try{localStorage.setItem(storageKey,JSON.stringify(model));$("storage").textContent="端末内に自動保存済み";}catch{$("storage").textContent="端末内保存できません。設計ファイルを保存してください。";}},120);}
 window.addEventListener("pagehide",()=>{try{localStorage.setItem(storageKey,JSON.stringify(model));}catch{}});
 function change(){persist();status("");}
 function selectTable(key,diagram=true){selected=key;renderNavigator();renderEditor();if(diagram)renderDiagram();else for(const card of $("cards").children)card.classList.toggle("selected",card.dataset.table===key);}
 function newColumn(name="column"){return {id:id(),name,type:"varchar",pk:false,nullable:true,unique:false,index:false,auto:false,defaultKind:"none",defaultValue:""};}
 function uniqueTableName(){let n=model.tables.length+1;while(model.tables.some(t=>t.name.toLowerCase()==="table_"+n))n++;return "table_"+n;}
 function uniqueColumnName(t){let n=t.columns.length+1;while(t.columns.some(c=>c.name.toLowerCase()==="column_"+n))n++;return "column_"+n;}
 function renderNavigator(){
  $("table-count").textContent=model.tables.length+"件";$("add-table").disabled=model.tables.length>=30;
  $("table-list").replaceChildren(...model.tables.map(t=>{const b=create("button",undefined,"table-nav");b.type="button";b.setAttribute("aria-pressed",String(t.id===selected));b.append(create("strong",t.name||"（名前未入力）"),create("span",t.columns.length+"項目"));b.addEventListener("click",()=>{selectTable(t.id);focusTable(t.id);});return b;}));
 }
 function focusTable(key){const t=table(key);if(!t)return;const scroll=$("canvas-scroll");const card=cardsById.get(key);if(!card)return;const x=t.x*zoom,y=t.y*zoom;const width=card.offsetWidth*zoom,height=card.offsetHeight*zoom;if(x<scroll.scrollLeft||x+width>scroll.scrollLeft+scroll.clientWidth)scroll.scrollLeft=Math.max(0,x-20);if(y<scroll.scrollTop||y+height>scroll.scrollTop+scroll.clientHeight)scroll.scrollTop=Math.max(0,y-20);}
 const cardsById=new Map(),rowsById=new Map();
 function resizeWorld(){
  let w=850,h=650;
  for(const t of model.tables){const c=cardsById.get(t.id);w=Math.max(w,t.x+(c?.offsetWidth||245)+100);h=Math.max(h,t.y+(c?.offsetHeight||75)+100);}
  const space=$("world-space"),world=$("world"),lines=$("lines");
  world.style.width=w+"px";world.style.height=h+"px";world.style.transform="scale("+zoom+")";
  space.style.width=Math.ceil(w*zoom)+"px";space.style.height=Math.ceil(h*zoom)+"px";lines.setAttribute("width",w);lines.setAttribute("height",h);lines.setAttribute("viewBox","0 0 "+w+" "+h);
 }
 function renderDiagram(){
  cardsById.clear();rowsById.clear();const cards=[];
  for(const t of model.tables){
   const card=create("article",undefined,"db-card"+(t.id===selected?" selected":""));
   card.dataset.table=t.id;card.style.left=t.x+"px";card.style.top=t.y+"px";card.setAttribute("aria-label",t.name+" テーブル");
   const head=create("div",undefined,"card-head");head.tabIndex=0;head.setAttribute("role","button");head.setAttribute("aria-label",t.name+" を編集・移動");head.append(create("strong",t.name||"（名前未入力）"),create("small","移動"));
   head.addEventListener("pointerdown",e=>beginDrag(e,t,card,head));
   head.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();selectTable(t.id,false);return;}const vector={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(vector){e.preventDefault();const step=e.shiftKey?50:10;t.x=Math.min(12000,Math.max(0,t.x+step*vector[0]));t.y=Math.min(12000,Math.max(0,t.y+step*vector[1]));card.style.left=t.x+"px";card.style.top=t.y+"px";resizeWorld();drawLines();change();}});
   card.append(head);
   for(const c of t.columns){
    const row=create("div",undefined,"db-row");row.dataset.column=c.id;
    const flags=[c.pk?"主":null,model.relations.some(r=>r.fromColumn===c.id)?"外":null,c.unique?"一":null].filter(Boolean).join(" ");
    row.append(create("span",flags,"key"),create("span",c.name||"（未入力）","colname"),create("span",D.types[c.type],"dtype"));
    row.title=[c.name,D.types[c.type],c.pk?"主キー":"",c.nullable?"NULL可":"NULL不可",c.auto?"自動採番":""].filter(Boolean).join(" ・ ");
    row.addEventListener("click",()=>{selectTable(t.id);const detail=$("column-list").querySelector('[data-column="'+c.id+'"]');if(detail){detail.open=true;detail.scrollIntoView({block:"nearest"});}});card.append(row);rowsById.set(c.id,row);
   }
   if(!t.columns.length)card.append(create("div","カラムなし","db-row"));
   cardsById.set(t.id,card);cards.push(card);
  }
  $("cards").replaceChildren(...cards);$("empty-canvas").hidden=cards.length!==0;resizeWorld();drawLines();
 }
 function drawLines(){
  const lines=$("lines"),defs=svg("defs"),marker=svg("marker",{id:"arrow",markerWidth:8,markerHeight:8,refX:7,refY:4,orient:"auto",markerUnits:"userSpaceOnUse"});marker.append(svg("path",{d:"M0 0 L8 4 L0 8 Z",fill:"#387985"}));defs.append(marker);const parts=[defs];
  for(const r of model.relations){
   const a=table(r.fromTable),b=table(r.toTable),ca=cardsById.get(r.fromTable),cb=cardsById.get(r.toTable),ra=rowsById.get(r.fromColumn),rb=rowsById.get(r.toColumn);
   if(!a||!b||!ca||!cb||!ra||!rb)continue;
   const y1=a.y+ra.offsetTop+ra.offsetHeight/2,y2=b.y+rb.offsetTop+rb.offsetHeight/2;
   let x1,x2,d;
   if(a.id===b.id){x1=a.x+ca.offsetWidth;x2=x1;const out=x1+65;d="M"+x1+" "+y1+" C"+out+" "+y1+" "+out+" "+y2+" "+x2+" "+y2;}
   else{const right=a.x<b.x;x1=right?a.x+ca.offsetWidth:a.x;x2=right?b.x:b.x+cb.offsetWidth;const bend=Math.max(30,Math.abs(x2-x1)*.48);d="M"+x1+" "+y1+" C"+(x1+(right?bend:-bend))+" "+y1+" "+(x2+(right?-bend:bend))+" "+y2+" "+x2+" "+y2;}
   parts.push(svg("path",{d,fill:"none",stroke:"#387985","stroke-width":2.4,"marker-end":"url(#arrow)"}));
   parts.push(svg("circle",{cx:x1,cy:y1,r:3.3,fill:"#387985"}));
  }
  lines.replaceChildren(...parts);
 }
 function beginDrag(e,t,card,head){
  if(e.button!==0||drag)return;selectTable(t.id,false);
  const scroll=$("canvas-scroll");drag={pointer:e.pointerId,t,card,head,x:e.clientX,y:e.clientY,ox:t.x,oy:t.y,sx:scroll.scrollLeft,sy:scroll.scrollTop};
  head.setPointerCapture(e.pointerId);
  const move=ev=>{if(!drag||ev.pointerId!==drag.pointer)return;const sc=$("canvas-scroll");t.x=Math.min(12000,Math.max(0,Math.round(drag.ox+(ev.clientX-drag.x+sc.scrollLeft-drag.sx)/zoom)));t.y=Math.min(12000,Math.max(0,Math.round(drag.oy+(ev.clientY-drag.y+sc.scrollTop-drag.sy)/zoom)));card.style.left=t.x+"px";card.style.top=t.y+"px";resizeWorld();drawLines();};
  const end=ev=>{if(!drag||ev.pointerId!==drag.pointer)return;head.removeEventListener("pointermove",move);head.removeEventListener("pointerup",end);head.removeEventListener("pointercancel",end);head.removeEventListener("lostpointercapture",end);drag=null;change();};
  head.addEventListener("pointermove",move);head.addEventListener("pointerup",end);head.addEventListener("pointercancel",end);head.addEventListener("lostpointercapture",end);
 }
 function field(name,input){const e=create("label",name,"field");e.append(input);return e;}
 function selectOptions(values,current){const select=create("select");for(const [value,text] of Object.entries(values)){const option=create("option",text);option.value=value;select.append(option);}select.value=current;return select;}
 function textInput(value,max,placeholder=""){const i=create("input");i.type="text";i.value=value;i.maxLength=max;i.placeholder=placeholder;return i;}
 function editChange(){change();renderNavigator();renderDiagram();renderRelations();renderSQL();}
 function renderEditor(){
  const t=table(selected);$("no-table").hidden=!!t;$("editor").hidden=!t;if(!t){$("column-list").replaceChildren();return;}
  $("table-name").value=t.name;$("add-column").disabled=t.columns.length>=40;
  const opened=new Set([...$("column-list").querySelectorAll("details[open]")].map(e=>e.dataset.column));
  const rows=t.columns.map(c=>{
   const details=create("details",undefined,"column");details.dataset.column=c.id;details.open=opened.has(c.id);
   const summary=create("summary",c.name+" ・ "+D.types[c.type]);details.append(summary);
   const body=create("div",undefined,"col-body"),name=textInput(c.name,240,"例：customer_id"),type=selectOptions(D.types,c.type);
   name.setAttribute("aria-label",c.name+" のカラム名");type.setAttribute("aria-label",c.name+" の型");
   name.addEventListener("input",()=>{c.name=name.value;summary.textContent=(c.name||"（未入力）")+" ・ "+D.types[c.type];editChange();});
   type.addEventListener("change",()=>{c.type=type.value;summary.textContent=(c.name||"（未入力）")+" ・ "+D.types[c.type];editChange();});
   body.append(field("カラム名",name),field("型",type));
   const flags=create("div",undefined,"flags"),flagsMap={pk:"主キー",nullable:"NULLを許可",unique:"一意制約",index:"索引",auto:"自動採番"},inputs={};
   for(const [key,display] of Object.entries(flagsMap)){
    const i=create("input");i.type="checkbox";i.checked=c[key];inputs[key]=i;
    const l=create("label");l.append(i,document.createTextNode(display));flags.append(l);
    i.addEventListener("change",()=>{c[key]=i.checked;if(key==="pk"&&c.pk){c.nullable=false;inputs.nullable.checked=false;}if(key==="pk"&&!c.pk){c.auto=false;inputs.auto.checked=false;}if(key==="auto"&&c.auto){c.pk=true;c.nullable=false;c.defaultKind="none";inputs.pk.checked=true;inputs.nullable.checked=false;kind.value="none";valueField.hidden=true;}editChange();});
   }
   body.append(flags,create("p","主キーはNULL不可。自動採番は整数型の単独主キーのみ。","flag-note"));
   const kind=selectOptions(D.defaults,c.defaultKind),value=textInput(c.defaultValue,2000,"例：0、true、文字列"),valueField=field("既定値",value);
   valueField.hidden=!["number","text","boolean"].includes(c.defaultKind);
   kind.addEventListener("change",()=>{c.defaultKind=kind.value;valueField.hidden=!["number","text","boolean"].includes(c.defaultKind);editChange();});
   value.addEventListener("input",()=>{c.defaultValue=value.value;editChange();});
   body.append(field("既定値の種類",kind),valueField);
   const remove=create("button","このカラムを削除","danger full");remove.type="button";remove.addEventListener("click",()=>ask("このカラムと関連する外部キーを削除します。",()=>{t.columns=t.columns.filter(x=>x.id!==c.id);model.relations=model.relations.filter(r=>r.fromColumn!==c.id&&r.toColumn!==c.id);redraw();}));body.append(remove);details.append(body);return details;
  });
  $("column-list").replaceChildren(...rows);
 }
 function renderRelations(){
  $("relation-count").textContent=model.relations.length+"件";$("add-relation").disabled=model.relations.length>=100||!model.tables.some(t=>t.columns.length);
  $("relation-list").replaceChildren(...model.relations.map(r=>{
   const a=table(r.fromTable),b=table(r.toTable),c=column(a,r.fromColumn),p=column(b,r.toColumn),item=create("div",undefined,"relation-item");
   item.append(create("span",label(a,c)+" → "+label(b,p),"relation-name"),create("span","削除時："+deleteLabels[r.onDelete]));
   const del=create("button","関係を削除","danger");del.type="button";del.addEventListener("click",()=>ask("この外部キーの関係を削除します。",()=>{model.relations=model.relations.filter(x=>x.id!==r.id);redraw();}));item.append(del);return item;
  }));
 }
 const deleteLabels={restrict:"禁止",cascade:"参照元も削除",setnull:"NULLへ変更",noaction:"制約で拒否"};
 function renderSQL(){
  activeCompile=D.compile(model);
  $("sql").value=activeCompile.sql;$("copy").disabled=$("download").disabled=!activeCompile.ok;
  const notes=activeCompile.errors.map(x=>create("p",x,"validation-error")).concat(activeCompile.warnings.map(x=>create("p",x,"validation-warning")));
  if(activeCompile.ok&&!notes.length)notes.push(create("p","設計の基本検証に合格しました。実行前に対象環境を確認してください。"));
  if(!activeCompile.ok)notes.unshift(create("p","問題を修正するとSQLを生成できます。","validation-error"));
  $("validation").replaceChildren(...notes);
 }
 function redraw(){change();$("dialect").value=model.dialect;renderNavigator();renderEditor();renderDiagram();renderRelations();renderSQL();}
 function ask(message,action){confirmAction=action;$("confirm-text").textContent=message;$("confirm-dialog").showModal();}
 $("confirm-change").addEventListener("click",()=>{const fn=confirmAction;confirmAction=null;$("confirm-dialog").close();if(fn)fn();});
 $("cancel-change").addEventListener("click",()=>{$("confirm-dialog").close();confirmAction=null;});
 $("confirm-dialog").addEventListener("cancel",()=>{confirmAction=null;});
 $("dialect").addEventListener("change",()=>{model.dialect=$("dialect").value;change();renderSQL();});
 $("add-table").addEventListener("click",()=>{if(model.tables.length>=30)return;const n=model.tables.length,t={id:id(),name:uniqueTableName(),x:60+(n%3)*300,y:70+Math.floor(n/3)*230,columns:[{...newColumn("id"),type:"integer",pk:true,nullable:false,auto:true}]};model.tables.push(t);selected=t.id;redraw();focusTable(t.id);});
 $("table-name").addEventListener("input",()=>{const t=table(selected);if(t){t.name=$("table-name").value;editChange();}});
 $("add-column").addEventListener("click",()=>{const t=table(selected);if(!t||t.columns.length>=40)return;const c=newColumn(uniqueColumnName(t));t.columns.push(c);redraw();const detail=$("column-list").querySelector('[data-column="'+c.id+'"]');if(detail){detail.open=true;detail.querySelector("input").focus();}});
 $("delete-table").addEventListener("click",()=>{const t=table(selected);if(!t)return;ask("このテーブルと関連する外部キーを削除します。",()=>{model.tables=model.tables.filter(x=>x.id!==t.id);model.relations=model.relations.filter(r=>r.fromTable!==t.id&&r.toTable!==t.id);selected=model.tables[0]?.id||null;redraw();});});
 function fillTableSelect(select,initial){select.replaceChildren(...model.tables.filter(t=>t.columns.length).map(t=>{const o=create("option",t.name||"（名前未入力）");o.value=t.id;return o;}));if([...select.options].some(o=>o.value===initial))select.value=initial;}
 function fillColumnSelect(select,tableId){const t=table(tableId);select.replaceChildren(...(t?.columns||[]).map(c=>{const o=create("option",c.name+"（"+D.types[c.type]+"）"+(c.pk?" 主キー":c.unique?" 一意":""));o.value=c.id;return o;}));}
 $("add-relation").addEventListener("click",()=>{if(model.relations.length>=100)return;fillTableSelect($("from-table"),selected);fillTableSelect($("to-table"),model.tables.find(t=>t.id!==$("from-table").value&&t.columns.length)?.id);fillColumnSelect($("from-column"),$("from-table").value);fillColumnSelect($("to-column"),$("to-table").value);$("on-delete").value="restrict";$("relation-error").textContent="";$("relation-dialog").showModal();});
 for(const side of ["from","to"])$(side+"-table").addEventListener("change",()=>fillColumnSelect($(side+"-column"),$(side+"-table").value));
 for(const i of ["cancel-relation","close-relation"])$(i).addEventListener("click",()=>$("relation-dialog").close());
 $("confirm-relation").addEventListener("click",()=>{
  const r={id:id(),fromTable:$("from-table").value,fromColumn:$("from-column").value,toTable:$("to-table").value,toColumn:$("to-column").value,onDelete:$("on-delete").value};
  const a=table(r.fromTable),b=table(r.toTable),c=column(a,r.fromColumn),p=column(b,r.toColumn);let error="";
  if(!a||!b||!c||!p)error="参照元と参照先のカラムを選択してください。";
  else if(a.id===b.id&&c.id===p.id)error="同じカラム自身への参照は指定できません。";
  else if(model.relations.some(x=>x.fromColumn===c.id))error="このカラムには既に外部キーがあります。";
  else if(!(p.unique||(p.pk&&b.columns.filter(x=>x.pk).length===1)))error="参照先は単独主キーまたは一意制約のあるカラムにしてください。";
  else if(c.type!==p.type)error="参照元と参照先の型を一致させてください。";
  else if(model.dialect==="mysql"&&c.type==="text")error="MySQLでは長文型に外部キーを作れません。";
  else if(r.onDelete==="setnull"&&(!c.nullable||c.pk))error="参照元のNULLを許可してください。";
  if(error){$("relation-error").textContent=error;return;}
  model.relations.push(r);$("relation-dialog").close();redraw();
 });
 function setZoom(value){zoom=Math.max(.5,Math.min(1.5,Math.round(value*10)/10));$("zoom-reset").textContent=Math.round(zoom*100)+"%";$("zoom-out").disabled=zoom<=.5;$("zoom-in").disabled=zoom>=1.5;resizeWorld();drawLines();}
 $("zoom-out").addEventListener("click",()=>setZoom(zoom-.1));$("zoom-in").addEventListener("click",()=>setZoom(zoom+.1));$("zoom-reset").addEventListener("click",()=>setZoom(1));
 function replaceDesign(next){model=next;selected=model.tables[0]?.id||null;redraw();setZoom(1);$("canvas-scroll").scrollTo(0,0);}
 $("sample").addEventListener("click",()=>ask("現在の設計をサンプルに置き換えます。必要なら先に設計を保存してください。",()=>replaceDesign(D.sample())));
 $("new").addEventListener("click",()=>ask("現在の設計を空の設計に置き換えます。必要なら先に設計を保存してください。",()=>{const next=D.empty();next.dialect=model.dialect;replaceDesign(next);}));
 $("import-btn").addEventListener("click",()=>$("import").click());
 $("import").addEventListener("change",async()=>{const file=$("import").files[0];$("import").value="";if(!file)return;try{if(file.size>1024*1024)throw new Error("1 MiB以下の設計ファイルを選択してください。");let data;try{data=JSON.parse(await file.text());}catch{throw new Error("JSON形式が不正です。");}const next=D.parseDesign(data);ask("現在の設計を読み込んだファイルで置き換えます。",()=>{replaceDesign(next);status("設計を読み込みました。");});}catch(e){status("読み込めませんでした："+e.message);}});
 function saveFile(name,data,type){const url=URL.createObjectURL(new Blob([data],{type})),a=create("a");a.download=name;a.href=url;a.click();setTimeout(()=>URL.revokeObjectURL(url),1200);}
 $("save-json").addEventListener("click",()=>{saveFile("database-design.json",JSON.stringify(model,null,2)+"\n","application/json");status("設計ファイルを保存しました。");});
 $("download").addEventListener("click",()=>{if(!activeCompile.ok)return;saveFile("database-"+model.dialect+".sql",activeCompile.sql,"text/plain;charset=utf-8");status("SQLを保存しました。");});
 $("copy").addEventListener("click",async()=>{if(!activeCompile.ok)return;try{await navigator.clipboard.writeText(activeCompile.sql);status("SQLをコピーしました。");}catch{$("sql").focus();$("sql").select();try{status(document.execCommand("copy")?"SQLをコピーしました。":"選択されたSQLを手動でコピーしてください。");}catch{status("選択されたSQLを手動でコピーしてください。");}}});
 redraw();setZoom(1);
})();
