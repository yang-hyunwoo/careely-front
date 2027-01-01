/** 격리된 약관 뷰어에 Auth가 정제한 게시본을 표시합니다. */
export function createConsentDocumentHtml(bodyHtml: string): string {
  return `<!doctype html>
<html lang="ko">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; form-action 'none'">
  <style>
    body { font: 1rem/1.5 system-ui, sans-serif; overflow-wrap: anywhere; }
    table { border-collapse: collapse; }
    th, td { border: 1px solid currentColor; padding: 0.3rem; text-align: start; }
  </style>
</head>
<body>${bodyHtml}</body>
</html>`;
}

export function isExternalConsentLink(url: string): boolean {
  return /^(?:https?:\/\/|mailto:)/i.test(url);
}
