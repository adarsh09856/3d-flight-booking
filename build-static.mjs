import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'

const root = new URL('./',import.meta.url)
await mkdir(new URL('Exports/',root),{recursive:true})
execFileSync(process.execPath,['bundle.js'],{cwd:fileURLToPath(new URL('Source/',root)),stdio:'inherit'})
const html = await readFile(new URL('Exports/Flight.html',root),'utf8')
const phone = process.env.FLIGHT_WHATSAPP?.trim()
if(phone && !/^[1-9][0-9]{7,14}$/.test(phone))throw Error('Use international digits only for FLIGHT_WHATSAPP')
const body = phone ? '<body data-browser-booking data-whatsapp>' : '<body data-browser-booking>'
if(!html.includes('<body>'))throw Error('Missing body element')
await mkdir(new URL('dist/',root),{recursive:true})
await writeFile(new URL('dist/index.html',root),html.replace('<body>',body))
