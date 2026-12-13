const fs=require('node:fs'),esbuild=require('esbuild')
process.chdir(require('node:path').resolve(__dirname,'..'))
const script=esbuild.buildSync({entryPoints:['src/main.js'],platform:'browser',bundle:true,write:false,minify:true,legalComments:'none',target:'es2021',charset:'utf8'}).outputFiles[0].text
const html=fs.readFileSync('src/shell.html','utf8').replace('<script src="game.js"></script>',()=>'<script>'+script.replace(/<\/script/gi,'<\\/script')+'</script>')
fs.writeFileSync('AcornGuard.html',html+'<!--'+fs.readFileSync('THREE-LICENSE.txt','utf8')+'-->')
console.log('Offline game built',Math.round(html.length/1024),'KB')
