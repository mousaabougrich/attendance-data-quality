import { Component, useRef, useState, type ReactNode } from 'react';
import { Image, View, StyleSheet } from 'react-native';
import type { ExpoWebGLRenderingContext } from 'expo-gl';
import { buildScanner } from './scanner-model';

class RenderBoundary extends Component<{children:ReactNode}, {failed:boolean}> {
  state = {failed:false};
  static getDerivedStateFromError() { return {failed:true}; }
  render() { return this.state.failed ? null : this.props.children; }
}

function Surface({onReady}: {onReady:(gl:ExpoWebGLRenderingContext)=>void}) {
  const {GLView}=require('expo-gl') as typeof import('expo-gl');
  return <GLView style={StyleSheet.absoluteFill} msaaSamples={4} onContextCreate={onReady}/>;
}

// The same mesh is pre-rendered for first paint and for non-GL devices.
export function Scanner({height, live=true, camera=false}: {height:number; live?:boolean; camera?:boolean}) {
  const [ready,setReady]=useState(false);
  const draw=useRef<((yaw:number)=>void)|null>(null);
  const start=useRef(0);
  const angle=useRef(-.34);
  function initialize(gl:ExpoWebGLRenderingContext) {
    try {
      const render=buildScanner(gl,camera?'camera':'scanner');
      draw.current=yaw=>{ render(yaw); gl.endFrameEXP(); };
      draw.current(angle.current);
      setReady(true);
    } catch { draw.current=null; setReady(false); }
  }
  return <View accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
    style={{height,width:height*4/3,maxWidth:'100%',alignSelf:'center',direction:'ltr'}}
    onMoveShouldSetResponder={e=>ready && Math.abs(e.nativeEvent.pageX-start.current)>6}
    onTouchStart={e=>{start.current=e.nativeEvent.pageX;}}
    onResponderMove={e=>{
      const next=e.nativeEvent.pageX;
      angle.current=Math.max(-.89,Math.min(.89,angle.current+(next-start.current)*.011));
      start.current=next;
      draw.current?.(angle.current);
    }}>
    <View style={{position:'absolute',left:'30%',right:'26%',bottom:'10%',height:'4%',borderRadius:60,
      backgroundColor:'#67311424',boxShadow:'0px 3px 13px 5px #70341533'}}/>
    {live && <RenderBoundary><Surface onReady={initialize}/></RenderBoundary>}
    {!ready && <Image source={camera?require('./camera.png'):require('./scanner.png')} resizeMode="contain" style={{width:'100%',height:'100%'}}/>}
  </View>;
}
