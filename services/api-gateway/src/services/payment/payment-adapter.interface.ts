/**
 * Payment Provider Adapter Interface
 * 
 * Defines the contract for all payment providers (Stripe, PayPal, manual, agent-initiated).
 * Each adapter implements this interface so the billing controller is provider-agnostic.
 */

export interface CreateCheckoutParams {
  tenantId: string;
  tenantName: string;
  planId: string;
  planName: string;
  priceId: string;              // Provider-specific price ID
  customerEmail?: string;
  customerId?: string;          // Existing provider customer ID
  successUrl: string;
  cancelUrl: string;
  trialDays?: number;
  metadata?: Record<string, string>;
}

export interface CheckoutResult {
  sessionId: string;
  url: string;                  // Redirect URL for the checkout
}

export interface CreatePortalParams {
  customerId: string;
  returnUrl: string;
}

export interface PortalResult {
  url: string;
}

export interface WebhookEvent {
  type: string;
  data: {
    subscriptionId?: string;
    customerId?: string;
    status?: string;
    planId?: string;
    currentPeriodEnd?: Date;
    cancelAtPeriodEnd?: boolean;
    invoiceUrl?: string;
    amount?: number;
    currency?: string;
  };
  raw: any;
}

export interface PaymentProviderAdapter {
  name: string;

  /** Create a checkout session for a plan */
  createCheckoutSession(params: CreateCheckoutParams): Promise<CheckoutResult>;

  /** Create a billing portal session for subscription management */
  createPortalSession(params: CreatePortalParams): Promise<PortalResult>;

  /** Parse and verify an incoming webhook payload */
  parseWebhook(payload: Buffer | string, signature: string): Promise<WebhookEvent>;

  /** Cancel a subscription */
  cancelSubscription(subscriptionId: string, immediately?: boolean): Promise<void>;

  /** Resume a paused/canceled subscription */
  resumeSubscription(subscriptionId: string): Promise<void>;
}
