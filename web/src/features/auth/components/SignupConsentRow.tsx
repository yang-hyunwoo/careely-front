import { useId, useState } from 'react';
import { ConsentDocument } from './ConsentDocument';
import styles from './auth.module.css';

type Props = {
  title: string;
  label: string;
  checked: boolean;
  mixed?: boolean;
  onChange: () => void;
  document?: { body: string; bodyHtml: string | null };
};

export function SignupConsentRow({ title, label, checked, mixed, onChange, document }: Props) {
  const id = useId();
  const [expanded, setExpanded] = useState(false);

  return (
    <div>
      <div className={styles.consentRow}>
        <label>
          <input
            type="checkbox"
            checked={checked}
            onChange={onChange}
            ref={(input) => {
              if (input) input.indeterminate = Boolean(mixed);
            }}
          />
          <span>{label}</span>
        </label>
        {document && (
          <button
            type="button"
            className={styles.consentDisclosure}
            aria-label={`${title} 본문 ${expanded ? '접기' : '보기'}`}
            aria-expanded={expanded}
            aria-controls={id}
            onClick={() => setExpanded(!expanded)}
          >
            {expanded ? '본문 접기' : '본문 보기'}
          </button>
        )}
      </div>
      {document && (
        <div id={id} className={styles.agreementDocument} hidden={!expanded}>
          {expanded && <ConsentDocument title={title} {...document} />}
        </div>
      )}
    </div>
  );
}
