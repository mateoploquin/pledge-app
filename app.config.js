// Extends app.json. Adds the Google Sign-In plugin with the URL scheme read from
// GoogleService-Info.plist, so the id never has to be copied by hand.
const fs = require("fs");
const path = require("path");
const appJson = require("./app.json");

/**
 * Each world has its own Firebase project, so its own plist (src/config.ts,
 * APP_ENV): GoogleService-Info.dev.plist for development, the usual one
 * otherwise. The dev plist falls back to the production one until it exists.
 */
const isDev = process.env.EXPO_PUBLIC_APP_ENV === "development";
const devPlist = "GoogleService-Info.dev.plist";
const plistFile = isDev && fs.existsSync(path.join(__dirname, devPlist)) ? devPlist : "GoogleService-Info.plist";
if (isDev && plistFile !== devPlist) {
  console.warn(`${devPlist} is missing: this development build signs in with Google against production Firebase.`);
}

function reversedClientId() {
  try {
    const plist = fs.readFileSync(path.join(__dirname, plistFile), "utf8");
    const match = plist.match(/<key>REVERSED_CLIENT_ID<\/key>\s*<string>([^<]+)<\/string>/);
    return match ? match[1] : null;
  } catch {
    return null;
  }
}

module.exports = () => {
  const expo = {
    ...appJson.expo,
    plugins: [...appJson.expo.plugins],
    ios: { ...appJson.expo.ios, googleServicesFile: `./${plistFile}` },
  };
  const scheme = reversedClientId();
  if (scheme) {
    expo.plugins.push(["@react-native-google-signin/google-signin", { iosUrlScheme: scheme }]);
  } else {
    console.warn(
      "GoogleService-Info.plist has no REVERSED_CLIENT_ID: Google Sign-In will not work until the plist is re-downloaded from Firebase."
    );
  }
  if (process.env.PLEDGE_WITHOUT_REPORT === "1") {
    // Store builds while Apple reviews the report extension's Family Controls
    // approval (docs/release.md): .easignore keeps targets/ReportExtension out
    // of the upload, and this keeps EAS from expecting credentials for it.
    expo.plugins.push(withoutReportExtension);
  }
  return { expo };
};

function withoutReportExtension(config) {
  const ios = config.extra?.eas?.build?.experimental?.ios;
  if (ios?.appExtensions) {
    ios.appExtensions = ios.appExtensions.filter((e) => e.targetName !== "ReportExtension");
  }
  return config;
}
