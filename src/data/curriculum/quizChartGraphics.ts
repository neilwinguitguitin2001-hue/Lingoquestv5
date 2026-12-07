import type { DigitalBlock } from './digitalContent';

type Shape = NonNullable<DigitalBlock['shapes']>[number];
type Label = NonNullable<DigitalBlock['labels']>[number];
const navy = '#133e58';
const blue = '#1d7eac';
const teal = '#13816d';
const gold = '#c57b20';
const colors = [blue, teal, gold];
const paper = '#f8fcfd';
const rule = '#d7e8ee';
const box = (x: number, y: number, w: number, h: number, fill: string, stroke = 'none'): Shape =>
 ({d:`M ${x} ${y} h ${w} v ${h} h ${-w} Z`, fill, stroke, width: 2});
const path = (d: string, stroke = navy, width = 2): Shape => ({d, fill:'none', stroke, width});
const label = (text: string, x: number, y: number, size = 15, anchor?: Label['anchor']): Label =>
 ({text, x, y, size, anchor});
const dot = (x: number, y: number): Shape => ({
 d:`M ${x-4.5} ${y} a 4.5 4.5 0 1 0 9 0 a 4.5 4.5 0 1 0 -9 0 Z`,
 fill:teal,stroke:paper,width:1.5,
});
const graphic = (page: number, shapes: Shape[], labels: Label[] = [], transcript?: string): DigitalBlock => ({
 type:'diagram', page, width:320, height:178, transcript,
 shapes:[box(0,0,320,178,paper),...shapes], labels,
});

export function lineChart(page: number, values: number[], names: string[], max: number, ticks: number[]) {
 const x = (i: number) => 50+i*(238/Math.max(values.length-1,1));
 const y = (n: number) => 142-(n/max)*116;
 const grid = ticks.map(n=>path(`M 40 ${y(n)} H 301`,rule,1));
 const line = values.map((v,i)=>`${i?'L':'M'} ${x(i)} ${y(v)}`).join(' ');
 return graphic(page,[
  ...grid,{d:`${line} L ${x(values.length-1)} 142 H ${x(0)} Z`,fill:'#dcf2ef',stroke:'none',width:0},
  path('M 40 21 V 142 H 303',navy,1.6),path(line,blue,3.5),
  ...values.map((v,i)=>dot(x(i),y(v))),
 ],[
  ...ticks.map(n=>label(String(n),30,y(n)+4,13,'end')),
  ...names.map((n,i)=>label(n,x(i),163,14,'middle')),
 ],'Line graph. '+names.map((n,i)=>`${n} ${values[i]}`).join(', '));
}

export function barChart(page: number, values: number[], names: string[], max: number) {
 const slot=255/values.length;
 const w=Math.min(56,slot*.62);
 const x=(i:number)=>43+(i+.5)*slot;
 const y=(n:number)=>140-110*n/max;
 const ticks=[0,max/2,max];
 return graphic(page,[
  ...ticks.map(n=>path(`M 42 ${y(n)} H 301`,rule,1)),
  path('M 42 21 V 140 H 303',navy,1.6),
  ...values.map((v,i)=>box(x(i)-w/2,y(v),w,140-y(v),colors[i%colors.length])),
 ],[
  ...ticks.map(n=>label(String(n),31,y(n)+4,13,'end')),
  ...names.map((n,i)=>label(n,x(i),162,14,'middle')),
 ],'Bar chart. '+names.map((n,i)=>`${n} ${values[i]}`).join(', '));
}

export function pieChart(page: number, shares: number[], names: string[]) {
 const r=59,cx=87,cy=88;
 const point=(turn:number)=>[cx+r*Math.cos(turn*2*Math.PI-Math.PI/2),cy+r*Math.sin(turn*2*Math.PI-Math.PI/2)];
 let cursor=0;
 const sectors=shares.map((share,i)=>{
  const [x,y]=point(cursor);
  cursor+=share;
  const [ex,ey]=point(cursor);
  return {d:`M ${cx} ${cy} L ${x} ${y} A ${r} ${r} 0 ${share>.5?1:0} 1 ${ex} ${ey} Z`,fill:colors[i],stroke:'#f1f8fb',width:2};
 });
 return graphic(page,[...sectors,...names.map((_,i)=>box(171,47+i*30,18,18,colors[i]))],
  names.map((n,i)=>label(n,199,62+i*30)), 'Pie chart. ' + names.map((n,i)=>`${n} ${Math.round(shares[i]*100)} percent`).join(', '));
}

export function flowChart(page: number, steps: string[]) {
 return graphic(page,steps.flatMap((_,i)=>{
  const y=11+i*58;
  return [box(48,y,225,37,i%2?'#d9efe7':'#d6eaf5',navy),
   ...(i<steps.length-1?[path(`M 161 ${y+37} v 17 m -5 -6 l 5 6 l 5 -6`)]:[])];
 }),steps.map((s,i)=>label(s,68,35+i*58,16)), 'Flowchart. ' + steps.join(', then '));
}

export function enrollmentGrid(page: number, rows: string[][]) {
 return graphic(page,rows.map((_,i)=>box(10,12+i*31,300,31,i%2?'#e0f2ef':'#f7fcff','#aac8d7')),
  rows.flatMap((r,i)=>r.map((s,j)=>label(s,[20,154,219,279][j],33+i*31,15))), rows.map(row=>row.join(', ')).join('. '));
}

export function campusMap(page: number) {
 return graphic(page,[
  box(11,11,298,155,'#e8f5e8','#bbd9d0'),
  path('M 65 135 H 254 V 61 H 65 Z','#b9d0cf',16),
  path('M 65 135 H 254 V 61 H 65 Z','#ffffff',2),
  box(29,122,74,29,'#f5e7c8',navy),box(29,44,75,29,'#d9eef8',navy),
  box(214,44,79,29,'#c4e7dc',navy),box(213,122,80,29,'#e4ecfa',navy),
  path('M 160 86 V 47 M 154 54 L 160 47 L 166 54',navy,2),
 ],[
  label('Gate',66,142,15,'middle'),label('Library',66,64,15,'middle'),
  label('Clinic',254,64,15,'middle'),label('Office',253,142,15,'middle'),
  label('N',160,37,13,'middle'),
 ],'Campus map. North is up. Upper left library, upper right clinic, lower left gate, lower right office.');
}

export function conceptMap(page: number, center: string, ideas: string[]) {
 return graphic(page,[path('M 160 63 V 89 H 60 V 122 M 160 89 V 122 M 160 89 H 260 V 122',teal,3),
  box(87,21,146,42,'#cfe8f4',navy),
  ...ideas.map((_,i)=>box(14+i*100,122,92,34,'#dcefe6',navy))],
  [label(center,101,47,16),...ideas.map((s,i)=>label(s,23+i*100,143,14))], `Concept map. ${center} connects to ${ideas.join(', ')}.`);
}

export function posterLayout(page: number) {
 return graphic(page,[box(54,12,213,151,'#e2f3ec',navy),box(75,32,31,31,'#5daed1'),box(75,101,31,31,'#76bd9e'),
  path('M 123 39 H 246 M 123 55 H 231 M 123 108 H 246 M 123 124 H 228',navy,4)], [], 'Two images, each beside two lines of explanatory text.');
}
