import type { DigitalBlock } from './digitalContent';

export function quizNoticeGraphic(page: number, title: string, message: string): DigitalBlock {
 const lines: string[] = [];
 let line = '';
 for (const word of message.split(/\s+/)) {
  if (line && (line + ' ' + word).length > 36) {
   lines.push(line);
   line = '';
  }
  line = line ? line + ' ' + word : word;
 }
 if (line) lines.push(line);
 const bottom = 70 + lines.length * 22;
 return {
  type:'diagram',page,width:360,height:bottom,transcript:`${title}. ${message}`,
  quizVisual:{kind:'notice',title,message},
  labels:[{text:title,x:19,y:37,size:19},...lines.map((text,index)=>({text,x:19,y:74+index*22,size:15}))],
  shapes:[
   {d:`M 5 5 H 355 V ${bottom-5} H 5 Z`,stroke:'#217593',fill:'#eef8fa',width:2},
   {d:'M 5 50 H 355',stroke:'#217593',fill:'none',width:2},
  ],
 };
}
