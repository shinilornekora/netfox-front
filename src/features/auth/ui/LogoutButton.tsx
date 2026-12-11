import { useNavigate } from 'react-router-dom';
import { useLogoutMutation } from '@/shared/api';
import { RoutePath } from '@/shared/constants';
import { Button } from '@/shared/ui';

/** «Выйти»: завершает сессию и возвращает на витрину. */
export function LogoutButton() {
  const [logout, { isLoading }] = useLogoutMutation();
  const navigate = useNavigate();
  return (
    <Button
      small
      disabled={isLoading}
      onClick={() => {
        void logout().finally(() => navigate(RoutePath.catalog));
      }}
    >
      Выйти
    </Button>
  );
}
