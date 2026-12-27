import type { INodeProperties } from 'n8n-workflow';

const pathFields = {
  account_id: 'Account ID',
  conversation_id: 'Conversation ID',
  message_id: 'Message ID',
};

// Some generated requests reference IDs in the URL without declaring their input fields.
// Keep the generated selectors and add only the missing fields for each account route.
export function withAccountParameters(properties: INodeProperties[]): INodeProperties[] {
  return properties.flatMap((selector) => {
    if (selector.name !== 'operation' || selector.type !== 'options') return [selector];

    const resource = selector.displayOptions?.show?.resource?.[0];
    if (typeof resource !== 'string') return [selector];

    const fields = [selector];
    for (const [name, displayName] of Object.entries(pathFields)) {
      const existing = properties.filter(
        (p) => p.name === name && p.displayOptions?.show?.resource?.includes(resource),
      );
      const operations: string[] = [];
      for (const option of selector.options ?? []) {
        if (!('value' in option) || typeof option.value !== 'string') continue;
        const { value } = option;
        const url = option.routing?.request?.url;
        if (!url?.includes('/accounts/{{$parameter["account_id"]}}')) continue;
        if (!url.includes(`{{$parameter["${name}"]}}`)) continue;
        if (existing.some((p) => p.displayOptions?.show?.operation?.includes(value))) continue;
        operations.push(value);
      }
      if (operations.length) {
        fields.push({
          displayName,
          name,
          type: 'number',
          required: true,
          default: 0,
          displayOptions: { show: { resource: [resource], operation: operations } },
        });
      }
    }
    return fields;
  });
}
