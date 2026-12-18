import fs from 'node:fs'
import {SpreadsheetFile,FileBlob} from '@oai/artifact-tool'
let w=await SpreadsheetFile.importXlsx(await FileBlob.load('Тооллогын баримт (4).xlsx')),s=w.worksheets.getItem('Counting')
console.log(s.getRange('B2:F3').values)
const preview=await w.render({sheetName:'Counting',range:'A1:F6',scale:1})
fs.writeFileSync('.merge/raw.png',new Uint8Array(await preview.arrayBuffer()))
if(process.argv[2]){
 s.getRange('E3:E3571').values=JSON.parse(fs.readFileSync('.merge/col.json'));w.recalculate()
 await(await SpreadsheetFile.exportXlsx(w)).save('outputs/MM-0013-import.xlsx')
}
