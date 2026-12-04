'use strict';
const data=require('./archive-next.json');
const historical=require('./historical.cjs'),events=require('./historical-events.cjs');
function apply(db,store){
 const brzoze=events.apply(db,store,{events:data.events},'historical-2011-brzoze-male',1,37);
 const gp2012=historical.apply(db,store,{events:[],classifications:data.classifications},'historical-2012-gp-batch1',0,0,139);
 return {brzoze,gp2012};
}
function applyMarine(db,store){return events.apply(db,store,require('./archive-2012-marine.json'),'historical-2012-marine',1,20);}
function applyGruntGP(db,store){return historical.apply(db,store,require('./archive-2012-grunt-gp.json'),'historical-2012-grunt-gp',0,0,37);}
function applyPartialGP(db,store){return historical.apply(db,store,require('./archive-2012-spin-partial.json'),'historical-2012-spin-partial3',0,0,40);}
module.exports={apply,applyMarine,applyGruntGP,applyPartialGP};
