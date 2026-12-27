const {test,after}=require('node:test');
const assert=require('node:assert/strict');
const {mkdtempSync,rmSync}=require('node:fs');
const {tmpdir}=require('node:os');
const {join}=require('node:path');
const {execFileSync}=require('node:child_process');
const out=mkdtempSync(join(tmpdir(),'pikkukala-vcard-'));
after(()=>rmSync(out,{recursive:true,force:true}));
execFileSync(process.execPath,[require.resolve('typescript/bin/tsc'),'--ignoreConfig','--module','commonjs','--target','es2022','--outDir',out,'src/lib/vcard.ts'],{stdio:'inherit'});
const {parseSingleVCard}=require(join(out,'vcard.js'));

test('reads an iPhone-style vCard with unicode name, grouped numbers and folded lines',()=>{
 const text='BEGIN:VCARD\r\nVERSION:3.0\r\nFN:Дарья \\, Тест\r\nitem1.TEL;type=CELL:+358 40 123\r\n 4567\r\nTEL;TYPE=HOME:+358 50 123\r\nEND:VCARD\r\n';
 assert.deepEqual(parseSingleVCard(text),{name:'Дарья , Тест',phones:['+358 40 1234567','+358 50 123']});
});
test('reads structured name and ignores unrelated details',()=>{
 const result=parseSingleVCard('BEGIN:VCARD\nVERSION:3.0\nN:Tester;Viktor;;;\nEMAIL:private@example.invalid\nTEL;VALUE=uri:tel:+358123\nEND:VCARD');
 assert.deepEqual(result,{name:'Viktor Tester',phones:['+358123']});
});
test('does not silently import multiple contacts or unsupported encoding',()=>{
 assert.throws(()=>parseSingleVCard('BEGIN:VCARD\nFN:A\nEND:VCARD\nBEGIN:VCARD\nFN:B\nEND:VCARD'),/exactly one/);
 assert.throws(()=>parseSingleVCard('BEGIN:VCARD\nFN;ENCODING=QUOTED-PRINTABLE:=41\nEND:VCARD'),/unsupported format/);
 assert.throws(()=>parseSingleVCard('invalid'),/exactly one/);
});
