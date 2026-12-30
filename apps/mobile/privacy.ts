export const idleLimit = 120_000;

export function expired(since:number,now:number){
  return !Number.isFinite(now-since)||now<since||now-since>=idleLimit;
}

// Only generated local cache copies may be removed. Reject provider and traversal URIs.
export function ownedCacheFile(uri:string,cache:string){
  const root=cache.replace(/\/+$/,'')+'/';
  if(!root.startsWith('file:///')||!uri.startsWith(root))return false;
  const parts=uri.slice(root.length).split('/');
  return parts.every(p=>p!=='.'&&p!=='..'&&/^[a-zA-Z0-9_.-]+$/.test(p));
}

export function authOptions(promptMessage:string,cancelLabel:string,legacyAndroid:boolean){
  return {
    promptMessage,cancelLabel,
    biometricsSecurityLevel:'strong' as const,
    disableDeviceFallback:legacyAndroid,
    requireConfirmation:true,
  };
}

export function authStatus(result:{success:boolean;error?:string}){
  if(result.success===true)return 'unlocked';
  if(result.error==='passcode_not_set'||result.error==='not_enrolled')return 'setup';
  if(result.error==='user_cancel'||result.error==='system_cancel'||result.error==='app_cancel')return 'cancelled';
  return 'unavailable';
}
