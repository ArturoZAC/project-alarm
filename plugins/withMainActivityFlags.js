const { withAndroidManifest } = require('expo/config-plugins');

const MAIN_ACTIVITY = '.MainActivity';

// MainActivity debe mostrarse sobre el lock screen y encender la pantalla cuando la alarma la abre.
const withMainActivityFlags = (config) =>
  withAndroidManifest(config, (config) => {
    const activity = config.modResults.manifest.application?.[0]?.activity?.find(
      (item) => item.$['android:name'] === MAIN_ACTIVITY
    );

    if (activity) {
      activity.$['android:showWhenLocked'] = 'true';
      activity.$['android:turnScreenOn'] = 'true';
    }

    return config;
  });

module.exports = withMainActivityFlags;
