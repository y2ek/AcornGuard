const {chromium}=require('playwright-core')
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url')
const {once}=require('node:events'),{spawn,execFileSync}=require('node:child_process')
process.chdir(path.resolve(__dirname,'..'))
const preview=process.argv.includes('--preview')
const fps=preview?4:60,width=preview?960:1920,height=width*9/16
const prefix='media/'+(preview?'preview':'trailer')
const silent=prefix+'-silent.mp4',fx=prefix+'-fx.f32',final=preview?'media/preview.mp4':'AcornGuard-Trailer.mp4'
;(async()=>{
if(!fs.existsSync('media/score.wav'))execFileSync('python',['tools/score.py'])
execFileSync('node',['tools/build.cjs'])
let start=Date.now()
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--ignore-gpu-blocklist','--disable-background-timer-throttling']})
try{
const page=await browser.newPage({viewport:{width,height}})
const errors=[]
page.on('pageerror',e=>{errors.push(e);console.error(e)}).on('console',m=>console.log(m.text()))
await page.goto(pathToFileURL(path.resolve('AcornGuard.html')).href+'?record')
if(errors.length)throw errors[0]
let ff=spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-framerate',String(fps),'-c:v','mjpeg','-i','pipe:0','-c:v','libx264','-threads','8','-preset','veryfast','-crf',preview?'18':'15','-vf','scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-g',String(fps*2),silent],{stdio:['pipe','inherit','inherit']})
let ended=once(ff,'exit')
try{
  for(let i=0;i<32*fps;i++){
    const jpg=Buffer.from(await page.evaluate(t=>window.snap(t),i/fps),'base64')
    if(!ff.stdin.write(jpg))await once(ff.stdin,'drain')
    if(i%(4*fps)===0)console.log('Frame',i,'/',32*fps,Math.round((Date.now()-start)/100)/10+'s')
    if(errors.length)throw errors[0]
  }
}finally{ff.stdin.end()}
if((await ended)[0]!==0)throw Error('video encoding failed')
fs.writeFileSync(fx,Buffer.from(await page.evaluate(()=>window.soundtrack()),'base64'))
}finally{await browser.close()}
execFileSync('ffmpeg',['-y','-loglevel','error','-i',silent,'-i','media/score.wav','-f','f32le','-ar','48000','-ac','1','-i',fx,
  '-filter_complex','[1:a]volume=0.89[m];[2:a]volume=0.99,pan=stereo|c0=c0|c1=c0[s];[m][s]amix=inputs=2:normalize=0,alimiter=limit=0.93:level=false:latency=true[a]',
  '-map','0:v','-map','[a]','-c:v','copy','-c:a','aac','-b:a','256k','-movflags','+faststart','-metadata','title=橡果卫队 | ACORN GUARD',final])
fs.unlinkSync(silent);fs.unlinkSync(fx)
execFileSync('ffmpeg',['-y','-loglevel','error','-i',final,'-vf','fps=1,scale=400:225,tile=4x8','-frames:v','1','-q:v','2',prefix+'-sheet.jpg'])
console.log('Saved',final)
})().catch(e=>{console.error(e);process.exitCode=1})
