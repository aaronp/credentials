import type { BackOfCardStatus, CredentialStatus } from '../../types.js';

type Props = {
  readonly status: BackOfCardStatus | CredentialStatus;
};

const STATUS_MAP: Record<BackOfCardStatus, { label: string; dot: string }> = {
  issued: { label: 'Valid', dot: '#34D399' },
  expired: { label: 'Expired', dot: '#F87171' },
  revoked: { label: 'Revoked', dot: '#FBBF24' },
};

function normalizeStatus(status: BackOfCardStatus | CredentialStatus): BackOfCardStatus {
  return status === 'valid' ? 'issued' : status;
}

export function StatusPill({ status }: Props) {
  const m = STATUS_MAP[normalizeStatus(status)] ?? STATUS_MAP.issued;
  return (
    <div className="cc-pill">
      <i style={{ background: m.dot, boxShadow: `0 0 8px ${m.dot}` }} />
      {m.label}
    </div>
  );
}
