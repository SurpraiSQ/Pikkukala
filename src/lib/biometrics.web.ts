export function useBiometricLock(_userId: string | null) {
 return {
  available:false, label:'Biometrics',
  reason:'Biometric sign-in is not available in this web version yet.',
  ready:true, enabled:false, locked:false, busy:false, error:'',
  authenticate:async (_enable:boolean)=>{}, disable:async()=>{},
  passwordVerified:async (_id:string)=>{},
 };
}
