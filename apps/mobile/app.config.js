const { withAppBuildGradle, withProjectBuildGradle, withGradleProperties, withMainActivity, withAndroidManifest } = require('expo/config-plugins');

module.exports = ({ config }) => {
  if (process.env.MOUSAAID_ANDROID_OFFLINE !== '1') return config;
  const offline = withGradleProperties({
    ...config,
    name: 'Mousaaid Offline',
    updates: { enabled: false },
    android: {
      ...config.android,
      package: 'app.mousaaid.offline',
      allowBackup: false,
      versionCode: 2,
      blockedPermissions: ['INTERNET','ACCESS_NETWORK_STATE','SYSTEM_ALERT_WINDOW','RECORD_AUDIO',
        'READ_EXTERNAL_STORAGE','WRITE_EXTERNAL_STORAGE','READ_MEDIA_IMAGES','READ_MEDIA_VIDEO',
        'READ_MEDIA_AUDIO','ACCESS_MEDIA_LOCATION'].map(name=>'android.permission.'+name),
    },
    extra: { ...config.extra, androidOffline: true },
  }, project => {
    // Have Android extract the ARM64 libraries at install time. In translated
    // processes SoLoader may otherwise search only the host ABI inside the APK.
    const key = 'expo.useLegacyPackaging';
    project.modResults = project.modResults.filter(entry => entry.key !== key);
    project.modResults.push({ type: 'property', key, value: 'true' });
    return project;
  });
  const manifest = withAndroidManifest(offline, project => {
    Object.assign(project.modResults.manifest.application[0].$, {
      'android:allowBackup':'false',
      'android:fullBackupContent':'false',
      'android:dataExtractionRules':'@xml/mousaaid_extraction',
      'android:usesCleartextTraffic':'false',
    });
    return project;
  });
  const secure = withMainActivity(manifest, project => {
    const activity = project.modResults;
    const anchor = 'super.onCreate(null)';
    if (!activity.contents.includes(anchor)) throw Error('Check Android secure window integration');
    if (!activity.contents.includes('FLAG_SECURE')) {
      activity.contents = activity.contents.replace(anchor,
        'window.addFlags(android.view.WindowManager.LayoutParams.FLAG_SECURE)\n    '+anchor);
    }
    return project;
  });
  const release = withAppBuildGradle(secure, project => {
    const gradle = project.modResults;
    const rule = 'android.buildTypes.release.proguardFile file("../../mousaaid-rules.pro")';
    if (gradle.language !== 'groovy') throw Error('Expected Groovy Android build');
    if (!gradle.contents.includes(rule)) gradle.contents += '\n' + rule + '\n';
    const runtime = 'android.packagingOptions.jniLibs.pickFirsts += ["**/libc++_shared.so"]';
    if (!gradle.contents.includes(runtime)) gradle.contents += '\n' + runtime + '\n';
    return project;
  });
  if (process.platform !== 'win32') return release;

  const app = withAppBuildGradle(release, config => {
    const gradle = config.modResults;
    const marker = 'CMAKE_OBJECT_PATH_MAX=250';
    if (gradle.language === 'groovy' && !gradle.contents.includes(marker)) {
      // CMake's default object paths can exceed the Windows Ninja path limit.
      gradle.contents = gradle.contents.replace('    defaultConfig {', `    externalNativeBuild {
        cmake {
            buildStagingDirectory file("../../../../.android-cmake")
        }
    }
    defaultConfig {
        externalNativeBuild {
            cmake {
                arguments "-D${marker}"
            }
        }`);
    }
    return config;
  });
  return withProjectBuildGradle(app, config => {
    const gradle = config.modResults;
    if (gradle.language === 'groovy' && !gradle.contents.includes('CMAKE_SUPPRESS_REGENERATION')) {
      gradle.contents += `
// Keep nested native library build paths inside the same short Windows staging directory.
subprojects {
    if (project.name in ["expo-modules-core", "llama.rn"]) {
        plugins.withId("com.android.library") {
            android {
                externalNativeBuild {
                    cmake {
                        buildStagingDirectory rootProject.file("../../../.android-cmake/" + project.name)
                    }
                }
                defaultConfig {
                    externalNativeBuild {
                        cmake {
                            arguments "-DCMAKE_OBJECT_PATH_MAX=250", "-DCMAKE_SUPPRESS_REGENERATION=ON"
                        }
                    }
                }
            }
        }
    }
}
`;
    }
    return config;
  });
};
