// Set only for the web export hosted under the repository name.
module.exports = ({ config }) => {
  const baseUrl = process.env.PLANNER_PAGES_PATH;
  if (!baseUrl) return config;
  return {
    ...config,
    experiments: { ...config.experiments, baseUrl },
  };
};
