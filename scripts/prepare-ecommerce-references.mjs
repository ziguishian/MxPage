// Curate the user-supplied boards into individual visual references, not product inputs.
import path from 'node:path';
import fs from 'node:fs/promises';
import sharp from 'sharp';
const source = process.argv[2];
if (!source) throw new Error('Provide the source directory containing one PNG per reference, e.g. vivid-lime.png.');
const items = [
  ['vivid-lime', [0,0,1,1]],
  ['airy-yellow', [0,0,1,.73]],
  ['cool-sculpture', [0,0,1,.85]],
  ['cobalt-campaign', [.04,.02,.93,.82]],
  ['dark-editorial', [.027,0,.218,.212]],
  ['cocoa-food', [.07,.046,.244,.27]],
  ['sage-glass', [.118,.037,.228,.215]],
  ['aqua-tactile', [.028,.231,.20,.266]],
  ['navy-premium', [.03,.234,.227,.193]],
  ['olive-editorial', [0,0,1,.94]],
  ['mineral-set', [0,0,1,.94]],
];
const output = path.resolve('public/ecommerce-references');
await fs.mkdir(output, {recursive:true});
for (const [id, crop] of items) {
  const input = path.join(source, `${id}.png`);
  const {width, height} = await sharp(input).metadata();
  const [x,y,w,h] = crop;
  await sharp(input).extract({left:Math.floor(width*x),top:Math.floor(height*y),width:Math.floor(width*w),height:Math.floor(height*h)}).resize({width:1280,height:1600,fit:'inside',withoutEnlargement:true}).jpeg({quality:88}).toFile(path.join(output, `${id}.jpg`));
  console.log(id);
}
