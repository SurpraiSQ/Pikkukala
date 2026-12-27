export type ImportedContact = {name:string; phones:string[]};
function unescapeValue(value:string) {
 return value.replace(/\\[nN]/g,'\n').replace(/\\([\\,;])/g,'$1').trim();
}
export function parseSingleVCard(source:string):ImportedContact {
 const text=source.replace(/^\uFEFF/,'').replace(/\r?\n[ \t]/g,'');
 const cards=text.match(/BEGIN:VCARD(?:\r?\n)[\s\S]*?END:VCARD/gi);
 if(!cards||cards.length!==1)throw Error('Choose a .vcf file with exactly one contact.');
 const lines=cards[0].split(/\r?\n/);
 let name='',parts:string[]=[]; const phones:string[]=[];
 for(const line of lines){
  const at=line.indexOf(':');if(at<0)continue;
  const header=line.slice(0,at);const property=header.split(';')[0].split('.').pop()?.toUpperCase();
  if(/ENCODING=(QUOTED-PRINTABLE|B|BASE64)/i.test(header)&&['FN','N','TEL'].includes(property||''))throw Error('This contact uses an unsupported format. Try sharing it again from Contacts.');
  const raw=line.slice(at+1);
  if(property==='FN')name=unescapeValue(raw);
  if(property==='N')parts=raw.split(';').map(unescapeValue);
  if(property==='TEL'){
    const phone=unescapeValue(raw).replace(/^tel:/i,'');
    if(phone&&!phones.includes(phone))phones.push(phone);
  }
 }
 if(!name&&parts.length)name=[parts[3],parts[1],parts[2],parts[0],parts[4]].filter(Boolean).join(' ');
 if(!name&&!phones.length)throw Error('No name or phone number found in the contact.');
 return {name,phones};
}
