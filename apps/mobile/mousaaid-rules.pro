# Expo creates GLView by reflection. It extends TextureView directly, so
# expo-modules-core's default ExpoView constructor rules do not apply.
-keep class expo.modules.gl.GLView {
    public <init>(android.content.Context, expo.modules.kotlin.AppContext);
}
# EXGLContextPrepare calls GetMethodID("flush", "()V") from C++.
-keep class expo.modules.gl.GLContext {
    public void flush();
}
-keep class org.opencv.** { *; }
