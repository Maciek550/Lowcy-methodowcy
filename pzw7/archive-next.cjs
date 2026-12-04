'use strict';
const data=require('./archive-next.json');
const historical=require('./historical.cjs'),events=require('./historical-events.cjs');
function apply(db,store){
 const brzoze=events.apply(db,store,{events:data.events},'historical-2011-brzoze-male',1,37);
 const gp2012=historical.apply(db,store,{events:[],classifications:data.classifications},'historical-2012-gp-batch1',0,0,139);
 return {brzoze,gp2012};
}
module.exports={apply};
