export const config = {
  pbUrl: (import.meta.env.VITE_POCKETBASE_URL || 'https://pb.teacherjake.com').replace(/\/+$/, ''),
  filesBaseUrl: (import.meta.env.VITE_FILES_BASE_URL || 'https://files.teacherjake.com').replace(/\/+$/, ''),
  tjGenUrl: (import.meta.env.VITE_TJ_GEN_URL || 'https://gen.teacherjake.com').replace(/\/+$/, ''),
};
