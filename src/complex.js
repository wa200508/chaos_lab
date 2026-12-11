import nerdamer from 'nerdamer/all.js';
import {scalar} from './laws.js';

export const complexSources = {
  complexNormal: {means: '0,0', covariance: '1/2,0;0,1/2'},
  complexDisk: {radius: 1}, complexPhasor: {radius: 1}
};
export const complexOperators = {
  makeComplex: {}, complexComponent: {index: 1}, realPart: {}, imagPart: {}, conjugate: {}, magnitudeSquared: {}
};
const rows = text => String(text).split(/[;\n]/).map(row => row.split(',').map(entry => {
  if (!entry.trim()) throw Error('Missing matrix entry.');
  const v = scalar(entry);
  if (!Number.isFinite(Number(nerdamer(v).evaluate().text('decimals')))) throw Error('Enter finite real entries.');
  return v;
}));
const bundle = pairs => ({kind: 'complex', pairs});
const calc = expression => scalar(expression);

// Exact LDLᵀ square root, including zero pivots of semidefinite covariances.
// Each independent real innovation is used everywhere its column occurs.
function gaussian(f, id, params) {
  const means = rows(params.means), matrix = rows(params.covariance), n = 2 * means.length;
  if (means.some(row => row.length !== 2) || matrix.length !== n || matrix.some(row => row.length !== n))
    throw Error('Each mean row needs Re, Im. Supply two covariance rows and columns per complex channel.');
  if (matrix.some((row,i) => row.some((v,j) => calc('('+v+')-('+matrix[j][i]+')') !== '0')))
    throw Error('I/Q covariance must be symmetric.');
  const terms = means.flat().map(f.constant);
  for (let j=0;j<n;j++) {
    const pivot = matrix[j][j];
    if (pivot === '0' && matrix.slice(j).every(row => row[j] === '0')) continue;
    if (!(Number(nerdamer(pivot).evaluate().text('decimals')) > 0))
      throw Error('I/Q covariance must be positive semidefinite.');
    const innovation = f.source(id+':'+j,'normal',{mean:0,sigma:'sqrt('+pivot+')'});
    const coefficients = matrix.map(row => calc('('+row[j]+')/('+pivot+')'));
    for(let i=j;i<n;i++) {
      if(coefficients[i]==='0') continue;
      const scaled = f.apply('multiply',{x:innovation,b:f.constant(coefficients[i])});
      terms[i] = f.apply('add',{x:terms[i],b:scaled});
    }
    for(let i=j+1;i<n;i++) for(let k=j+1;k<n;k++)
      matrix[i][k]=calc('('+matrix[i][k]+')-('+coefficients[i]+')*('+pivot+')*('+coefficients[k]+')');
  }
  return bundle(means.map((_,i)=>[terms[2*i],terms[2*i+1]]));
}
export function complexSource(f,node) {
  if(node.op==='complexNormal') return gaussian(f,node.id,node.params);
  const radius=Number(node.params.radius);
  if(!Number.isFinite(radius)||radius<0) throw Error('Radius must be finite and nonnegative.');
  const phase=f.source(node.id+':phase','uniform',{min:'-pi',max:'pi'});
  let radial=f.constant(radius);
  let power=f.constant('('+radius+')^2');
  if(node.op==='complexDisk') {
    const u=f.source(node.id+':area','uniform',{min:0,max:1});
    radial=f.apply('multiply',{x:radial,b:f.apply('sqrt',{x:u})});
    power=f.apply('multiply',{x:u,b:power});
  }
  const pair=['cos','sin'].map(op=>f.apply('multiply',{x:radial,b:f.apply(op,{x:phase})}));
  pair.power=power;
  return bundle([pair]);
}
export function complexOperation(f,node,x,b) {
  const zero=f.constant(0);
  const op=(kind,a,c)=>f.apply(kind,c?{x:a,b:c}:{x:a});
  const pairs=value=>value?.kind==='complex'?value.pairs:[[value,zero]];
  if(node.op==='makeComplex'){
    if(x?.kind==='complex'||b?.kind==='complex')throw Error('Connect real scalar I and Q inputs.');
    return bundle([[x,b]]);
  }
  const a=pairs(x);
  if(node.op==='complexComponent'){
    const i=Number(node.params.index);
    if(!Number.isInteger(i)||i<1||i>a.length)throw Error('Choose a channel from 1 to '+a.length+'.');
    return bundle([a[i-1]]);
  }
  if(node.op==='conjugate')return bundle(a.map(pair=>Object.assign([pair[0],op('subtract',zero,pair[1])],{power:pair.power})));
  if(['realPart','imagPart','magnitudeSquared','abs'].includes(node.op)){
    if(a.length!==1)throw Error('Select one Complex channel first.');
    const [r,i]=a[0];
    if(node.op==='realPart')return r;
    if(node.op==='imagPart')return i;
    const power=a[0].power||op('add',op('multiply',r,r),op('multiply',i,i));
    return node.op==='abs'?op('sqrt',power):power;
  }
  if(!['add','subtract','multiply','divide'].includes(node.op))
    throw Error('Select a real or imaginary part before applying '+node.name+'.');
  const rhs=pairs(b), size=Math.max(a.length,rhs.length);
  if([a,rhs].some(v=>v.length!==1&&v.length!==size))throw Error('Complex vector dimensions must match.');
  return bundle(Array.from({length:size},(_,k)=>{
    const [r,i]=a[k%a.length],[u,v]=rhs[k%rhs.length];
    if(node.op==='add'||node.op==='subtract')return [op(node.op,r,u),op(node.op,i,v)];
    const ru=op('multiply',r,u),iv=op('multiply',i,v),iu=op('multiply',i,u),rv=op('multiply',r,v);
    if(node.op==='multiply')return [op('subtract',ru,iv),op('add',iu,rv)];
    const denom=op('add',op('multiply',u,u),op('multiply',v,v));
    if(denom.kind==='constant'&&denom.value==='0')throw Error('Complex division by zero.');
    return [op('divide',op('add',ru,iv),denom),op('divide',op('subtract',iu,rv),denom)];
  }));
}

// For affine Gaussian outputs, recover the bivariate marginal exactly from
// shared latent terms. The remaining vector dependence stays in the joint DAG.
export function describeComplex(value,factory) {
  return value.pairs.map(pair=>{
    const laws=pair.map(factory.law), roots=pair.map(t=>t.id);
    const sources=new Map(laws.flatMap(l=>[...l.sources]));
    if(!pair.every(t=>t.linear)||[...sources.values()].some(s=>s.family!=='normal'))return {roots};
    function covariance(a,b){
      const terms=[...sources].map(([id,s])=>'('+ (a.linear.coefficients[id]||0) +')*('+ (b.linear.coefficients[id]||0) +')*('+s.parameters.sigma+')^2');
      return calc(terms.join('+')||'0');
    }
    const [r,i]=pair;
    return {roots,gaussian:{mean:laws.map(l=>l.cdf.mean??l.term.value),
      covariance:[covariance(r,r),covariance(r,i),covariance(i,i)]}};
  });
}
