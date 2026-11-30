const fs=require('node:fs/promises'), path=require('node:path'), sharp=require('sharp');
const cases=require('../lib/detail-runs/v5/data/cases.json');
const source=process.argv[2];
const out=path.resolve('test-output/v5-research');
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;');
(async()=>{await fs.mkdir(out,{recursive:true});
  for(let n=0;n<cases.length;n++){
    const c=cases[n], cells=[]; const w=260,h=340,cols=6;
    for(let i=0;i<c.pages.length;i++){
      const p=c.pages[i];
      const buf=await sharp(path.join(source,c.directory,p.file)).resize(w-8,h-30,{fit:'inside',withoutEnlargement:true}).png().toBuffer({resolveWithObject:true});
      cells.push({input:buf.data,left:(i%cols)*w+4,top:Math.floor(i/cols)*h+26});
      cells.push({input:Buffer.from(`<svg width="${w}" height="24"><rect width="100%" height="100%" fill="white"/><text x="4" y="18" font-size="16">${esc(p.kind+' '+p.file.split('/').at(-1))}</text></svg>`),left:(i%cols)*w,top:Math.floor(i/cols)*h});
    }
    await sharp({create:{width:cols*w,height:Math.ceil(c.pages.length/cols)*h,channels:3,background:'#ddd'}}).composite(cells).jpeg({quality:85}).toFile(path.join(out,`${String(n+1).padStart(2,'0')}-${c.id}.jpg`));
  }
  console.log(`Created ${cases.length} contact sheets in ${out}`);
})();
