import {File,Paths} from 'expo-file-system';
import {ownedCacheFile} from './privacy';

export function discardCache(uri?:string){
  try {
    if(!uri||!ownedCacheFile(uri,Paths.cache.uri))return;
    const file=new File(uri);
    if(file.exists)file.delete();
  } catch { /* Best effort if the OS has already reclaimed this file. */ }
}
