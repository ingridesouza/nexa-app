import React, { forwardRef } from 'react';
import {
  StyleProp,
  StyleSheet,
  Text as NativeText,
  TextInput as NativeTextInput,
  TextInputProps,
  TextProps,
  TextStyle,
} from 'react-native';

import { fontForWeight } from '../theme/tokens';

/** Picks the face of the app's font that matches the weight a style asks for. */
function withFont(style: StyleProp<TextStyle>): StyleProp<TextStyle> {
  const flat: TextStyle = StyleSheet.flatten(style) ?? {};
  if (flat.fontFamily) {
    return style;
  }
  return [style, { fontFamily: fontForWeight(flat.fontWeight), fontWeight: 'normal' }];
}

export const Text = forwardRef<NativeText, TextProps>(function Text({ style, ...props }, ref) {
  return <NativeText ref={ref} {...props} style={withFont(style)} />;
});

export const TextInput = forwardRef<NativeTextInput, TextInputProps>(function TextInput(
  { style, ...props },
  ref,
) {
  return <NativeTextInput ref={ref} {...props} style={withFont(style)} />;
});
export type TextInput = NativeTextInput;
