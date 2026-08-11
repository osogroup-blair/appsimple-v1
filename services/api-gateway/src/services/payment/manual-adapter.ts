import type {
  PaymentProviderAdapter,
  CreateCheckoutParams,
  CheckoutResult,
  CreatePortalParams,
  PortalResult,
  WebhookEvent
} from './payment-adapter.interface';

/**
 * Manual Payment Adapter
 * 
 * Used for manual/admin-assigned subscriptions where no external
 * payment provider is involved. Also serves as the fallback adapter.
 */
export class ManualAdapter implements PaymentProviderAdapter {
  name = 'manual';

  async createCheckoutSession(_params: CreateCheckoutParams): Promise<CheckoutResult> {
    // Manual subscriptions don't need checkout — they're assigned directly
    throw new Error(
      'Manual subscriptions do not support checkout sessions. Use the admin API to assign plans directly.'
    );
  }

  async createPortalSession(_params: CreatePortalParams): Promise<PortalResult> {
    throw new Error(
      'Manual subscriptions do not have a billing portal. Use the admin panel to manage subscriptions.'
    );
  }

  async parseWebhook(_payload: Buffer | string, _signature: string): Promise<WebhookEvent> {
    throw new Error('Manual adapter does not process webhooks.');
  }

  async cancelSubscription(_subscriptionId: string): Promise<void> {
    // No-op for manual — just update the DB record directly
    console.log('[ManualAdapter] cancelSubscription called — no external action needed');
  }

  async resumeSubscription(_subscriptionId: string): Promise<void> {
    console.log('[ManualAdapter] resumeSubscription called — no external action needed');
  }
}
