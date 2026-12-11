// Публичный API фичи «Оплата»: окно оплаты, кнопка, которая его открывает, и слайс шагов оплаты.
export { CheckoutModal } from './ui/CheckoutModal';
export { CheckoutButton } from './ui/CheckoutButton';
export { checkoutSlice, opened as checkoutOpened, pollDelay, selectCheckout } from './model';
export type { CheckoutTarget, CheckoutState } from './model';
