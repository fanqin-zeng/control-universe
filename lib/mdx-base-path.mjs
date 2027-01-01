/** Prefix static-site root URLs, including literal raw JSX which bypasses MDX img/a mapping. */
export function rehypeBasePath({basePath = '', unavailable = new Set()} = {}) {
  const prefix = value => basePath && typeof value === 'string' && value.startsWith('/') && !value.startsWith('//') && value !== basePath && !value.startsWith(basePath + '/') ? basePath + value : value;
  return tree => {
    function walk(node) {
      // Keep references to future lessons legible without sending readers to empty pages.
      const href = node.tagName === 'a' ? node.properties?.href
        : node.name === 'a' ? node.attributes?.find(a => a.name === 'href')?.value : null;
      if (typeof href === 'string' && unavailable.has(href.split(/[?#]/)[0].replace(/\/$/, ''))) {
        if (node.tagName === 'a') {
          node.tagName = 'span';
          delete node.properties.href;
        } else {
          node.name = 'span';
          node.attributes = node.attributes.filter(a => a.name !== 'href');
        }
      }
      if (node.properties) for (const key of ['href', 'src']) if (node.properties[key]) node.properties[key] = prefix(node.properties[key]);
      for (const attr of node.attributes ?? []) {
        if (!['href', 'src'].includes(attr.name)) continue;
        if (typeof attr.value === 'string') attr.value = prefix(attr.value);
      }
      for (const child of node.children ?? []) walk(child);
    }
    walk(tree);
  };
}
