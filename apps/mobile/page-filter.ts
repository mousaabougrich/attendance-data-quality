// Static code executed inside an isolated, offline canvas. No user text is evaluated.
export const pageFilter = String.raw`
function corners(p,w,h) {
  // Find the four diagonal extremes of a light page on a darker surface.
  const step=Math.max(1,Math.ceil(Math.max(w,h)/420));
  const light=(x,y)=>p[4*(Math.round(y)*w+Math.round(x))+1];
  const border=[];
  for(let i=0;i<40;i++){
    const x=Math.floor(i*w/40),y=Math.floor(i*h/40);
    border.push(light(x,0),light(x,h-1),light(0,y),light(w-1,y));
  }
  const threshold=Math.max(90,border.sort((a,b)=>a-b)[120]+32);
  if(threshold>235)return null;
  let q=[null,null,null,null],best=[Infinity,Infinity,Infinity,Infinity];
  for(let y=0;y<h;y+=step)for(let x=0;x<w;x+=step){
    if(light(x,y)<threshold)continue;
    const d=[x+y,y-x,-x-y,x-y];
    for(let i=0;i<4;i++)if(d[i]<best[i]){best[i]=d[i];q[i]=[x,y];}
  }
  if(q.some(a=>!a||a[0]<2||a[1]<2||a[0]>=w-2||a[1]>=h-2))return null;
  const mid=k=>q.reduce((sum,a)=>sum+a[k],0)/4;
  const cx=mid(0),cy=mid(1);
  let area=0;
  for(let i=0;i<4;i++){
    const [x,y]=q[i], [u,v]=q[(i+1)%4], [s,t]=q[(i+2)%4];
    area+=x*v-y*u;
    if((u-x)*(t-v)-(v-y)*(s-u)<.1*w*h)return null;
    let valid=0;
    for(let j=1;j<=15;j++){
      const a=x+(u-x)*j/16,b=y+(v-y)*j/16,dx=(cx-a)*.06,dy=(cy-b)*.06;
      if(a-dx<0||b-dy<0||a-dx>w-1||b-dy>h-1)continue;
      if(light(a+dx,b+dy)-light(a-dx,b-dy)>22)valid++;
    }
    if(valid<11)return null;
  }
  return area>.44*w*h && area<1.9*w*h?q:null;
}

function rectify(p,w,h,q){
  const [[a,b],[c,d],[e,f],[g,j]]=q;
  const width=Math.round(Math.max(Math.hypot(c-a,d-b),Math.hypot(e-g,f-j)));
  const height=Math.round(Math.max(Math.hypot(a-g,b-j),Math.hypot(c-e,d-f)));
  // Unit-square to page homography with inverse sampling and bilinear interpolation.
  const sx=a-c+e-g,sy=b-d+f-j,det=(c-e)*(j-f)-(g-e)*(d-f);
  const m=(sx*(j-f)-sy*(g-e))/det,n=((c-e)*sy-(d-f)*sx)/det;
  const out=new Uint8ClampedArray(width*height*4);
  for(let r=0;r<height;r++)for(let l=0;l<width;l++){
    const u=l/(width-1),v=r/(height-1),z=1+m*u+n*v;
    const x=(a+((1+m)*c-a)*u+((1+n)*g-a)*v)/z;
    const y=(b+((1+m)*d-b)*u+((1+n)*j-b)*v)/z;
    const ix=Math.floor(x),iy=Math.floor(y),dx=x-ix,dy=y-iy;
    const target=4*(r*width+l);
    for(let k=0;k<3;k++){
      const i=4*(iy*w+ix)+k;
      out[target+k]=(1-dy)*((1-dx)*p[i]+dx*p[i+4])+dy*((1-dx)*p[i+4*w]+dx*p[i+4*w+4]);
    }
    out[target+3]=255;
  }
  return {data:out,width,height};
}

function liftShadows(p,w,h){
  // Smooth local paper brightness. Limit gain to protect faint pencil marks.
  const size=Math.max(12,Math.round(Math.min(w,h)/20));
  const cols=Math.ceil(w/size),rows=Math.ceil(h/size),bg=new Float32Array(cols*rows);
  for(let y=0;y<h;y+=2)for(let x=0;x<w;x+=2){
    const i=Math.floor(y/size)*cols+Math.floor(x/size);
    bg[i]=Math.max(bg[i],p[4*(y*w+x)+1]);
  }
  let changed=false;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const u=Math.max(0,x/size-.5),v=Math.max(0,y/size-.5);
    const a=Math.floor(u),b=Math.floor(v),i=b*cols+a;
    const right=a+1<cols?1:0,down=b+1<rows?cols:0;
    const paper=(1-v+b)*((1-u+a)*bg[i]+(u-a)*bg[i+right])+
      (v-b)*((1-u+a)*bg[i+down]+(u-a)*bg[i+right+down]);
    if(paper>=232||paper<60)continue;
    const gain=Math.min(1.65,232/paper),offset=4*(y*w+x);
    for(let k=0;k<3;k++)p[offset+k]*=gain;
    changed=true;
  }
  return changed;
}
`;
