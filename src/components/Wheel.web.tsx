import { Text, View } from 'react-native';
export default function Wheel({label,values,value,onChange,colors}:{
 label:string; values:string[]; value:string; onChange:(value:string)=>void;
 colors:{text:string;muted:string;border:string;surface:string;primary:string};
}) {
 return <View style={{flex:1,minWidth:80}}>
  <Text style={{textAlign:'center',color:colors.muted,marginBottom:5,fontSize:12}}>{label}</Text>
  <select aria-label={label} value={value} onChange={event=>onChange(event.target.value)} style={{width:'100%',height:48,borderRadius:12,border:'1px solid '+colors.border,background:colors.surface,color:colors.text,fontSize:18,padding:8}}>
   {values.map(v=><option key={v} value={v}>{v}</option>)}
  </select>
 </View>;
}
