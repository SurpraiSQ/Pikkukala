import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

type ContactPicker = {select:(properties:string[],options:{multiple:boolean})=>Promise<Array<{name?:string[];tel?:string[]}>>};
type NavigatorWithContacts = Navigator & {contacts?:ContactPicker};

export default function ContactImport({onContact,colors}:{onContact:(contact:{name:string;phone:string})=>void;colors:{text:string;muted:string;border:string;surface:string;primary:string}}) {
 const [error,setError]=useState('');
 const [choices,setChoices]=useState<{name:string;phones:string[]}|null>(null);
 const picker=typeof navigator==='undefined'?undefined:(navigator as NavigatorWithContacts).contacts;
 if(!picker || typeof picker.select !== 'function') return null;
 const fromPhone=async()=>{
  try{
   setError('');
   const result=await picker.select(['name','tel'],{multiple:false});
   if(!result.length)return;
   const name=result[0].name?.[0]??'', phones=result[0].tel??[];
   if(phones.length>1){setChoices({name,phones});return;}
   setChoices(null);onContact({name,phone:phones[0]??''});
  }catch(e){if(e instanceof Error&&e.name==='AbortError')return;setError('Could not open contacts. Enter the details manually.');}
 };
 return <View style={{marginBottom:12}}>
  <Pressable accessibilityRole="button" onPress={()=>void fromPhone()} style={{borderRadius:12,borderWidth:1,borderColor:colors.border,backgroundColor:colors.surface,padding:12,marginBottom:8}}>
   <Text style={{color:colors.text,fontWeight:'700',textAlign:'center'}}>Choose from device contacts</Text>
  </Pressable>
  {!!error&&<Text accessibilityRole="alert" style={{color:'#C96E6E',marginTop:8}}>{error}</Text>}
  {choices&&<View style={{marginTop:10}}>
   <Text style={{color:colors.text,fontWeight:'700'}}>Choose a phone number for {choices.name||'this contact'}</Text>
   {choices.phones.map(phone=><Pressable key={phone} accessibilityRole="button" onPress={()=>{onContact({name:choices.name,phone});setChoices(null);}} style={{padding:12,borderBottomWidth:1,borderBottomColor:colors.border}}><Text style={{color:colors.primary}}>{phone}</Text></Pressable>)}
  </View>}
 </View>;
}
