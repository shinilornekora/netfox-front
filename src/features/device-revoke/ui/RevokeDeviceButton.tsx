import { errorText, useRevokeDeviceMutation } from '@/shared/api';
import { Alert, Button } from '@/shared/ui';

/**
 * «Завершить сеанс» на устройстве. Список устройств перечитается сам (тег Devices);
 * своё устройство — это выход (entities/session слушает revokeDevice).
 */
export function RevokeDeviceButton({ id, current }: { id: string; current: boolean }) {
  const [revoke, { isLoading, error }] = useRevokeDeviceMutation();
  return (
    <div className="stack" style={{ gap: 6, alignItems: 'end' }}>
      <Button small variant="danger" disabled={isLoading} onClick={() => void revoke({ id, current })}>
        {current ? 'Выйти' : 'Завершить сеанс'}
      </Button>
      {error && <Alert>{errorText(error)}</Alert>}
    </div>
  );
}
