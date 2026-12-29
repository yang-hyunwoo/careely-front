import { Text, TextInput, View } from 'react-native';
import { authStyles as styles } from './authStyles';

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
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        style={styles.input}
        accessibilityLabel={label}
        placeholder={placeholder}
        placeholderTextColor="#8190aa"
        value={value}
        onChangeText={onChangeText}
        secureTextEntry={password}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType={email ? 'email-address' : 'default'}
        autoComplete={email ? 'email' : password ? 'password' : undefined}
      />
    </View>
  );
}
