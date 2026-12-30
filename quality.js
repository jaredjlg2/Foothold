export const presets={
 low:   {pixels:1100000,scale:.76,shadow:1024,detail:.66,effects:false},
 medium:{pixels:2000000,scale:1,shadow:1536,detail:.84,effects:false},
 high:  {pixels:2600000,scale:1,shadow:2048,detail:1,effects:true},
 ultra: {pixels:3700000,scale:1,shadow:3072,detail:1.26,effects:true}
};
export function savedPreset(prefs){
 if(Object.hasOwn(presets,prefs.graphics))return prefs.graphics;
 return prefs.performance?'low':prefs.ultra===false?'medium':'ultra'
}
