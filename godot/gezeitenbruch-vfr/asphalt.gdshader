shader_type spatial;
render_mode unshaded, cull_disabled, fog_disabled;
uniform float sweep[65];
uniform vec2 offset;
uniform vec4 way;
uniform vec4 gates;
uniform bool viaduct;
uniform vec2 dry_track;
varying vec3 ground;
varying float rail;
varying float river;

// Geometry uses the same world coordinates as traffic, signs and ghosts.
void vertex(){
 float z=-VERTEX.z;
 float d=way.x+z;
 float x=abs(VERTEX.x);
 int i=clamp(int(round((z+64.0)/16.0)),0,64);
 river=way.w>.5 ? clamp(min(d-950.0,1360.0-d)/84.0,0.,1.) : step(690.,d)*(1.-step(990.,d));
 rail=max(river,step(gates.y,d)*(1.-step(gates.z,d)));
 VERTEX.y*=rail;
 ground=vec3(VERTEX.x,VERTEX.y,d);
 VERTEX.x+=sweep[i]-sign(VERTEX.x)*min(1.0,x/137.0)*river*36.0*way.w;
 float verge=smoothstep(164.,620.,x);
 float divided=way.w * smoothstep(gates.y-15., gates.y+10., d) * (1.-smoothstep(gates.z-10., gates.z+15., d));
 if (VERTEX.x < 0.) verge *= 1.-divided*(1.-smoothstep(492.,740.,x));
 if (viaduct && d>3950. && d<4570.) VERTEX.y-=verge*41.;
 VERTEX.y+=verge*((1.-river)*(18.+19.*sin(.019*d+sign(ground.x)*2.))+river*(-27.));
 POSITION=PROJECTION_MATRIX*MODELVIEW_MATRIX*vec4(VERTEX,1.);
 POSITION.xy+=offset*POSITION.w;
}
void fragment(){
 float d=ground.z;
 float x=abs(ground.x);
 float z=d-way.x;
 if(z>926.) discard;
 float strip=mod(floor(d/34.),2.);
 float post=step(mod(d,44.),5.);
 float cold=step(gates.z,d);
 float wet=max(way.y,dry_track.y);
 bool highway=d>=gates.y && d<gates.z;
 vec3 grass=mix(vec3(.64,.49,.21),vec3(.39,.54,.27),cold);
 vec3 c=grass+vec3(.038,.037,.018)*strip;
 // The opposite carriageway is physically separated by the left barrier.
 bool divided=highway && way.w>.5;
 bool across=divided && ground.x< -196. && ground.x> -488.;
 if(across){
  c=vec3(.265,.268,.31)+.02*strip;
  if(abs(x-342.)>141. || (abs(abs(x-342.)-47.)<2.1 && mod(d,18.45)<6.15)) c=vec3(.94,.93,.84);
 }else if(x>164.){
  if(viaduct && d>3950. && d<4570.) c=vec3(.39,.50,.475)+.035*strip;
  if(divided && ground.x< -164. && ground.x>= -196.) c=vec3(.23,.27,.25);

  float bank=mod(floor(x/29.)+floor(d/28.),3.);
  if(river>.42) c=mix(vec3(.20,.42,.49),vec3(.33,.56,.58),.35*strip+.11*bank);
  else if(bank<.1) c*=.93;
 }else if(x>=151. && rail>.04 && (ground.y>.04||post>.5)){
  bool top=ground.y>14.5;
  c=river>.1?(top?vec3(.98,.77,.53):vec3(.63,.39,.27)):
              (top?vec3(.84,.86,.81):vec3(.37,.41,.49));
  if(post>.5) c*=.78;
  if(mod(d,132.)<7. && ground.y>8.) c=vec3(1.,.51,.22);
 }else if(x>146.) c=mix(vec3(.68,.40,.26),vec3(.51,.42,.38),cold);
 else if(x>141.) c=vec3(.98,.88,.69);
 else if(x>137.) c=vec3(.21,.21,.27);
 else if(d<gates.x){
  float row=floor(d/9.);
  float joint=min(mod(ground.x+mod(row,2.)*10.,20.),mod(d,9.));
  c=joint<1. ? vec3(.34,.28,.31) : vec3(.51,.43,.39)+.04*mod(row,2.);
 }else{
  c=vec3(.286,.28,.315)+.014*strip;
  if(x>34. && x<100.)c-=.023;
  if(way.w>.5){
   // Texture fixed in the world. Filter the grain with distance.
   vec2 grit=floor(vec2(ground.x*.4,d*1.6));
   c+=.043*(fract(.057*grit.x+.325*grit.y)-.5)*(1.-smoothstep(15.,125.,z));
   if(divided){
    if(abs(x-47.)<2. && mod(d,18.45)<6.15) c=vec3(.98,.97,.89);
    if(abs(x-47.)<3. && mod(d,18.45)<.84) c=vec3(1.,.79,.4);
   }else if(x<1.9 && (river>.25 || mod(d,13.325)<4.1)) c=vec3(.99,.88,.65);
   float path=smoothstep(8.,34.,abs(ground.x-dry_track.x));
   wet*=mix(.42,1.,path);
   c+=wet*.10*smoothstep(.86,1.,sin(d*3.1+.024*x))*path;
  }else if(x<2.1 && (river>.25 || mod(d,54.)<27.)) c=highway?vec3(.98,.97,.89):vec3(.99,.88,.65);
  if(wet>.01)c=mix(c,c*vec3(.64,.77,.94)+vec3(.085)*step(abs(x-73.),8.),wet);
 }
 // Color values are sRGB for the Compatibility renderer.
 ALBEDO=mix(c,vec3(.83,.64,.50),smoothstep(520.,950.,z)*.34);
}
