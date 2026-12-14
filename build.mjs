import {cpSync as copy,mkdirSync,readFileSync,writeFileSync,rmSync} from 'node:fs'
rmSync('dist',{recursive:true,force:true})
copy('site','dist',{recursive:true})
mkdirSync('dist/ocr')
for(const f of ['tesseract.min.js','worker.min.js']){
 for(const suffix of ['','.LICENSE.txt'])copy('node_modules/tesseract.js/dist/'+f+suffix,'dist/ocr/'+f+suffix)
}
for(const lang of ['ben','eng'])copy('node_modules/@tesseract.js-data/'+lang+'/4.0.0_best_int/'+lang+'.traineddata.gz','dist/ocr/'+lang+'.traineddata.gz')
for(const f of ['LICENSE','tesseract-core-lstm.wasm.js'])copy('node_modules/tesseract.js-core/'+f,'dist/ocr/'+f)
import {build} from 'esbuild'
await build({entryPoints:['worker.js'],outfile:'dist/_worker.js',bundle:true,format:'esm',platform:'browser',target:'es2022',loader:{'.sql':'text'}})
console.log('Pages bundle compiled')
await build({entryPoints:['qrcode'],outfile:'dist/qr.js',bundle:true,format:'esm',platform:'browser',minify:true})
copy('node_modules/qrcode/license','dist/qr-license.txt')
