import { holderRouteFor, loadHolderForm, saveHolder } from '../src/screens/OrderDetails/holder/holderRoute';
import { getTicketHolderForm, saveTicketHolder } from '../src/api/ticketHolder';
import { getSharedHolderForm, saveSharedHolder } from '../src/api/ticketShares';

jest.mock('../src/api/ticketHolder', () => ({
  getTicketHolderForm: jest.fn(() => Promise.resolve('order form')),
  saveTicketHolder: jest.fn(() => Promise.resolve()),
}));
jest.mock('../src/api/ticketShares', () => ({
  getSharedHolderForm: jest.fn(() => Promise.resolve('share form')),
  saveSharedHolder: jest.fn(() => Promise.resolve()),
}));

const ATTRIBUTES = [{ attributeId: 'first', dynamicValue: 'Maria' }];

beforeEach(() => {
  jest.clearAllMocks();
});

test('a shared order reads and saves through its share and never sends a contentId', async () => {
  // Shared tickets carry contentId '' today; a filled one must not switch the route either (rule 17).
  for (const contentId of ['', 'owner-content-id']) {
    const route = holderRouteFor('share-1', contentId);
    await expect(loadHolderForm(route, 7)).resolves.toBe('share form');
    await saveHolder(route, 7, ATTRIBUTES);
  }

  expect((getSharedHolderForm as jest.Mock).mock.calls).toEqual([
    ['share-1', 7],
    ['share-1', 7],
  ]);
  expect(saveSharedHolder).toHaveBeenCalledWith('share-1', 7, ATTRIBUTES);
  expect(getTicketHolderForm).not.toHaveBeenCalled();
  expect(saveTicketHolder).not.toHaveBeenCalled();
});

test("the owner's order reads and saves through its contentId", async () => {
  const route = holderRouteFor(undefined, 'cid');
  await expect(loadHolderForm(route, 7)).resolves.toBe('order form');
  await saveHolder(route, 7, ATTRIBUTES);

  expect(getTicketHolderForm).toHaveBeenCalledWith('cid', 7);
  expect(saveTicketHolder).toHaveBeenCalledWith('cid', 7, ATTRIBUTES);
  expect(getSharedHolderForm).not.toHaveBeenCalled();
  expect(saveSharedHolder).not.toHaveBeenCalled();
});
