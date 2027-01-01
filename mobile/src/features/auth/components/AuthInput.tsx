import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { authColors, authStyles as styles } from './authStyles';

export function AuthInput({
  label,
  value,
  onChangeText,
  password,
  email,
  placeholder,
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  password?: boolean;
  email?: boolean;
  placeholder: string;
}) {
  const [focused, setFocused] = useState(false);

  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        style={[styles.input, focused && styles.inputFocused]}
        accessibilityLabel={label}
        placeholder={placeholder}
        placeholderTextColor={authColors.muted}
        value={value}
        onChangeText={onChangeText}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        secureTextEntry={password}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType={email ? 'email-address' : 'default'}
        autoComplete={email ? 'email' : password ? 'password' : undefined}
      />
    </View>
  );
}
