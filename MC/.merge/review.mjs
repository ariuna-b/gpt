import fs from 'node:fs'
import {Workbook,SpreadsheetFile} from '@oai/artifact-tool'
const {data,index,flags,head,changed}=JSON.parse(fs.readFileSync('.merge/d.json')),root='outputs/Combined/',preview=new Set()
const months=Array.from({length:24},(_,i)=>new Date(Date.UTC(2024,i+11,1)).toISOString().slice(0,7))
const font={name:'Helvetica Neue',size:10},money='#,##0.00;[Red](#,##0.00);"-"',qty='#,##0;[Red](#,##0);"-"',letter=n=>String.fromCharCode(65+n)
function sheet(w,name,title,note,headers,rows,widths,freeze,table){
 let s=w.worksheets.add(name),r=(i,j,h=1,k=1)=>s.getRangeByIndexes(i-1,j-1,h,k),n=rows.length,k=headers.length
 s.showGridLines=false;r(1,1).format.columnWidth=2.83203125
 let all=r(2,2,n+4,k);all.format.font=font;all.format.verticalAlignment='center';all.format.rowHeight=15
 r(2,2).values=[[title]];r(2,2).format.font={...font,size:14,bold:true,color:'#233B50'};r(2,2).format.rowHeight=24;r(2,2,1,k).format.borders={bottom:{style:'thin',color:'#B3CAD7'}}
 r(3,2,1,2).values=[[name,note]];r(3,3).format.font={...font,italic:true,color:'#38566A'}
 r(5,2,n+1,k).values=[headers,...rows]
 for(let i=0;i<k;i++){let col=r(6,i+2,n);col.format.columnWidth=Math.max(widths[i]||16,headers[i].length*1.15+6,headers[i].includes('₮')?23:0)
 if(headers[i].includes('₮'))col.setNumberFormat(money);else if(i>=widths.length)col.setNumberFormat(qty)}
 r(5,2,1,k).format={fill:'#233B50',font:{...font,bold:true,color:'#FFFFFF'},horizontalAlignment:'center'};r(5,2).format.rowHeight=21
 s.freezePanes.freezeRows(5);s.freezePanes.freezeColumns(freeze)
 if(table)s.tables.add(r(5,2,n+1,k),true,'Rows'+freeze).style='TableStyleLight1'
 return r
}
async function save(w,p){
 w.recalculate()
 for(let s of w.worksheets.items)if(!preview.has(s.name)){preview.add(s.name);fs.writeFileSync('.merge/'+s.name+'.png',new Uint8Array(await(await w.render({sheetName:s.name,range:'A1:H9',scale:.7})).arrayBuffer()))}
 await(await SpreadsheetFile.exportXlsx(w)).save(root+p+'.xlsx')
}
const {groups,p,m,q,u,entries}=JSON.parse(fs.readFileSync('.merge/worklist.json'))
const w=Workbook.create()
function add(name,note,heads,a,widths,freeze=2){
 let r=sheet(w,name,'MM   /   '+name+'     2026.11.29',note,heads,a,widths,freeze,false)
 w.worksheets.items.at(-1).tables.add(r(5,2,a.length+1,heads.length),true,'Review'+w.worksheets.items.length).style='TableStyleLight1'
 return r
}
let g=add('Брэнд','Дутагдлын өртгөөр эрэмбэлэв. Тэг өртөгтэй 10 илүүдэл бий. Дүнг төгрөгөөр харуулав.',['Брэнд','Үлдэгдэл','Тоолсон','Илүү','Дутуу','Зөрүү','Илүү ₮','Дутуу ₮','Зөрүүтэй код','Төлөв'],groups,[25,15,15,14,14,15,21,21,16,26])
g(groups.length+6,2).values=[['Нийт']]
g(groups.length+6,3,1,8).formulas=[Array.from('CDEFGHIJ',k=>'=SUM('+k+'6:'+k+(groups.length+5)+')')]
g(groups.length+6,2,1,10).format.fill='#DCECF2';g(groups.length+6,8,1,2).setNumberFormat(money)
let r=add('Давтан тоолох','Цэнхэр нүдэнд давтан тоо, 11.29-нөөс хойших орлого, зарлагыг бичнэ. Хөдөлгөөнгүй бол 0 оруулна.',['Брэнд','Код','Нэр','11.29 данс','11.29 тоо','Анхны зөрүү','Давтан тоо','Орсон','Гарсан','11.29 тооцоо','Шинэ зөрүү','Огноо','Байршил','Тайлбар'],entries,[24,24,64,15,15,15,16,13,13,16,16,17,23,46],3)
for(let j of [8,9,10,13,14,15]){r(6,j,entries.length).format.fill='#E9F5FE';r(6,j,entries.length).format.font={...font,color:'#0758A1'}}
r(6,11,entries.length,2).formulas=entries.map((_,j)=>{let i=j+6;return ['=IF(COUNT(H'+i+':J'+i+')=3,H'+i+'-I'+i+'+J'+i+',"")','=IF(COUNT(H'+i+':J'+i+')=3,K'+i+'-E'+i+',"")']})
r(6,13,entries.length).setNumberFormat('yyyy-mm-dd')
r(6,8,entries.length,3).dataValidation={rule:{type:'whole',operator:'greaterThanOrEqual',formula1:0}}
add('Баримт','Давхцах тоо нь авалт ба дутагдлын бага утга. Энэ нь батлагдсан засвар биш.',q[0],q[1],[21,16,23,24,24,66,13,15,14,14,14,18,22])
let mo=add('Mood','Нэг авалттай гэж үзсэн хувилбар. Хоёр баримтын аль нэгийг хасахаас өмнө хүргэлтийг шалгана уу.',m[0],m[1],[25,57,17,17,20,20,14,14,14,14,21,21,21])
mo(6,12,m[1].length,3).formulas=m[1].map((_,j)=>{let i=j+6;return ['=H'+i+'-E'+i,'=MAX(I'+i+'-L'+i+',0)','=MAX(L'+i+'-I'+i+',0)']})
add('Код тулгах','Нэр, өртөг төстэй кодын хосууд. Өнгө, хэмжээ, шошгыг тулгахаас өмнө хооронд нь шилжүүлж болохгүй.',p[0],p[1],[23,23,63,13,18,23,63,13,18,21,18,15])
add('Уншилт','17 уншилт, 11 ялгаатай утга. Нэг тэмдэгт зөрсөн хувилбаруудыг автоматаар тооцоогүй.',u[0],u[1],[25,12,38,46,56,45,45])
for(let j of [6,7])g(6,j,groups.length).conditionalFormats.add('cellIs',{operator:'greaterThan',formula:0,format:{fill:j===6?'#DEF3EB':'#FCE9DD'}})
g(groups.length+6,2,1,10).format.font={...font,bold:true};g(groups.length+6,2,1,10).format.verticalAlignment="center"
for(let sh of w.worksheets.items){let f=sh.getRange("C3:K3");if(sh.name==="Уншилт")f=sh.getRange("C3:H3");f.merge();f.format.wrapText=true;f.format.rowHeight=28}
for(let a of ["F6:F16","G6:G16"]){let f=w.worksheets.items.at(-1).getRange(a);f.format.wrapText=true;f.format.rowHeight=60}
w.recalculate()
console.log(g(groups.length+6,2,1,10).values)
await(await SpreadsheetFile.exportXlsx(w)).save('outputs/Review/Review.xlsx')
