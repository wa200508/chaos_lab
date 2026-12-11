import {makeNode,ENGINE_VERSION} from './engine.js';

export function complexExample(){
  function block(id,op,name,x,y,params={}){
    const n=makeNode(op,x,y);
    return {...n,id,name,params:{...n.params,...params},subsystem:'I/Q channels'};
  }
  const nodes=[
    block('joint','complexNormal','Correlated pair',0,145,{means:'0,0;0,0',covariance:'1,1/2,3/4,0;1/2,1,0,0;3/4,0,1,0;0,0,0,1'}),
    block('one','complexComponent','Channel 1',215,0,{index:1}),
    block('two','complexComponent','Channel 2',215,280,{index:2}),
    block('diff','subtract','Channel difference',440,145),
    block('real','realPart','In-phase difference',650,285)
  ];
  for(const [id,name,from,x,y] of [['plane','I/Q difference','diff',690,35],['marginal','Real difference','real',855,280]]){
    nodes.push({...makeNode('tap',x,y),id,name,source:{id:from,port:'out'}});
  }
  const edges=[['joint','one','x'],['joint','two','x'],['one','diff','x'],['two','diff','b'],['diff','real','x']]
    .map(([from,to,port])=>({from,to,port}));
  return {id:crypto.randomUUID(),name:'Correlated complex channels',branch:'complex-channels',engine:ENGINE_VERSION,
    nodes,edges,view:{overview:true,selected:'plane'},iterations:1,samples:10000,seed:42};
}
