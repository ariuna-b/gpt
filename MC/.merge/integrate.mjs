import fs from 'node:fs'
import {Workbook,SpreadsheetFile} from '@oai/artifact-tool'
const {data,index,flags,head,changed}=JSON.parse(fs.readFileSync('.merge/d.json')),root='outputs/Integrated/',preview=new Set()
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
const warn=(w,f)=>sheet(w,'Шалгах','Борлуулалтын тоо хэмжээг шалгах','1,000 ба түүнээс дээш тоотой борлуулалтыг Artlab-ын дүнгээр харуулав.',['Брэнд','Огноо','Баримт','Код','Барааны нэр','Зарсан','Нийт дүн ₮'],f,[25,18,22,20,35],2,false)
const stock=JSON.parse(fs.readFileSync('.merge/stock.json'))
function addstock(w,g){
const a=stock.rows.filter(x=>x[0]===g).map(x=>[...x.slice(1,9),...x.slice(13)])
const n=a.length
for(const [b,k,name] of stock.absent)if(b===g)a.push([k,name,...Array(5).fill(null),'Жагсаалтад байхгүй',...Array(8).fill(null)])
const r=sheet(w,'Тооллого',g+'    •    2026.11.29','MM 0013 + Ариу 0014. Хоосон тоог зөрүүнд оруулаагүй. 17 уншилтын код тодорхойгүй.',['Код','Барааны нэр','Байх ёстой','Тоолсон','Илүүдэл','Дутагдал','Зөрүү','Тайлбар',...['Ариу','MM'].flatMap(x=>['эхний','авсан','зарсан','шилжүүлсэн'].map(y=>x+' '+y))],a,[25,Math.max(48,...a.map(x=>x[1].length*1.15)),16,15,14,15,14,29],2,true)
if(n){
r(6,4,n).formulas=a.slice(0,n).map((_,j)=>{let i=j+6;return ['=J'+i+'+K'+i+'-L'+i+'-M'+i+'+N'+i+'+O'+i+'-P'+i+'-Q'+i]})
r(6,6,n,3).formulas=a.slice(0,n).map((_,j)=>{let i=j+6;return ['MAX(E'+i+'-D'+i+',0)','MAX(D'+i+'-E'+i+',0)','E'+i+'-D'+i].map(v=>'=IF(ISNUMBER(E'+i+'),'+v+',"")')})
}
r(4,2).values=[['Нийт']]
r(4,4,1,5).formulas=[Array.from('DEFGH',c=>'=SUM('+c+'6:'+c+(5+a.length)+')')]
r(4,2,1,8).format.fill='#DCECF2';r(4,2,1,8).format.font={...font,bold:true};r(4,2).format.rowHeight=22
for(let j of [6,7])r(6,j,a.length).conditionalFormats.add('cellIs',{operator:'greaterThan',formula:0,format:{fill:j===6?'#DEF3EB':'#FCE9DD'}})
}

for(let g of Object.keys(data)){
 let w=Workbook.create(),rows=data[g],title=g+'   2024.12.01–2026.11.29',f=flags.filter(a=>a[0]===g)
 addstock(w,g)
 let r=sheet(w,'Сараар',title,f.length?'1,000 ба түүнээс дээш тоотой мөр бий. «Шалгах» хуудсыг үзнэ үү.':'Авалт, борлуулалтаас буцаалтыг хасаагүй. 2026 оны 11-р сарын 29-нийг багтаав.',['Сар',...head.slice(3)],months.map(m=>[m,...Array(14).fill(0)]),[23],2,false)
 sheet(w,'Бараа',title,'Код эсвэл сараар шүүнэ үү. Зөвхөн гүйлгээтэй сарыг харуулав.',['Код','Барааны нэр','Сар','Нэгж',...head.slice(3)],rows,[24,Math.max(38,...rows.map(x=>x[1].length*1.12+4)),15,12],3,true)
 let end=rows.length+5
 for(let i=0;i<24;i++)if(rows.some(x=>x[2]===months[i]))r(i+6,3,1,14).formulas=[head.slice(3).map((_,j)=>{let c=letter(5+j);return "=SUMIFS('Бараа'!"+c+"6:"+c+end+",'Бараа'!$D$6:$D$"+end+",$B"+(i+6)+")"})]
 r(30,2).values=[['Нийт']];r(30,3,1,14).formulas=[head.slice(3).map((_,i)=>'=SUM('+letter(i+2)+'6:'+letter(i+2)+'29)')]
 let t=r(30,2,1,15);t.format.fill='#DCECF2';t.format.font={...font,bold:true};r(30,3,1,14).setNumberFormat('#,##0');r(30,7,1,4).setNumberFormat(money)
 if(f.length)warn(w,f)
 await save(w,'Brands/'+g)
}
let w=Workbook.create()
sheet(w,'Тооллого','Тооллого   2026.11.29','MM 0013 + Ариу 0014. 17 уншилтын код тодорхойгүй.',['Брэнд','Байх ёстой','Тоолсон','Илүүдэл','Дутагдал','Зөрүү','Ариу үлдэгдэл','MM үлдэгдэл','MM 0 шалгах','Тоогүй код'],stock.summary,[30],3,true)
sheet(w,'Брэнд','Барааны гүйлгээ   2024.12.01–2026.11.29','Брэнд бүрийн сарын дүн, барааны кодын задаргааг тусдаа файлаас үзнэ үү.',head,index,[30,18,20],2,true)
warn(w,flags);await save(w,'Index')

const u=Workbook.create();addstock(u,'Utas');await save(u,'Brands/Utas')