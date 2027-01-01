import { useState, type Ref, type ComponentRef, type ReactNode } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { authColors, authStyles as styles } from './authStyles';

export function AuthInput({
  label,
  value,
  onChangeText,
  password,
  email,
  required,
  maxLength,
  placeholder,
  inputRef,
  error,
  description,
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  password?: boolean;
  email?: boolean;
  required?: boolean;
  maxLength?: number;
  placeholder: string;
  error?: string;
  description?: ReactNode;
  inputRef?: Ref<ComponentRef<typeof TextInput>>;
}) {
  const [focused, setFocused] = useState(false);
  const [revealed, setRevealed] = useState(false);

  return (
    <View style={styles.field}>
      <Text style={styles.label}>
        {label}
        {required ? <Text style={styles.requiredMark}> *</Text> : null}
      </Text>
      <View>
        <TextInput
          ref={inputRef}
          style={[
            styles.input,
            !value && styles.inputPlaceholder,
            focused && styles.inputFocused,
            password && styles.passwordInput,
          ]}
          accessibilityLabel={required ? `${label}, 필수` : label}
          accessibilityHint={error}
          placeholder={placeholder}
          placeholderTextColor={authColors.muted}
          value={value}
          maxLength={maxLength}
          onChangeText={onChangeText}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          secureTextEntry={password && !revealed}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType={email ? 'email-address' : 'default'}
          autoComplete={email ? 'email' : password ? 'password' : undefined}
        />
        {password ? (
          <Pressable
            style={styles.passwordToggle}
            accessibilityRole="button"
            accessibilityLabel={`${label} ${revealed ? '숨기기' : '보기'}`}
            onPress={() => setRevealed((visible) => !visible)}
          >
            <View style={styles.eyeIcon}>
              <View style={styles.eyeOutline}>
                <View style={styles.eyePupil} />
              </View>
              {revealed ? <View style={styles.eyeSlash} /> : null}
            </View>
          </Pressable>
        ) : null}
      </View>
      {error && (
        <Text accessibilityLiveRegion="polite" style={styles.error}>
          {error}
        </Text>
      )}
      {description}
    </View>
  );
}
