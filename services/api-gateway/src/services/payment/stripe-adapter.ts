import type {
  PaymentProviderAdapter,
  CreateCheckoutParams,
  CheckoutResult,
  CreatePortalParams,
  PortalResult,
  WebhookEvent
} from './payment-adapter.interface';

/**
 * Stripe Payment Adapter
 * 
 * Uses dynamic import so Stripe SDK is optional —
 * if `stripe` isn't installed, this adapter throws helpful errors.
 */
export class StripeAdapter implements PaymentProviderAdapter {
  name = 'stripe';
  private stripeInstance: any = null;
  private webhookSecret: string;

  constructor() {
    this.webhookSecret = process.env.STRIPE_WEBHOOK_SECRET || '';
  }

  private async getStripe() {
    if (this.stripeInstance) return this.stripeInstance;

    const apiKey = process.env.STRIPE_SECRET_KEY;
    if (!apiKey) {
      throw new Error(
        'STRIPE_SECRET_KEY is not set. Add it to your .env file to enable Stripe payments.'
      );
    }

    try {
      const { default: Stripe } = await import('stripe');
      this.stripeInstance = new Stripe(apiKey, { apiVersion: '2024-12-18.acacia' as any });
      return this.stripeInstance;
    } catch (err) {
      throw new Error(
        'Stripe SDK not installed. Run `npm install stripe` in the api-gateway package.'
      );
    }
  }

  async createCheckoutSession(params: CreateCheckoutParams): Promise<CheckoutResult> {
    const stripe = await this.getStripe();

    // Create or reuse customer
    let customerId = params.customerId;
    if (!customerId && params.customerEmail) {
      const customers = await stripe.customers.list({
        email: params.customerEmail,
        limit: 1
      });
      if (customers.data.length > 0) {
        customerId = customers.data[0].id;
      } else {
        const customer = await stripe.customers.create({
          email: params.customerEmail,
          name: params.tenantName,
          metadata: { tenantId: params.tenantId }
        });
        customerId = customer.id;
      }
    }

    const sessionParams: any = {
      mode: 'subscription',
      line_items: [{ price: params.priceId, quantity: 1 }],
      success_url: params.successUrl,
      cancel_url: params.cancelUrl,
      metadata: {
        tenantId: params.tenantId,
        planId: params.planId,
        ...params.metadata
      },
    };

    if (customerId) {
      sessionParams.customer = customerId;
    } else if (params.customerEmail) {
      sessionParams.customer_email = params.customerEmail;
    }

    if (params.trialDays) {
      sessionParams.subscription_data = {
        trial_period_days: params.trialDays
      };
    }

    const session = await stripe.checkout.sessions.create(sessionParams);

    return {
      sessionId: session.id,
      url: session.url!,
    };
  }

  async createPortalSession(params: CreatePortalParams): Promise<PortalResult> {
    const stripe = await this.getStripe();

    const session = await stripe.billingPortal.sessions.create({
      customer: params.customerId,
      return_url: params.returnUrl,
    });

    return { url: session.url };
  }

  async parseWebhook(payload: Buffer | string, signature: string): Promise<WebhookEvent> {
    const stripe = await this.getStripe();

    if (!this.webhookSecret) {
      throw new Error('STRIPE_WEBHOOK_SECRET is not set');
    }

    const event = stripe.webhooks.constructEvent(
      payload,
      signature,
      this.webhookSecret
    );

    return this.mapStripeEvent(event);
  }

  async cancelSubscription(subscriptionId: string, immediately = false): Promise<void> {
    const stripe = await this.getStripe();

    if (immediately) {
      await stripe.subscriptions.cancel(subscriptionId);
    } else {
      await stripe.subscriptions.update(subscriptionId, {
        cancel_at_period_end: true
      });
    }
  }

  async resumeSubscription(subscriptionId: string): Promise<void> {
    const stripe = await this.getStripe();

    await stripe.subscriptions.update(subscriptionId, {
      cancel_at_period_end: false
    });
  }

  // ─── Event Mapping ───────────────────────────────────────────

  private mapStripeEvent(event: any): WebhookEvent {
    const obj = event.data.object;

    switch (event.type) {
      case 'checkout.session.completed':
        return {
          type: 'checkout.completed',
          data: {
            subscriptionId: obj.subscription,
            customerId: obj.customer,
            planId: obj.metadata?.planId,
          },
          raw: event
        };

      case 'customer.subscription.updated':
        return {
          type: 'subscription.updated',
          data: {
            subscriptionId: obj.id,
            customerId: obj.customer,
            status: this.mapStripeStatus(obj.status),
            currentPeriodEnd: new Date(obj.current_period_end * 1000),
            cancelAtPeriodEnd: obj.cancel_at_period_end,
          },
          raw: event
        };

      case 'customer.subscription.deleted':
        return {
          type: 'subscription.canceled',
          data: {
            subscriptionId: obj.id,
            customerId: obj.customer,
            status: 'CANCELED',
          },
          raw: event
        };

      case 'invoice.payment_failed':
        return {
          type: 'payment.failed',
          data: {
            subscriptionId: obj.subscription,
            customerId: obj.customer,
            status: 'PAST_DUE',
            invoiceUrl: obj.hosted_invoice_url,
            amount: obj.amount_due,
            currency: obj.currency,
          },
          raw: event
        };

      case 'invoice.paid':
        return {
          type: 'payment.succeeded',
          data: {
            subscriptionId: obj.subscription,
            customerId: obj.customer,
            status: 'ACTIVE',
            amount: obj.amount_paid,
            currency: obj.currency,
          },
          raw: event
        };

      default:
        return {
          type: `unknown.${event.type}`,
          data: {},
          raw: event
        };
    }
  }

  private mapStripeStatus(status: string): string {
    const map: Record<string, string> = {
      active: 'ACTIVE',
      past_due: 'PAST_DUE',
      canceled: 'CANCELED',
      trialing: 'TRIALING',
      paused: 'PAUSED',
      unpaid: 'PAST_DUE',
      incomplete: 'PAST_DUE',
      incomplete_expired: 'CANCELED',
    };
    return map[status] || 'ACTIVE';
  }
}
