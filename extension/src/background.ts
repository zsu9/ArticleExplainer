chrome.runtime.onInstalled.addListener(() => {
  // Keep background worker minimal for MV3 stability.
  console.log('Article Explainer installed');
});
