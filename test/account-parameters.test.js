const assert = require('node:assert/strict');
const test = require('node:test');
const { NodeHelpers, Workflow, createEmptyRunExecutionData } = require('n8n-workflow');
const { ChatWoot } = require('../dist/nodes/ChatWoot/ChatWoot.node.js');

const nodeType = new ChatWoot();
const { properties } = nodeType.description;
const selectors = properties.filter(p => p.name === 'operation' && p.type === 'options');

function requestPath(parameters, json = {}) {
  const node = { id: '1', name: 'ChatWoot', type: 'chatWoot', typeVersion: 1, position: [0, 0], parameters };
  const workflow = new Workflow({
    nodes: [node],
    connections: {},
    active: false,
    nodeTypes: { getByNameAndVersion: () => nodeType },
  });
  const selector = selectors.find(p => p.displayOptions.show.resource.includes(parameters.resource));
  const option = selector.options.find(o => o.value === parameters.operation);
  return workflow.expression.getParameterValue(
    option.routing.request.url, createEmptyRunExecutionData(), 0, 0, node.name, [{ json }], 'manual', {},
  );
}

test('listing conversations resolves the account from the input item', () => {
  assert.equal(requestPath({
    resource: 'Conversations', operation: 'Conversation List', account_id: '={{ $json.account_id }}',
  }, { account_id: 42 }), '/api/v1/accounts/42/conversations');
});

test('message operations keep the account, conversation and message IDs', () => {
  const ids = { resource: 'Messages', account_id: 12, conversation_id: 7 };
  assert.equal(requestPath({ ...ids, operation: 'Create A New Message In A Conversation' }),
    '/api/v1/accounts/12/conversations/7/messages');
  assert.equal(requestPath({ ...ids, operation: 'Delete A Message', message_id: 5 }),
    '/api/v1/accounts/12/conversations/7/messages/5');
});

test('account routes expose Account ID once and public inbox routes omit it', () => {
  for (const selector of selectors) {
    const [resource] = selector.displayOptions.show.resource;
    for (const { value: operation, routing } of selector.options) {
      const fields = properties.filter(p => p.name === 'account_id' && !p.routing?.send &&
        NodeHelpers.displayParameter({ resource, operation }, p, null, nodeType.description));
      const accountRoute = routing.request.url.includes('/accounts/{{$parameter["account_id"]}}');
      if (routing.request.url.startsWith('=/public/')) assert.equal(fields.length, 0, operation);
      if (accountRoute) {
        assert.equal(fields.length, 1, operation);
        assert.equal(fields[0].type, 'number');
        assert.equal(fields[0].required, true);
        assert.ok(!fields[0].noDataExpression);
      }
    }
  }
});
