// A single indexed mesh. Each rounded part has its own local transform and tint.
type Point = [number, number, number];
export function scannerMesh(object: 'scanner'|'gallery'|'grades'|'camera'='scanner') {
  const vertices: number[] = [], indices: number[] = [];
  function part(center: Point, size: Point, radius: number, rgb: number, roll = 0, pitch = 0, steps = 3) {
    const color = [rgb >> 16, (rgb >> 8) & 255, rgb & 255].map(n => n / 255);
    const rotate = ([x,y,z]: number[]) => {
      const v = y*Math.cos(pitch)-z*Math.sin(pitch);
      return [x*Math.cos(roll)-v*Math.sin(roll), x*Math.sin(roll)+v*Math.cos(roll),
        y*Math.sin(pitch)+z*Math.cos(pitch)];
    };
    const half = size.map(n => n/2);
    const inner = half.map(n => Math.max(0, n-radius));
    const side = steps*2+2;
    for (let face=0; face<6; face++) {
      const d = face%3, u=(d+1)%3, v=(d+2)%3;
      const start = vertices.length/9;
      function axis(i: number, k: number) {
        return i<=steps ? -half[k]+radius*i/steps : half[k]-radius*(side-1-i)/steps;
      }
      for (let j=0;j<side;j++) for (let i=0;i<side;i++) {
        const point = [0,0,0];
        point[d] = (face<3?1:-1)*half[d];
        point[u] = axis(i,u);
        point[v] = axis(j,v);
        const base = point.map((x,k) => Math.min(inner[k],Math.max(-inner[k],x)));
        const n = point.map((x,k) => x-base[k]);
        const length = Math.hypot(...n);
        const normal = n.map(x=>x/length);
        const pos = rotate(base.map((x,k) => x+radius*normal[k]));
        vertices.push(...pos.map((x,k)=>x+center[k]), ...rotate(normal), ...color);
        if (i && j) {
          const b = start+j*side+i;
          indices.push(b-side-1,b-side,b,b,b-1,b-side-1);
        }
      }
    }
  }
  const ink=0x20223b, orange=0xff7028, cream=0xfffaf2;
  function finish() {
    return {vertices:new Float32Array(vertices),indices:new Uint16Array(indices)};
  }
  if (object==='camera') {
    // Rounded rings around the optical axis with a bevel at either end.
    function ring(radius:number, z:number, depth:number, tint:number) {
      const bevel=Math.min(.04,depth*.48);
      const profile=[
        [0,z+depth,0,1],[radius-bevel,z+depth,0,1],
        [radius-bevel*.3,z+depth-bevel*.3,Math.SQRT1_2,Math.SQRT1_2],
        [radius,z+depth-bevel,1,0],[radius,z,1,0],
      ];
      const start=vertices.length/9;
      for (let i=0;i<=52;i++) {
        const a=i*Math.PI/26, x=Math.cos(a), y=Math.sin(a);
        profile.forEach(([r,dist,n,d],j)=>{
          vertices.push(x*r-.005,y*r-.08,dist,x*n,y*n,d,
            (tint>>16)/255,((tint>>8)&255)/255,(tint&255)/255);
          const b=start+profile.length*i+j;
          if(i&&j)indices.push(b-6,b-5,b,b,b-1,b-6);
        });
      }
    }
    part([.56,.39,-.56],[1.34,1.68,.12],.06,cream,-.34);
    for (let j=0;j<3;j++)
      part([.80-.059*j,1.02-.165*j,-.486],[.87,.077,.042],.02,j?0xbcbfd8:0xff8735,-.34);
    part([0,-.07,0],[2.29,1.59,.79],.31,orange,0,0,6);
    part([-.025,.715,0],[.88,.41,.63],.185,0xe55116);
    part([-.025,.76,.296],[.48,.17,.086],.042,ink);
    part([-.76,.759,.044],[.39,.13,.384],.065,ink);
    part([-.76,.819,.044],[.30,.11,.29],.055,0xffbf68);
    part([-.797,.361,.394],[.36,.198,.049],.024,cream);
    part([.78,.379,.38],[.12,.12,.12],.06,0xd74115);
    for(let j=0;j<4;j++)part([.77+j*.067,-.16,.392],[.037,.55,.04],.018,0xd84310);
    ring(.682,.36,.125,0xce3d0c);
    ring(.63,.48,.145,0xfff7de);
    ring(.548,.615,.145,0x22283c);
    ring(.479,.754,.068,0x5f6684);
    ring(.429,.818,.052,0x171a31);
    ring(.337,.865,.053,0x353966);
    ring(.272,.91,.05,0x171632);
    part([-.134,.055,.98],[.157,.157,.151],.075,0xfdfcff);
    part([.168,-.221,.97],[.082,.082,.08],.04,0x899df7);
    for (const [x,y,r] of [[-1.37,.62,.15],[-1.54,.3,.065],[1.38,-.45,.11]]) {
      part([x,y,.13],[2*r,2*r,2*r],r,0xffb136,0,0,4);
    }
    return finish();
  }
  if (object==='gallery') {
    part([-.18,.19,-.14],[2.05,1.97,.34],.17,0x8670ee,.24,0,5);
    part([.07,.09,.14],[2.12,1.98,.31],.15,0xfffaff,-.1,0,5);
    part([.07,.15,.306],[1.81,1.53,.127],.06,0x76d5ff,-.1);
    part([.46,.49,.38],[.47,.47,.30],.15,0xffac25);
    part([-.24,-.128,.405],[1.02,.88,.16],.08,0x1e907e,.63);
    part([.41,-.184,.42],[.76,.72,.18],.09,0x48d7a5,.60);
    part([.07,-.66,.56],[1.93,.50,.18],.09,0xfffcfa,-.1);
    return finish();
  }
  if (object==='grades') {
    part([0,.12,-.12],[1.91,2.4,.32],.16,0x05705b,0,0,5);
    part([0,.1,.056],[1.65,2.09,.12],.06,cream);
    part([0,1.08,.137],[.93,.37,.23],.113,0xff962f);
    for (let i=0;i<3;i++){
      const y=.53-i*.48;
      part([-.26,y,.14],[.81,.144,.12],.06,0xb8c4da);
      part([.315,y,.18],[.26,.13,.118],.059,0x0f9974,-.75);
      part([.511,y+.06,.19],[.40,.13,.118],.059,0x0f9974,.87);
    }
    return finish();
  }
  // Rubber feet, bottom shell, ceramic top and paper slot
  for (const x of [-.62,.62]) part([x,-.84,0],[.48,.25,.7],.12,ink);
  part([0,-.55,0],[2.06,.55,1.19],.235,0xd43b0b,0,0,5);
  part([0,-.21,0],[2.21,1.04,1.32],.31,orange,0,0,6);
  part([0,.30,-.09],[1.78,.084,.32],.042,0x923318);
  part([0,.345,-.09],[1.63,.032,.155],.016,ink);
  // The printed slip leans back. All ink shares the paper's plane.
  const angle=-.205;
  function slip(x:number,y:number,w:number,h:number,tint:number,z=.046,r=.017) {
    part([x,.81+y*Math.cos(angle)-z*Math.sin(angle),-.18+y*Math.sin(angle)+z*Math.cos(angle)],
      [w,h,.045],r,tint,0,angle,2);
  }
  part([0,.81,-.18],[1.36,1.13,.07],.035,cream,0,angle);
  slip(-.24,.36,.58,.095,orange);
  slip(.406,.36,.22,.095,0xffc797);
  for(let j=0;j<3;j++) {
    slip(-.31,.145-j*.172,.44,.074,0xb1b7d1);
    slip(.09,.145-j*.172,.144,.074,0xd3d6e4);
    slip(.39,.145-j*.172,.216,.074,j===1?0x37bc98:0xb1b7d1);
  }
  // Recessed display, raised bezel, eyes and cheeks
  part([0,-.185,.624],[1.68,.714,.142],.071,0xe94c12);
  part([0,-.175,.692],[1.59,.647,.12],.06,ink,0,0,5);
  for(const side of [-1,1]){
    part([side*.335,-.14,.755],[.116,.231,.113],.056,0xfffdfa,0,0,4);
    part([side*.505,-.29,.754],[.13,.053,.05],.025,0xff8961);
  }
  for(let i=-4;i<=4;i++){
    const a=i*.245;
    part([.142*Math.sin(a),-.153-.125*Math.cos(a),.763],[.057,.056,.044],.022,cream,a,0,2);
  }
  for(let j=0;j<3;j++) part([1.099,-.22,-.19+j*.14],[.03,.32,.056],.015,0xb93814);
  // Floating mint confirmation token and warm glints.
  part([1.235,.676,.16],[.622,.622,.62],.31,0x22bc90,0,0,6);
  part([1.155,.65,.461],[.18,.075,.065],.032,cream,-.75);
  part([1.291,.689,.465],[.281,.074,.065],.032,cream,.86);
  for(const [x,y,z,r] of [[-1.37,.71,.2,.13],[-1.59,.33,.11,.052],[1.58,-.50,.22,.078]]) {
    part([x,y,z],[2*r,2*r,2*r],r,0xffb136,0,0,4);
  }
  return finish();
}

export const vertexSource = `
attribute vec3 position, normal, tint;
uniform float yaw, aspect;
varying vec3 N, C, P;
void main(){
  float c=cos(yaw), s=sin(yaw);
  mat3 turn=mat3(c,0.,-s, 0.,1.,0., s,0.,c);
  mat3 tilt=mat3(1.,0.,0., 0.,.955,.296, 0.,-.296,.955);
  P = tilt*turn*position;
  N = tilt*turn*normal;
  C = tint;
  gl_Position=vec4(P.x/aspect,P.y-.135,-P.z*.36,1.51-.107*P.z);
}`;
export const fragmentSource = `
precision highp float;
varying vec3 N, C, P;
void main(){
  vec3 n=normalize(N);
  vec3 light=normalize(vec3(-.54,.88,.68));
  float key=max(0.,dot(n,light));
  vec3 halfVec=normalize(light+vec3(0,0,1));
  float gloss=pow(max(dot(n,halfVec),0.),26.);
  float rim=pow(1.-abs(n.z),3.);
  vec3 fill=vec3(.59,.51,.52)+.155*n.y;
  vec3 color=C*(fill+.62*key)+vec3(.24,.235,.225)*gloss+vec3(.14,.15,.20)*rim;
  color+=vec3(.07,.025,.01)*max(0.,-n.y);
  gl_FragColor=vec4(color,1.);
}`;

export function buildScanner(gl: WebGLRenderingContext, object: Parameters<typeof scannerMesh>[0]='scanner') {
  const program=gl.createProgram()!;
  for (const [kind,source] of [[gl.VERTEX_SHADER,vertexSource],[gl.FRAGMENT_SHADER,fragmentSource]] as const) {
    const shader=gl.createShader(kind)!;
    gl.shaderSource(shader,source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error('Scanner shader unavailable');
    gl.attachShader(program,shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error('Scanner program unavailable');
  gl.useProgram(program);
  const mesh=scannerMesh(object);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER,mesh.vertices,gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,mesh.indices,gl.STATIC_DRAW);
  for(const [i,key] of ['position','normal','tint'].entries()){
    const loc=gl.getAttribLocation(program,key);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc,3,gl.FLOAT,false,36,i*12);
  }
  gl.enable(gl.DEPTH_TEST);
  const angle=gl.getUniformLocation(program,'yaw'), aspect=gl.getUniformLocation(program,'aspect');
  return (yaw:number) => {
    gl.viewport(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight);
    gl.uniform1f(angle,yaw);
    gl.uniform1f(aspect,gl.drawingBufferWidth/gl.drawingBufferHeight);
    gl.clearColor(0,0,0,0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.drawElements(gl.TRIANGLES,mesh.indices.length,gl.UNSIGNED_SHORT,0);
  };
}
