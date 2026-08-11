import { Request, Response, NextFunction } from 'express';
import prisma from '../db/client';
import { getPaymentAdapter, getRegisteredProviders } from '../services/payment';

// ─── Checkout Session ──────────────────────────────────────────

/**
 * POST /platform/billing/checkout
 * Creates a payment checkout session for a tenant to subscribe to a plan.
 */
export const createCheckout = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { tenantId, planId, successUrl, cancelUrl, provider, customerEmail, trialDays } = req.body;

    if (!tenantId || !planId) {
      return res.status(400).json({ success: false, error: 'tenantId and planId are required' });
    }

    // Load plan
    const plan = await (prisma as any).plan.findUnique({ where: { id: planId } });
    if (!plan) {
      return res.status(404).json({ success: false, error: 'Plan not found' });
    }

    // Load tenant
    const tenant = await prisma.tenant.findUnique({ where: { id: tenantId } });
    if (!tenant) {
      return res.status(404).json({ success: false, error: 'Tenant not found' });
    }

    const providerType = provider || 'stripe';
    const adapter = getPaymentAdapter(providerType);

    // Get provider-specific price ID from plan
    const providerPriceIds = (plan.providerPriceIds as Record<string, string>) || {};
    const priceId = providerPriceIds[providerType];

    if (!priceId) {
      return res.status(400).json({
        success: false,
        error: `Plan "${plan.name}" has no price ID configured for provider "${providerType}". ` +
               `Set providerPriceIds.${providerType} on the plan.`
      });
    }

    // Check existing subscription for customer ID
    const existingSub = await (prisma as any).subscription.findUnique({
      where: { tenantId }
    });

    const result = await adapter.createCheckoutSession({
      tenantId,
      tenantName: tenant.name,
      planId: plan.id,
      planName: plan.name,
      priceId,
      customerEmail: customerEmail || undefined,
      customerId: existingSub?.providerCustomerId || undefined,
      successUrl: successUrl || `${req.headers.origin || 'http://localhost:11401'}/admin/platform/billing?status=success`,
      cancelUrl: cancelUrl || `${req.headers.origin || 'http://localhost:11401'}/admin/platform/billing?status=canceled`,
      trialDays,
      metadata: { tenantId, planId: plan.id }
    });

    return res.json({ success: true, data: result });
  } catch (error: any) {
    console.error('[Billing] Checkout error:', error.message);
    return res.status(error.message?.includes('not set') ? 503 : 500).json({
      success: false,
      error: error.message || 'Failed to create checkout session'
    });
  }
};

// ─── Billing Portal ────────────────────────────────────────────

/**
 * POST /platform/billing/portal
 * Creates a billing portal session so a tenant can manage their subscription.
 */
export const createPortal = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { tenantId, returnUrl } = req.body;

    if (!tenantId) {
      return res.status(400).json({ success: false, error: 'tenantId is required' });
    }

    const subscription = await (prisma as any).subscription.findUnique({
      where: { tenantId }
    });

    if (!subscription) {
      return res.status(404).json({
        success: false,
        error: 'No subscription found for this tenant'
      });
    }

    if (!subscription.providerCustomerId) {
      return res.status(400).json({
        success: false,
        error: 'No billing customer ID on record. This may be a manual subscription.'
      });
    }

    const adapter = getPaymentAdapter(subscription.providerType);

    const result = await adapter.createPortalSession({
      customerId: subscription.providerCustomerId,
      returnUrl: returnUrl || `${req.headers.origin || 'http://localhost:11401'}/admin/platform/billing`,
    });

    return res.json({ success: true, data: result });
  } catch (error: any) {
    console.error('[Billing] Portal error:', error.message);
    return res.status(500).json({
      success: false,
      error: error.message || 'Failed to create portal session'
    });
  }
};

// ─── Webhook Handler ───────────────────────────────────────────

/**
 * POST /platform/billing/webhook/:provider
 * Receives and processes webhook events from payment providers.
 * 
 * IMPORTANT: This endpoint must receive the raw body (not parsed JSON)
 * for signature verification to work.
 */
export const handleWebhook = async (req: Request, res: Response) => {
  const { provider } = req.params;

  try {
    const adapter = getPaymentAdapter(provider as string);
    const signature = req.headers['stripe-signature'] as string ||
                      req.headers['x-webhook-signature'] as string || '';

    const event = await adapter.parseWebhook(
      (req as any).rawBody || req.body,
      signature
    );

    console.log(`[Billing] Webhook event: ${event.type}`, event.data);

    switch (event.type) {
      case 'checkout.completed':
        await handleCheckoutCompleted(event.data);
        break;
      case 'subscription.updated':
        await handleSubscriptionUpdated(event.data);
        break;
      case 'subscription.canceled':
        await handleSubscriptionCanceled(event.data);
        break;
      case 'payment.failed':
        await handlePaymentFailed(event.data);
        break;
      case 'payment.succeeded':
        await handlePaymentSucceeded(event.data);
        break;
      default:
        console.log(`[Billing] Unhandled webhook event type: ${event.type}`);
    }

    res.json({ received: true });
  } catch (error: any) {
    console.error(`[Billing] Webhook error (${provider}):`, error.message);
    res.status(400).json({ error: error.message });
  }
};

// ─── Webhook Event Handlers ────────────────────────────────────

async function handleCheckoutCompleted(data: any) {
  if (!data.subscriptionId) return;

  // Find subscription by provider customer ID or metadata
  const planId = data.planId;
  if (!planId) {
    console.warn('[Billing] Checkout completed but no planId in metadata');
    return;
  }

  // The tenantId should be in the metadata
  const tenantId = data.raw?.data?.object?.metadata?.tenantId;
  if (!tenantId) {
    console.warn('[Billing] Checkout completed but no tenantId in metadata');
    return;
  }

  // Upsert subscription
  await (prisma as any).subscription.upsert({
    where: { tenantId },
    update: {
      planId,
      providerType: 'stripe',
      providerSubId: data.subscriptionId,
      providerCustomerId: data.customerId,
      status: 'ACTIVE',
    },
    create: {
      tenantId,
      planId,
      providerType: 'stripe',
      providerSubId: data.subscriptionId,
      providerCustomerId: data.customerId,
      status: 'ACTIVE',
    }
  });

  console.log(`[Billing] Subscription created/updated for tenant ${tenantId} → plan ${planId}`);
}

async function handleSubscriptionUpdated(data: any) {
  if (!data.subscriptionId) return;

  const existing = await (prisma as any).subscription.findFirst({
    where: { providerSubId: data.subscriptionId }
  });

  if (!existing) {
    console.warn(`[Billing] Subscription ${data.subscriptionId} not found in DB`);
    return;
  }

  const updateData: any = {};
  if (data.status) updateData.status = data.status;
  if (data.currentPeriodEnd) updateData.currentPeriodEnd = data.currentPeriodEnd;
  if (data.cancelAtPeriodEnd !== undefined) updateData.cancelAtPeriodEnd = data.cancelAtPeriodEnd;

  await (prisma as any).subscription.update({
    where: { id: existing.id },
    data: updateData
  });

  console.log(`[Billing] Subscription ${data.subscriptionId} updated: ${data.status}`);
}

async function handleSubscriptionCanceled(data: any) {
  if (!data.subscriptionId) return;

  const existing = await (prisma as any).subscription.findFirst({
    where: { providerSubId: data.subscriptionId }
  });

  if (existing) {
    await (prisma as any).subscription.update({
      where: { id: existing.id },
      data: { status: 'CANCELED' }
    });
    console.log(`[Billing] Subscription ${data.subscriptionId} canceled`);
  }
}

async function handlePaymentFailed(data: any) {
  if (!data.subscriptionId) return;

  const existing = await (prisma as any).subscription.findFirst({
    where: { providerSubId: data.subscriptionId }
  });

  if (existing) {
    await (prisma as any).subscription.update({
      where: { id: existing.id },
      data: { status: 'PAST_DUE' }
    });
    console.log(`[Billing] Payment failed for subscription ${data.subscriptionId}`);
  }
}

async function handlePaymentSucceeded(data: any) {
  if (!data.subscriptionId) return;

  const existing = await (prisma as any).subscription.findFirst({
    where: { providerSubId: data.subscriptionId }
  });

  if (existing && existing.status === 'PAST_DUE') {
    await (prisma as any).subscription.update({
      where: { id: existing.id },
      data: { status: 'ACTIVE' }
    });
    console.log(`[Billing] Payment succeeded — reactivating subscription ${data.subscriptionId}`);
  }
}

// ─── Billing Summary ───────────────────────────────────────────

/**
 * GET /platform/billing/summary
 * Returns an overview of billing state for the admin dashboard.
 */
export const getBillingSummary = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const [totalSubs, activeSubs, pastDueSubs, canceledSubs, trialingSubs, plans] = await Promise.all([
      (prisma as any).subscription.count(),
      (prisma as any).subscription.count({ where: { status: 'ACTIVE' } }),
      (prisma as any).subscription.count({ where: { status: 'PAST_DUE' } }),
      (prisma as any).subscription.count({ where: { status: 'CANCELED' } }),
      (prisma as any).subscription.count({ where: { status: 'TRIALING' } }),
      (prisma as any).plan.findMany({
        select: {
          id: true, name: true, tier: true, monthlyPrice: true,
          _count: { select: { subscriptions: true } }
        },
        orderBy: { tier: 'asc' }
      })
    ]);

    // Revenue estimate (monthly)
    let estimatedMrr = 0;
    for (const plan of plans) {
      estimatedMrr += parseFloat(plan.monthlyPrice || '0') * (plan._count.subscriptions || 0);
    }

    return res.json({
      success: true,
      data: {
        subscriptions: { total: totalSubs, active: activeSubs, pastDue: pastDueSubs, canceled: canceledSubs, trialing: trialingSubs },
        plans: plans.map((p: any) => ({
          id: p.id,
          name: p.name,
          tier: p.tier,
          subscribers: p._count.subscriptions,
          monthlyPrice: p.monthlyPrice,
        })),
        revenue: { estimatedMrr, currency: 'USD' },
        providers: getRegisteredProviders(),
      }
    });
  } catch (error) {
    next(error);
  }
};

// ─── Subscription Cancel / Resume ──────────────────────────────

/**
 * POST /platform/billing/cancel
 * Cancel a tenant's subscription (via provider if applicable).
 */
export const cancelSubscription = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { tenantId, immediately } = req.body;

    if (!tenantId) {
      return res.status(400).json({ success: false, error: 'tenantId is required' });
    }

    const subscription = await (prisma as any).subscription.findUnique({
      where: { tenantId }
    });

    if (!subscription) {
      return res.status(404).json({ success: false, error: 'No subscription found' });
    }

    // Cancel via provider if applicable
    const adapter = getPaymentAdapter(subscription.providerType);
    if (subscription.providerSubId) {
      await adapter.cancelSubscription(subscription.providerSubId, immediately);
    }

    // Update local record
    const updateData: any = immediately
      ? { status: 'CANCELED' }
      : { cancelAtPeriodEnd: true };

    const updated = await (prisma as any).subscription.update({
      where: { tenantId },
      data: updateData,
      include: { plan: true }
    });

    return res.json({ success: true, data: updated });
  } catch (error: any) {
    console.error('[Billing] Cancel error:', error.message);
    return res.status(500).json({ success: false, error: error.message });
  }
};

/**
 * POST /platform/billing/resume
 * Resume a canceled (but not yet expired) subscription.
 */
export const resumeSubscription = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { tenantId } = req.body;

    if (!tenantId) {
      return res.status(400).json({ success: false, error: 'tenantId is required' });
    }

    const subscription = await (prisma as any).subscription.findUnique({
      where: { tenantId }
    });

    if (!subscription) {
      return res.status(404).json({ success: false, error: 'No subscription found' });
    }

    // Resume via provider if applicable
    const adapter = getPaymentAdapter(subscription.providerType);
    if (subscription.providerSubId) {
      await adapter.resumeSubscription(subscription.providerSubId);
    }

    const updated = await (prisma as any).subscription.update({
      where: { tenantId },
      data: { cancelAtPeriodEnd: false, status: 'ACTIVE' },
      include: { plan: true }
    });

    return res.json({ success: true, data: updated });
  } catch (error: any) {
    console.error('[Billing] Resume error:', error.message);
    return res.status(500).json({ success: false, error: error.message });
  }
};
