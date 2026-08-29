export default ({ config }) => {
  const isEASBuild = process.env.EAS_BUILD === 'true';

  // Only apply EAS Project ID during production EAS build.
  // This prevents Expo Go from erroneously trying to fetch a remote update for local development.
  if (isEASBuild) {
    config.extra = {
      ...config.extra,
      eas: {
        projectId: "your-eas-project-id"
      }
    };
  }

  return config;
};
