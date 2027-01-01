import { Linking, Text } from 'react-native';
import { WebView } from 'react-native-webview';
import { AuthError } from './AuthError';
import { authStyles as styles } from './authStyles';
import { createConsentDocumentHtml, isExternalConsentLink } from './consentDocumentHtml';
import { useState } from 'react';

export function ConsentDocument({
  title,
  body,
  bodyHtml,
}: {
  title: string;
  body: string;
  bodyHtml: string | null;
}) {
  const [linkError, setLinkError] = useState('');
  if (!bodyHtml) return <Text style={styles.agreementHint}>{body}</Text>;

  function handleNavigation({ url }: { url: string }) {
    if (url === 'about:blank') return true;
    if (isExternalConsentLink(url)) {
      setLinkError('');
      void Linking.openURL(url).catch(() => setLinkError('이 링크를 열 수 없습니다.'));
    }
    return false;
  }

  return (
    <>
      <WebView
        accessibilityLabel={title}
        source={{ html: createConsentDocumentHtml(bodyHtml) }}
        containerStyle={{ height: 260, flex: 0 }}
        originWhitelist={['*']}
        onShouldStartLoadWithRequest={handleNavigation}
        javaScriptEnabled={false}
        domStorageEnabled={false}
        allowFileAccess={false}
        mixedContentMode="never"
        setSupportMultipleWindows={false}
        nestedScrollEnabled
      />
      <AuthError message={linkError} />
    </>
  );
}
