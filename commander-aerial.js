// Commander finish pass uses the existing cinema colour and depth buffers.
export const aerial = `
   uniform mat4 inverseProjection,cameraWorld;

   uniform float clock,riverX;

   vec3 positionAt(vec2 p){
    vec4 q=inverseProjection*vec4(p*2.-1.,texture2D(depthMap,p).r*2.-1.,1.);
    return q.xyz/q.w;
   }
   float fieldHash(vec2 p){
    vec3 a=fract(p.xyx*vec3(.1031,.1030,.0973));
    a+=dot(a,a.yzx+33.33);
    return fract((a.x+a.y)*a.z);
   }
   float noise2d(vec2 p){
    vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(fieldHash(i),fieldHash(i+vec2(1,0)),f.x),
               mix(fieldHash(i+vec2(0,1)),fieldHash(i+1.),f.x),f.y);
   }
   void main(){
    vec3 p=positionAt(v);
    vec3 world=(cameraWorld*vec4(p,1.)).xyz;
    vec3 base=texture2D(src,v).rgb;
    vec3 blur=vec3(0.);
    float shade=0.;
    float radius=clamp(1.2/(-p.z*inverseProjection[1][1]*pixel.y),3.,16.);
    for(int i=0;i<4;i++){
     float a=float(i)*1.57079633;
     vec2 dir=vec2(cos(a),sin(a))*pixel;
     blur+=texture2D(src,v+dir).rgb;
     // Paired depths cancel the slope of an uninterrupted surface.
     vec2 offset=(dir+vec2(-dir.y,dir.x)*.4)*radius*(i<2?1.:.36);
     float delta=positionAt(v+offset).z+positionAt(v-offset).z-2.*p.z;
     shade+=smoothstep(.12,1.25,delta)*(1.-smoothstep(3.,9.,delta));
    }
    vec3 detail=clamp(base-blur*.25,-base*.42,base*.42);
    vec3 color=(base+.46*detail)*(1.-.105*shade);
    // Only the exposed water plane in Val de Saire. Depth excludes bridges.
    float bank=abs(world.x-riverX);
    if(bank<4.93 && abs(world.y+.31)<.12 && abs(world.z)<255.){
     vec2 stream=world.xz*vec2(.86,2.6);
     float ripple=noise2d(stream+vec2(clock*.18,clock*.53));
     float glint=noise2d(stream*1.93-vec2(clock*.2,clock*.36));
     float edge=smoothstep(2.5,4.93,bank+ripple*.4);
     color*=mix(vec3(.68,.87,.85),vec3(.36,.49,.37),edge)*(.76+.48*ripple);
     color+=vec3(.29,.34,.36)*smoothstep(1.42,1.95,ripple+glint)*(1.-edge);
    }
    // Moving light breaks anchored to terrain, independent of pan and zoom.
    vec2 wind=(world.xz+vec2(.67,.24)*clock)*.019;
    float cloud=.72*noise2d(wind)+.21*noise2d(wind*2.9)+.07*noise2d(wind*7.);
    float light=smoothstep(.28,.68,cloud);
    color*=mix(vec3(.86,.98,1.13),vec3(1.53,1.47,1.29),light);
    float haze=smoothstep(55.,245.,-p.z)*.028;
    gl_FragColor=vec4(mix(color,vec3(.47,.57,.68),haze),1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }
`;
