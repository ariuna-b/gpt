import {Workbook,SpreadsheetFile} from '@oai/artifact-tool'
import fs from 'node:fs'
const {rows,absent,summary}=JSON.parse(fs.readFileSync('.merge/stock.json'))
const w=Workbook.create(),font={name:'Helvetica Neue',size:10},blue='#233B50',rgb='#336B87'
function sheet(name,title,note,headers,data,widths,freeze,start,table){
const s=w.worksheets.add(name),R=(i,j,h=1,k=1)=>s.getRangeByIndexes(i-1,j-1,h,k),n=data.length,k=headers.length
s.showGridLines=false;R(1,1).format.columnWidth=2.83203125
const all=R(2,2,n+start-1,k);all.format.font=font;all.format.verticalAlignment='center';all.format.rowHeight=16
R(2,2).values=[[title]];R(2,2).format.font={...font,bold:true,size:14,color:blue};R(2,2).format.rowHeight=24;R(2,2,1,k).format.borders={bottom:{style:'thin',color:'#B3CAD7'}}
R(3,2,1,2).values=[[name,note]];R(3,3).format.font={...font,color:'#924711',bold:true}
R(start,2,n+1,k).values=[headers,...data];widths.forEach((v,i)=>R(1,i+2).format.columnWidth=v)
let band=R(start,2,1,k);band.format={fill:blue,font:{...font,bold:true,color:'#FFFFFF'},wrapText:true,horizontalAlignment:'center'};band.format.rowHeight=36
if(table)s.tables.add(R(start,2,n+1,k),true,table).style='TableStyleLight1'
s.freezePanes.freezeRows(start);s.freezePanes.freezeColumns(freeze);return R
}
const labels=['Байх ёстой','Тоолсон','Илүүдэл','Дутагдал','Зөрүү']
let a=sheet('Брэнд','Тооллогын зөрүү   2026.11.29','MM-ийн 5,283 ширхэгийн дутагдал нь тэгээр бүртгэсэн тооллогоос үүссэн. Бодит тоог шалгана уу.',['Брэнд',...labels,'Ариу үлдэгдэл','MM үлдэгдэл','MM 0 шалгах','Тоогүй код'],summary,[27,15,14,14,14,14,15,15,16,15],2,9,'Brands')
let b=sheet('Бараа','Бараа тус бүрийн үлдэгдэл   2026.11.29','MM 0 гэсэн мөрийн тооллогыг шалгана уу. Ариугийн давхардсан тоог нэг удаа тооцов.',['Брэнд','Код','Барааны нэр',...labels,'Тайлбар','Ариу үлдэгдэл','MM үлдэгдэл','Ариу тоолсон','MM бүртгэсэн','Ариу эхний','Ариу авсан','Ариу зарсан','Ариу шилжүүлсэн','MM эхний','MM авсан','MM зарсан','MM шилжүүлсэн'],rows,[26,23,65,16,14,14,14,13,25,17,17,16,16,15,15,15,18,15,15,15,18],3,5,'Items')
sheet('Жагсаалтад байхгүй','Тооллогын хоёр баримтад байхгүй код','Эдгээр кодыг тэгээр тооцоогүй. Үлдэгдэл болон зөрүүний дүнд оруулаагүй.',['Брэнд','Код','Барааны нэр','Нэгж'],absent,[31,24,70,17],3,5,'Missing')
a(5,2).values=[['Нийт']];a(5,2,1,10).format.fill='#DCECF3';a(5,2,1,10).format.font={...font,bold:true,color:blue};a(5,2).format.rowHeight=23
a(6,2).values=[['Тооцоолол']];a(6,3).values=[['11-р сарын 29-ний эхний үлдэгдэл дээр авалтыг нэмж, борлуулалт болон шилжүүлсэн барааг хасав.']]
a(7,2).values=[['Давхардал']];a(7,3).values=[['Ариугийн 127 кодын 453 ширхэгийг нэг удаа тооцов. Илүүдэл, дутагдлыг код тус бүрээр салгаж нэмэв.']]
a(8,2).values=[['Тоогүй код']];a(8,3).values=[['38 код жагсаалтад байхгүй. Utas-0001 кодын тоолсон нүд хоёр баримтад хоосон.']]
const n=rows.length,last=n+5,end=summary.length+9
for(let [col,fn] of [[11,i=>'=O'+i+'+P'+i+'-Q'+i+'-R'+i],[12,i=>'=S'+i+'+T'+i+'-U'+i+'-V'+i],[5,i=>'=K'+i+'+L'+i],[6,i=>'=IF(COUNT(M'+i+':N'+i+')=0,"",IF(J'+i+'="Ариу давхардсан",M'+i+',SUM(M'+i+':N'+i+')))'],[9,i=>'=IF(F'+i+'="","",F'+i+'-E'+i+')'],[7,i=>'=IF(I'+i+'="","",MAX(I'+i+',0))'],[8,i=>'=IF(I'+i+'="","",MAX(-I'+i+',0))']]){
 b(6,col,n).formulas=rows.map((r,i)=>[fn(i+6)])
}
const cols='EFGHIKL'
a(10,3,summary.length,7).formulas=summary.map((r,i)=>Array.from(cols,c=>"=SUMIFS('Бараа'!"+c+"$6:"+c+"$"+last+",'Бараа'!$B$6:$B$"+last+",$B"+(10+i)+")"))
a(5,3,1,9).formulas=[Array.from('CDEFGHIJK',c=>'=SUM('+c+'10:'+c+end+')')]
for(let [r,i,j,h]of [[a,10,5,summary.length],[b,6,7,n]]){
 for(let t=0;t<2;t++)r(i,j+t,h).conditionalFormats.add('cellIs',{operator:'greaterThan',formula:0,format:{fill:t?'#FCE9DD':'#DEF3EB',font:{bold:true,color:t?'#923B13':'#156448'}}})
}
a(10,3,summary.length,9).setNumberFormat('#,##0;[Red](#,##0);0');b(6,5,n,5).setNumberFormat('#,##0;[Red](#,##0);0')
w.recalculate()
console.log(a(5,2,1,10).values)
for(let s of w.worksheets.items){let p=await w.render({sheetName:s.name,range:s.name==='Брэнд'?'A1:K16':s.name==='Бараа'?'A1:J9':'A1:E8',scale:.75});fs.writeFileSync('.merge/stock'+s.name+'.png',new Uint8Array(await p.arrayBuffer()))}
await(await SpreadsheetFile.exportXlsx(w)).save('outputs/Stock-2026-11-29.xlsx')
