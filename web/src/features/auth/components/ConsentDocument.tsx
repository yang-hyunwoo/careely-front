import { createConsentDocumentHtml } from './consentDocumentHtml';

export function ConsentDocument({
  title,
  body,
  bodyHtml,
}: {
  title: string;
  body: string;
  bodyHtml: string | null;
}) {
  if (!bodyHtml) return <p style={{ whiteSpace: 'pre-wrap' }}>{body}</p>;

  return (
    <iframe
      title={title}
      sandbox="allow-popups allow-popups-to-escape-sandbox"
      srcDoc={createConsentDocumentHtml(bodyHtml)}
      style={{ width: '100%', height: '16rem', border: 0 }}
      referrerPolicy="no-referrer"
    />
  );
}
