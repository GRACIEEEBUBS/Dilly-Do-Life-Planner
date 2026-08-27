export function customItemIcon(title = '', category = ''): string {
  const value = `${title} ${category}`.toLowerCase();
  if (/(clean|tidy|wash|vacuum|laundry|dishes|room reset)/.test(value)) return 'water-outline';
  if (/(dog|puppy|pet|cat)/.test(value)) return 'paw-outline';
  if (/(walk|run|exercise|gym|workout)/.test(value)) return 'walk-outline';
  if (/(study|school|homework|exam|read|book)/.test(value)) return 'book-outline';
  if (/(work|meeting|email|office)/.test(value)) return 'briefcase-outline';
  if (/(shop|grocery|errand|buy)/.test(value)) return 'cart-outline';
  if (/(cook|bake|meal|food|dinner|lunch)/.test(value)) return 'restaurant-outline';
  if (/(call|friend|family|party|social)/.test(value)) return 'people-outline';
  if (/(appointment|doctor|dentist|health)/.test(value)) return 'medkit-outline';
  if (/(garden|plant|outside|nature)/.test(value)) return 'leaf-outline';
  if (/(trip|travel|pack)/.test(value)) return 'airplane-outline';
  if (/(project|plan|organize|prepare)/.test(value)) return 'folder-open-outline';
  return 'checkmark-circle-outline';
}