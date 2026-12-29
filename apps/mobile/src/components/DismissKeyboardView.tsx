import React from 'react';
import { Keyboard, Platform, TouchableWithoutFeedback } from 'react-native';

type DismissKeyboardViewProps = {
  children: React.ReactElement;
};

/**
 * Wraps a screen so tapping outside a text input dismisses the keyboard.
 * Skipped on web: react-native-web's TouchableWithoutFeedback intercepts the
 * click that bubbles up from a nested TextInput and immediately blurs it,
 * which made every text field impossible to type into on web.
 */
export function DismissKeyboardView({ children }: DismissKeyboardViewProps) {
  if (Platform.OS === 'web') {
    return children;
  }

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
      {children}
    </TouchableWithoutFeedback>
  );
}
