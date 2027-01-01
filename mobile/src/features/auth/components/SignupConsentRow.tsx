import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { ConsentDocument } from './ConsentDocument';
import { authStyles as styles } from './authStyles';

type Props = {
  title: string;
  label: string;
  checked: boolean;
  mixed?: boolean;
  onChange: () => void;
  document?: { body: string; bodyHtml: string | null };
};

export function SignupConsentRow({ title, label, checked, mixed, onChange, document }: Props) {
  const [expanded, setExpanded] = useState(false);

  return (
    <View>
      <View style={styles.consentRow}>
        <Pressable
          style={({ pressed }) => [styles.checkboxRow, pressed && styles.checkboxPressed]}
          accessibilityRole="checkbox"
          accessibilityLabel={label}
          accessibilityState={{ checked: mixed ? 'mixed' : checked }}
          onPress={onChange}
        >
          <View style={[styles.checkbox, (checked || mixed) && styles.checkboxChecked]}>
            {checked && <View style={styles.checkmark} />}
            {mixed && <View style={styles.checkboxMixedMark} />}
          </View>
          <Text style={[styles.agreement, styles.checkboxLabel]}>{label}</Text>
        </Pressable>
        {document && (
          <Pressable
            style={styles.consentDisclosure}
            accessibilityRole="button"
            accessibilityLabel={`${title} 본문 ${expanded ? '접기' : '보기'}`}
            accessibilityState={{ expanded }}
            onPress={() => setExpanded(!expanded)}
          >
            <Text style={styles.actionText}>{expanded ? '본문 접기' : '본문 보기'}</Text>
          </Pressable>
        )}
      </View>
      {document && expanded && <ConsentDocument title={title} {...document} />}
    </View>
  );
}
