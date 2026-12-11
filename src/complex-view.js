import {complexPlane} from './visualization.js';

export function complexPlot(channels,index,terms) {
  const channel=channels[(Number.isInteger(index)?index:1)-1]||channels[0];
  let plot;
  try { plot=complexPlane(channel,terms); }
  catch { return '<p class="field-help">Joint law retained. This projection cannot be plotted in the finite real plane.</p>'; }
  if(!plot.points.length)return '<p class="field-help">'+plot.method+'</p>';
  const {points,method,gaussian}=plot;
  const xs=points.map(p=>p[0]), ys=points.map(p=>p[1]);
  const bounds=v=>[Math.min(...v),Math.max(...v)];
  const [xmin,xmax]=bounds(xs),[ymin,ymax]=bounds(ys);
  const span=Math.max(xmax-xmin,ymax-ymin)||1, xmid=(xmin+xmax)/2, ymid=(ymin+ymax)/2;
  const x=v=>110+96*(v-xmid)/span, y=v=>57-96*(v-ymid)/span;
  let marks;
  if(gaussian) {
    marks=xmax===xmin&&ymax===ymin?'<circle cx="110" cy="57" r="3" fill="#6948ab"/>':
      '<polygon points="'+points.map(([u,v])=>x(u).toFixed(2)+','+y(v).toFixed(2)).join(' ')+'" fill="#a890d6" fill-opacity=".25" stroke="#7048aa" stroke-width="1.6"/>';
  } else {
    const bins=new Map();
    for(const [u,v] of points){
      const key=Math.floor(x(u)/3)+','+Math.floor(y(v)/3);
      bins.set(key,(bins.get(key)||0)+1);
    }
    const peak=Math.max(...bins.values());
    marks=[...bins].map(([key,count])=>{const [i,j]=key.split(',');return '<rect x="'+3*i+'" y="'+3*j+'" width="3" height="3" fill="#67429e" opacity="'+(count/peak).toFixed(4)+'"/>';}).join('');
  }
  const tick=v=>Number(v.toPrecision(3));
  const g=channel.gaussian;
  const summary=g?'<div class="field-help">μ (I, Q) = ('+g.mean.join(', ')+')<br>Var I, Cov IQ, Var Q = '+g.covariance.join(', ')+'</div>':'';
  return '<svg viewBox="0 0 220 133" role="img" aria-label="Complex plane, '+method+'" style="width:100%;height:116px"><path d="M60 7v101h100" fill="none" stroke="#84928c"/>'+marks+
    '<g font-size="9" fill="currentColor"><text x="57" y="119">'+tick(xmid-span/2)+'</text><text x="157" y="119">'+tick(xmid+span/2)+'</text><text x="109" y="126">Re</text><text x="33" y="58">Im</text><text x="54" y="12" text-anchor="end">'+tick(ymid+span/2)+'</text><text x="54" y="105" text-anchor="end">'+tick(ymid-span/2)+'</text></g></svg><div class="field-help">'+method+' · channel '+(channels.indexOf(channel)+1)+'</div>'+summary;
}
