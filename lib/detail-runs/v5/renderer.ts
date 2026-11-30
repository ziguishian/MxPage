import sharp, { type OverlayOptions } from "sharp";
import path from "node:path";
import { createHash } from "node:crypto";
import type { PageDirection, TextBlock } from "./contracts";

const escape = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
export function displayText(b: TextBlock) {
  const text = b.text.replace(/(\d)\s+(?=(?:mL|ml|L|kg|g|mm|cm|m|W|V|dB|Pa|kPa|h|min|分钟|小时|克|毫升)(?:\b|\s|$))/g, "$1\u00a0");
  return b.role === "step" ? `${b.step}. ${text}` : text;
}
export function renderKey(rawAssetId: string, direction: PageDirection) {
  return createHash("sha256").update(JSON.stringify({ renderer: "pango-v5.1", rawAssetId, blocks: direction.textBlocks, ...(direction.imageLayout ? {imageLayout:direction.imageLayout} : {}) })).digest("hex");
}
export async function renderPage(raw: Buffer, direction: PageDirection) {
  const metadata = await sharp(raw).metadata();
  const width = metadata.width!, height = metadata.height!;
  if (!width || !height) throw new Error("底图尺寸无法读取");
  let canvas=raw;
  if(direction.imageLayout){
    const panels:OverlayOptions[]=[];
    for(const panel of direction.imageLayout.panels){
      for(const rect of [panel.source,panel.target])if(rect.x<0 || rect.y<0 || rect.width<=0 || rect.height<=0 || rect.x+rect.width>100 || rect.y+rect.height>100)throw new Error(`${panel.id} 图片区域越界；底图已保留`);
      const source={left:Math.floor(panel.source.x*width/100),top:Math.floor(panel.source.y*height/100),width:Math.max(1,Math.floor(panel.source.width*width/100)),height:Math.max(1,Math.floor(panel.source.height*height/100))};
      const target={left:Math.floor(panel.target.x*width/100),top:Math.floor(panel.target.y*height/100),width:Math.max(1,Math.floor(panel.target.width*width/100)),height:Math.max(1,Math.floor(panel.target.height*height/100))};
      let tile=await sharp(raw).extract(source).resize(target.width,target.height,{fit:panel.fit || "cover",position:"centre",background:direction.imageLayout.background}).png().toBuffer();
      if(panel.radius){
        const radius=Math.min(panel.radius*width/750,target.width/2,target.height/2);
        const mask=Buffer.from(`<svg width="${target.width}" height="${target.height}" xmlns="http://www.w3.org/2000/svg"><rect width="100%" height="100%" rx="${radius}" fill="white"/></svg>`);
        tile=await sharp(tile).composite([{input:mask,blend:"dest-in"}]).png().toBuffer();
      }
      panels.push({input:tile,left:target.left,top:target.top});
    }
    canvas=await sharp({create:{width,height,channels:3,background:direction.imageLayout.background}}).composite(panels).png().toBuffer();
  }
  const overlays: OverlayOptions[] = [];
  const measured: Array<{ id: string; text: string; fontSize: number; width: number; height: number }> = [];
  for (const b of direction.textBlocks) {
    if (!b.text.trim()) continue;
    const left = Math.round(b.x * width / 100), top = Math.round(b.y * height / 100);
    const boxWidth = Math.floor(b.width * width / 100), boxHeight = Math.floor(b.height * height / 100);
    if (left < 0 || top < 0 || left + boxWidth > width || top + boxHeight > height) throw new Error(`${b.id} 文字框越界`);
    const padding = Math.round((b.padding ?? (b.background ? 8 : 0)) * width / 750);
    if (boxWidth <= padding * 2 || boxHeight <= padding * 2) throw new Error(`${b.id} 内边距超过文字区；底图已保留`);
    const weight = b.fontWeight || (b.role === "headline" ? "bold" : "normal");
    let fontSize = Math.round(b.fontSize * width / 750);
    const minimum = Math.round(Math.max(14, b.fontSize * 0.8) * width / 750);
    let glyph: Buffer | undefined, renderedWidth = 0, renderedHeight = 0;
    while (fontSize >= minimum) {
      const candidate = await sharp({ text: { text: `<span foreground="${b.color}"${weight !== "normal" ? ` weight="${weight}"` : ""}>${escape(displayText(b))}</span>`, font: `Noto Sans SC ${fontSize}`, fontfile: path.resolve(process.cwd(), "public/fonts/NotoSansSC.ttf"), width: boxWidth - padding * 2, dpi: 72, align: b.align, rgba: true, wrap: "word-char" } }).png().toBuffer({ resolveWithObject: true });
      if (candidate.info.height <= boxHeight - padding * 2 && candidate.info.width <= boxWidth - padding * 2) { glyph = candidate.data; renderedWidth = candidate.info.width; renderedHeight = candidate.info.height; break; }
      fontSize--;
    }
    if (!glyph) throw new Error(`${b.id} 文字溢出，请扩大文字区或缩短文案；底图已保留`);
    if (b.background) {
      const radius = Math.min(Math.round((b.radius || 0) * width / 750), boxWidth / 2, boxHeight / 2);
      const background = radius ? await sharp(Buffer.from(`<svg width="${boxWidth}" height="${boxHeight}" xmlns="http://www.w3.org/2000/svg"><rect width="${boxWidth}" height="${boxHeight}" rx="${radius}" fill="${b.background}"/></svg>`)).png().toBuffer() : await sharp({ create: { width: boxWidth, height: boxHeight, channels: 4, background: b.background } }).png().toBuffer();
      overlays.push({ input: background, left, top });
    }
    const offset = b.align === "center" ? Math.floor((boxWidth - renderedWidth) / 2) : b.align === "right" ? boxWidth - renderedWidth - padding : padding;
    const vertical = b.verticalAlign === "middle" ? Math.floor((boxHeight - renderedHeight) / 2) : b.verticalAlign === "bottom" ? boxHeight - renderedHeight - padding : padding;
    overlays.push({ input: glyph, left: left + offset, top: top + vertical });
    measured.push({ id: b.id, text: displayText(b), fontSize, width: renderedWidth, height: renderedHeight });
  }
  return { buffer: await sharp(canvas).composite(overlays).png().toBuffer(), width, height, measured };
}

export async function preflightLayout(direction: PageDirection, kind: "HERO" | "DETAIL") {
  const blank=await sharp({create:{width:750,height:kind==="HERO" ? 750 : 1000,channels:3,background:"#ffffff"}}).png().toBuffer();
  await renderPage(blank,direction);
}
