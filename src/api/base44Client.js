const entityStub = () => ({
  filter: async () => [],
  list: async () => [],
  get: async () => null,
  create: async () => ({}),
  update: async () => ({}),
  delete: async () => ({}),
});

export const db = {
  auth: {
    isAuthenticated: async () => false,
    me: async () => null,
    redirectToLogin: (returnUrl) => {
      console.warn('[base44] redirectToLogin called, no backend configured. returnUrl:', returnUrl);
    },
    logout: (returnUrl) => {
      console.warn('[base44] logout called, no backend configured.');
    },
  },
  entities: new Proxy({}, {
    get: () => entityStub()
  }),
  integrations: {
    Core: {
      UploadFile: async () => ({ file_url: '' })
    }
  }
};

export const base44 = db;
export default db;
