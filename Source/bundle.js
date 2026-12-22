import {build} from 'esbuild'
import {readFileSync,writeFileSync} from 'node:fs'
const read=f=>readFileSync(f,'utf8')
const b64=f=>readFileSync(f).toString('base64')
const js=await build({entryPoints:['app.js'],bundle:true,minify:true,write:false,legalComments:'none',target:'es2022'})
const css=read('style.css').replace('FONT',b64('node_modules/@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2'))
const content=js.outputFiles[0].text.replace('CLOUDS_IMAGE',b64('clouds.jpg')).replace('SKY_IMAGE',b64('sky.jpg'))
writeFileSync('../Exports/Flight.html',read('index.html').replace('/*style*/',()=>css).replace('/*bundle*/',()=>content).replace('<!--licence-->','<!--'+['three/LICENSE','qrcode/license','@fontsource-variable/dm-sans/LICENSE'].map(f=>read('node_modules/'+f)).join('\n').replaceAll('--','—')+'-->'))
