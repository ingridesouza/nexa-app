import { Platform, type TextStyle } from 'react-native';

// On the web the browser draws its own box around a focused field, and Edge adds a
// second eye to password fields. Used only where the app already shows both.
export const quietOutline = (Platform.OS === 'web' ? { outlineStyle: 'none' } : {}) as TextStyle;

if (Platform.OS === 'web' && typeof document !== 'undefined') {
  const style = document.createElement('style');
  style.textContent = 'input::-ms-reveal { display: none; }';
  document.head.appendChild(style);
}
