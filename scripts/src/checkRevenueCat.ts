// Read-only subscription configuration report. Never prints API keys or credentials.
import { ReplitConnectors } from '@replit/connectors-sdk';
import { createClient } from '@replit/revenuecat-sdk/client';
import { listProjects, listApps, listProducts, listEntitlements, listOfferings, listPackages, getProductsFromEntitlement, getProductStoreState } from '@replit/revenuecat-sdk';

async function getUncachableRevenueCatClient() {
  const connectors = new ReplitConnectors();
  return createClient({
    baseUrl: 'https://api.revenuecat.com/v2',
    fetch: async (input, init) => {
      const request = new Request(input, init);
      if (request.method !== 'GET') throw new Error('This report permits read-only requests.');
      const url = new URL(request.url);
      return connectors.proxy('revenuecat', `${url.pathname}${url.search}`, { method: 'GET' });
    },
  });
}

async function main() {
  const client = await getUncachableRevenueCatClient();
  const { data: projects } = await listProjects({ client, throwOnError: true });
  const project = projects.items.find(item => item.id === process.env.REVENUECAT_PROJECT_ID)
    ?? (projects.items.length === 1 ? projects.items[0] : projects.items.find(item => item.name === 'Dilly Do'));
  if (!project) throw new Error('Could not uniquely identify the Dilly Do RevenueCat project.');
  const path = { project_id: project.id };
  const { data: apps } = await listApps({ client, path, throwOnError: true });
  const { data: products } = await listProducts({ client, path, query: { limit: 100 }, throwOnError: true });
  const { data: entitlements } = await listEntitlements({ client, path, throwOnError: true });
  const { data: offerings } = await listOfferings({ client, path, throwOnError: true });
  console.log(JSON.stringify({
    apps: apps.items.map(item => ({ id: item.id, name: item.name, type: item.type })),
    products: products.items.map(item => ({ id: item.id, appId: item.app_id, storeIdentifier: item.store_identifier, type: item.type, indicativePrice: item.indicative_price })),
    entitlements: entitlements.items.map(item => ({ id: item.id, lookupKey: item.lookup_key, name: item.display_name })),
    offerings: offerings.items.map(item => ({ id: item.id, lookupKey: item.lookup_key, current: item.is_current })),
  }, null, 2));
  for (const offering of offerings.items) {
    const { data } = await listPackages({ client, path: { ...path, offering_id: offering.id }, query: { expand: ['items.product'] }, throwOnError: true });
    console.log(JSON.stringify({ offering: offering.lookup_key, packages: data.items }, null, 2));
  }
  for (const entitlement of entitlements.items.filter(item => item.lookup_key === 'dilly_do_pro')) {
    const { data } = await getProductsFromEntitlement({ client, path: { ...path, entitlement_id: entitlement.id }, throwOnError: true });
    console.log(JSON.stringify({ entitlement: entitlement.lookup_key, attachedProductIds: data.items.map(item => item.id) }, null, 2));
  }
  for (const product of products.items.filter(item => item.store_identifier.includes('monthly'))) {
    const { data, error } = await getProductStoreState({ client, path: { ...path, product_id: product.id } });
    console.log(JSON.stringify({
      monthlyStoreReadiness: product.store_identifier,
      store: data?.store,
      status: data?.store_status,
      warnings: data?.warnings,
      error: error ? { type: error.type, message: error.message } : undefined,
    }, null, 2));
  }
}
main().catch(error => { console.error(error instanceof Error ? error.message : 'Configuration report failed.'); process.exitCode = 1; });
