function snapshot(value) {
  if (value === undefined) return undefined;
  try {
    // The reducers pass live immer drafts to emit; clone them while
    // they are still alive so tests can assert on them afterwards.
    return JSON.parse(JSON.stringify(value));
  } catch {
    return "[unserializable]";
  }
}

const socket = {
  emits: [],
  emit: jest.fn((...args) => {
    socket.emits.push(args.map(snapshot));
  }),
  on: jest.fn(),
  off: jest.fn(),
  connect: jest.fn(),
  disconnect: jest.fn(),
  auth: {},
};

export default socket;
