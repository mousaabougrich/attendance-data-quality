import {useEffect, useState} from 'react';
import {File, Paths} from 'expo-file-system';
import {ImageManipulator, SaveFormat} from 'expo-image-manipulator';
import {WebView} from 'react-native-webview';
import {pageFilter} from './page-filter';

async function normalize(uri:string) {
  const job = ImageManipulator.manipulate(uri, {maxWidth:2000,maxHeight:2000});
  try {
    const rendered = await job.renderAsync();
    try {
      const file = new File((await rendered.saveAsync({format:SaveFormat.JPEG, compress:.96})).uri);
      try { return file.size <= 4500000 ? await file.base64() : ''; }
      finally { file.delete(); }
    } finally { rendered.release(); }
  } finally { job.release(); }
}

function documentHtml(data:string) {
  return `<!DOCTYPE html><meta http-equiv="Content-Security-Policy"
    content="default-src 'none'; img-src data:; script-src 'unsafe-inline'">
    <script>
    ${pageFilter}
    const send=s=>window.ReactNativeWebView.postMessage(s);
    const img=new Image();
    img.onerror=()=>send('');
    img.onload=()=>{
      try {
        const w=img.width,h=img.height,c=document.createElement('canvas');
        c.width=w;c.height=h;
        const ctx=c.getContext('2d');
        ctx.drawImage(img,0,0);
        const pixels=ctx.getImageData(0,0,w,h).data;
        const q=corners(pixels,w,h);
        const page=q?rectify(pixels,w,h,q):{data:pixels,width:w,height:h};
        if(!liftShadows(page.data,page.width,page.height)&&!q)return send('');
        c.width=page.width;c.height=page.height;
        ctx.putImageData(new ImageData(page.data,page.width,page.height),0,0);
        send(c.toDataURL('image/jpeg',.96).split(',')[1]);
      }catch{send('')}
    };
    img.src="data:image/jpeg;base64,${data}";
    </script>`;
}

export function PagePreview({uri,done}:{uri:string;done:(file:File|null)=>void}) {
  const [source,setSource]=useState<{html:string}>();
  const [result,setResult]=useState<string>();
  useEffect(()=>{
    let live=true;
    const timer=setTimeout(()=>{if(live)done(null)},15000);
    normalize(uri).then(data=>{
      if(live && data)setSource({html:documentHtml(data)});
      else if(live)done(null);
    }).catch(()=>{if(live)done(null)});
    return ()=>{live=false;clearTimeout(timer)};
  },[uri,done]);
  useEffect(()=>{
    if(result===undefined)return;
    if(!result.startsWith('/9j/')||result.length>8000000){done(null);return}
    const file=new File(Paths.cache,'page-'+Date.now()+'.jpg');
    let disposed=false;
    async function save(){
      try {
        file.create();
        await file.write(result!,{encoding:'base64'});
        if(!disposed){done(file);return}
      } catch { if(!disposed)done(null); }
      if(file.exists)file.delete();
    }
    void save();
    return ()=>{disposed=true};
  },[result,done]);
  if(!source || result!==undefined)return null;
  return <WebView source={source} style={{height:1,width:1,opacity:0}} accessible={false}
    originWhitelist={['*']} onShouldStartLoadWithRequest={r=>r.url==='about:blank'||r.url.startsWith('data:text/html')}
    allowFileAccess={false} domStorageEnabled={false} incognito
    onMessage={event=>setResult(event.nativeEvent.data)} onError={()=>done(null)}/>;
}
