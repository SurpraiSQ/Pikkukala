import { useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';

type Option = { id:string; label:string; detail?:string };
type Colors = {text:string;muted:string;border:string;surface:string;primary:string};
export default function SearchSelect({label,value,options,onChange,placeholder,emptyMessage,disabled,colors}:{
 label:string; value:string; options:Option[]; onChange:(id:string)=>void;
 placeholder:string; emptyMessage:string; disabled?:boolean; colors:Colors;
}) {
 const [expanded,setExpanded]=useState(false);
 const [query,setQuery]=useState('');
 const selected=options.find(option=>option.id===value);
 const visible=options.filter(option=>`${option.label} ${option.detail??''}`.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()));
 return <View style={{marginBottom:14}}>
  <Text style={{color:colors.muted,fontSize:13,marginBottom:5}}>{label}</Text>
  <Pressable accessibilityRole="button" accessibilityState={{expanded:expanded&&!disabled,disabled:!!disabled}} onPress={()=>{if(!disabled){setExpanded(!expanded);setQuery('');}}}
    style={{minHeight:48,paddingHorizontal:12,paddingVertical:13,backgroundColor:colors.surface,borderWidth:1,borderColor:colors.border,borderRadius:12,opacity:disabled?0.6:1,flexDirection:'row',justifyContent:'space-between'}}>
   <Text style={{color:selected?colors.text:colors.muted,flex:1}}>{selected?.label??placeholder}</Text>
   <Text style={{color:colors.muted}}>{expanded?'▴':'▾'}</Text>
  </Pressable>
  {expanded&&!disabled&&<View style={{backgroundColor:colors.surface,borderWidth:1,borderColor:colors.border,borderRadius:12,marginTop:4,padding:8}}>
   <TextInput value={query} onChangeText={setQuery} placeholder="Search by name" placeholderTextColor={colors.muted} accessibilityLabel={`Search ${label}`}
     autoCorrect={false} style={{color:colors.text,borderWidth:1,borderColor:colors.border,borderRadius:8,padding:10,marginBottom:4}}/>
   <ScrollView nestedScrollEnabled keyboardShouldPersistTaps="always" style={{maxHeight:220}}>
    {visible.length===0?<Text style={{color:colors.muted,padding:12}}>{query?'No matches':emptyMessage}</Text>:visible.map(option=>
     <Pressable key={option.id || '__none'} accessibilityRole="button" onPress={()=>{onChange(option.id);setExpanded(false);setQuery('');}} style={{padding:12,borderBottomWidth:1,borderBottomColor:colors.border}}>
      <Text style={{color:option.id===value?colors.primary:colors.text,fontWeight:option.id===value?'700':'400'}}>{option.label}</Text>
      {!!option.detail&&<Text style={{color:colors.muted,fontSize:12,marginTop:3}}>{option.detail}</Text>}
     </Pressable>)}
   </ScrollView>
  </View>}
 </View>;
}
