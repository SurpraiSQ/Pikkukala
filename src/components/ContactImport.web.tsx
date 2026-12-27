import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { parseSingleVCard } from '../lib/vcard';

type ContactPicker = {select:(properties:string[],options:{multiple:boolean})=>Promise<Array<{name?:string[];tel?:string[]}>>};
type NavigatorWithContacts = Navigator & {contacts?:ContactPicker};
export default function ContactImport({onContact,colors}:{onContact:(contact:{name:string;phone:string})=>void;colors:{text:string;muted:string;border:string;surface:string;primary:string}}) {
 const [error,setError]=useState('');
 const [choices,setChoices]=useState<{name:string;phones:string[]}|null>(null);
 const picker=typeof navigator==='undefined'?undefined:(navigator as NavigatorWithContacts).contacts;
 const choose=(name:string,phones:string[])=>{
  setError('');
  if(phones.length>1){setChoices({name,phones});return;}
  setChoices(null);onContact({name,phone:phones[0]??''});
 };
 const fromPhone=async()=>{
  try{
   const result=await picker?.select(['name','tel'],{multiple:false});
   if(result?.length)choose(result[0].name?.[0]??'',result[0].tel??[]);
  }catch(e){if(e instanceof Error&&e.name==='AbortError')return;setError('Could not open contacts. You can import a .vcf file or enter details manually.');}
 };
 const fromFile=async(e:React.ChangeEvent<HTMLInputElement>)=>{
  const file=e.target.files?.[0];e.target.value='';if(!file)return;
  try {
   if(file.size>1024*1024)throw Error('Choose a contact file smaller than 1 MB.');
   const result=parseSingleVCard(await file.text());
   choose(result.name,result.phones);
  }catch(e){setChoices(null);setError(e instanceof Error?e.message:'Could not read the file.');}
 };
 return <View style={{marginBottom:12}}>
  {picker&&<Pressable accessibilityRole="button" onPress={()=>void fromPhone()} style={{borderRadius:12,borderWidth:1,borderColor:colors.border,backgroundColor:colors.surface,padding:12,marginBottom:8}}>
   <Text style={{color:colors.text,fontWeight:'700',textAlign:'center'}}>Choose from device contacts</Text>
  </Pressable>}
  <label style={{display:'block',textAlign:'center',padding:'12px',border:'1px solid '+colors.border,borderRadius:12,background:colors.surface,color:colors.text,fontWeight:'700',cursor:'pointer'}}>
   Import one contact (.vcf)
   <input type="file" accept=".vcf,text/vcard,text/x-vcard" aria-label="Import one contact file" onChange={event=>void fromFile(event)} style={{position:'absolute',width:1,height:1,opacity:0,overflow:'hidden'}}/>
  </label>
  <Text style={{color:colors.muted,fontSize:12,marginTop:7}}>On iPhone: Contacts → open a contact → Share Contact → Save to Files, then select that file here. Review the fields before saving.</Text>
  {!!error&&<Text accessibilityRole="alert" style={{color:'#C96E6E',marginTop:8}}>{error}</Text>}
  {choices&&<View style={{marginTop:10}}>
   <Text style={{color:colors.text,fontWeight:'700'}}>Choose a phone number for {choices.name||'this contact'}</Text>
   {choices.phones.map(phone=><Pressable key={phone} accessibilityRole="button" onPress={()=>{onContact({name:choices.name,phone});setChoices(null);}} style={{padding:12,borderBottomWidth:1,borderBottomColor:colors.border}}><Text style={{color:colors.primary}}>{phone}</Text></Pressable>)}
  </View>}
 </View>;
}
