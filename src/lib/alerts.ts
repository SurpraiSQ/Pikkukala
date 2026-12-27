import { Alert as NativeAlert, Platform } from 'react-native';
type Button = {text?: string; style?: 'default'|'cancel'|'destructive'; onPress?: () => void};
export const Alert = {
 alert(title: string, message?: string, buttons?: Button[]) {
  if (Platform.OS !== 'web') return NativeAlert.alert(title,message,buttons);
  if (typeof window === 'undefined') return;
  if (!buttons?.length) {window.alert([title,message].filter(Boolean).join('\n\n'));return;}
  const proceed = buttons.find(b => b.style === 'destructive') ?? buttons.find(b => b.style !== 'cancel');
  const cancel = buttons.find(b => b.style === 'cancel');
  if (window.confirm([title,message].filter(Boolean).join('\n\n'))) proceed?.onPress?.();
  else cancel?.onPress?.();
 }
};
