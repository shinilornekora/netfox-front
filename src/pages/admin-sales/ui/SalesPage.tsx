import { useState } from 'react';
import { RevenueOverview } from '@/widgets/revenue-overview';
import { SalesOrders } from '@/widgets/sales-orders';
import { errorText, useAdminOrdersInfiniteQuery, usePlansQuery, useRevenueQuery } from '@/shared/api';
import type { OrderStatus } from '@/shared/api/types';
import { Alert, Spinner } from '@/shared/ui';

/** Продажи (админ): выручка и заказы с фильтром по статусу и возвратами. */
export default function SalesPage() {
  const [status, setStatus] = useState<OrderStatus | ''>('');
  const { data: rev, error } = useRevenueQuery();
  const { data: plans } = usePlansQuery();
  const orders = useAdminOrdersInfiniteQuery({ status });
  const planName = (id?: string) => plans?.find((p) => p.id === id)?.name ?? id;

  return (
    <div className="page stack">
      <h1>Продажи</h1>
      {error && <Alert>{errorText(error)}</Alert>}
      {!rev ? <Spinner /> : <RevenueOverview rev={rev} />}
      <SalesOrders
        orders={orders.data?.pages.flatMap((p) => p.items) ?? []}
        loaded={Boolean(orders.data)}
        status={status}
        onStatus={setStatus}
        planName={planName}
        error={errorText(orders.error)}
        hasMore={orders.hasNextPage}
        onMore={() => void orders.fetchNextPage()}
      />
    </div>
  );
}
