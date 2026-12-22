// Only serve the local application modules. No traffic goes to wise.test.
const path = require("node:path");
module.exports = async function localAssets(target) {
  await target.route(/^https?:\/\/wise\.test\/js\/[a-z-]+\.(js|css)\?ww=[0-9.]+$/, route => {
    const name = path.basename(new URL(route.request().url()).pathname);
    return route.fulfill({ path:path.join(__dirname, "..", "js", name) });
  });
};
