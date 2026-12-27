import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { supabase } from '../lib/supabase';

const options = [15,30,60,120];
const bytes = (value:string) => Uint8Array.from(atob(value.replace(/-/g,'+').replace(/_/g,'/').padEnd(Math.ceil(value.length/4)*4,'=')), c => c.charCodeAt(0));
const message = (e:unknown) => e instanceof Error ? e.message : (e as {message?:string})?.message || 'Unknown error';

export async function removeDevicePush() {
  if (!supabase || !('serviceWorker' in navigator)) return;
  const registration = await navigator.serviceWorker.getRegistration('/');
  const subscription = await registration?.pushManager.getSubscription();
  if (subscription) {
    const { error } = await supabase.from('push_subscriptions').delete().eq('endpoint', subscription.endpoint);
    if (error) throw error;
    await subscription.unsubscribe();
  }
}

export default function PushSettings({ownerId,colors:c}:{ownerId:string;colors:any}) {
 const [enabled,setEnabled]=useState(false), [subscribed,setSubscribed]=useState(false);
 const [offsets,setOffsets]=useState<number[]>([15]), [error,setError]=useState(''), [busy,setBusy]=useState(false);
 const supported=typeof window!=='undefined' && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
 useEffect(()=>{
  let active=true;
  (async()=>{
   if(!supabase)return;
   const {data,error:e}=await supabase.from('push_settings').select('enabled,default_offsets').eq('owner_id',ownerId).maybeSingle();
   if(e)throw e;
   let device=false;
   if(supported){const reg=await navigator.serviceWorker.getRegistration('/');device=Boolean(await reg?.pushManager.getSubscription());}
   if(active){setEnabled(Boolean(data?.enabled));setOffsets(data?.default_offsets??[15]);setSubscribed(device);}
  })().catch(e=>{if(active)setError(message(e));});
  return ()=>{active=false;};
 },[ownerId]);
 const updateOffsets=async (mins:number)=>{
  if(!supabase||busy)return;
  const next=offsets.includes(mins)?offsets.filter(v=>v!==mins):[...offsets,mins].sort((a,b)=>a-b);
  setBusy(true);setError('');
  try {const {error:e}=await supabase.from('push_settings').upsert({owner_id:ownerId,enabled,default_offsets:next});if(e)throw e;setOffsets(next);}catch(e){setError(message(e));}finally{setBusy(false);}
 };
 const enable=async()=>{
  if(!supabase||busy)return;
  if(!supported){setError('On iPhone, add Pikkukala to the Home Screen, open it there, and use iOS 16.4 or newer.');return;}
  setBusy(true);setError('');
  try {
   // Must be requested directly from the button gesture on iOS.
   const permission=await Notification.requestPermission();
   if(permission!=='granted')throw Error('Notifications are blocked. Allow them in iPhone Settings for Pikkukala.');
   const {data:key,error:keyError}=await supabase.rpc('push_public_key');if(keyError||!key)throw keyError||Error('Push service is not configured.');
   const registration=await navigator.serviceWorker.register('/push-worker.js',{scope:'/'});
   let subscription=await registration.pushManager.getSubscription();
   if(!subscription)subscription=await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:bytes(key) as BufferSource});
   const json=subscription.toJSON();
   if(!json.keys?.p256dh||!json.keys.auth)throw Error('Could not read the device subscription.');
   const {error:subscriptionError}=await supabase.from('push_subscriptions').upsert({owner_id:ownerId,endpoint:subscription.endpoint,p256dh:json.keys.p256dh,auth_key:json.keys.auth},{onConflict:'endpoint'});
   if(subscriptionError)throw subscriptionError;
   const chosen=offsets;
   const {error:settingsError}=await supabase.from('push_settings').upsert({owner_id:ownerId,enabled:true,default_offsets:chosen});
   if(settingsError)throw settingsError;
   setOffsets(chosen);setEnabled(true);setSubscribed(true);
  }catch(e){setError(message(e));}finally{setBusy(false);}
 };
 const disable=async()=>{
  if(!supabase||busy)return;setBusy(true);setError('');
  try {const {error:e}=await supabase.from('push_settings').upsert({owner_id:ownerId,enabled:false,default_offsets:offsets});if(e)throw e;setEnabled(false);await removeDevicePush();setSubscribed(false);}catch(e){setError(message(e));}finally{setBusy(false);}
 };
 return <View>
  <Text style={{color:c.text,fontWeight:'700',fontSize:16}}>Lesson notifications</Text>
  <Text style={{color:c.muted,marginTop:4}}>Push notifications on this device. Choose one or more default reminders for all scheduled lessons.</Text>
  <Pressable accessibilityRole="button" disabled={busy} onPress={()=>void(enabled&&subscribed?disable():enable())} style={{padding:12,borderRadius:12,borderWidth:1,borderColor:c.border,marginTop:10}}><Text style={{textAlign:'center',color:c.text,fontWeight:'700'}}>{busy?'Please wait…':enabled&&subscribed?'Disable notifications':'Enable notifications on this device'}</Text></Pressable>
  {enabled&&!subscribed&&<Text style={{color:c.muted,marginTop:6}}>Enabled for your account, but this device is not subscribed.</Text>}
  <View style={{flexDirection:'row',flexWrap:'wrap',marginTop:12}}>{options.map(n=><Pressable key={n} accessibilityRole="checkbox" accessibilityState={{checked:offsets.includes(n),disabled:busy}} disabled={busy} onPress={()=>void updateOffsets(n)} style={{padding:9,marginRight:8,marginBottom:8,borderRadius:12,borderWidth:1,borderColor:c.border,backgroundColor:offsets.includes(n)?c.primary:c.surface}}><Text style={{color:offsets.includes(n)?'#fff':c.text}}>{offsets.includes(n)?'☑':'☐'} {n} min</Text></Pressable>)}</View>
  <Text style={{color:c.muted,fontSize:13}}>Custom reminders can be added when creating or editing a lesson. Disabling turns reminders off for your account.</Text>
  {!!error&&<Text style={{color:'#C96E6E',marginTop:8}}>{error}</Text>}
 </View>;
}
