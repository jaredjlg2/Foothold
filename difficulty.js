// Preserve the three original scenarios and their numeric IDs in saved test fixtures.
export const difficulty={
 '-2':{name:'Training',advance:90,think:15,buy:25,supplies:510,fuel:100,damage:.45,center:2,wings:2,limit:8,armor:false,
       help:'90 s before the main advance. Extra resources, light damage and no enemy tanks. Planning pauses combat.'},
 '-1':{name:'Easy',advance:50,think:10,buy:17,supplies:390,fuel:75,damage:.60,center:3,wings:2,limit:10,armor:true,
       help:'50 s before the main advance. Extra resources, reduced damage and one late enemy tank at a time. Planning pauses combat.'},
 0:{name:'Recruit',advance:24,think:8,buy:14,limit:12,maxTanks:1,armorAt:65,replaceAt:130,grenadesAt:Infinity,help:'24 s to prepare. Enemy armor waits 65 s. One tank at a time and no AI grenade throws.'},
 1:{name:'Regular',advance:10,think:6,buy:10,limit:14,maxTanks:2,armorAt:10,replaceAt:100,grenadesAt:50,help:'10 s to prepare. Enemy grenades after 50 s. Up to two tanks later in the battle.'},
 2:{name:'Veteran',advance:4,think:5,buy:9,limit:16,maxTanks:3,armorAt:4,replaceAt:85,grenadesAt:25,help:'Fast advance and aggressive counterattacks. A third tank is available late in the battle.'}
};
export const planningSpeed=level=>level<0?0:.2;
