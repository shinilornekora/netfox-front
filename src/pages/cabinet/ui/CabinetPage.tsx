import { useState } from 'react';
import { Link } from 'react-router-dom';
import { selectUser } from '@/entities/session';
import { DeviceList } from '@/widgets/device-list';
import { OrderList } from '@/widgets/order-list';
import { PurchaseList } from '@/widgets/purchase-list';
import { SubscriptionPanel } from '@/widgets/subscription-panel';
import { WatchHistory } from '@/widgets/watch-history';
import { errorText, useDevicesQuery, useHistoryInfiniteQuery, useWalletQuery } from '@/shared/api';
import { RoutePath } from '@/shared/constants';
import { formatDate } from '@/shared/lib/format';
import { useAppSelector } from '@/shared/lib/redux';
import { Alert, Spinner, Stat, Tabs } from '@/shared/ui';

type Tab = 'subscription' | 'purchases' | 'orders' | 'history' | 'devices';

/**
 * Кабинет зрителя: сводка и вкладки, каждая вкладка — свой виджет.
 * Кошелёк, история (keyset-пагинация) и устройства — запросы RTK Query;
 * после автопродления, оплаты или завершения сеанса они перечитаются сами по тегам.
 */
export default function CabinetPage() {
  const user = useAppSelector(selectUser);
  const [tab, setTab] = useState<Tab>('subscription');
  const { data: wallet, error: walletError } = useWalletQuery();
  const { data: devices } = useDevicesQuery();
  const history = useHistoryInfiniteQuery();
  const sub = wallet?.subscription ?? null;

  return (
    <div className="page stack">
      <div className="row-between">
        <div>
          <h1>Личный кабинет</h1>
          <p className="muted">{user?.display_name}</p>
        </div>
        <Link to={RoutePath.profile} className="neu-btn small">
          Профиль и пароль
        </Link>
      </div>

      {walletError && <Alert>{errorText(walletError)}</Alert>}
      {wallet && (
        <div className="stats">
          <Stat label="Подписка" value={sub ? `до ${formatDate(sub.current_period_end)}` : 'нет'} />
          <Stat label="Куплено фильмов" value={wallet.purchases.length} />
          <Stat label="Заказов" value={wallet.orders.length} />
        </div>
      )}

      <Tabs
        value={tab}
        onChange={setTab}
        items={[
          { value: 'subscription', label: 'Подписка' },
          { value: 'purchases', label: `Покупки (${wallet?.purchases.length ?? 0})` },
          { value: 'orders', label: 'Заказы' },
          { value: 'history', label: 'История' },
          { value: 'devices', label: 'Устройства' },
        ]}
      />

      {!wallet ? (
        <Spinner />
      ) : tab === 'subscription' ? (
        <SubscriptionPanel sub={sub} />
      ) : tab === 'purchases' ? (
        <PurchaseList items={wallet.purchases} />
      ) : tab === 'orders' ? (
        <OrderList items={wallet.orders} />
      ) : tab === 'history' ? (
        <WatchHistory
          items={history.data?.pages.flatMap((p) => p.items) ?? []}
          hasMore={history.hasNextPage}
          onMore={() => void history.fetchNextPage()}
        />
      ) : (
        <DeviceList items={devices ?? []} />
      )}
    </div>
  );
}
