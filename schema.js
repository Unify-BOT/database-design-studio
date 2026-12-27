"use strict";
(function(root,factory){const api=factory();if(typeof module==="object"&&module.exports)module.exports=api;else root.DBDesign=api;})(typeof globalThis==="object"?globalThis:this,()=>{
 const types={integer:"整数",bigint:"大きな整数",varchar:"短い文字列",text:"長い文字列",boolean:"真偽値",date:"日付",datetime:"日時",decimal:"小数",float:"浮動小数"};
 const dialects={postgres:"PostgreSQL",mysql:"MySQL",sqlite:"SQLite"};
 const typeMap={
 postgres:{integer:"INTEGER",bigint:"BIGINT",varchar:"VARCHAR(255)",text:"TEXT",boolean:"BOOLEAN",date:"DATE",datetime:"TIMESTAMP",decimal:"NUMERIC(12,2)",float:"DOUBLE PRECISION"},
 mysql:{integer:"INT",bigint:"BIGINT",varchar:"VARCHAR(255)",text:"TEXT",boolean:"BOOLEAN",date:"DATE",datetime:"DATETIME",decimal:"DECIMAL(12,2)",float:"DOUBLE"},
 sqlite:{integer:"INTEGER",bigint:"INTEGER",varchar:"TEXT",text:"TEXT",boolean:"INTEGER",date:"TEXT",datetime:"TEXT",decimal:"NUMERIC",float:"REAL"}};
 const actions={restrict:"RESTRICT",cascade:"CASCADE",setnull:"SET NULL",noaction:"NO ACTION"};
 const defaults={none:"指定しない",null:"NULL",text:"文字列・日付",number:"数値",boolean:"真偽値",now:"現在日時"};
 const empty=()=>({version:1,dialect:"postgres",tables:[],relations:[]});
 const sample=()=>({version:1,dialect:"postgres",tables:[
  {id:"t1",name:"customers",x:72,y:100,columns:[{id:"c1",name:"id",type:"integer",pk:true,nullable:false,unique:false,index:false,auto:true,defaultKind:"none",defaultValue:""},{id:"c2",name:"name",type:"varchar",pk:false,nullable:false,unique:false,index:false,auto:false,defaultKind:"none",defaultValue:""},{id:"c3",name:"email",type:"varchar",pk:false,nullable:false,unique:true,index:false,auto:false,defaultKind:"none",defaultValue:""}]},
  {id:"t2",name:"orders",x:402,y:170,columns:[{id:"c4",name:"id",type:"integer",pk:true,nullable:false,unique:false,index:false,auto:true,defaultKind:"none",defaultValue:""},{id:"c5",name:"customer_id",type:"integer",pk:false,nullable:false,unique:false,index:true,auto:false,defaultKind:"none",defaultValue:""},{id:"c6",name:"total",type:"decimal",pk:false,nullable:false,unique:false,index:false,auto:false,defaultKind:"number",defaultValue:"0"},{id:"c7",name:"created_at",type:"datetime",pk:false,nullable:false,unique:false,index:false,auto:false,defaultKind:"now",defaultValue:""}]}],
  relations:[{id:"r1",fromTable:"t2",fromColumn:"c5",toTable:"t1",toColumn:"c1",onDelete:"restrict"}]});
 const isObject=x=>x!==null&&typeof x==="object"&&!Array.isArray(x), isString=(x,n)=>typeof x==="string"&&x.length<=n, idOK=x=>typeof x==="string"&&/^[A-Za-z0-9_-]{1,60}$/.test(x), own=(obj,key)=>Object.prototype.hasOwnProperty.call(obj,key);
 function parseDesign(value){
  if(!isObject(value)||value.version!==1||!own(dialects,value.dialect)||!Array.isArray(value.tables)||value.tables.length>30||!Array.isArray(value.relations)||value.relations.length>100)throw new Error("対応していない設計ファイル、または上限を超えています。");
  const ids=new Set(),claim=id=>{if(!idOK(id)||ids.has(id))throw new Error("識別子が不正、または重複しています。");ids.add(id);return id;};
  const tables=value.tables.map(t=>{
   if(!isObject(t)||!isString(t.name,240)||!Number.isFinite(t.x)||!Number.isFinite(t.y)||t.x<0||t.y<0||t.x>12000||t.y>12000||!Array.isArray(t.columns)||t.columns.length>40)throw new Error("テーブル情報の形式が不正です。");
   return {id:claim(t.id),name:t.name,x:Math.round(t.x),y:Math.round(t.y),columns:t.columns.map(c=>{
    if(!isObject(c)||!isString(c.name,240)||!own(types,c.type)||!own(defaults,c.defaultKind)||!isString(c.defaultValue,2000)||!["pk","nullable","unique","index","auto"].every(k=>typeof c[k]==="boolean"))throw new Error("カラム情報の形式が不正です。");
    const {name,type,pk,nullable,unique,index,auto,defaultKind,defaultValue}=c;
    return {id:claim(c.id),name,type,pk,nullable,unique,index,auto,defaultKind,defaultValue};
   })};
  });
  const relations=value.relations.map(r=>{
   if(!isObject(r)||!["fromTable","fromColumn","toTable","toColumn"].every(k=>idOK(r[k]))||!own(actions,r.onDelete))throw new Error("リレーション情報の形式が不正です。");
   const {fromTable,fromColumn,toTable,toColumn,onDelete}=r;
   return {id:claim(r.id),fromTable,fromColumn,toTable,toColumn,onDelete};
  });
  return {version:1,dialect:value.dialect,tables,relations};
 }
 const quote=(name,d)=>d==="mysql"?"\x60"+name.replace(/\x60/g,"\x60\x60")+"\x60":'"'+name.replace(/"/g,'""')+'"';
 const literal=(s,d)=>d==="postgres"?"E'"+s.replace(/\\/g,"\\\\").replace(/'/g,"''")+"'":"'"+s.replace(/'/g,"''")+"'";
 const byteLength=s=>typeof TextEncoder!=="undefined"?new TextEncoder().encode(s).length:Buffer.byteLength(s,"utf8");
 function validName(name,d){
  if(!name.trim()||name!==name.trim()||/[\u0000-\u001f\u007f]/.test(name))return false;
  return d==="postgres"?byteLength(name)<=63:d==="mysql"?Array.from(name).length<=64:Array.from(name).length<=128;
 }
 function defaultSQL(c,d){
  const v=c.defaultValue,kind=c.defaultKind;
  if(kind==="none")return "";
  if(c.auto||d==="mysql"&&c.type==="text")return null;
  if(kind==="null")return c.nullable&&!c.pk?"NULL":null;
  if(kind==="now")return c.type==="datetime"?"CURRENT_TIMESTAMP":null;
  if(kind==="boolean")return c.type==="boolean"&&/^(true|false)$/.test(v)?(d==="postgres"?v.toUpperCase():v==="true"?"1":"0"):null;
  if(kind==="number"){
   if(!["integer","bigint","decimal","float"].includes(c.type)||! /^(?:-?(?:0|[1-9][0-9]*)(?:\.[0-9]+)?)$/.test(v)||v.length>100)return null;
   if(["integer","bigint"].includes(c.type)){if(!/^-?[0-9]+$/.test(v))return null;try{const n=BigInt(v),min=c.type==="integer"?-2147483648n:-9223372036854775808n,max=c.type==="integer"?2147483647n:9223372036854775807n;if(n<min||n>max)return null;}catch{return null;}}
   if(c.type==="decimal"&&!/^-?(?:0|[1-9][0-9]{0,9})(?:\.[0-9]{1,2})?$/.test(v))return null;
   return v;
  }
  if(kind==="text"){
   if(/[\u0000-\u001f\u007f]/.test(v)||d==="mysql"&&v.includes("\\")||!["varchar","text","date","datetime"].includes(c.type)||d==="mysql"&&c.type==="text")return null;
   if(c.type==="varchar"&&Array.from(v).length>255)return null;
   if(["date","datetime"].includes(c.type)){
    const format=c.type==="date"?/^\d{4}-\d{2}-\d{2}$/:/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/;
    if(!format.test(v)||Number(v.slice(0,4))<1000)return null;
    const date=new Date(v.slice(0,10)+"T"+(c.type==="date"?"00:00:00":v.slice(11))+"Z");
    if(Number.isNaN(date.getTime())||date.toISOString().slice(0,10)!==v.slice(0,10)||c.type==="datetime"&&date.toISOString().slice(11,19)!==v.slice(11))return null;
   }
   return literal(v,d);
  }
  return null;
 }
 function compile(input){
  let model;
  try{model=parseDesign(input);}catch(e){return {ok:false,sql:"",errors:[e.message],warnings:[]};}
  const d=model.dialect,errors=[],warnings=[],tables=new Map(model.tables.map(t=>[t.id,t])),tableNames=new Set(),seenRelations=new Set();
  const err=s=>errors.push(s),warn=s=>warnings.push(s);
  if(!model.tables.length)err("テーブルを1つ以上追加してください。");
  for(const t of model.tables){
   const name=t.name||"（名前未入力）",names=new Set(),pks=t.columns.filter(c=>c.pk);
   if(!validName(t.name,d)||d==="mysql"&&/[.\/\\]/.test(t.name)||d==="sqlite"&&/^sqlite_/i.test(t.name))err(name+"：テーブル名が空、不正・予約名または方言の文字数上限を超えています。");
   if(tableNames.has(t.name.toLowerCase()))err(name+"：テーブル名が重複しています。");tableNames.add(t.name.toLowerCase());
   if(!t.columns.length)err(name+"：カラムを1つ以上追加してください。");
   if(!pks.length)warn(name+"：主キーがありません。必要な場合は設定してください。");
   for(const c of t.columns){
    const label=name+"."+ (c.name||"（名前未入力）");
    if(!validName(c.name,d))err(label+"：カラム名が空、不正または長すぎます。");
    if(names.has(c.name.toLowerCase()))err(label+"：カラム名が重複しています。");names.add(c.name.toLowerCase());
    if(c.pk&&c.nullable)err(label+"：主キーはNULLを許可できません。");
    if(c.auto&&(!["integer","bigint"].includes(c.type)||!c.pk||pks.length!==1||c.nullable))err(label+"：自動採番は整数型の単独主キー（NULL不可）のみに設定できます。");
    if(c.auto&&c.defaultKind!=="none")err(label+"：自動採番と既定値は同時に指定できません。");
    if(d==="mysql"&&c.type==="text"&&(c.pk||c.unique||c.index))err(label+"：MySQLの長文型にこの索引・主キーは設定できません。短い文字列などに変更してください。");
    if(defaultSQL(c,d)===null)err(label+"：既定値の形式・型・方言の組み合わせが無効です。");
   }
  }
  for(const r of model.relations){
   const a=tables.get(r.fromTable),b=tables.get(r.toTable),c=a?.columns.find(x=>x.id===r.fromColumn),p=b?.columns.find(x=>x.id===r.toColumn);
   if(!a||!b||!c||!p){err("リレーションの参照先が削除されたか不正です。");continue;}
   const label=a.name+"."+c.name+" → "+b.name+"."+p.name;
   if(a.id===b.id&&c.id===p.id)err(label+"：同じカラム自身への参照は指定できません。");
   const key=a.id+"/"+c.id;
   if(seenRelations.has(key))err(label+"：1カラムにつき外部キーは1つまでです。");seenRelations.add(key);
   if(!(p.unique||(p.pk&&b.columns.filter(x=>x.pk).length===1)))err(label+"：参照先は単独主キーまたは一意制約のあるカラムを選択してください。");
   if(c.type!==p.type)err(label+"：参照元と参照先の型を一致させてください。");
   if(d==="mysql"&&(c.type==="text"||p.type==="text"))err(label+"：MySQLの長文型には外部キーを作成できません。");
   if(r.onDelete==="setnull"&&(!c.nullable||c.pk))err(label+"：削除時にNULLへ変更するには、参照元のNULLを許可してください。");
  }
  if(errors.length)return {ok:false,sql:"",errors,warnings};
  // 制約・索引の識別子はユーザーの文字列を連結せず、短い一意名を割り当てる。
  const reserved=new Set(model.tables.map(t=>t.name.toLowerCase()));let serial=0;
  const uniqueName=prefix=>{let n;do{n=prefix+String(++serial).padStart(3,"0");}while(reserved.has(n));reserved.add(n);return n;};
  const q=name=>quote(name,d),statements=[],fkNames=new Map(model.relations.map(r=>[r.id,uniqueName("fk_")]));
  if(d==="sqlite")statements.push("PRAGMA foreign_keys = ON;");
  function ref(r,named){
   const a=tables.get(r.fromTable),b=tables.get(r.toTable),c=a.columns.find(x=>x.id===r.fromColumn),p=b.columns.find(x=>x.id===r.toColumn);
   return (named?"CONSTRAINT "+q(fkNames.get(r.id))+" ":"")+"FOREIGN KEY ("+q(c.name)+") REFERENCES "+q(b.name)+" ("+q(p.name)+") ON DELETE "+actions[r.onDelete];
  }
  for(const t of model.tables){
   const lines=[],pks=t.columns.filter(c=>c.pk),sqliteAuto=d==="sqlite"&&pks.length===1&&pks[0].auto;
   for(const c of t.columns){
    let line=q(c.name)+" "+typeMap[d][c.type];
    if(!c.nullable&&!(sqliteAuto&&c.auto))line+=" NOT NULL";
    if(c.auto){if(d==="postgres")line+=" GENERATED BY DEFAULT AS IDENTITY";else if(d==="mysql")line+=" AUTO_INCREMENT";else line+=" PRIMARY KEY AUTOINCREMENT";}
    if(c.unique&&!(c.pk&&pks.length===1))line+=" UNIQUE";
    const def=defaultSQL(c,d);if(def)line+=" DEFAULT "+def;
    lines.push(line);
   }
   if(pks.length&&!sqliteAuto)lines.push("PRIMARY KEY ("+pks.map(c=>q(c.name)).join(", ")+")");
   if(d==="sqlite")for(const r of model.relations.filter(r=>r.fromTable===t.id))lines.push(ref(r,true));
   statements.push("CREATE TABLE "+q(t.name)+" (\n  "+lines.join(",\n  ")+"\n)"+(d==="mysql"?" ENGINE=InnoDB":"")+";");
  }
  for(const t of model.tables)for(const c of t.columns){
   const child=model.relations.some(r=>r.fromTable===t.id&&r.fromColumn===c.id),leading=t.columns.filter(x=>x.pk)[0]?.id===c.id;
   if((c.index||child)&&!c.unique&&!leading)statements.push("CREATE INDEX "+q(uniqueName("ix_"))+" ON "+q(t.name)+" ("+q(c.name)+");");
  }
  if(d!=="sqlite")for(const r of model.relations)statements.push("ALTER TABLE "+q(tables.get(r.fromTable).name)+" ADD "+ref(r,true)+";");
  return {ok:true,sql:statements.join("\n\n")+"\n",errors,warnings};
 }
 return {types,dialects,actions,defaults,empty,sample,parseDesign,compile,quote,defaultSQL};
});
