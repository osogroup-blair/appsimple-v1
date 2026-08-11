import type { PaymentProviderAdapter } from './payment-adapter.interface';
import { StripeAdapter } from './stripe-adapter';
import { ManualAdapter } from './manual-adapter';

/**
 * Payment Provider Registry
 * 
 * Central registry for all payment provider adapters.
 * Add new providers here (e.g., PayPal, agent-initiated payments).
 */
const adapters: Record<string, PaymentProviderAdapter> = {};

// Register built-in adapters
const manualAdapter = new ManualAdapter();
adapters['manual'] = manualAdapter;

// Stripe adapter (lazy — only initializes when used)
const stripeAdapter = new StripeAdapter();
adapters['stripe'] = stripeAdapter;

/**
 * Get a payment provider adapter by name.
 * Falls back to manual adapter if provider not found.
 */
export function getPaymentAdapter(providerType?: string | null): PaymentProviderAdapter {
  if (!providerType) return manualAdapter;
  return adapters[providerType] || manualAdapter;
}

/**
 * Get all registered adapter names.
 */
export function getRegisteredProviders(): string[] {
  return Object.keys(adapters);
}

/**
 * Register a new payment adapter at runtime.
 * Used for plugin-based providers (e.g., agent payments).
 */
export function registerPaymentAdapter(adapter: PaymentProviderAdapter): void {
  adapters[adapter.name] = adapter;
  console.log(`[PaymentRegistry] Registered adapter: ${adapter.name}`);
}

// Re-export types
export type { PaymentProviderAdapter } from './payment-adapter.interface';
export type {
  CreateCheckoutParams,
  CheckoutResult,
  CreatePortalParams,
  PortalResult,
  WebhookEvent
} from './payment-adapter.interface';
