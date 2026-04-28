import { NextResponse } from 'next/server';
import { getStripe } from '@/lib/stripe';
import { getServerSupabase, getServiceRoleSupabase } from '@/lib/supabase/server';

export async function POST() {
  const supabase = getServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const priceId = process.env.NEXT_PUBLIC_STRIPE_PRICE_PRO_MONTHLY;
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000';
  if (!priceId) {
    return NextResponse.json({ error: 'Stripe price not configured' }, { status: 500 });
  }

  const admin = getServiceRoleSupabase();
  const { data: profile } = await admin
    .from('profiles')
    .select('email, stripe_customer_id')
    .eq('id', user.id)
    .single();

  const stripe = getStripe();

  let customerId = profile?.stripe_customer_id ?? null;
  if (!customerId) {
    const customer = await stripe.customers.create({
      email: profile?.email ?? user.email ?? undefined,
      metadata: { user_id: user.id },
    });
    customerId = customer.id;
    await admin.from('profiles').update({ stripe_customer_id: customerId }).eq('id', user.id);
  }

  const session = await stripe.checkout.sessions.create({
    mode: 'subscription',
    customer: customerId,
    line_items: [{ price: priceId, quantity: 1 }],
    success_url: `${appUrl}/settings?upgraded=1`,
    cancel_url: `${appUrl}/settings?canceled=1`,
    allow_promotion_codes: true,
    client_reference_id: user.id,
    metadata: { user_id: user.id },
    subscription_data: { metadata: { user_id: user.id } },
  });

  if (!session.url) {
    return NextResponse.json({ error: 'Stripe checkout URL missing' }, { status: 500 });
  }
  return NextResponse.json({ url: session.url });
}
