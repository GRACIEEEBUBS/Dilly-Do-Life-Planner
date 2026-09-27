import { ReplitConnectors } from '@replit/connectors-sdk';

// Run with pnpm --filter @workspace/scripts exec tsx src/seedRevenueCat.ts.
// This is deliberately idempotent. The connected RevenueCat project is the source of truth.
const connector = new ReplitConnectors();
const projectId = process.env.REVENUECAT_PROJECT_ID;
if (!projectId) throw new Error('REVENUECAT_PROJECT_ID is required.');

type Resource = { id: string; lookup_key?: string; app_id?: string; store_identifier?: string; type?: string };
type ListResponse = { items: Resource[] };

async function request<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const response = await connector.proxy('revenuecat', `/v2/projects/${projectId}${path}`, {
    method,
    ...(body ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {}),
  });
  const text = await response.text();
  if (!response.ok) throw new Error(`RevenueCat ${method} ${path} failed (${response.status}): ${text}`);
  return text ? JSON.parse(text) as T : {} as T;
}

async function main() {
  const apps = (await request<ListResponse>('/apps?limit=100')).items;
  const apple = apps.find(app => app.type === 'app_store');
  const google = apps.find(app => app.type === 'play_store');
  const testStore = apps.find(app => app.type === 'test_store');
  if (!apple || !google) throw new Error('Create Apple and Google apps for Dilly Do before seeding subscriptions.');
  const currentProducts = (await request<ListResponse>('/products?limit=100')).items;
  const definitions = [
    { app_id: apple.id, store_identifier: 'dilly_do_pro_monthly', type: 'subscription', display_name: 'Dilly Do Pro Monthly' },
    { app_id: google.id, store_identifier: 'dilly_do_pro_monthly:monthly', type: 'subscription', display_name: 'Dilly Do Pro Monthly Android' },
    { app_id: apple.id, store_identifier: 'dilly_do_pro_yearly', type: 'subscription', display_name: 'Dilly Do Pro Yearly' },
    { app_id: google.id, store_identifier: 'dilly_do_pro_yearly:yearly', type: 'subscription', display_name: 'Dilly Do Pro Yearly Android' },
  ];
  const products = [];
  for (const definition of definitions) {
    products.push(currentProducts.find(product => product.app_id === definition.app_id && product.store_identifier === definition.store_identifier)
      ?? await request<Resource>('/products', 'POST', definition));
  }

  const entitlements = (await request<ListResponse>('/entitlements?limit=100')).items;
  const entitlement = entitlements.find(item => item.lookup_key === 'dilly_do_pro')
    ?? await request<Resource>('/entitlements', 'POST', { lookup_key: 'dilly_do_pro', display_name: 'Dilly Do Pro Subscription' });
  await request(`/entitlements/${entitlement.id}/actions/attach_products`, 'POST', { product_ids: products.map(item => item.id) });

  const offerings = (await request<ListResponse>('/offerings?limit=100')).items;
  const offering = offerings.find(item => item.lookup_key === 'default')
    ?? await request<Resource>('/offerings', 'POST', { lookup_key: 'default', display_name: 'Dilly Do Pro Offering' });
  const existingPackages = (await request<ListResponse>(`/offerings/${offering.id}/packages?limit=100`)).items;
  for (const [term, identifiers] of [
    ['monthly', ['dilly_do_pro_monthly', 'dilly_do_pro_monthly:monthly']],
    ['annual', ['dilly_do_pro_yearly', 'dilly_do_pro_yearly:yearly']],
  ] as const) {
    const lookup_key = `$rc_${term}`;
    const pkg = existingPackages.find(item => item.lookup_key === lookup_key)
      ?? await request<Resource>(`/offerings/${offering.id}/packages`, 'POST', { lookup_key, display_name: `Dilly Do Pro ${term}` });
    await request(`/packages/${pkg.id}/actions/attach_products`, 'POST', {
      products: products.filter(item => identifiers.includes(item.store_identifier as never)).map(item => ({ product_id: item.id, eligibility_criteria: 'all' })),
    });
  }
  console.log(`RevenueCat project ${projectId}: monthly and yearly products are attached to dilly_do_pro and the default offering.`);
  if (!testStore) console.warn('This existing project has no RevenueCat Test Store app. Use Apple/Google sandbox accounts for native purchase testing.');
  console.log('Public client keys must be stored in EXPO_PUBLIC_REVENUECAT_IOS_API_KEY and EXPO_PUBLIC_REVENUECAT_ANDROID_API_KEY; store prices and payouts are configured in Apple/Google merchant consoles.');
}

main().catch(error => { console.error(error); process.exitCode = 1; });